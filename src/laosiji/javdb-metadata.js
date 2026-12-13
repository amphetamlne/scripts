// The parent owns storage and feedback. Only its own detail dialog calls this hook.
let laosijiMountPopupPreferences;

function laosijiJavdbMetadata({ model, toggleCategoryPreference, readMore, actorInfoEnabled }) {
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

    function readActors(root) {
        const actorLabels = {};
        for (const link of root.querySelectorAll('a[href*="/actors/"]')) {
            if (link.closest('.laosiji-list-preferences')) continue;
            const href = model.absoluteUrl(link.getAttribute('href'));
            if (!href) continue;
            const url = new URL(href);
            const id = actorId(url.pathname.match(/^\/actors\/([^/]+)\/?$/)?.[1]);
            const name = model.clean(link.textContent);
            if (url.origin === location.origin && id && name && !Object.hasOwn(Object.prototype, id)) actorLabels[id] = name;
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

    function syncTags(host, labels, preferences, enabled) {
        const signature = JSON.stringify(labels);
        if (host.dataset.signature !== signature) {
            const items = labels.map(label => {
                const button = document.createElement('button');
                button.className = 'laosiji-list-tag';
                button.type = 'button';
                button.textContent = label;
                button.onclick = event => {
                    event.preventDefault();
                    event.stopPropagation();
                    toggleCategoryPreference(label);
                };
                return button;
            });
            if (!items.length) {
                const hint = document.createElement('span');
                hint.textContent = '标签未加载';
                items.push(hint);
            }
            host.replaceChildren(...items);
            host.dataset.signature = signature;
        }
        for (const button of host.querySelectorAll('button')) {
            const on = preferences.has(model.categoryKey(button.textContent));
            button.disabled = !enabled;
            button.setAttribute('aria-pressed', String(on));
            button.title = !enabled ? '请先启用个性化推荐' : on ? '已感兴趣，点击取消' : '对这个类别感兴趣';
            button.setAttribute('aria-label', button.textContent + ' · ' + button.title);
        }
    }

    function createFooter() {
        const footer = document.createElement('div');
        footer.className = 'laosiji-list-preferences';
        footer.setAttribute('data-no-dialog-open', '');
        const tags = document.createElement('span');
        tags.className = 'laosiji-list-tags';
        const details = document.createElement('details');
        details.className = 'laosiji-card-metadata';
        const summary = document.createElement('summary');
        const rest = document.createElement('span');
        rest.className = 'laosiji-list-tags';
        const cast = document.createElement('div');
        cast.className = 'laosiji-cast';
        const load = document.createElement('button');
        load.className = 'laosiji-load-metadata';
        load.type = 'button';
        details.append(summary, rest, cast, load);
        footer.append(tags, details);
        // Do not cancel default actions on summary or the native actor links.
        footer.addEventListener('click', event => event.stopPropagation());
        return footer;
    }

    function syncFooter(footer, work, state, preferences, enabled) {
        resetIfNeeded();
        const [tags, details] = footer.children;
        const [summary, rest, cast, load] = details.children;
        if (footer.dataset.work !== work.code) {
            details.open = false;
            footer.dataset.work = work.code;
            delete footer.dataset.labels;
        }
        const known = model.categoryNames(work.tags || []);
        // Keep buttons still while a user is interacting with the card.
        const signature = JSON.stringify(known);
        if (footer.dataset.labels !== signature) {
            footer.dataset.labels = signature;
            const preferred = label => preferences.has(model.categoryKey(label));
            footer._labels = [...known.filter(preferred), ...known.filter(label => !preferred(label))];
        }
        const labels = footer._labels;
        syncTags(tags, labels.slice(0, 3), preferences, enabled);
        rest.hidden = labels.length <= 3;
        if (!rest.hidden) syncTags(rest, labels.slice(3), preferences, enabled);
        else if (rest.dataset.signature) { rest.replaceChildren(); delete rest.dataset.signature; }

        const actors = actorsFor(work, state, enabled);
        const actorSignature = JSON.stringify([labels.length, actors]);
        if (cast.dataset.signature !== actorSignature) {
            const names = actors.slice(0, 2).map(actor => actor.name).join('、');
            summary.textContent = '类别与演员' + (labels.length > 3 ? ' +' + (labels.length - 3) : '')
                + (names ? ' · ' + names + (actors.length > 2 ? ' 等' : '') : '');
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
                return row;
            });
            cast.replaceChildren(...(rows.length ? rows : ['暂无演员资料']));
            cast.dataset.signature = actorSignature;
        }

        if (load._workCode !== work.code || load._epoch !== epoch || !enabled) {
            load._workCode = work.code;
            load._epoch = epoch;
            load._request = undefined;
            load.disabled = false;
            load.textContent = '读取本片类别与演员';
        }
        load.hidden = !enabled || !work.url || !!(actors.length && labels.length);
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
    return { readActors, observeProfiles, createFooter, syncFooter };
}
