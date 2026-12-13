// One page-local queue for card actions and the currently focused cockpit work.
function laosijiCardMedia({ model, readDetail, onWork, readCdn }) {
    const records = new Map();
    const stills = new Map();
    const imageLimit = 4 * 1024 * 1024;
    const pending = new Map();
    const cancelled = '已取消';
    let tail = Promise.resolve();
    let cooldown = 0;
    let epoch;

    function cache(map, key, value, capacity) {
        map.delete(key);
        map.set(key, value);
        if (map.size > capacity) map.delete(map.keys().next().value);
        return value;
    }

    function localUrl(value, base, detail) {
        if (!value) return '';
        try {
            const url = new URL(value, base);
            if (url.origin !== location.origin || url.username || url.password || !/^https?:$/.test(url.protocol)) return '';
            if (detail && !/^\/v\/[\w-]+\/?$/.test(url.pathname)) return '';
            url.hash = '';
            return url.href;
        } catch { return ''; }
    }

    function originalUrl(value, base) {
        if (!value) return '';
        try {
            const url = new URL(value, base);
            if (!/^https?:$/.test(url.protocol) || url.username || url.password || url.port
                || !/\.(?:jpe?g|png|webp|avif)$/i.test(url.pathname)) return '';
            if (url.origin !== location.origin && !(url.protocol === 'https:' && /^c\d+\.jdbstatic\.com$/.test(url.hostname))) return '';
            url.hash = '';
            return url.href;
        } catch { return ''; }
    }

    function active(owner, started) {
        const state = model.config();
        if (typeof owner === 'function') return state.enabled && state.epoch === started && !document.hidden && owner();
        return state.enabled && state.epoch === started && owner.open && owner.isConnected
            && !owner.hidden && !owner.parentElement?.closest('details:not([open]), [hidden]') && !document.hidden;
    }

    function cleanup(leaving = false) {
        const next = model.config().epoch;
        if (epoch !== next) {
            records.clear();
            stills.clear();
            epoch = next;
        }
        for (const task of pending.values()) {
            for (const owner of task.owners) {
                if (leaving === true || !active(owner, task.epoch)) task.owners.delete(owner);
            }
            if (!task.owners.size) task.controller.abort();
        }
    }
    window.addEventListener('pagehide', () => cleanup(true));
    document.addEventListener('visibilitychange', () => cleanup());
    document.addEventListener('toggle', () => cleanup(), true);

    function remember(work, doc) {
        if (!work?.code || !model.config().enabled) return;
        cleanup();
        const images = new Set();
        for (const img of doc.querySelectorAll('.tile-images.preview-images img, #sample-waterfall img')) {
            const link = img.closest('a[href]');
            const declared = [img.getAttribute('data-full'), img.getAttribute('data-large'), link?.getAttribute('href')];
            const src = declared.map(value => originalUrl(value, work.url)).find(Boolean);
            if (src) images.add(src);
            if (images.size === 16) break;
        }
        return cache(records, work.code, { images: [...images], work }, 120);
    }

    function stop(message, delay = 30000) {
        cooldown = Math.max(cooldown, Date.now() + delay);
        throw new Error(message);
    }

    async function request(url, signal, image) {
        const cdn = image && new URL(url).origin !== location.origin;
        const response = cdn && readCdn ? await readCdn(url, signal, imageLimit)
            : await fetch(url, { credentials: cdn ? 'omit' : 'same-origin', mode: cdn ? 'cors' : 'same-origin', redirect: 'error', signal });
        const retry = response.headers.get('Retry-After');
        if (retry != null || [401, 403, 429].includes(response.status)) {
            const delay = /^\d+$/.test(retry) ? Number(retry) * 1000 : Date.parse(retry) - Date.now();
            stop('站点限制访问，已停止读取', Math.max(60000, delay || 0));
        }
        if (response.redirected || response.url !== url || response.status !== 200) stop('站点未提供可用内容');
        const type = response.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase();
        if (image ? !/^image\/(jpeg|png|webp|avif)$/.test(type) : type !== 'text/html') stop('内容格式不支持');
        // Bound the actual decoded response as well as the advertised size.
        const limit = image ? imageLimit : 2 * 1024 * 1024;
        if (Number(response.headers.get('Content-Length')) > limit) stop('内容过大，已停止读取');
        const reader = response.body.getReader();
        const chunks = [];
        let size = 0;
        while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            size += value.byteLength;
            if (size > limit) stop('内容过大，已停止读取');
            chunks.push(value);
        }
        return new Blob(chunks, { type });
    }

    function enqueue(key, owner, started, run) {
        cleanup();
        if (!active(owner, started)) return Promise.reject(new Error(cancelled));
        const existing = pending.get(key);
        if (existing && !existing.controller.signal.aborted) {
            existing.owners.add(owner);
            return existing.promise;
        }
        const controller = new AbortController();
        const task = { controller, epoch: started, owners: new Set([owner]) };
        const check = () => {
            cleanup();
            if (controller.signal.aborted) throw new Error(cancelled);
        };
        task.promise = tail.then(async () => {
            let timedOut = false;
            const timer = setTimeout(() => {
                timedOut = true;
                controller.abort();
            }, 10000);
            try {
                check();
                if (Date.now() < cooldown) throw new Error('已暂停读取，请稍后再试');
                return await run(controller.signal, check);
            } catch (error) {
                if (timedOut) stop('读取超时，已暂停请求');
                if (controller.signal.aborted) throw new Error(cancelled);
                controller.abort();
                if (Date.now() < cooldown) throw error;
                stop('读取失败，已暂停请求');
            } finally {
                clearTimeout(timer);
                if (pending.get(key) === task) pending.delete(key);
            }
        });
        pending.set(key, task);
        tail = task.promise.catch(() => {});
        return task.promise;
    }

    function cachedStills(work) {
        return model.config().epoch === epoch && records.get(work.code)?.images || [];
    }

    async function detailFor(work, started, owner) {
        cleanup();
        if (!active(owner, started)) throw new Error(cancelled);
        if (records.has(work.code)) return records.get(work.code);
        const url = localUrl(work.url, location.href, true);
        if (!url || !work.code) throw new Error('暂无可用详情');
        return enqueue('work:' + work.code, owner, started, async (signal, check) => {
            if (records.has(work.code)) return records.get(work.code);
            const html = await (await request(url, signal, false)).text();
            check();
            // Template contents are inert. Never attach remote nodes to the page.
            const template = document.createElement('template');
            template.innerHTML = html;
            const doc = template.content;
            if (doc.querySelector('input[type="password"], #challenge-form, meta[http-equiv="refresh" i]')) stop('需要登录或跳转，已停止读取');
            const data = readDetail(doc, url);
            if (!data || data.code !== work.code) stop('详情编号不匹配');
            check();
            onWork(data, started, doc);
            return remember(data, doc);
        });
    }

    async function load(work, started, owner) {
        try {
            const result = await detailFor(work, started, owner);
            if (!active(owner, started)) return cancelled;
            return result.work.tags?.length || Object.keys(result.work.actorLabels || {}).length
                ? '已读取本片资料' : '暂无类别与演员';
        } catch (error) { return error.message; }
    }

    function stillImage(url, owner, started) {
        if (stills.has(url)) return stills.get(url);
        return enqueue('image:' + url, owner, started, async (signal, check) => {
            const blob = await request(url, signal, true);
            check();
            const data = await new Promise((resolve, reject) => {
                const reader = new FileReader();
                reader.onload = () => resolve(reader.result);
                reader.onerror = reject;
                reader.readAsDataURL(blob);
            });
            check();
            return cache(stills, url, data, 4);
        });
    }

    function bind(footer, work, enabled, { nested = false } = {}) {
        const metadata = footer.children[1];
        let panel = footer.querySelector('.laosiji-card-stills');
        if (!panel) {
            panel = document.createElement('details');
            panel.className = 'laosiji-card-stills';
            const summary = document.createElement('summary');
            summary.textContent = '剧照大图';
            const status = document.createElement('span');
            status.setAttribute('role', 'status');
            panel.append(summary, status, document.createElement('div'));
            if (nested) metadata.children[1].append(panel);
            else if (metadata.after) metadata.after(panel);
            else footer.replaceChildren(...[...footer.children].flatMap(node => node === metadata ? [node, panel] : [node]));
        }
        const [summary, status, grid] = panel.children;
        const started = model.config().epoch;
        if (!enabled || panel.dataset.work !== work.code || panel._epoch !== started) {
            panel._click = null;
            panel.open = false;
            panel.dataset.work = work.code;
            panel._epoch = started;
            grid.replaceChildren();
            status.textContent = '';
            cleanup();
        }
        panel.hidden = !enabled;
        summary.onclick = async event => {
            event.preventDefault();
            event.stopPropagation();
            if (panel.hidden) return;
            panel.open = !panel.open;
            const click = panel._click = {};
            const live = () => panel._click === click && active(panel, started) && panel.dataset.work === work.code;
            cleanup();
            if (!live()) return;
            grid.replaceChildren();
            status.textContent = '正在读取…';
            try {
                const { images } = await detailFor(work, started, panel);
                if (!live()) return;
                if (!images.length) {
                    status.textContent = '没有找到原站提供的剧照大图';
                    return;
                }
                const image = document.createElement('img');
                image.alt = '原站剧照大图';
                const tools = document.createElement('div');
                tools.className = 'laosiji-still-tools';
                const previous = document.createElement('button'), next = document.createElement('button');
                previous.type = next.type = 'button';
                previous.textContent = '上一张';
                next.textContent = '下一张';
                tools.append(previous, next);
                image.hidden = true;
                grid.append(image, tools);
                let index = 0, busy = false;
                const updateControls = () => {
                    previous.disabled = busy || index === 0;
                    next.disabled = busy || index === images.length - 1;
                    tools.hidden = images.length < 2;
                };
                const show = async target => {
                    if (!live() || busy || target < 0 || target >= images.length) return;
                    busy = true;
                    updateControls();
                    status.textContent = '正在读取大图…';
                    try {
                        const data = await stillImage(images[target], panel, started);
                        if (!live()) return;
                        index = target;
                        image.onerror = () => { if (live()) status.textContent = '剧照大图无法显示'; };
                        image.src = data;
                        image.hidden = false;
                        status.textContent = '第 ' + (index + 1) + ' / ' + images.length + ' 张';
                    } catch (error) {
                        if (live()) status.textContent = error.message;
                    } finally {
                        busy = false;
                        if (live()) updateControls();
                    }
                };
                previous.onclick = event => { event.preventDefault(); event.stopPropagation(); return show(index - 1); };
                next.onclick = event => { event.preventDefault(); event.stopPropagation(); return show(index + 1); };
                await show(0);
            } catch (error) {
                if (live()) status.textContent = error.message;
            }
        };
    }
    return { bind, remember, load, cleanup, detailFor, cachedStills };
}
