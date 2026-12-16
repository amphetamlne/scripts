const laosijiRecommendations = (() => {
    const settingsKey = 'laosijiRecommendations.settings.v1';
    const recordsKey = 'laosijiRecommendations.recordsChanged.v1';
    const dataPrefix = 'laosijiRecommendations.data.v1.';
    const sessionId = crypto.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const day = 86400000;
    const javdb = /^(?:www\.)?javdb\d*\.com$/i.test(location.hostname);
    const config = () => GM_getValue(settingsKey, { enabled: false, epoch: 'initial' });
    const browseDefaults = {
        nativeEntry: true, autoBoards: false, initialView: 'preview', arrows: true, wheel: true, wheelTurn: true, preheat: true, adaptivePreheat: true, coverHoverWarm: true, coverClickWarm: true, previewWindow: 8, autoCategories: true, libraryTaste: true, continuous: true,
    };
    function browseOptions(state = config()) {
        const stored = state?.browse || {};
        const options = Object.fromEntries(Object.entries(browseDefaults).map(([key, fallback]) => {
            if (key === 'previewWindow') return [key, [4,6,8].includes(stored[key]) ? stored[key] : fallback];
            if (typeof fallback !== 'boolean') return [key, ['preview','card'].includes(stored[key]) ? stored[key] : fallback];
            // Respect an old explicit opt-out until each new option is set.
            const legacyDisabled = ['coverHoverWarm','coverClickWarm'].includes(key) && stored.preheat === false;
            return [key, typeof stored[key] === 'boolean' ? stored[key] : !legacyDisabled && fallback];
        }));
        return options;
    }
    const previewProfiles = Object.freeze({
        balanced:Object.freeze({initialView:'preview',autoCategories:true,coverHoverWarm:true,coverClickWarm:true,preheat:true,adaptivePreheat:true,previewWindow:8}),
        saveData:Object.freeze({initialView:'card',autoCategories:false,coverHoverWarm:false,coverClickWarm:false,preheat:false}),
        cockpit:Object.freeze({initialView:'preview',autoCategories:true,coverHoverWarm:false,coverClickWarm:false,preheat:true,adaptivePreheat:true,previewWindow:8}),
    });
    function previewProfile(options = browseOptions()) {
        return Object.keys(previewProfiles).find(name =>
            Object.entries(previewProfiles[name]).every(([key,value]) => options[key] === value)) || '';
    }
    function setBrowseOptions(patch) {
        const entries = Object.entries(patch || {});
        if (!entries.length || entries.some(([key,value]) => !Object.hasOwn(browseDefaults, key)
            || (key === 'previewWindow' ? ![4,6,8].includes(value)
                : typeof browseDefaults[key] === 'boolean' ? typeof value !== 'boolean' : !['preview','card'].includes(value)))) return false;
        const configNow = config();
        GM_setValue(settingsKey, { ...configNow, browse: { ...configNow.browse, ...browseOptions(), ...Object.fromEntries(entries) } });
        return true;
    }
    const setBrowseOption = (key,value) => setBrowseOptions({[key]:value});
    const workCode = value => String(value || '').trim().toUpperCase().replace(/[\s_-]+/g, '-')
        .replace(/^FC2-(\d+)$/, 'FC2-PPV-$1');
    const dataKey = (epoch, type, id) => `${dataPrefix}${epoch}.${type}.${id}`;
    const clean = value => String(value || '').replace(/\s+/g, ' ').trim().slice(0, 180);
    const names = items => [...new Set((Array.isArray(items) ? items : []).map(clean).filter(Boolean))].slice(0, 24);
    const absoluteUrl = (value, base = location.href) => {
        if (!value) return '';
        try {
            const url = new URL(value, base);
            return /^https?:$/.test(url.protocol) ? url.href : '';
        } catch { return ''; }
    };
    let sessionEpoch;
    let events = new Map();
    const cardNavigation = new WeakMap();
    const shownCover = new WeakMap();
    const coverReasons = {
        matched: '和封面相符', liked: '内容有吸引力', mismatch: '与封面不符',
        style: '画面或风格不合口味', insufficient: '预览不足，暂不好判断',
    };

    function categoryKey(value) {
        return clean(String(value ?? '').normalize('NFKC')).toLowerCase();
    }

    function categories(root) {
        return [...(root?.querySelectorAll('a[href*="/tags?"]') || [])].filter(anchor => {
            const href = absoluteUrl(anchor.getAttribute('href'));
            if (!href || !categoryKey(anchor.textContent)) return false;
            const url = new URL(href);
            return url.origin === location.origin && url.pathname.replace(/\/$/, '') === '/tags'
                && [...url.searchParams].some(([key, value]) => /^c\d+$/.test(key) && value);
        });
    }

    function categoryNames(values) {
        const byKey = new Map();
        for (const value of values) {
            const label = clean(value);
            const key = categoryKey(label);
            if (key && !byKey.has(key)) byKey.set(key, label);
        }
        return [...byKey.values()];
    }

    function tagPreferences(items) {
        const result = new Map();
        for (const item of items || []) {
            const key = categoryKey(item.code || (item.direction === 'less' ? item.category : ''));
            // 3.5.25 entries had no direction and always meant “more”.
            const direction = item.direction === undefined ? 'more' : item.direction;
            if (key && ['more', 'less'].includes(direction)) {
                result.set(key, { label: clean(item.label || item.code || item.category), direction });
            }
        }
        return result;
    }

    function record(code, update) {
        const { enabled, epoch } = config();
        if (!enabled || !code) return;
        if (sessionEpoch !== epoch) {
            sessionEpoch = epoch;
            events = new Map();
        }
        const entry = events.get(code) || { code };
        update(entry);
        entry.updatedAt = Date.now();
        events.set(code, entry);
        GM_setValue(dataKey(epoch, 'event', `${sessionId}.${code}`), entry);
    }

    function collectData(epoch) {
        const prefix = `${dataPrefix}${epoch}.`;
        const groups = { event: [], work: [], feedback: [], saved: [], attribution: [], review: [], cover: [], list: [], tag: [], watch: [], actorPreference: [] };
        for (const key of GM_listValues()) {
            if (!key.startsWith(prefix)) continue;
            const type = key.slice(prefix.length).split('.', 1)[0];
            if (!Object.hasOwn(groups, type)) continue;
            const value = GM_getValue(key, null);
            if (value?.code || (type === 'tag' && value?.direction === 'less' && value.category)) {
                groups[type].push({ key, ...value });
            }
        }
        const personalCodes = new Set([...activeSaved(groups), ...groups.watch, ...groups.review,
            ...groups.feedback].map(item => item.code));
        const cutoff = Date.now() - 45 * day;
        for (const [type, limit] of [['event', 1000], ['work', 700]]) {
            const sorted = groups[type].sort((a, b) => b.updatedAt - a.updatedAt);
            let counted = 0;
            groups[type] = sorted.filter(item => {
                if (type === 'work' && personalCodes.has(item.code)) return true;
                if (counted++ < limit && (type === 'work' || item.updatedAt >= cutoff)) return true;
                GM_deleteValue(item.key);
                return false;
            });
        }
        for (const item of [...groups.attribution, ...groups.cover]) {
            if (item.updatedAt < Date.now() - 1800000) GM_deleteValue(item.key);
        }
        return groups;
    }

    function mergeWork(previous, work) {
        return {
            ...previous, ...work,
            title: work.title || previous?.title || '',
            cover: work.cover || previous?.cover || '',
            actorNames: names([...(previous?.actorNames || []), ...(work.actorNames || [])]),
            actorIds: names([...(previous?.actorIds || []), ...(work.actorIds || [])]),
            actorLabels: { ...previous?.actorLabels, ...work.actorLabels },
            actorGenders: mergeActorGenders(previous?.actorGenders, work.actorGenders),
            lists: { ...previous?.lists, ...work.lists },
            charts: { ...previous?.charts, ...work.charts },
            tags: work.tagsAuthoritative ? categoryNames(work.tags || [])
                : previous?.tagsAuthoritative ? categoryNames(previous.tags || [])
                    : categoryNames([...(previous?.tags || []), ...(work.tags || [])]).slice(0, 24),
            tagsAuthoritative: Boolean(work.tagsAuthoritative || previous?.tagsAuthoritative),
            series: work.series || previous?.series || '',
            maker: work.maker || previous?.maker || '',
            genreUrl: work.genreUrl || previous?.genreUrl || '',
            detailFacts: work.detailFacts?.length ? work.detailFacts : previous?.detailFacts,
            rating: work.rating ?? previous?.rating ?? null,
            votes: work.votes ?? previous?.votes ?? 0,
            reviews: work.reviews ?? previous?.reviews ?? 0,
        };
    }

    function rememberWorks(works, epoch) {
        for (const work of works) {
            const key = dataKey(epoch, 'work', work.code);
            const previous = GM_getValue(key, null);
            const merged = mergeWork(previous, work);
            if (JSON.stringify(merged) !== JSON.stringify(previous)) {
                GM_setValue(key, { ...merged, updatedAt: Date.now() });
            }
        }
    }

    function features(work) {
        const groups = [
            ['actor', [...(work.actorNames || []), ...(work.actorIds || [])], 1],
            ['tag', categoryNames(work.tags || []), 0.7],
            ['series', [work.series], 0.9],
            ['maker', [work.maker], 0.45],
            ['prefix', [work.code.match(/^[A-Z]{2,12}(?=-[A-Z]*\d)/)?.[0]], 0.35],
        ];
        return groups.flatMap(([group, values, weight]) => names(values)
            .map(name => ({ group, name, weight, key: `${group}:${group === 'tag' ? categoryKey(name) : name.toLowerCase()}` })));
    }

    function activeSaved(data) {
        const saved = new Map((data.feedback || []).filter(item => item.action === 'save')
            .map(item => [item.code, { ...item, saved: true }]));
        for (const item of data.saved || []) saved.set(item.code, item);
        return [...saved.values()].filter(item => item.saved);
    }

    function watchedMarks(data) {
        const marks = new Map((data.feedback || []).filter(item => item.action === 'watched').map(item => [item.code, item]));
        for (const item of data.watch || []) {
            if (!marks.has(item.code) || (item.updatedAt || 0) >= (marks.get(item.code).updatedAt || 0)) marks.set(item.code, item);
        }
        return marks;
    }

    function pendingSaved(data) {
        const completed = watchedMarks(data);
        return activeSaved(data).filter(item => !completed.has(item.code)
            || (item.updatedAt || 0) > (completed.get(item.code).updatedAt || 0));
    }

    function localRecords(kind, data) {
        if (kind === 'watched') return [...watchedMarks(data).values()];
        if (kind === 'rated') return (data.review || []).filter(item => item.stars >= 1 && item.stars <= 5);
        return pendingSaved(data);
    }

    function publishRecordChange() {
        try { GM_setValue(recordsKey, {epoch:config().epoch, id:crypto.randomUUID?.() || sessionId + Math.random()}); }
        catch { /* Focus-based refresh remains available if sending the signal fails. */ }
    }

    function clearExplicitPreferences(epoch) {
        const selected = [];
        const cleared = [];
        try {
            const prefix = dataPrefix + epoch + '.';
            for (const key of GM_listValues()) {
                if (!key.startsWith(prefix)) continue;
                const [type] = key.slice(prefix.length).split('.', 1);
                if (!['tag','actorPreference','list','feedback'].includes(type)) continue;
                const value = GM_getValue(key, null);
                if (!value || type === 'list' && !value.manual
                    || type === 'feedback' && !['more','dismiss'].includes(value.action)) continue;
                selected.push([key,value]);
            }
            for (const [key,value] of selected) {
                if (config().epoch !== epoch) throw new Error('changed settings');
                if (JSON.stringify(GM_getValue(key, null)) !== JSON.stringify(value)) continue;
                GM_deleteValue(key);
                cleared.push([key,value]);
            }
            return {count:cleared.length};
        } catch {
            let partial = false;
            for (const [key,value] of cleared) {
                try { if (!GM_getValue(key, null)) GM_setValue(key,value); }
                catch { partial = true; }
            }
            return {failed:true,partial};
        }
    }

    function actorName(value) {
        const name = clean(value);
        // A label must identify one person, not a profile summary or a cast list.
        if (!name || /[,，、|｜;；\n\r]|\d[\d,.]*\s*(?:部|作品|影片|videos?|movies?)|(?:男[優优]|女[優优]|演[員员])\s*[:：]?$|^(?:male|female|actor|actress)$/i.test(String(value))) return '';
        return name;
    }

    function actorGender(node) {
        const mark = element => {
            if (!element) return 0;
            const female = element.matches?.('.actor-female,.female,[data-gender="female"],[data-sex="female"]');
            const male = element.matches?.('.actor-male,.male,[data-gender="male"],[data-sex="male"]');
            return Number(!!female) | (Number(!!male) << 1);
        };
        const sibling = node?.nextElementSibling;
        return mark(node) | mark(node?.querySelector?.('.symbol.female,.symbol.male')) |
            (sibling?.matches?.('.symbol') ? mark(sibling) : 0);
    }

    function actorMetadata(node) {
        if (!node) return {name:'',gender:0};
        const named = node.querySelector('.actor-section-name,.actor-name,[data-actor-name]');
        const name = actorName(named?.getAttribute('data-actor-name') || named?.textContent ||
            node.getAttribute('data-actor-name') || node.textContent || node.querySelector('img')?.alt);
        return {name,gender:actorGender(node) | actorGender(named)};
    }

    function mergeActorGenders(...sources) {
        const merged = new Map();
        for (const source of sources) {
            for (const [id, value] of Object.entries(source || {})) {
                if (value === 1 || value === 2 || value === 3) merged.set(id, (merged.get(id) || 0) | value);
            }
        }
        return Object.fromEntries(merged);
    }

    function actorPreferences(items) {
        return new Map((items || []).filter(item => /^[a-z0-9_-]{1,40}$/i.test(item.code) && item.direction === 'less'
            && actorName(item.label)).map(item => [item.code, item.label]));
    }

    function actorDiscovery(works, data, {anchor = '', blockedActors = {}, metadata = new Map(), scope = 'female'} = {}) {
        const profiles = new Map();
        const signals = new Set([
            ...pendingSaved(data).map(item => item.code),
            ...(data.feedback || []).filter(item => item.action === 'more').map(item => item.code),
            ...(data.review || []).filter(item => item.stars >= 4).map(item => item.code),
        ]);
        const preferences = tagPreferences(data.tag);
        const lessActors = actorPreferences(data.actorPreference);
        for (const work of works.values()) {
            const actors = new Set(work.actorIds || []);
            const tags = work.tagsAuthoritative ? new Map(categoryNames(work.tags || []).map(label => [categoryKey(label), label])) : new Map();
            for (const id of actors) {
                if (!/^[a-z0-9_-]{1,40}$/i.test(id) || blockedActors[id]) continue;
                const known = profiles.get(id) || {id,name:'',gender:0,works:new Map()};
                const name = actorName(work.actorLabels?.[id]);
                known.gender |= Number(work.actorGenders?.[id]) & 3;
                if (name) known.name = name;
                known.works.set(work.code,tags);
                profiles.set(id,known);
            }
        }
        for (const [id, info] of metadata) {
            if (!/^[a-z0-9_-]{1,40}$/i.test(id) || blockedActors[id]) continue;
            const known = profiles.get(id) || {id,name:'',gender:0,works:new Map()};
            known.name = actorName(info.name) || known.name;
            known.gender |= Number(info.gender) & 3;
            profiles.set(id,known);
        }
        const allowed = item => item?.name && (scope === 'all' || item.gender === 1);
        const anchors = [...profiles.values()].filter(allowed)
            .map(({id,name,works}) => ({id,name,count:works.size}))
            .sort((a,b) => b.count-a.count || a.name.localeCompare(b.name) || a.id.localeCompare(b.id));
        const selected = profiles.get(anchor);
        const compare = (a,b) => b.score-a.score || b.count-a.count || a.name.localeCompare(b.name) || a.id.localeCompare(b.id);
        const summarize = workTags => {
            const map = new Map();
            let count = 0;
            for (const tags of workTags) {
                if (!tags.size) continue;
                count++;
                for (const [key,label] of tags) {
                    const old = map.get(key);
                    map.set(key,{label,count:(old?.count || 0)+1});
                }
            }
            return {map,count};
        };
        const similar = [], picks = [];
        for (const actor of profiles.values()) {
            if (!allowed(actor) || actor.id === anchor) continue;
            const count = actor.works.size;
            if (anchor) {
                if (!allowed(selected)) continue;
                const left = summarize([...selected.works].filter(([code])=>!actor.works.has(code)).map(([,tags])=>tags));
                const right = summarize([...actor.works].filter(([code])=>!selected.works.has(code)).map(([,tags])=>tags));
                if (left.count < 2 || right.count < 2) continue;
                const evidence = [...right.map].filter(([key]) => left.map.has(key) && preferences.get(key)?.direction !== 'less')
                    .map(([key,value])=>({label:value.label,weight:Math.min(value.count/right.count,left.map.get(key).count/left.count)}))
                    .sort((a,b)=>b.weight-a.weight || a.label.localeCompare(b.label));
                if (!evidence.length) continue;
                similar.push({id:actor.id,name:actor.name,count,sample:right.count,anchorSample:left.count,
                    tags:evidence.slice(0,3).map(x=>x.label),score:evidence.slice(0,3).reduce((sum,x)=>sum+x.weight,0) - (lessActors.has(actor.id) ? 3 : 0)});
            } else {
                let liked = 0, avoided = 0;
                const matched = new Set();
                for (const [code,tags] of actor.works) {
                    if (signals.has(code)) liked++;
                    let negative = false;
                    for (const [key,label] of tags) {
                        const direction = preferences.get(key)?.direction;
                        if (direction === 'more') matched.add(label);
                        if (direction === 'less') negative = true;
                    }
                    if (negative) avoided++;
                }
                const score = liked * 3 + matched.size * 2 - avoided * 2 - (lessActors.has(actor.id) ? 4 : 0);
                if (score > 0) picks.push({id:actor.id,name:actor.name,count,liked,tags:[...matched].slice(0,3),score});
            }
        }
        return {anchors,picks:picks.sort(compare).slice(0,8),similar:similar.sort(compare).slice(0,5)};
    }

    function rank(works, library, favorites, data, isBlocked, random = Math.random) {
        const now = Date.now();
        const feedback = new Map(data.feedback.map(item => [item.code, item]));
        const saved = activeSaved(data);
        const savedCodes = new Set(saved.map(item => item.code));
        const marks = watchedMarks(data);
        const affinity = new Map();
        const evidence = new Map();
        const exposure = new Map();
        const strong = new Set();
        const reviewed = new Map((data.review || []).map(item => [item.code, item]));
        const observed = new Map();
        const sessions = new Map();
        const learn = (work, score, signal) => {
            if (!work || !score) return;
            for (const feature of features(work)) {
                affinity.set(feature.key, (affinity.get(feature.key) || 0) + score * feature.weight);
                if (!signal) continue;
                const sources = evidence.get(feature.key) || new Map();
                if (!sources.has(signal)) sources.set(signal, new Set());
                sources.get(signal).add(work.code);
                evidence.set(feature.key, sources);
            }
        };
        for (const event of data.event) {
            const summary = observed.get(event.code) || { exposed: 0, clicks: 0, completed: false };
            if (event.exposure) summary.exposed++;
            if (event.click) summary.clicks++;
            if (event.coverage >= 0.8 && event.watch >= 60) summary.completed = true;
            if (event.watch >= 60 && event.updatedAt > now - 21 * day) strong.add(event.code);
            if (event.exposure) {
                for (const feature of features(works.get(event.code) || { code: event.code })) {
                    exposure.set(feature.key, (exposure.get(feature.key) || 0) + 1);
                }
            }
            observed.set(event.code, summary);
            const age = Math.max(0, now - event.updatedAt);
            const watch = Math.min(3, (event.watch || 0) / 180) + Math.min(1.5, (event.coverage || 0) * 2);
            const preview = Math.min(0.45, (event.preview || 0) / 100);
            const detail = Math.min(0.6, Math.max(0, (event.detail || 0) - 5) / 50);
            const review = reviewed.get(event.code);
            const cover = review?.reason === 'mismatch' || review?.stars <= 2
                ? 0 : event.coverOpened ? 0.7 : Math.min(0.16, (event.coverDwell || 0) / 25);
            const signal = ((event.click ? 0.15 : 0) + detail + watch + preview + cover) * 0.5 ** (age / (14 * day));
            const key = `${event.code}.${Math.floor(event.updatedAt / 1800000)}`;
            const previous = sessions.get(key);
            if (!previous || signal > previous.signal) sessions.set(key, { code: event.code, signal, watched: event.watch >= 60 });
        }
        for (const { code, signal, watched } of sessions.values()) learn(works.get(code), signal, watched ? '有效观看' : '');
        if (data.libraryTaste !== false) for (const [code, flags] of library) {
            if (!flags.blocked) {
                if (flags.favorite) learn(works.get(code), 4, '收藏');
                if (flags.watched) learn(works.get(code), 1.5, '标记已看');
            }
        }
        if (data.libraryTaste !== false) for (const name of favorites) affinity.set(name, (affinity.get(name) || 0) + 4);
        if (data.current) learn(data.current, 5, '当前页面');
        for (const item of feedback.values()) {
            if (!['save', 'watched'].includes(item.action) && !isBlocked(works.get(item.code))) {
                if (item.action && item.updatedAt > now - 21 * day) strong.add(item.code);
                learn(works.get(item.code), { more: 5 }[item.action], { more: '请求多推荐类似' }[item.action]);
            }
        }
        for (const item of marks.values()) {
            if (isBlocked(works.get(item.code))) continue;
            if (item.updatedAt > now - 21 * day) strong.add(item.code);
            learn(works.get(item.code), 1.5, '标记已看');
        }
        for (const item of saved) {
            if (!isBlocked(works.get(item.code))) {
                if (item.updatedAt > now - 21 * day) strong.add(item.code);
                learn(works.get(item.code), 5, '加入待看');
            }
        }
        for (const review of data.review || []) {
            if (isBlocked(works.get(review.code)) || review.reason === 'insufficient') continue;
            if (review.updatedAt > now - 21 * day) strong.add(review.code);
            const age = Math.max(0, now - review.updatedAt);
            const taste = review.reason === 'mismatch' ? Math.max(0, review.stars - 3) : (review.stars - 3) * 1.35;
            learn(works.get(review.code), taste * 0.5 ** (age / (30 * day)), taste > 0 ? '预览后给过高分' : '');
        }
        const preferredLists = new Map((data.list || []).filter(item => item.preferred).map(item => [item.code, item]));
        const listTopics = new Map();
        for (const work of works.values()) {
            if (isBlocked(work)) continue;
            for (const id of Object.keys(work.lists || {})) {
                if (!preferredLists.has(id)) continue;
                const topics = listTopics.get(id) || new Map();
                for (const tag of new Set(features(work).filter(item => item.group === 'tag').map(item => item.key))) {
                    topics.set(tag, (topics.get(tag) || 0) + 1);
                }
                listTopics.set(id, topics);
            }
        }
        const listSignals = new Map();
        for (const [id, topics] of listTopics) {
            for (const [key, count] of topics) {
                if (count >= 2 && count > (listSignals.get(key)?.count || 0)) listSignals.set(key, { list: preferredLists.get(id), count });
            }
        }
        const preferences = tagPreferences(data.tag);
        const lessActors = actorPreferences(data.actorPreference);
        const ranked = [];
        for (const work of works.values()) {
            const flags = library.get(work.code);
            const activity = observed.get(work.code);
            if (!work.url || isBlocked(work) || flags?.blocked || flags?.watched || activity?.completed
                || savedCodes.has(work.code) || marks.has(work.code) || ['more', 'dismiss', 'watched'].includes(feedback.get(work.code)?.action) || data.excluded?.has(work.code)) continue;
            const related = features(work).map(feature => ({
                ...feature, value: Math.tanh((affinity.get(feature.key) || 0) / 5) * feature.weight,
            })).sort((first, second) => second.value - first.value);
            const interest = related.map(feature => feature.value)
                .reduce((total, value, index) => total + value / (index + 1), 0);
            const votes = Math.max(0, work.votes || 0);
            const reviews = Math.max(0, work.reviews || 0);
            const rating = work.rating ?? 3.5;
            const quality = (rating * votes + 3.5 * 40) / (votes + 40);
            const consensus = Math.min(1, Math.log1p(votes) / Math.log1p(1000));
            const repeats = Math.min(1.2, Math.max(0, (activity?.exposed || 0) - (activity?.clicks || 0) - 1) * 0.18);
            const discussion = Math.min(1, Math.log1p(reviews) / Math.log1p(100)) * 0.25;
            const qualityScore = (quality - 3.5) * 1.35 + Math.max(0, quality - 3.5) * (consensus * 0.65 + discussion);
            const member = Object.keys(work.lists || {}).map(id => preferredLists.get(id)).find(Boolean);
            const tagMatch = related.filter(item => listSignals.has(item.key))
                .sort((a, b) => listSignals.get(b.key).count - listSignals.get(a.key).count)[0];
            const listBoost = member ? 1.65 : tagMatch ? Math.min(0.9, listSignals.get(tagMatch.key).count * 0.2) : 0;
            const charts = Object.entries(work.charts || {}).filter(([, entry]) => entry.at > now - 2 * day);
            const chartBoost = charts.length ? Math.min(0.6, charts.length * 0.18 + 0.18 / Math.sqrt(charts[0][1].position)) : 0;
            const tags = categoryNames(work.tags || []);
            const matchedPreferences = tags.filter(label => preferences.get(categoryKey(label))?.direction === 'more');
            const lessTags = tags.filter(label => preferences.get(categoryKey(label))?.direction === 'less');
            const preferenceBoost = Math.min(2.4, matchedPreferences.length * 1.2);
            const mutedActors = [...new Set(work.actorIds || [])].filter(id => lessActors.has(id))
                .map(id => lessActors.get(id));
            const preferencePenalty = Math.min(4.8, lessTags.length * 2.4) + Math.min(4, mutedActors.length * 2);
            const score = interest * 2.2 + qualityScore + listBoost + chartBoost + preferenceBoost - preferencePenalty - repeats;
            const top = related[0];
            const labels = { actor: '常看的演员', tag: '你常看的标签', series: '你关注的系列', maker: '你常看的片商', prefix: '与近期兴趣相关' };
            const reason = top?.value >= 0.22 ? labels[top.group] : votes >= 40 && quality >= 3.85 ? '评分高，评价人数多' : '发现新作品';
            const reasons = [];
            if (lessTags.length) reasons.push(`含已少推的类别 · ${lessTags.slice(0, 3).join('、')}`);
            if (mutedActors.length) reasons.push(`含已少推的演员 · ${mutedActors.slice(0, 3).join('、')}`);
            if (matchedPreferences.length) reasons.push(`你偏好的类别 · ${matchedPreferences.slice(0, 3).join('、')}`);
            if (member) reasons.push(`来自你偏好的片单「${member.title}」`);
            else if (tagMatch) {
                const { list, count } = listSignals.get(tagMatch.key);
                reasons.push(`偏好片单「${list.title}」有 ${count} 部作品使用相同标签「${tagMatch.name}」`);
            } else if (data.current?.list && Object.hasOwn(work.lists || {}, data.current.list.id)) {
                reasons.push(`来自当前片单「${data.current.list.title}」`);
            }
            const context = related.find(item => ['actor', 'tag', 'series'].includes(item.group) && evidence.get(item.key)?.has('当前页面'));
            for (const item of [...new Set([context, ...related.slice(0, 3)])]) {
                if (!item || item.value < 0.15) continue;
                const name = item.group === 'actor' && work.actorIds?.includes(item.name) ? '' : item.name;
                if (!name) continue;
                for (const [signal, codes] of evidence.get(item.key) || []) {
                    const explanation = signal === '当前页面' ? `与当前页相关 · ${name}` : `${signal}过 ${codes.size} 部相关作品 · ${name}`;
                    if (!reasons.includes(explanation)) reasons.push(explanation);
                }
                if (favorites.includes(item.key) && !reasons.includes(`你收藏的演员 · ${name}`)) reasons.push(`你收藏的演员 · ${name}`);
            }
            if (work.rating != null && votes > 0) reasons.push(`站点评分 ${rating.toFixed(2)} 分 · ${votes} 人评价${reviews ? ` · ${reviews} 条评论` : ''}`);
            if (charts.length) reasons.push(charts.slice(0, 3).map(([label, entry]) => `${label}第 ${entry.position} 名`).join(' · '));
            const topics = related.filter(item => ['actor', 'tag', 'series'].includes(item.group)).map(item => item.key);
            const uncertainty = topics.length ? Math.max(...topics.map(key => 1 / Math.sqrt(1 + (exposure.get(key) || 0)))) : 0.4;
            ranked.push({ ...work, score, exploreScore: qualityScore + uncertainty * 1.25 + interest * 0.35 + listBoost * 0.25 + preferenceBoost - preferencePenalty - repeats,
                lessTags, mutedActors,
                reason: reasons[0] || reason, reasons, unseen: !activity?.exposed, topics,
                actors: related.filter(item => item.group === 'actor').map(item => item.key) });
        }
        ranked.sort((a, b) => b.score - a.score || b.votes - a.votes || a.code.localeCompare(b.code));
        const result = [];
        const actors = new Map();
        const usedTopics = new Set();
        const limit = data.limit || 10;
        const explorationRate = strong.size < 8 ? 0.4 : strong.size < 24 ? 0.3 : 0.2;
        const exploreEvery = Math.max(1, Math.round(1 / explorationRate));
        const exploreSlots = new Set(Array.from({ length: Math.round(limit * explorationRate) }, (_, slot) =>
            Math.min(limit - 1, 1 + Math.floor(slot / explorationRate))));
        const actorDiversity = work => work.actors.every(actor => (actors.get(actor) || 0) < 2);
        const take = (work, exploration = false) => {
            result.push(exploration ? { ...work, reason: '探索新方向', reasons: ['这张卡用于试探尚未充分展示的内容。', ...work.reasons], exploration } : work);
            for (const actor of work.actors) actors.set(actor, (actors.get(actor) || 0) + 1);
            for (const topic of work.topics) usedTopics.add(topic);
            ranked.splice(ranked.indexOf(work), 1);
        };
        while (result.length < limit && ranked.length) {
            const clean = ranked.filter(work => !work.lessTags.length && !work.mutedActors.length);
            // A specific category decision takes priority over actor diversity or exploration.
            const poolByTaste = clean.length ? clean : ranked;
            const varied = poolByTaste.filter(actorDiversity);
            if (exploreSlots.has(result.length)) {
                const distinct = work => work.topics.some(topic => !usedTopics.has(topic));
                const eligible = varied.length ? varied : poolByTaste;
                const unseen = eligible.filter(work => work.unseen);
                const unrestricted = unseen.filter(work => !work.lessTags.length && !work.mutedActors.length);
                const explorationPool = unrestricted.length ? unrestricted : unseen;
                const pool = explorationPool.filter(distinct);
                const options = (pool.length ? pool : explorationPool)
                    .sort((a, b) => b.exploreScore - a.exploreScore).slice(0, exploreEvery);
                if (options.length) {
                    take(options[Math.floor(random() * options.length)], true);
                    continue;
                }
            }
            take(varied[0] || poolByTaste[0]);
        }
        return result;
    }

    function monitorPlayback(readCode, { preview = false } = {}) {
        let state;
        let previous;
        let timer;
        const commit = () => {
            if (!state?.dirty || state.epoch !== config().epoch) return;
            const covered = state.ranges.reduce((total, [start, end]) => total + end - start, 0);
            record(state.code, entry => {
                if (preview) {
                    entry.preview = (entry.preview || 0) + state.dirty;
                    return;
                }
                entry.watch = (entry.watch || 0) + state.dirty;
                entry.coverage = Math.max(entry.coverage || 0, Math.min(1, covered / state.duration));
                if (state.attribution) entry.recommended = true;
            });
            state.dirty = 0;
        };
        let observedVideo;
        let inViewport = false;
        const intersection = new IntersectionObserver(([entry]) => { inViewport = entry.isIntersecting; }, { threshold: 0.1 });
        function sample() {
            const { enabled, epoch } = config();
            const player = enabled && Array.from(document.querySelectorAll('video'))
                .filter(item => {
                    const rect = item.getBoundingClientRect();
                    const trailer = item.closest('.trailer-overlay, .trailer-player, [data-trailer-player]');
                    return rect.width >= 160 && rect.height >= 90 && item.readyState >= 2
                        && Boolean(trailer) === preview && readCode(item);
                }).sort((first, second) => Number(first.paused) - Number(second.paused)
                    || second.clientWidth * second.clientHeight - first.clientWidth * first.clientHeight)[0];
            const code = player ? workCode(readCode(player)) : '';
            if (observedVideo !== player) {
                intersection.disconnect();
                observedVideo = player;
                inViewport = false;
                if (player) intersection.observe(player);
            }
            if (state && (state.code !== code || state.player !== player || state.epoch !== epoch || state.src !== player?.currentSrc)) {
                commit();
                state = previous = undefined;
            }
            if (!player || (!inViewport && document.pictureInPictureElement !== player)
                || (document.hidden && document.pictureInPictureElement !== player)
                || player.paused || player.seeking || player.ended || !(player.duration > 0 && Number.isFinite(player.duration))) {
                previous = undefined;
                return;
            }
            if (!state) {
                const attribution = GM_getValue(dataKey(epoch, 'attribution', code), null);
                state = { code, player, epoch, src: player.currentSrc, duration: player.duration, dirty: 0, ranges: [],
                    attribution: attribution?.updatedAt > Date.now() - 1800000 };
            }
            const current = { time: performance.now(), position: player.currentTime };
            if (previous) {
                const elapsed = (current.time - previous.time) / 1000;
                const advanced = current.position - previous.position;
                if (elapsed <= 3 && advanced > 0 && advanced <= elapsed * player.playbackRate + 0.25) {
                    state.dirty += Math.min(elapsed, advanced / player.playbackRate);
                    const ranges = state.ranges.concat([[previous.position, current.position]]).sort((a, b) => a[0] - b[0]);
                    state.ranges = [];
                    for (const range of ranges) {
                        const last = state.ranges.at(-1);
                        if (last && range[0] <= last[1] + 0.01) last[1] = Math.max(last[1], range[1]);
                        else state.ranges.push(range);
                    }
                    if (state.dirty >= 10) commit();
                }
            }
            previous = current;
        }
        function update() {
            clearInterval(timer);
            if (config().enabled) timer = setInterval(sample, 1000);
            else {
                state = previous = undefined;
                intersection.disconnect();
                observedVideo = undefined;
            }
        }
        document.addEventListener('visibilitychange', () => { previous = undefined; commit(); });
        for (const event of ['pause', 'seeking', 'waiting', 'ratechange', 'ended']) {
            document.addEventListener(event, event => {
                if (event.target !== state?.player) return;
                previous = undefined;
                commit();
            }, true);
        }
        window.addEventListener('pagehide', commit);
        GM_addValueChangeListener(settingsKey, update);
        update();
    }

    function trackPopup(frame, code) {
        if (!code || !config().enabled) return () => {};
        const epoch = config().epoch;
        let last = performance.now();
        let active = last;
        let pending = 0;
        const page = frame.contentDocument;
        const touch = () => { active = performance.now(); };
        const flush = () => {
            if (pending && config().epoch === epoch) record(code, entry => { entry.detail = (entry.detail || 0) + pending; });
            pending = 0;
        };
        const activityEvents = ['pointerdown', 'keydown', 'scroll'];
        for (const event of activityEvents) page?.addEventListener(event, touch, true);
        const timer = setInterval(() => {
            const now = performance.now();
            const elapsed = (now - last) / 1000;
            last = now;
            if (frame.isConnected && !document.hidden && document.hasFocus() && config().enabled
                && config().epoch === epoch && now - active < 45000 && elapsed <= 2) pending += elapsed;
            if (pending >= 5) flush();
        }, 1000);
        return () => {
            clearInterval(timer);
            for (const event of activityEvents) page?.removeEventListener(event, touch, true);
            flush();
        };
    }

    function markCoverShown(anchor, code) {
        if (!anchor || !code || !config().enabled) return;
        shownCover.set(anchor, { code, at: performance.now() });
    }

    function finishCover(anchor, opening = false) {
        const sample = anchor && shownCover.get(anchor);
        if (!sample) return;
        const seconds = (performance.now() - sample.at) / 1000;
        if (!opening && !sample.endedAt) sample.endedAt = performance.now();
        if (opening && sample.endedAt && performance.now() - sample.endedAt > 1100) return;
        if (opening) shownCover.delete(anchor);
        const { enabled, epoch } = config();
        if (!enabled) return;
        if ((seconds >= 1 && !sample.recorded) || opening) record(sample.code, event => {
            if (!sample.recorded) event.coverDwell = Math.max(event.coverDwell || 0, Math.min(5, seconds));
            if (opening) event.coverOpened = true;
        });
        sample.recorded = true;
        if (opening) GM_setValue(dataKey(epoch, 'cover', sample.code), { code: sample.code, updatedAt: Date.now() });
    }

    function hasCoverOpening(code) {
        const { enabled, epoch } = config();
        return enabled && GM_getValue(dataKey(epoch, 'cover', code), null)?.updatedAt > Date.now() - 30 * 60000;
    }

    function renderCoverRating(code, { compact = false, owner = document } = {}) {
        const state = config();
        const key = dataKey(state.epoch, 'review', code);
        const panel = owner.createElement('section');
        panel.className = 'laosiji-cover-rating';
        panel.dataset.ratingCode = code;
        panel.dataset.ratingEpoch = state.epoch;
        panel.setAttribute('aria-label', '本机预览评分');
        const label = owner.createElement('span');
        const fields = owner.createElement('div');
        const status = owner.createElement('span');
        status.setAttribute('role', 'status');
        const reason = owner.createElement('select');
        reason.setAttribute('aria-label', '反馈原因');
        for (const [value, text] of [['','选择原因（可选）'], ...Object.entries(coverReasons)]) {
            const option = owner.createElement('option');
            option.value = value;
            option.textContent = text;
            reason.append(option);
        }
        let saved;
        const stars = Array.from({ length: 5 }, (_, index) => {
            const button = owner.createElement('button');
            button.type = 'button';
            button.className = 'button is-small';
            button.setAttribute('aria-label', `预览 ${index + 1} 星`);
            button.onclick = () => save(index + 1);
            fields.append(button);
            return button;
        });
        const clear = owner.createElement('button');
        clear.type = 'button';
        clear.className = 'button is-small';
        clear.classList.add('laosiji-rating-clear');
        clear.textContent = '清除评分';
        function update() {
            saved = GM_getValue(key, null);
            stars.forEach((star, index) => {
                star.textContent = index < (saved?.stars || 0) ? '★' : '☆';
                star.setAttribute('aria-pressed', String(index + 1 === saved?.stars));
            });
            reason.value = saved?.reason || '';
            clear.hidden = !saved;
            label.textContent = saved ? `我的评分 · ${saved.stars} 星` : '我的评分';
        }
        function commit(value) {
            const current = config();
            if (!current.enabled || current.epoch !== state.epoch) return;
            try {
                if (value) GM_setValue(key, value);
                else GM_deleteValue(key);
                delete status.dataset.error;
                status.textContent = value ? '已保存' : '已清除';
                update();
                publishRecordChange();
                if (window.dispatchEvent && typeof CustomEvent === 'function') {
                    window.dispatchEvent(new CustomEvent('laosiji-preview-rating-change', {detail:code}));
                }
            } catch {
                status.dataset.error = '';
                status.textContent = '评分未保存，可重试';
            }
        }
        function save(value) {
            commit({ code, stars: value, reason: compact ? GM_getValue(key, null)?.reason || '' : reason.value, updatedAt: Date.now() });
        }
        reason.onchange = () => { if (saved) save(saved.stars); };
        clear.onclick = () => commit(null);
        fields.append(...(compact ? [] : [reason]), clear);
        panel.append(label, fields, status);
        panel.syncRating = update;
        update();
        return panel;
    }

    return { javdb, config, browseOptions, setBrowseOption, setBrowseOptions, previewProfile, previewProfiles, settingsKey, dataPrefix, dataKey, absoluteUrl, clean, names, workCode,
        record, collectData, mergeWork, rememberWorks, features, rank, actorDiscovery, actorMetadata, actorName, actorPreferences, mergeActorGenders, recordsKey, publishRecordChange, clearExplicitPreferences, localRecords, activeSaved, pendingSaved, watchedMarks, monitorPlayback, trackPopup, sessionId, cardNavigation,
        categoryKey, categoryNames, categories, tagPreferences,
        markCoverShown, finishCover, hasCoverOpening, renderCoverRating };
})();
