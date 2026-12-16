// The parent owns storage and feedback. Only its own detail dialog calls this hook.
let laosijiMountPopupPreferences;

function laosijiJavdbMetadata({ model, setCategoryPreference, setActorPreference, readMore, actorInfoEnabled }) {
    const profiles = new Map();
    const actorId = value => /^[a-zA-Z0-9_-]+$/.test(value || '') ? value : '';
    let epoch;
    function resetIfNeeded() {
        const next = model.config().epoch;
        if (epoch !== next) {
            profiles.clear();
            epoch = next;
        }
    }

    function readActors(root, genders = {}) {
        const actorLabels = {};
        for (const link of root.querySelectorAll('a[href*="/actors/"]')) {
            if (link.closest('.laosiji-list-preferences')) continue;
            const href = model.absoluteUrl(link.getAttribute('href'));
            if (!href) continue;
            const url = new URL(href);
            const id = actorId(url.pathname.match(/^\/actors\/([^/]+)\/?$/)?.[1]);
            if (url.origin !== location.origin || !id || Object.hasOwn(Object.prototype, id)) continue;
            const {name, gender} = model.actorMetadata(link);
            if (name) actorLabels[id] = name;
            if (gender) genders[id] = (genders[id] || 0) | gender;
        }
        return actorLabels;
    }

    // Never zip parallel name/ID arrays or read the legacy name-only cache by guessed identity.
    // Keep rendered facts in memory, scoped to the current work and its original actor ID.
    function observeProfiles(panel, work) {
        resetIfNeeded();
        if (!actorInfoEnabled() || !work?.code) return;
        for (const row of panel.querySelectorAll('.jav-actor-entry[data-actor-id]')) {
            const id = actorId(row.dataset.actorId);
            if (!id || !Object.hasOwn(work.actorLabels || {}, id)) continue;
            const facts = model.clean(row.querySelector('.jav-actor-facts')?.textContent);
            if (facts) profiles.set(work.code + '/' + id, facts);
        }
    }

    function actorsFor(work, state, enabled) {
        const actors = [];
        const names = new Set();
        for (const id of new Set([...(work.actorIds || []), ...Object.keys(work.actorLabels || {})])) {
            if (!actorId(id) || Object.hasOwn(Object.prototype, id)) continue;
            const record = state.actors?.[id];
            const actor = record && (!record.starId || String(record.starId) === id) ? record : null;
            const name = model.clean(work.actorLabels?.[id] || actor?.name);
            if (!name) continue;
            names.add(name);
            const known = [];
            if (actorInfoEnabled() && enabled) {
                if (Number.isInteger(actor?.age) && actor.age > 0 && actor.age < 130) known.push(actor.age + '岁');
                if (Number(actor?.heightCm) > 0 && Number(actor.heightCm) < 300) known.push(Number(actor.heightCm) + 'cm');
            }
            const facts = actorInfoEnabled() && enabled ? profiles.get(work.code + '/' + id) || known.join(' ') : '';
            actors.push({ id, name, facts });
        }
        for (const name of model.names(work.actorNames)) {
            if (!names.has(name)) actors.push({ name });
        }
        return actors;
    }

    const tagState = { more: '感兴趣（多推）', less: '少推这个类别', neutral: '未标注' };

    function priorityLabels(labels, preferences, limit) {
        const direction = label => preferences.get(model.categoryKey(label))?.direction;
        const groups = ['more', 'less', undefined].map(wanted => labels.filter(label => direction(label) === wanted));
        return [...groups.flatMap(group => group.slice(0,1)), ...groups.flatMap(group => group.slice(1))].slice(0, limit);
    }

    // Reuse the same inline editor on all surfaces, including same-origin popup documents.
    function syncTags(host, labels, preferences, enabled, doc = document, heading = '') {
        const close = restoreFocus => {
            const editor = host._tagEditor;
            if (!editor) return;
            editor.row.remove();
            host._tagEditor = null;
            editor.chip.setAttribute('aria-expanded', 'false');
            if (restoreFocus) editor.chip.focus();
        };
        host._closeTagEditor = close;
        if (!host._tagFocusBound) {
            host._tagFocusBound = true;
            const leftEditor = event => {
                if (event.relatedTarget && !host.contains(event.relatedTarget)
                    && !host._tagEditorMount?.contains(event.relatedTarget)) close(false);
            };
            host.addEventListener('focusout', leftEditor);
            host._tagEditorMount?.addEventListener('focusout', leftEditor);
        }
        const signature = JSON.stringify(labels);
        if (host.dataset.signature !== signature) {
            close(false);
            const items = labels.map(label => {
                const chip = doc.createElement('button');
                chip.className = 'laosiji-list-tag';
                chip.type = 'button';
                chip.textContent = label;
                chip.setAttribute('aria-expanded', 'false');
                chip.setAttribute('aria-keyshortcuts', '+ - 0');
                chip.addEventListener('keydown', event => {
                    const direction = {'+':'more','-':'less','0':'neutral'}[event.key];
                    if (!direction || event.repeat || event.altKey || event.ctrlKey || event.metaKey || chip.disabled) return;
                    event.preventDefault();
                    event.stopPropagation();
                    if (setCategoryPreference(label, direction)) close(true);
                });
                chip.onclick = event => {
                    event?.preventDefault();
                    event?.stopPropagation();
                    if (!model.config().enabled || chip.disabled) return;
                    const shouldOpen = host._tagEditor?.chip !== chip;
                    close(false);
                    if (!shouldOpen) return;
                    const row = doc.createElement('span');
                    row.className = 'laosiji-tag-editor';
                    row.setAttribute('role', 'group');
                    row.setAttribute('aria-label', label + ' · 推荐偏好');
                    row.addEventListener('keydown', event => {
                        if (event.key !== 'Escape') return;
                        event.preventDefault();
                        event.stopPropagation();
                        close(true);
                    });
                    const state = doc.createElement('span');
                    state.textContent = label;
                    const status = doc.createElement('span');
                    status.setAttribute('role', 'status');
                    const options = new Map(Object.entries({ more: '感兴趣（多推）', less: '少推这个类别', neutral: '取消标签偏好' })
                        .map(([direction, text]) => {
                            const button = doc.createElement('button');
                            button.className = 'laosiji-list-tag';
                            button.type = 'button';
                            button.textContent = text;
                            button.onclick = event => {
                                event?.preventDefault();
                                event?.stopPropagation();
                                if (!setCategoryPreference(label, direction)) {
                                    status.textContent = '未能保存标签偏好';
                                    return;
                                }
                                close(true);
                            };
                            return [direction, button];
                        }));
                    row.append(state, ...options.values(), status);
                    (host._tagEditorMount || host).append(row);
                    host._tagEditor = { chip, row, options };
                    chip.setAttribute('aria-expanded', 'true');
                    updateEditor();
                    options.get(chip.dataset.tagDirection === 'neutral' ? 'more' : chip.dataset.tagDirection).focus();
                };
                return chip;
            });
            if (!items.length) {
                const hint = doc.createElement('span');
                hint.textContent = '标签未加载';
                items.push(hint);
            }
            if (heading) {
                const title = doc.createElement('span');
                title.textContent = heading;
                items.unshift(title);
            }
            host.replaceChildren(...items);
            host._tagChips = items.filter(node => node.className === 'laosiji-list-tag');
            host.dataset.signature = signature;
        }
        if (!enabled) close(false);
        for (const chip of host._tagChips) {
            const direction = preferences.get(model.categoryKey(chip.textContent))?.direction || 'neutral';
            chip.disabled = !enabled;
            chip.dataset.tagDirection = direction;
            chip.setAttribute('aria-pressed', String(direction === 'more'));
            chip.title = !enabled ? '请先启用个性化推荐' : tagState[direction] + '，点击调整';
            chip.setAttribute('aria-label', chip.textContent + ' · ' + chip.title);
        }
        updateEditor();

        function updateEditor() {
            const editor = host._tagEditor;
            if (!editor) return;
            for (const [direction, button] of editor.options) {
                button.setAttribute('aria-pressed', String(direction === editor.chip.dataset.tagDirection));
            }
        }
    }

    function createFooter({ dense = false } = {}) {
        const footer = document.createElement('div');
        footer.className = 'laosiji-list-preferences' + (dense ? ' laosiji-list-dense' : '');
        footer.setAttribute('data-no-dialog-open', '');
        const tags = document.createElement('span');
        tags.className = 'laosiji-list-tags';
        const details = document.createElement('details');
        details.className = 'laosiji-card-metadata';
        const summary = document.createElement('summary');
        const cast = document.createElement('div');
        cast.className = 'laosiji-cast';
        const load = document.createElement('button');
        load.className = 'laosiji-load-metadata';
        load.type = 'button';
        if (dense) {
            details.addEventListener('keydown', event => {
                if (event.key !== 'Escape' || !details.open) return;
                event.preventDefault();
                event.stopPropagation();
                details.open = false;
                summary.focus();
            });
            details.addEventListener('focusout', event => {
                if (event.relatedTarget && !details.contains(event.relatedTarget)) details.open = false;
            });
            const body = document.createElement('div');
            body.className = 'laosiji-card-metadata-body';
            const extra = document.createElement('span');
            extra.className = 'laosiji-list-tags laosiji-card-extra-tags';
            body.append(extra, cast, load);
            details.append(summary, body);
        } else details.append(summary, cast, load);
        footer.append(tags, details);
        // Do not cancel default actions on summary or the native actor links.
        footer.addEventListener('click', event => event.stopPropagation());
        return footer;
    }

    function syncFooter(footer, work, state, preferences, enabled, spotlightMissing = false, tagTarget, mutedActors = new Map()) {
        resetIfNeeded();
        const [inlineTags, details] = footer.children;
        const tags = tagTarget || inlineTags;
        inlineTags.hidden = !!tagTarget;
        const dense = footer.classList.contains('laosiji-list-dense');
        const [summary, panel, button] = details.children;
        const [extra, cast, load] = dense ? panel.children : [null, panel, button];
        const known = model.categoryNames(work.tags || []);
        if (footer.dataset.work !== work.code) {
            details.open = enabled && spotlightMissing && !known.length;
            footer.dataset.work = work.code;
            delete footer.dataset.labels;
            delete tags.dataset.signature;
            if (extra) delete extra.dataset.signature;
        }
        // Keep buttons still while a user is interacting with the card.
        const signature = JSON.stringify(known);
        if (footer.dataset.labels !== signature) {
            footer.dataset.labels = signature;
            const quick = priorityLabels(known, preferences, 5);
            footer._labels = [...quick, ...known.filter(label => !quick.includes(label))];
        }
        const labels = footer._labels;
        syncTags(tags, dense ? labels.slice(0, 5) : labels, preferences, enabled);
        if (extra) {
            const rest = labels.slice(5);
            extra.hidden = !rest.length;
            syncTags(extra, rest, preferences, enabled);
        }

        const actors = actorsFor(work, state, enabled);
        const actorSignature = JSON.stringify([labels.length, actors]);
        if (cast.dataset.signature !== actorSignature) {
            const names = actors.slice(0, 2).map(actor => actor.name).join('、');
            const castSummary = '类别与演员' + (names ? ' · ' + names + (actors.length > 2 ? ' 等' : '') : '');
            summary.textContent = dense ? '资料' + (labels.length > 5 ? ` +${labels.length - 5}` : '') : castSummary;
            if (dense) {
                summary.setAttribute('aria-label', '资料：' + castSummary + (labels.length ? `，共 ${labels.length} 个标签` : ''));
                summary.title = castSummary + '、剧照和推荐理由';
            }
            const rows = actors.map(({ id, name, facts }) => {
                const row = document.createElement('div');
                row.className = 'laosiji-actor';
                const node = document.createElement(id ? 'a' : 'span');
                if (id) {
                    row.dataset.actorId = id;
                    node.href = new URL('/actors/' + id, location.origin).href;
                }
                node.textContent = name;
                row.append(node);
                if (facts) row.append(' · ' + facts);
                if (id) {
                    const preference = document.createElement('button');
                    preference.type = 'button';
                    preference.className = 'button is-small laosiji-actor-preference';
                    row.append(preference);
                }
                return row;
            });
            cast.replaceChildren(...(rows.length ? rows : ['暂无演员资料']));
            cast.dataset.signature = actorSignature;
        }

        for (const row of cast.querySelectorAll('.laosiji-actor')) {
            const id = row.dataset.actorId;
            const button = row.querySelector('.laosiji-actor-preference');
            if (!button) continue;
            const label = row.querySelector('a').textContent;
            const active = mutedActors.has(id);
            button.textContent = active ? '已少推演员' : '少推演员';
            button.disabled = !enabled;
            button.setAttribute('aria-pressed', String(active));
            button.setAttribute('aria-label', (active ? '取消少推演员：' : '少推演员：') + label);
            button.title = '影响下一批推荐，保留站内作品与待看';
            button.onclick = event => {
                event?.preventDefault();
                event?.stopPropagation();
                if (!setActorPreference(id, label, !active)) button.textContent = '偏好未保存';
            };
        }

        if (load._workCode !== work.code || load._epoch !== epoch || !enabled) {
            load._workCode = work.code;
            load._epoch = epoch;
            load._request = undefined;
            load.disabled = false;
            load.textContent = '读取本片类别与演员';
        }
        load.hidden = !enabled || !work.url || !!(actors.length && work.tagsAuthoritative);
        load.onclick = async event => {
            event.preventDefault();
            event.stopPropagation();
            if (!model.config().enabled || load.disabled) return;
            const started = epoch;
            const request = load._request = {};
            load.disabled = true;
            load.textContent = '正在读取…';
            const result = await readMore(work, started, details);
            if (model.config().epoch !== started || load._request !== request) return;
            load.disabled = result === '已读取本片资料' || result === '暂无类别与演员';
            load.textContent = result === '已取消' ? '读取本片类别与演员' : result;
        };
    }
    return { readActors, observeProfiles, createFooter, syncFooter, syncTags, priorityLabels };
}
