const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'laosiji-new.js'), 'utf8');
const start = source.indexOf('const laosijiRecommendations = (() => {');
const cockpit = source.indexOf('function laosijiRecommendationCockpit(', start);
const contextStart = source.indexOf('function laosijiJavdbContext(', cockpit);
const shelf = source.indexOf('function laosijiJavdbRecommendations(', cockpit);
const end = source.indexOf('const laosijiSubtitleOverlay =', shelf);
assert.ok(start >= 0 && start < cockpit && cockpit < contextStart && contextStart < shelf && shelf < end);
const app = new vm.Script(source.slice(start, end)
    + '\nlaosijiJavdbRecommendations(deps); laosijiRecommendations;', { filename: 'laosiji-new.js (recommendations)' });

class Element {
    constructor(tag) {
        this.tag = tag;
        this.nodeType = 1;
        this.children = [];
        this.dataset = {};
        this.style = { setProperty() {} };
        this.attributes = new Map();
        this.controls = new Map();
        this.handlers = new Map();
        this.className = '';
        this.classList = {
            contains: name => this.className.split(' ').includes(name),
            add: name => { this.className += ' ' + name; },
            toggle: (name, on) => {
                this.className = this.className.split(' ').filter(part => part && part !== name).concat(on ? [name] : []).join(' ');
            },
        };
    }
    append(...items) {
        for (const item of items) if (item instanceof Element) item.parentElement = this;
        this.children.push(...items);
    }
    replaceChildren(...items) { this.children = []; this.append(...items); }
    remove() { if (this.parentElement) this.parentElement.children = this.parentElement.children.filter(child => child !== this); }
    get firstElementChild() { return this.children[0]; }
    get lastElementChild() { return this.children.at(-1); }
    getAttribute(name) { return this.attributes.get(name) ?? null; }
    contains(node) { return node === this || this.children.some(item => item instanceof Element && item.contains(node)); }
    matches(selector) {
        return selector.split(',').map(part => part.trim()).some(part => {
            if (part.startsWith('.')) return this.classList.contains(part.slice(1));
            if (part === 'a[href*="/tags?"]') return this.tag === 'a' && this.getAttribute('href')?.includes('/tags?');
            return this.tag === part;
        });
    }
    closest(selector) { return this.matches(selector) ? this : this.parentElement?.closest(selector); }
    querySelectorAll(selector) {
        if (selector === ':scope > .item') return this.children.filter(item => item instanceof Element && item.matches('.item'));
        return this.children.filter(item => item instanceof Element).flatMap(item =>
            [...(item.matches(selector) ? [item] : []), ...item.querySelectorAll(selector)]);
    }
    getClientRects() { return [1]; }
    focus() { this.focused = true; }
    setAttribute(name, value) { this.attributes.set(name, value); }
    removeAttribute(name) { this.attributes.delete(name); if (name === 'src') delete this.src; }
    addEventListener(type, listener) { this.handlers.set(type, listener); }
    click() { if (!this.disabled) this.onclick?.({ target: this, preventDefault() {}, stopPropagation() {} }); }
    querySelector(selector) {
        const key = selector.match(/^\[data-(?:rec|cockpit)="([^"]+)"\]$/)?.[1];
        return key ? this.controls.get(key) || null : this.querySelectorAll(selector)[0] || null;
    }
    set innerHTML(html) {
        for (const [, key] of html.matchAll(/data-(?:rec|cockpit)="([^"]+)"/g)) this.controls.set(key, new Element('control'));
    }
}

function rankingPage(codes = ['FC2-PPV-12345', 'OTHER-42'], options = {}) {
    const settings = 'laosijiRecommendations.settings.v1';
    const prefix = 'laosijiRecommendations.data.v1.test.';
    const values = new Map([[settings, { enabled: options.enabled ?? true, epoch: 'test', browse:{continuous: options.continuous ?? false} }], ...(options.seed || [])]);
    const writes = [];
    let requests = 0;
    for (const code of options.cache ?? [...codes, 'OFFPAGE-42']) {
        values.set(prefix + 'work.' + code, { code, tags: code === '12345' ? [] : ['sample'], cover: options.cover || '', updatedAt: Date.now() });
    }
    const location = new URL(options.detail ? '/v/synthetic' : (options.route || '/rankings?tag=fc2'), 'https://javdb.com');
    let root;
    let observe;
    let refresh;
    let filters;
    const mount = element => {
        element.isConnected = true;
        if (element.getAttribute('data-laosiji-result-filters') !== null) {
            filters = element;
            element.nextElementSibling = list;
        } else root = element;
    };
    const list = new Element('div');
    list.className = 'movie-list';
    list.before = mount;
    function tag(label, query) {
        const link = new Element('a');
        link.textContent = label;
        link.setAttribute('href', '/tags?' + query);
        return link;
    }
    function addCard(code, labels = []) {
        const card = new Element('article');
        card.className = 'item';
        card.code = code;
        const link = new Element('a');
        link.setAttribute('href', '/v/sample' + list.children.length);
        link.className = 'detail-link';
        const native = new Element('button');
        native.className = 'existing-action';
        card.append(link, native, ...labels.map(([label, query]) => tag(label, query)));
        card.querySelector = selector => selector === 'a[href*="/v/"]' ? link : Element.prototype.querySelector.call(card, selector);
        list.append(card);
        return card;
    }
    for (const code of codes) addCard(code, options.native?.[code]);
    const detail = new Element('section');
    detail.className = 'movie-panel-info';
    detail.after = mount;
    const row = new Element('div');
    row.className = 'panel-block';
    detail.append(row);
    for (const [label, query] of options.detail || []) row.append(tag(label, query));
    const nativeLinks = (options.nav || []).map(([label, href]) => {
        const node = new Element('a');
        node.textContent = label;
        node.setAttribute('href', href);
        return node;
    });
    const nativeSearch = new Element('form');
    nativeSearch.setAttribute('action', '/search');
    const input = new Element('input');
    input.name = 'q';
    input.select = () => { input.selected = true; };
    nativeSearch.querySelector = () => input;
    const body = new Element('body');
    body.prepend = mount;
    body.append = element => { element.isConnected = true; body.children.push(element); };
    const window = { listeners: new Map(), addEventListener(name, fn) { this.listeners.set(name, fn); }, confirm: () => options.confirm ?? false };
    window.top = window;
    const deps = {
        resource: {
            getState: () => ({}), getSourceAdapter: () => null,
            isWorkBlacklisted: work => options.blocked?.includes(work.code) || false, whenReady: async () => {},
        },
        list: () => options.noList ? null : list, getCode: card => card.code, readScore: () => ({}), detailCode: () => 'DETAIL-42',
        applyCardLayout() {}, hideCoverPreview() {},
        cachedPreview: options.cachedPreview || (() => options.noPreview ? '' : 'https://example.invalid/preview.png'),
        readCachedPreview: options.readCachedPreview,
        warmPreview: options.warmPreview, preloadPreview: options.preloadPreview,
    };
    const state = {
        location, window, deps, URL, URLSearchParams, crypto, performance: options.performance || performance, Date: options.Date ?? Date,
        laosijiPreviewIntent: () => ({suspend() {}}),
        document: {
            createElement(tag) {
                const element = new Element(tag);
                options.onCreate?.(tag, element);
                return element;
            },
            querySelector(selector) {
                if (options.detail && selector.includes('.movie-panel-info')) return detail;
                if (selector === 'main, .section') return body;
                return null;
            },
            querySelectorAll(selector) {
                if (selector.includes('#navbar-menu-hero')) return nativeLinks;
                if (selector.includes('a.is-active')) return options.activeFilter ? [nativeLinks[0]] : [];
                if (selector === 'form[action]') return options.search ? [nativeSearch] : [];
                return [];
            },
            addEventListener() {}, body, activeElement: input,
        },
        IntersectionObserver: class { observe() {} disconnect() {} },
        MutationObserver: class { constructor(callback) { observe = callback; } observe() {} },
        setInterval() {}, clearTimeout(id) { options.onClearTimeout?.(id); }, setTimeout(callback,delay) { refresh = callback; return options.onTimeout?.(callback,delay); },
        GM_addValueChangeListener() {},
        GM_getValue(key, fallback) { return values.get(key) ?? fallback; },
        GM_listValues: () => [...values.keys()],
        GM_setValue(key, value) { writes.push(key); values.set(key, value); },
        GM_deleteValue(key) { values.delete(key); },
        fetch: async () => { requests++; return { ok: false }; },
        Option: class { constructor() {} }, AbortController, AbortSignal,
    };
    const model = app.runInNewContext(state);
    const control = name => root.controls.get(name);
    const entries = () => control('cards').children;
    function button(code, label) {
        const card = entries().find(node => node._laosijiRecommendation?.code === code);
        assert.ok(card, code);
        const btn = card.querySelector('.laosiji-feedback-actions').children.find(node => node.textContent === label);
        assert.ok(btn, label);
        return btn;
    }
    return {
        control, button, entries, writes, get filters() { return filters; }, requests: () => requests,
        key: type => prefix + type, values, state, model, list, row, addCard, body, nativeLinks, input,
        runTimer() { const callback = refresh; refresh = undefined; callback?.(); },
        dynamic(card) { observe([{ type: 'childList', target: list, addedNodes: [card], removedNodes: [] }]); refresh?.(); },
    };
}

const code = 'FC2-PPV-12345';

test('当前页卡片点击后显示已记录，保留当前卡序和范围，重复点击不覆盖撤销', () => {
    const page = rankingPage();
    const codes = page.entries().map(card => card.dataset.code);
    const key = page.key('feedback.' + code);
    assert.equal(page.control('scope').textContent, '范围：当前页');
    const countBefore = page.requests();
    page.button(code, '多推类似').onclick();
    assert.equal(page.values.get(key).action, 'more');
    const applied = page.button(code, '已记录偏好');
    assert.equal(applied.attributes.get('aria-pressed'), 'true');
    assert.deepEqual(page.entries().map(card => card.dataset.code), codes);
    assert.ok(!codes.includes('OFFPAGE-42'));
    assert.equal(page.requests(), countBefore);
    applied.onclick();
    assert.equal(page.writes.filter(path => path === key).length, 1);
    assert.equal(page.control('undo').hidden, false);
    page.control('undo').onclick();
    assert.equal(page.values.has(key), false);
    assert.equal(page.button(code, '多推类似').attributes.get('aria-pressed'), 'false');
});

test('缺少可用特征时就地说明并且没有写入偏好', () => {
    const page = rankingPage(['12345']);
    const trigger = page.button('12345', '多推类似');
    trigger.onclick();
    assert.equal(trigger.textContent, '缺少推荐特征');
    assert.equal(page.values.has(page.key('feedback.12345')), false);
    assert.equal(page.control('undo').hidden, true);
});

test('保存偏好失败时就地提示，保留已有撤销操作', () => {
    const page = rankingPage();
    page.button(code, '加入待看').onclick();
    page.state.GM_setValue = () => { throw new Error('offline storage test'); };
    const trigger = page.button(code, '多推类似');
    trigger.onclick();
    assert.equal(trigger.textContent, '偏好未保存');
    assert.equal(page.values.has(page.key('feedback.' + code)), false);
    page.control('undo').onclick();
    assert.equal(page.values.has(page.key('saved.' + code)), false);
});

test('相邻的加入待看和不感兴趣仍沿用原有行为', () => {
    const page = rankingPage();
    page.button(code, '加入待看').onclick();
    assert.equal(page.values.get(page.key('saved.' + code)).saved, true);
    page.button(code, '这部不感兴趣').onclick();
    assert.equal(page.values.get(page.key('feedback.' + code)).action, 'dismiss');
    assert.equal(page.entries().some(card => card.dataset.code === code), false);
    page.control('undo').onclick();
    assert.equal(page.values.get(page.key('saved.' + code)).saved, true);
    assert.equal(page.entries().some(card => card.dataset.code === code), false);
    page.control('saved').click();
    assert.ok(page.button(code, '移出待看'));
});

test('详情原链接可用，选择、撤销和暂停使用独立的类别偏好', () => {
    const page = rankingPage([], { detail: [['Ｔａｇ   A', 'c1=1'], ['Tag B', 'c1=2'], ['ignore', 'other=9']] });
    const original = page.row.children.slice(0, 3);
    const buttons = page.row.querySelectorAll('button');
    assert.deepEqual(buttons.map(node => node.textContent), ['Ｔａｇ A', 'Tag B']);
    const key = page.key('tag.tag a');
    const choose = (chip, label) => {
        chip.click();
        const editor = chip.parentElement.querySelector('.laosiji-tag-editor');
        editor.querySelectorAll('button').find(button => button.textContent === label).click();
    };
    choose(buttons[0], '感兴趣（多推）');
    assert.equal(page.values.get(key).label, 'Ｔａｇ A');
    assert.equal(buttons[0].attributes.get('aria-pressed'), 'true');
    assert.equal(page.values.has(page.key('tag.tag b')), false);
    assert.equal([...page.values.keys()].some(path => path.includes('.event.') || path.includes('.feedback.')), false);
    assert.deepEqual(page.row.children.slice(0, 3), original);
    assert.equal(original[0].getAttribute('href'), '/tags?c1=1');
    page.control('undo').onclick();
    assert.equal(buttons[0].attributes.get('aria-pressed'), 'false');
    choose(buttons[0], '少推这个类别');
    assert.equal(page.values.get(key).direction, 'less');
    assert.equal(page.values.get(key).code, undefined);
    assert.equal(buttons[0].dataset.tagDirection, 'less');
    page.control('tag-preferences').querySelector('button').onclick();
    assert.equal(page.values.has(key), false);
    page.control('undo').onclick();
    assert.equal(page.values.get(key).direction, 'less');
    choose(buttons[0], '感兴趣（多推）');
    assert.equal(buttons[0].dataset.tagDirection, 'more');
    page.control('undo').onclick();
    assert.equal(buttons[0].dataset.tagDirection, 'less');
    const before = page.values.get(key);
    choose(buttons[0], '少推这个类别');
    assert.equal(page.values.get(key), before, 'a repeated choice must not overwrite undo');
    choose(buttons[0], '取消标签偏好');
    assert.equal(page.values.has(key), false);
    page.control('undo').onclick();
    assert.equal(page.values.get(key).direction, 'less');
    page.control('enable').onclick();
    assert.equal(buttons[0].disabled, true);
    assert.equal(page.control('tag-preferences').hidden, true);
    buttons[1].click();
    assert.equal(page.values.has(page.key('tag.tag b')), false);
});

test('只对规范化后精确相同的类别加分，黑名单和候选范围仍生效', () => {
    const page = rankingPage();
    const works = new Map([
        ['A-1', {code: 'A-1', url: '/a', tags: ['Tag X Extra']}],
        ['B-1', {code: 'B-1', url: '/b', tags: [' ＴＡＧ   X ', 'tag x']}],
        ['C-1', {code: 'C-1', url: '/c', tags: ['tag x']}],
        ['D-1', {code: 'D-1', url: '', tags: ['tag x']}],
    ]);
    const data = {feedback: [], event: [], tag: [{code: 'tag x'}], limit: 1};
    const ranked = page.model.rank(works, new Map([['C-1', {blocked: true}]]), [], data, () => false, () => 0);
    assert.equal(ranked[0].code, 'B-1');
    assert.match(ranked[0].reason, /你偏好的类别/);
    assert.ok(ranked[0].score > 0);
    const plain = page.model.rank(works, new Map(), [], {...data, limit: 10}, () => false, () => 0)
        .find(work => work.code === 'A-1');
    assert.ok(!plain.reasons.some(reason => reason.includes('偏好的类别')));
});

test('少推只惩罚精确标签，不被探索槽绕开，不是屏蔽也不累加重复标签', () => {
    const {model} = rankingPage();
    const works = new Map([
        ['A-1', {code: 'A-1', url: '/a', tags: ['  ＴＡＧ X ', 'tag x', 'Gold'], rating: 5, votes: 1000}],
        ['B-1', {code: 'B-1', url: '/b', tags: ['tag x extra']}],
        ['C-1', {code: 'C-1', url: '/c', tags: ['Other']}],
        ['D-1', {code: 'D-1', url: '/d', tags: ['tag x', 'Gold'], rating: 5, votes: 1000}],
    ]);
    const tag = [{category: 'tag x', direction: 'less'}, {code: 'gold'}];
    const data = {feedback: [], event: [], tag, limit: 4};
    const rank = input => model.rank(works, new Map(), [], input, () => false, () => 0.99);
    const baseline = rank({...data, tag: [tag[1]]});
    const ranked = rank(data);
    const find = (items, code) => items.find(item => item.code === code);
    for (const code of ['A-1', 'D-1']) {
        const before = find(baseline, code), after = find(ranked, code);
        assert.ok(Math.abs(before.score - after.score - 2.4) < 1e-10);
        assert.ok(Math.abs(before.exploreScore - after.exploreScore - 2.4) < 1e-10);
        assert.match(after.reasons.join(' '), /含已少推的类别/);
    }
    assert.equal(find(ranked, 'B-1').score, find(baseline, 'B-1').score);
    assert.equal(ranked[1].exploration, true);
    assert.equal(ranked[1].lessTags.length, 0);
    assert.deepEqual(Array.from(ranked, item => Boolean(item.lessTags.length)), [false, false, true, true]);
    assert.deepEqual([...ranked.map(item => item.code)].sort(), [...works.keys()]);
    const dismissed = model.rank(works, new Map(), [],
        {...data, feedback: [{code: 'A-1', action: 'dismiss'}]}, () => false, () => 0);
    assert.equal(find(dismissed, 'A-1'), undefined);
    assert.equal(find(dismissed, 'D-1').score, find(ranked, 'D-1').score);
});

test('普通卡复用待看，显示原生和缓存标签，动态新增及重复渲染不会复制控件', () => {
    const seed = [['laosijiRecommendations.data.v1.test.tag.favorite', {code: 'favorite', label: 'Favorite'}]];
    const page = rankingPage(['FIRST-1', 'MISSING-2'], {
        cache: ['FIRST-1'], seed,
        native: {'FIRST-1': [['A', 'c1=2'], ['B', 'c1=3'], ['Favorite', 'c1=4'], ['D', 'c1=5']]},
    });
    const [first, missing] = page.list.children;
    const footer = card => card.querySelector('.laosiji-list-preferences');
    assert.equal(footer(first).firstElementChild.children[0].textContent, 'Favorite');
    assert.deepEqual(footer(first).firstElementChild.children.map(node => node.textContent), ['Favorite', 'A', 'B', 'D', 'sample']);
    assert.equal(footer(missing).firstElementChild.children[0].textContent, '标签未加载');
    assert.ok(first.querySelector('.existing-action'));
    assert.ok(!first.querySelector('.detail-link').querySelector('.laosiji-list-preferences'));
    const preserved = footer(first).querySelector('.laosiji-feedback-actions').firstElementChild;
    const event = { preventDefault() { this.prevented = true; }, stopPropagation() { this.stopped = true; } };
    preserved.onclick(event);
    assert.equal(event.prevented && event.stopped, true);
    assert.equal(preserved.textContent, '已加入待看');
    assert.equal(page.values.get(page.key('saved.FIRST-1')).saved, true);
    page.control('saved').onclick();
    assert.ok(page.button('FIRST-1', '移出待看'));
    page.control('saved').onclick();
    const dynamic = page.addCard('EXTRA-3', [['New category', 'c1=6']]);
    page.dynamic(dynamic);
    page.dynamic(dynamic);
    assert.equal(dynamic.querySelectorAll('.laosiji-list-preferences').length, 1);
    assert.equal(footer(dynamic).firstElementChild.children[0].textContent, 'New category');
    assert.equal(footer(first).querySelector('.laosiji-feedback-actions').firstElementChild, preserved);
    page.control('enable').onclick();
    assert.equal(preserved.disabled, true);
    preserved.onclick(event);
    assert.equal(page.values.get(page.key('saved.FIRST-1')).saved, true);
});

test('普通与推荐卡点同一套反馈，移出推荐不隐藏原始浏览卡，撤销后同步', () => {
    const tags = Array.from({length: 8}, (_, i) => ['Category ' + (i + 1), 'c1=' + (i + 1)]);
    const page = rankingPage([code, 'OTHER-42'], {native: {[code]: tags}});
    const [ordinary] = page.list.children;
    const action = label => ordinary.querySelector('.laosiji-feedback-actions').children.find(node => node.textContent === label);
    const count = page.requests();
    const tagButton = ordinary.querySelector('.laosiji-card-extra-tags').children[2];
    assert.equal(tagButton.textContent, 'Category 8');
    tagButton.click();
    ordinary.querySelector('.laosiji-tag-editor').querySelector('button').click();
    assert.equal(tagButton.getAttribute('aria-pressed'), 'true');
    action('多推类似').click();
    assert.equal(page.values.get(page.key('feedback.' + code)).action, 'more');
    assert.ok(page.button(code, '已记录偏好'));
    action('加入待看').click();
    assert.ok(page.button(code, '已加入待看'));
    action('这部不感兴趣').click();
    assert.ok(action('已标记这部不感兴趣'));
    assert.ok(page.list.children.includes(ordinary));
    assert.equal(page.entries().some(card => card.dataset.code === code), false);
    page.control('undo').onclick();
    assert.ok(action('已记录偏好'));
    assert.equal(page.entries().some(card => card.dataset.code === code), false);
    assert.equal(page.requests(), count);
});

test('调整标签不打断当前卡序，显式重排使用原候选且不清空待看', () => {
    const page = rankingPage(['A-1', 'B-2'], {native: {'A-1': [['Daily', 'c1=4']]}});
    const [first] = page.list.children;
    const order = () => page.entries().map(card => card.dataset.code);
    assert.equal(order()[0], 'A-1');
    page.button('A-1', '加入待看').click();
    const requests = page.requests();
    const chip = first.querySelector('.laosiji-list-tags').querySelector('button');
    chip.click();
    first.querySelector('.laosiji-tag-editor').querySelectorAll('button')[1].click();
    assert.equal(order()[0], 'A-1');
    assert.equal(page.control('apply-tags').hidden, false);
    page.control('apply-tags').onclick();
    assert.equal(order()[0], 'B-2');
    assert.equal(page.control('apply-tags').hidden, true);
    assert.equal(page.values.get(page.key('saved.A-1')).saved, true);
    assert.equal(page.requests(), requests);
});

test('只有缓存标签时仍展示，暂停或折叠列表不会额外请求标签', () => {
    const page = rankingPage(['CACHE-1'], { cache: ['CACHE-1'] });
    const card = page.list.children[0];
    const footer = card.querySelector('.laosiji-list-preferences');
    assert.equal(footer.firstElementChild.children[0].textContent, 'sample');
    const count = page.requests();
    page.control('enable').onclick();
    const added = page.addCard('NEW-2');
    page.dynamic(added);
    assert.equal(added.querySelector('.laosiji-list-tags').children[0].textContent, '标签未加载');
    assert.equal(page.requests(), count);
});

test('发现栏保留六组真实原生导航和筛选，缺少作品卡的短评页只提供原生浏览', () => {
    const nav = [
        ['類別', '/tags'], ['排行榜', '/rankings'], ['演員', '/actors'], ['系列', '/series'],
        ['片商', '/makers'], ['看短評', '/reviews'], ['外站', 'https://example.invalid/tags'],
    ];
    const expected = [['/tags?c2=9', '类别'], ['/rankings/movies?type=weekly', '排行榜'],
        ['/actors/demo', '演员'], ['/series/demo', '系列'], ['/makers/demo', '片商'], ['/reviews', '其他']];
    for (const [route, label] of expected) {
        const reviews = route === '/reviews';
        const page = rankingPage(reviews ? [] : ['FIRST-1'], { route, nav, noList: reviews });
        const links = page.control('sources').children;
        assert.deepEqual(links.map(link => link.textContent), expected.map(([, name]) => name));
        assert.equal(links.find(link => link.textContent === label).attributes.get('aria-current'), 'page');
        assert.match(page.control('context').textContent, new RegExp(label));
        assert.equal(page.nativeLinks[0].getAttribute('href'), '/tags');
        assert.equal(page.state.location.search, new URL(route, page.state.location.origin).search);
        if (reviews) {
            assert.equal(page.control('cockpit').hidden, true);
            assert.equal(page.entries().length, 0);
            assert.match(page.control('status').textContent, /原生浏览/);
        }
    }
    const page = rankingPage([], { route: '/unknown', noList: true, nav });
    assert.throws(() => page.control('context'), TypeError);
});

test('搜索上下文保留原词，站内搜索按钮聚焦已有输入，不提交表单', () => {
    const page = rankingPage(['FIRST-1'], {route: '/search?q=Sample+42', search: true});
    assert.equal(page.control('context').textContent, '搜索：Sample 42');
    assert.equal(page.control('search').hidden, false);
    page.control('search').click();
    assert.equal(page.input.focused, true);
    assert.equal(page.input.selected, true);
    assert.equal(page.state.location.search, '?q=Sample+42');
    const filtered = rankingPage(['FIRST-1'], {
        route: '/tags?c1=2', nav: [['已选条件', '/tags?c1=2']], activeFilter: true,
    });
    assert.equal(filtered.control('context').textContent, '类别 · 已选条件');
});

test('搜索筛选只看已加载结果，不发请求，保留搜索词，切回显示所有卡', async () => {
    const checks = [];
    const page = rankingPage(['FIRST-1','NEXT-2','THIRD-3'], { route: '/search?q=needle&type=1', search: true,
        cachedPreview: code => code === 'THIRD-3' ? 'https://example.invalid/known.png' : '',
        async readCachedPreview(code) { checks.push(code); return code === 'NEXT-2' ? Date.now() + 300000 : 0; },
    });
    const before = page.requests();
    const [first, next, third] = page.list.children;
    first.querySelector('.laosiji-feedback-actions').querySelector('button').click();
    const [all, saved, preview, status] = page.filters.children;
    saved.click();
    const filtered = card => card.classList.contains('laosiji-result-filtered');
    assert.deepEqual([first, next, third].map(filtered), [false, true, true]);
    assert.match(status.textContent, /1 \/ 3/);
    preview.click();
    assert.deepEqual([first, next, third].map(filtered), [true, true, false]);
    await new Promise(resolve => setImmediate(resolve));
    page.runTimer();
    assert.deepEqual([first, next, third].map(filtered), [true, false, false]);
    assert.deepEqual(checks, ['FIRST-1', 'NEXT-2']);
    all.click();
    assert.deepEqual([first, next, third].map(filtered), [false, false, false]);
    assert.equal(page.state.location.search, '?q=needle&type=1');
    assert.equal(page.requests(), before);
});

test('从结果卡开始沿页面顺序导航，作品反馈和撤销不跳出当前卡', () => {
    const page = rankingPage(['ZED-1','MID-2','AAA-3']);
    const [, middle] = page.list.children;
    middle.querySelector('.laosiji-cockpit-start').click();
    const modal = page.body.children.at(-1);
    const get = name => modal.controls.get(name);
    assert.match(get('title').textContent, /^MID-2/);
    assert.equal(get('progress').textContent, '2 / 3');
    assert.equal(get('batch').hidden, true);
    get('next').click();
    assert.match(get('title').textContent, /^AAA-3/);
    get('previous').click();
    get('dismiss').click();
    assert.match(get('title').textContent, /^MID-2/);
    assert.equal(page.values.get(page.key('feedback.MID-2')).action, 'dismiss');
    assert.match(get('feedback-status').textContent, /不感兴趣/);
    get('undo').click();
    assert.equal(page.values.has(page.key('feedback.MID-2')), false);
    assert.match(get('feedback-status').textContent, /已撤销/);
    assert.match(get('title').textContent, /^MID-2/);
    get('close').click();
    assert.equal(modal.hidden, true);
});

test('驾驶舱待看并继续只写一次；失败原地停留；撤销恢复待看与出发作品', () => {
    const page = rankingPage(['ZED-1','MID-2','AAA-3']);
    const [, middle] = page.list.children;
    middle.querySelector('.laosiji-cockpit-start').click();
    const root = page.body.children.at(-1);
    const get = name => root.controls.get(name);
    const original = page.state.GM_setValue;
    const key = page.key('saved.MID-2');
    page.state.GM_setValue = (name, value) => { if (name === key) throw Error('fixture storage denial'); original(name, value); };
    get('save-next').click();
    assert.match(get('title').textContent, /^MID-2/);
    assert.match(get('feedback-status').textContent, /待看未保存/);
    assert.equal(page.values.has(key), false);
    page.state.GM_setValue = original;
    get('save-next').click();
    assert.match(get('title').textContent, /^AAA-3/);
    assert.equal(page.values.get(key).saved, true);
    assert.equal(page.writes.filter(name => name === key).length, 1);
    assert.equal(get('save-next').hidden, true);
    assert.equal(get('end-return').hidden, false);
    assert.match(get('batch-status').textContent, /当前页已读完/);
    get('undo').click();
    assert.match(get('title').textContent, /^MID-2/);
    assert.equal(page.values.has(key), false);
    assert.equal(get('save-next').hidden, false);
});

test('驾驶舱有限候选、键盘、待看和偏好状态、关闭再开均保留上下文', () => {
    const page = rankingPage(undefined, {cover: 'https://example.invalid/cover.png'});
    const before = page.requests();
    page.control('cockpit').click();
    const cockpit = page.body.children[0];
    const get = name => cockpit.controls.get(name);
    assert.equal(get('context').textContent, '排行榜 · 当前页');
    assert.equal(get('progress').textContent, '1 / 2');
    assert.equal(get('boards').hidden, true);
    assert.equal(get('previous').disabled, true);
    assert.equal(get('picture').focused, true);
    assert.equal(get('mode-preview').getAttribute('aria-pressed'), 'true');
    get('mode-card').click();
    assert.equal(get('zoom').hidden, false);
    get('zoom').click();
    assert.equal(get('picture').dataset.zoom, '1');
    assert.equal(page.requests(), before);
    const firstTitle = get('title').textContent;
    assert.equal(get('card-meta').hidden, false);
    assert.ok(get('tags').querySelector('.laosiji-list-tag'));
    assert.equal(get('card-meta').querySelector('.laosiji-list-tag'), null);
    assert.notEqual(get('reason').textContent.trim(), '');
    const key = pressed => cockpit.handlers.get('keydown')({
        key: pressed, target: get('next'), preventDefault() {},
    });
    assert.equal(get('mode-card').getAttribute('aria-pressed'), 'true');
    key('t');
    assert.equal(get('tag-controls').open, true);
    key('Escape');
    assert.equal(get('tag-controls').open, false);
    assert.equal(cockpit.hidden, false);
    key('ArrowRight');
    assert.equal(get('mode-card').getAttribute('aria-pressed'), 'true');
    assert.equal(get('progress').textContent, '2 / 2');
    assert.equal(get('next').disabled, true);
    const lastTitle = get('title').textContent;
    assert.notEqual(lastTitle, firstTitle);
    get('save').click();
    assert.equal(get('save').textContent, '已加入待看');
    get('like').click();
    assert.equal(get('like').textContent, '已记录偏好');
    key('Escape');
    assert.equal(cockpit.hidden, true);
    assert.equal(page.input.focused, true);
    page.control('cockpit').click();
    assert.equal(get('title').textContent, firstTitle);
    assert.equal(get('progress').textContent, '1 / 1');
    key('ArrowLeft');
    assert.equal(get('mode-preview').getAttribute('aria-pressed'), 'true');
    assert.equal(get('title').textContent, firstTitle);
    get('previous').click();
    assert.equal(get('title').textContent, firstTitle);
    assert.equal(page.requests(), before);
});

test('驾驶舱空候选显示实况，预览错误不会切换作品或写入偏好', async () => {
    const empty = rankingPage(['ONE-1'], {blocked: ['ONE-1']});
    empty.control('cockpit').click();
    const emptyGet = name => empty.body.children[0].controls.get(name);
    assert.equal(emptyGet('progress').textContent, '0 / 0');
    assert.match(emptyGet('feed').textContent, /暂无可推荐作品/);
    assert.equal(emptyGet('next').disabled, true);

    const page = rankingPage(['ONE-1'], {noPreview: true});
    page.control('cockpit').click();
    const get = name => page.body.children[0].controls.get(name);
    const title = get('title').textContent;
    get('mode-preview').click();
    await Promise.resolve();
    page.runTimer();
    await new Promise(resolve => setImmediate(resolve));
    assert.match(get('preview').textContent, /暂无可用剧照|预览暂不可用/);
    assert.equal(get('title').textContent, title);
    assert.equal(page.values.has(page.key('feedback.ONE-1')), false);
});


test('驾驶舱预热当前及后五部，翻到同一作品复用且切回不展示迟到结果', async () => {
    const calls = [];
    const page = rankingPage(['ONE-1', 'TWO-2', 'THREE-3', 'FOUR-4', 'FIVE-5', 'SIX-6', 'SEVEN-7'], {noPreview: true, warmPreview(code, live, priority) {
        return new Promise(resolve => calls.push({code, live, priority, resolve}));
    }});
    page.control('cockpit').click();
    const get = name => page.body.children[0].controls.get(name);
    const initial = get('title').textContent;
    assert.equal(get('mode-preview').getAttribute('aria-pressed'), 'true');
    assert.equal(calls.length, 6);
    assert.match(initial, new RegExp(calls[0].code));
    assert.equal(calls[0].priority, true);
    assert.equal(calls[1].priority, false);
    assert.equal(calls[0].live(), true);
    assert.equal(get('external').hidden, true);
    get('mode-card').click();
    assert.equal(calls.length, 7);
    assert.equal(calls[0].live(), false);
    assert.equal(calls[6].code, calls[0].code);
    assert.equal(calls[6].priority, false);
    assert.equal(calls[6].live(), true);
    assert.equal(calls[1].live(), true);
    calls[0].resolve({url: 'https://example.invalid/sheet.png'});
    await new Promise(resolve => setImmediate(resolve));
    assert.match(get('preview').textContent, /三源预览/);
    assert.equal(get('title').textContent, initial);
    get('close').click();
    assert.equal(calls[1].live(), false);
});


test('驾驶舱换下一批不重复，范围用尽后不换掉当前作品', () => {
    const codes = Array.from({length: 29}, (_, index) => 'BATCH-' + String(index + 1).padStart(2, '0'));
    const page = rankingPage(codes);
    page.control('cockpit').click();
    const get = name => page.body.children[0].controls.get(name);
    assert.equal(get('progress').textContent, '1 / 24');
    const seen = new Set([get('title').textContent]);
    for (let i = 1; i < 24; i++) { get('next').click(); seen.add(get('title').textContent); }
    assert.equal(seen.size, 24);
    get('batch').click();
    assert.equal(get('progress').textContent, '1 / 5');
    assert.equal(seen.has(get('title').textContent), false);
    const firstNew = get('title').textContent;
    get('batch').click();
    assert.equal(get('title').textContent, firstNew);
    assert.match(get('batch-status').textContent, /当前范围没有更多/);
    get('close').click();
    page.control('cockpit').click();
    assert.equal(get('progress').textContent, '1 / 5');
    assert.equal(get('title').textContent, firstNew);
});

test('驾驶舱阻止冷却期重试，解禁后手动重试当前作品并优先', async () => {
    let now = Date.now(), calls = [];
    class Clock extends Date { static now() { return now; } }
    const retryAt = now + 300000;
    const page = rankingPage(['ONE-1'], {Date: Clock, noPreview: true, warmPreview(code, live, priority) {
        calls.push({code, priority});
        return Promise.resolve(now < retryAt ? {blocked: true, retryAt} : {url: 'https://example.invalid/sheet.png'});
    }});
    page.control('cockpit').click();
    const get = name => page.body.children[0].controls.get(name);
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(get('retry').hidden, false);
    assert.match(get('preview').textContent, /后可手动重试/);
    get('retry').click();
    assert.equal(calls.length, 1);
    now = retryAt;
    get('retry').click();
    await new Promise(resolve => setImmediate(resolve));
    assert.deepEqual(calls, [{code: 'ONE-1', priority: true}, {code: 'ONE-1', priority: true}]);
    assert.match(get('preview').textContent, /正在加载预览大图/);
    assert.equal(get('retry').hidden, true);
});

test('新一批去掉待看和已记偏好的作品，但未处理的新候选仍按已有信号加权', () => {
    const {model} = rankingPage();
    const works = new Map([
        ['A-1', {code:'A-1',url:'/a',tags:['First']}],
        ['B-2', {code:'B-2',url:'/b',tags:['First','Second']}],
        ['C-3', {code:'C-3',url:'/c',tags:['Second']}],
        ['D-4', {code:'D-4',url:'/d',tags:['Unrelated']}],
        ['E-5', {code:'E-5',url:'/e',tags:['Other branch']}],
    ]);
    const data = {event:[], feedback:[{code:'B-2',action:'more'},{code:'C-3',action:'save'},{code:'E-5',action:'save'}],
        saved:[{code:'A-1',saved:true},{code:'C-3',saved:false}], limit:6};
    const ranked = model.rank(works, new Map(), [], data, () => false, () => 0);
    assert.deepEqual([...ranked.map(item => item.code)].sort(), ['C-3','D-4']);
    assert.match(ranked.find(item => item.code === 'C-3').reasons.join(' '), /请求多推荐类似/);
    assert.doesNotMatch(ranked.find(item => item.code === 'D-4').reasons.join(' '), /请求多推荐类似|加入待看/);
});

test('滚轮在画面边界也不换作品；左右才换作品', () => {
    const page = rankingPage(['FIRST-1','MID-2','LAST-3']);
    page.list.children[0].querySelector('.laosiji-cockpit-start').click();
    const modal = page.body.children.at(-1);
    const get = name => modal.controls.get(name);
    const panel = get('picture');
    panel.scrollHeight = 2000; panel.clientHeight = 500; panel.scrollTop = 1500;
    panel.handlers.get('wheel')({deltaY:120, deltaX:0, deltaMode:0, cancelable:true,
        preventDefault() { assert.fail('原生长图滚动不拦截'); }});
    assert.match(get('title').textContent, /^FIRST-1/);
    modal.handlers.get('keydown')({key:'ArrowRight', target:get('next'), preventDefault() {}});
    assert.match(get('title').textContent, /^MID-2/);
    modal.handlers.get('keydown')({key:'ArrowLeft', target:get('next'), preventDefault() {}});
    assert.match(get('title').textContent, /^FIRST-1/);
});

test('榜单入口严格使用站点已加载顺序，与个性化推荐无关', () => {
    const page = rankingPage(['ZED-1','FIRST-2','AAA-3'], {route:'/rankings/movies?type=daily',
        nav:[['日榜','/rankings/movies?type=daily'], ['周榜','/rankings/movies?type=weekly'],
            ['TOP 250','/rankings/movies?type=top'], ['演员榜','/rankings/actors'], ['月榜','https://bad.invalid/rankings/movies']]});
    const before = page.requests();
    const button = page.control('native-cockpit');
    assert.equal(button.hidden,false);
    assert.equal(button.textContent,'驾驶舱看本榜');
    button.click();
    const get = key => page.body.children.at(-1).controls.get(key);
    assert.match(get('context').textContent,/原列表顺序/);
    assert.match(get('title').textContent,/^ZED-1/);
    get('next').click();
    assert.match(get('title').textContent,/^FIRST-2/);
    const links = get('board-list').children;
    assert.deepEqual(links.map(link=>link.textContent),['日榜','周榜','TOP 250']);
    assert.equal(links[0].getAttribute('aria-current'),'page');
    assert.equal(page.requests(),before);
});

test('大图加载期间留封面，切片后迟到的上一张图不能覆盖当前作品', async () => {
    const images = [];
    const page = rankingPage(['FIRST-1','NEXT-2'], {
        noPreview:true, cover:'https://example.invalid/cover.png',
        onCreate(tag, el) { if (tag === 'img') images.push(el); },
        warmPreview: async code => ({url:'https://example.invalid/' + code + '.png'}),
    });
    page.list.children[0].querySelector('.laosiji-cockpit-start').click();
    const get = name => page.body.children.at(-1).controls.get(name);
    const slot = get('picture');
    const flush = () => new Promise(resolve => setImmediate(resolve));
    await flush();
    assert.equal(slot.dataset.kind, 'cover');
    assert.equal(slot.getAttribute('aria-busy'), 'true');
    const first = images.find(img => img.src === 'https://example.invalid/FIRST-1.png');
    const late = first.onload;
    get('next').click();
    await flush();
    const next = images.find(img => img.src === 'https://example.invalid/NEXT-2.png');
    assert.equal(first.src, undefined);
    late();
    assert.equal(slot.dataset.kind, 'cover');
    assert.equal(slot.getAttribute('aria-busy'), 'true');
    next.onload();
    assert.equal(slot.firstElementChild, next);
    assert.equal(slot.dataset.kind, 'sheet');
    assert.equal(slot.getAttribute('aria-busy'), 'false');
});

test('推荐没有下一批时不自动回流，明确重看才重新展示', () => {
    const page = rankingPage(['ONLY-1']);
    assert.equal(page.entries().length, 1);
    page.control('refresh').click();
    assert.equal(page.entries().length, 0);
    assert.match(page.control('status').textContent, /本轮末尾/);
    assert.equal(page.control('empty-next').textContent, '重看本轮');
    page.control('empty-next').click();
    assert.equal(page.entries()[0].dataset.code, 'ONLY-1');
});

test('待看独立入口可接续、手动已看移出待看、并且可以就地撤销', () => {
    const codes = ['ZED-1','MID-2','AAA-3'];
    const seed = codes.map((id, index) => ['laosijiRecommendations.data.v1.test.saved.'+id,
        {code:id,saved:true,updatedAt:1000-index}]);
    const page = rankingPage(codes, {seed});
    page.control('saved').click();
    assert.equal(page.control('saved').textContent, '待看 (3)');
    assert.equal(page.control('refresh').hidden, true);
    page.control('resume').click();
    const root = page.body.children.at(-1);
    const get = name => root.controls.get(name);
    assert.match(get('title').textContent, /^ZED-1/);
    get('next').click();
    assert.match(get('title').textContent, /^MID-2/);
    get('close').click();
    assert.equal(page.control('resume').textContent, '继续待看');
    page.control('resume').click();
    assert.match(get('title').textContent, /^MID-2/);
    get('finish-pending').click();
    assert.match(get('title').textContent, /^AAA-3/);
    assert.equal(page.values.get(page.key('watch.MID-2')).action, 'watched');
    assert.equal(page.control('saved').textContent, '待看 (2)');
    get('undo').click();
    assert.match(get('title').textContent, /^MID-2/);
    assert.equal(page.values.has(page.key('watch.MID-2')), false);
    assert.equal(page.control('saved').textContent, '待看 (3)');
    get('finish-pending').click();
    get('close').click();
    // Later, a deliberate return to the queue overrides an older "已看" timestamp.
    const native = page.list.children[1].querySelector('.laosiji-feedback-actions');
    native.children[0].click();
    assert.equal(page.control('saved').textContent, '待看 (3)');
});

test('驾驶舱移出待看立即更新当前队列，不标记已看，支持撤销和最后一部', () => {
    const codes = ['ZED-1','MID-2','AAA-3'];
    const seed = codes.map((id, index) => ['laosijiRecommendations.data.v1.test.saved.'+id,
        {code:id,saved:true,updatedAt:1000-index}]);
    const page = rankingPage(codes, {seed});
    page.control('saved').click();
    page.control('resume').click();
    const get = name => page.body.children.at(-1).controls.get(name);
    get('next').click();
    const original = page.state.GM_setValue;
    page.state.GM_setValue = (key, value) => { if (key === page.key('saved.MID-2')) throw Error('fixture'); original(key,value); };
    get('save').click();
    assert.match(get('title').textContent, /^MID-2/);
    assert.equal(page.control('saved').textContent, '待看 (3)');
    page.state.GM_setValue = original;
    get('save').click();
    assert.match(get('title').textContent, /^AAA-3/);
    assert.equal(page.values.has(page.key('watch.MID-2')), false);
    assert.equal(page.control('saved').textContent, '待看 (2)');
    get('undo').click();
    assert.match(get('title').textContent, /^MID-2/);
    get('save').click();
    get('previous').click();
    assert.match(get('title').textContent, /^ZED-1/);
    get('next').click();
    assert.match(get('title').textContent, /^AAA-3/);
    get('save').click();
    assert.match(get('title').textContent, /^ZED-1/);
    get('save').click();
    assert.equal(page.control('saved').textContent, '待看');
    get('undo').click();
    assert.match(get('title').textContent, /^ZED-1/);
    get('close').click();
    page.control('resume').click();
    assert.match(get('title').textContent, /^ZED-1/);
    assert.equal(get('next').disabled, true);
});

test('清除浏览学习保留主动标记与资料；失败时保留旧数据', () => {
    const code = 'KEEP-1';
    const prefix = 'laosijiRecommendations.data.v1.test.';
    const seed = [
        [prefix+'saved.'+code,{code,saved:true,updatedAt:10}],
        [prefix+'watch.'+code,{code,action:'watched',updatedAt:12}],
        [prefix+'tag.sample',{code:'sample',label:'Sample',updatedAt:20}],
        [prefix+'review.KEEP-1',{code:'KEEP-1',stars:5,updatedAt:21}],
        [prefix+'feedback.KEEP-2',{code:'KEEP-2',action:'more',updatedAt:22}],
        [prefix+'saved.KEEP-3',{code:'KEEP-3',saved:false,updatedAt:23}],
        [prefix+'event.fixture.KEEP-1',{code:'KEEP-1',watch:67,updatedAt:Date.now()}],

    ];
    const page = rankingPage([code], {seed,confirm:true});
    const original = page.state.GM_setValue;
    page.state.GM_setValue = (key, value) => { if (key.includes('.settings.')) throw Error('fixture'); original(key,value); };
    page.control('reset').click();
    assert.equal(page.model.config().epoch, 'test');
    assert.ok(page.values.has(prefix+'tag.sample'));
    assert.ok(page.values.has(prefix+'saved.'+code));
    page.state.GM_setValue = original;
    page.control('reset').click();
    const epoch = page.model.config().epoch;
    const groups = page.model.collectData(epoch);
    assert.notEqual(epoch, 'test');
    assert.equal(groups.tag.length, 1);
    assert.equal(groups.saved.length, 2);
    assert.equal(groups.saved.find(x=>x.code==='KEEP-3').saved,false);
    assert.equal(groups.review[0].stars,5);
    assert.equal(groups.feedback[0].action,'more');
    assert.equal(groups.event.length,0);
    assert.equal(groups.work[0].code, code);
    assert.equal(groups.watch[0].code, code);
    assert.equal(page.model.pendingSaved(groups).length, 0);
    assert.equal(page.values.has(prefix+'tag.sample'), false);
});

test('缓存裁剪保留已加入待看的旧作品资料', () => {
    const prefix = 'laosijiRecommendations.data.v1.test.';
    const id = 'OLD-1';
    const seed = [[prefix+'saved.'+id,{code:id,saved:true,updatedAt:1}],
        [prefix+'work.'+id,{code:id,url:'/v/old',updatedAt:1}],
        ...Array.from({length:710}, (_,i) => [prefix+'work.BULK-'+i,{code:'BULK-'+i,updatedAt:i+2}])];
    const page = rankingPage([], {cache:[],seed});
    const groups = page.model.collectData('test');
    assert.equal(groups.work.length, 701);
    assert.ok(groups.work.some(item => item.code === id && item.url === '/v/old'));
});

test('长按方向键不会连跳；新的一次按键仍能翻一部', () => {
    const page = rankingPage(['A-1','B-2','C-3']);
    page.list.children[0].querySelector('.laosiji-cockpit-start').click();
    const modal = page.body.children.at(-1);
    const get = k => modal.controls.get(k);
    const key = repeat => modal.handlers.get('keydown')({key:'ArrowRight', repeat, target:get('next'), preventDefault() {}});
    key(false);
    assert.match(get('title').textContent, /^B-2/);
    key(true); key(true);
    assert.match(get('title').textContent, /^B-2/);
    key(false);
    assert.match(get('title').textContent, /^C-3/);
});

test('驾驶舱滚动缓存当前加后七部大图，前进只补一部；返回走缓存', async () => {
    const lookups=[], bytes=[], images=[];
    const codes = Array.from({length:12}, (_,i) => 'ITEM-'+String(i+1).padStart(2,'0'));
    const page = rankingPage(codes, {noPreview:true,
        seed:[['laosijiRecommendations.settings.v1',{enabled:true,epoch:'test',browse:{adaptivePreheat:false}}]],
        onCreate(tag,img) { if (tag === 'img') images.push(img); },
        warmPreview:async code=>{lookups.push(code);return {url:'https://example.invalid/' + code};},
        preloadPreview:async (url,live)=>{ if (!live()) return {};
            bytes.push(url.slice(url.lastIndexOf('/')+1));
            return {blob:new Blob(['fixture'],{type:'image/png'})};
        },
    });
    page.list.children[0].querySelector('.laosiji-cockpit-start').click();
    const get = name => page.body.children.at(-1).controls.get(name);
    await new Promise(resolve => setImmediate(resolve));
    images.find(img=>String(img.src).startsWith('blob:')).onload();
    await new Promise(resolve => setImmediate(resolve));
    assert.deepEqual(lookups,codes.slice(0,8));
    assert.deepEqual(bytes,codes.slice(0,8));
    assert.match(get('warm-count').textContent,/下一部.*大图未就绪 · 大图已缓存 8 \/ 8/);
    get('next').click();
    await new Promise(resolve => setImmediate(resolve));
    images.filter(img=>typeof img.onload === 'function').at(-1).onload();
    await new Promise(resolve => setImmediate(resolve));
    assert.deepEqual(bytes,codes.slice(0,9));
    assert.match(get('warm-count').textContent,/下一部.*大图未就绪 · 大图已缓存 8 \/ 8/);
    get('previous').click();
    await new Promise(resolve => setImmediate(resolve));
    assert.deepEqual(bytes,codes.slice(0,9), 'reverse navigation reuses the retained preview');
    assert.deepEqual(lookups,codes.slice(0,9));
    get('close').click();
});

test('浏览设置关闭预热与方向键：打开以卡片起步，按需预览只准备当前，不动窗口', async () => {
    const calls=[];
    const settings = 'laosijiRecommendations.settings.v1';
    const page = rankingPage(['FIRST-1','NEXT-2'], {
        noPreview:true,
        seed:[[settings,{enabled:true,epoch:'test',browse:{initialView:'card',arrows:false,preheat:false}}]],
        warmPreview:async code=>{calls.push(code);return {url:'https://fixture.invalid/' + code};},
        preloadPreview:async()=>({blob:new Blob(['fixture'],{type:'image/png'})}),
    });
    const settingsModel = page.model;
    assert.equal(settingsModel.browseOptions().autoBoards,false);
    assert.equal(settingsModel.setBrowseOption('initialView','unexpected'),false);
    page.control('native-cockpit').click();
    const root = page.body.children.at(-1);
    const get = key => root.controls.get(key);
    assert.equal(get('mode-card').getAttribute('aria-pressed'),'true');
    assert.deepEqual(calls,[]);
    root.handlers.get('keydown')({key:'ArrowRight',target:get('next'),preventDefault(){assert.fail('disabled');}});
    assert.match(get('title').textContent,/^FIRST-1/);
    get('mode-preview').click();
    await new Promise(resolve=>setImmediate(resolve));
    assert.deepEqual(calls,['FIRST-1']);
    assert.equal(get('warm-count').hidden,true);
    get('close').click();
    assert.equal(settingsModel.setBrowseOption('nativeEntry',false),true);
    page.control('refresh').click();
    assert.equal(page.control('native-cockpit').hidden,true);
    assert.equal(page.list.children[0].querySelector('.laosiji-cockpit-start').hidden,true);
});

test('关闭资源库排序信号不取消黑名单和已看门槛', () => {
    const {model} = rankingPage();
    const works = new Map([
        ['A-1',{code:'A-1',url:'/a',tags:['Shared']}],
        ['B-1',{code:'B-1',url:'/b',tags:['Shared']}],
        ['C-1',{code:'C-1',url:'/c',tags:['Shared']}],
        ['D-1',{code:'D-1',url:'/d',tags:['Shared']}],
    ]);
    const library = new Map([['A-1',{favorite:true}],['C-1',{blocked:true}],['D-1',{watched:true}]]);
    const run = libraryTaste => model.rank(works,library,[],{event:[],feedback:[],libraryTaste,limit:4},()=>false,()=>0);
    assert.ok(run(true).find(work=>work.code==='B-1').score > run(false).find(work=>work.code==='B-1').score);
    assert.deepEqual([...run(false).map(work=>work.code)].sort(),['A-1','B-1']);
});

test('纯键盘可待看、改分和撤销，不劫持已聚焦按钮', () => {
    const page = rankingPage(['ONE-1','TWO-2']);
    page.list.children[0].querySelector('.laosiji-cockpit-start').click();
    const modal = page.body.children.at(-1);
    const get = name => modal.controls.get(name);
    const dispatch = (key,target=get('picture')) => {
        let prevented = false;
        modal.handlers.get('keydown')({key,target,preventDefault(){prevented=true;}});
        return prevented;
    };
    assert.equal(dispatch('Enter',new (get('next').constructor)('button')),false);
    assert.equal(dispatch(' '),true);
    assert.equal(page.values.get(page.key('saved.ONE-1')).saved,true);
    assert.equal(dispatch('Enter'),true);
    assert.equal(page.values.get(page.key('feedback.ONE-1')).action,'more');
    assert.equal(dispatch('z'),true);
    assert.equal(page.values.has(page.key('feedback.ONE-1')),false);
    assert.equal(dispatch('4'),true);
    assert.equal(page.values.get(page.key('review.ONE-1')).stars,4);
    assert.match(get('title').textContent,/^ONE-1/);
});

test('已读详情用完整分类替换列表推断，之后的部分标签不会覆盖它', () => {
    const {model} = rankingPage();
    const tags = Array.from({length: 8}, (_, i) => 'Detail ' + (i + 1));
    const full = model.mergeWork({tags: ['Inferred']}, {tags, tagsAuthoritative: true});
    assert.deepEqual([...full.tags], tags);
    const merged = model.mergeWork(full, {tags: ['Another inference']});
    assert.deepEqual([...merged.tags], tags);
    assert.equal(merged.tagsAuthoritative, true);
});

test('推荐驾驶舱串联本地后续作品，每次最多补 8 部，保留回看且不重复', async () => {
    const codes = Array.from({length: 29}, (_, index) => 'STREAM-' + String(index + 1).padStart(2, '0'));
    const page = rankingPage(codes, {continuous:true});
    page.control('cockpit').click();
    const cockpit = page.body.children[0];
    const get = name => cockpit.controls.get(name);
    const tick = () => new Promise(resolve => setImmediate(resolve));
    assert.equal(get('progress').textContent, '1 / 10');
    assert.equal(get('batch').hidden, true);
    const before = page.requests();
    const seen = new Set();
    for (let i = 1; i <= 29; i++) {
        await tick();
        const title = get('title').textContent;
        assert.ok(!seen.has(title), title);
        seen.add(title);
        if (i === 7) assert.equal(get('progress').textContent, '7 / 18');
        if (i === 15) assert.equal(get('progress').textContent, '15 / 26');
        if (i < 29) get('next').click();
    }
    assert.equal(get('progress').textContent, '29 / 29');
    assert.equal(get('next').disabled, true);
    assert.equal(page.requests(), before);
    get('previous').click();
    assert.equal(get('progress').textContent, '28 / 29');
});

test('待看接续只保存本机作品号，重载后恢复，处理完末尾可清除', () => {
    const prefix = 'laosijiRecommendations.data.v1.test.';
    const cursor = 'laosijiRecommendations.pendingResume.v1';
    const codes = ['SAVE-1','SAVE-2'];
    const seed = codes.map((code,index)=>[prefix+'saved.'+code,{code,saved:true,updatedAt:10-index}]);
    let page = rankingPage(codes,{seed});
    page.control('saved').click();
    page.control('resume').click();
    let get = name => page.body.children.at(-1).controls.get(name);
    get('next').click();
    assert.equal(page.values.get(cursor),'SAVE-2');
    get('close').click();
    page = rankingPage(codes,{seed:[...page.values]});
    page.control('saved').click();
    assert.equal(page.control('resume').textContent,'继续待看');
    page.control('resume').click();
    assert.match(get('title').textContent,/^SAVE-2/);
    get('finish-pending').click();
    assert.equal(page.values.get(cursor),'SAVE-1');
    get('finish-pending').click();
    assert.equal(page.values.has(cursor),false);
    get('undo').click();
    assert.equal(page.values.get(cursor),'SAVE-1');
});

test('快翻 A→B→A 时只允许本次 A 的异步结果上屏', async () => {
    const images = [], loaders = [];
    const page = rankingPage(['FIRST-1','NEXT-2'], {
        noPreview:true, cover:'https://example.invalid/cover.png',
        onCreate(tag, el) { if (tag === 'img') images.push(el); },
        warmPreview(code, live, focused) {
            return focused ? new Promise(resolve => loaders.push({code,resolve})) : Promise.resolve({});
        },
    });
    const flush = () => new Promise(resolve => setImmediate(resolve));
    page.list.children[0].querySelector('.laosiji-cockpit-start').click();
    const get = key => page.body.children.at(-1).controls.get(key);
    get('next').click();
    get('previous').click();
    assert.deepEqual(loaders.map(job=>job.code),['FIRST-1','NEXT-2','FIRST-1']);
    loaders[0].resolve({url:'https://example.invalid/stale.png'});
    loaders[1].resolve({url:'https://example.invalid/other.png'});
    await flush();
    assert.ok(!images.some(img=>/stale|other/.test(img.src || '')));
    loaders[2].resolve({url:'https://example.invalid/current.png'});
    await flush();
    const current = images.find(img=>img.src?.includes('current.png'));
    current.onload();
    assert.equal(get('picture').firstElementChild,current);
    assert.match(get('preview-timing').textContent,/画面就绪/);
});
test('active preview filter rechecks previous misses after cache is populated by another tab', async () => {
    let found = false;
    const page = rankingPage(['FIRST-1'], {route:'/search?q=needle',search:true,noPreview:true,
        readCachedPreview:async () => found ? Date.now()+30000 : 0});
    const [first] = page.list.children;
    page.filters.children[2].click();
    await new Promise(resolve=>setImmediate(resolve));
    page.runTimer();
    assert.equal(first.classList.contains('laosiji-result-filtered'),true);
    found = true;
    page.state.window.listeners.get('focus')();
    page.runTimer();
    await new Promise(resolve=>setImmediate(resolve));
    page.runTimer();
    assert.equal(first.classList.contains('laosiji-result-filtered'),false);
});

test('continuous recommendations can rewind to the first item after many additions', async () => {
    const codes = Array.from({length: 57}, (_, index) => 'LONG-' + String(index + 1).padStart(2, '0'));
    const page = rankingPage(codes, {continuous:true});
    page.control('cockpit').click();
    const cockpit = page.body.children[0], get = name => cockpit.controls.get(name);
    const tick = () => new Promise(resolve => setImmediate(resolve));
    const visited = [];
    for (let i = 0; i<codes.length; i++) {
        await tick();
        visited.push(get('title').textContent);
        if (i+1<codes.length) get('next').click();
    }
    assert.equal(new Set(visited).size,57);
    assert.equal(get('progress').textContent,'57 / 57');
    for (let i = codes.length-2; i>=0; i--) {
        assert.equal(get('previous').disabled,false,'cannot stop before returning to '+visited[i]);
        get('previous').click();
        assert.equal(get('title').textContent,visited[i]);
    }
    assert.equal(get('progress').textContent,'1 / 57');
    assert.equal(get('previous').disabled,true);
});

test('预览方案一次写入且保留窗口、键位、资源排序和未知设置；坏字段不会部分应用', () => {
    const settings = 'laosijiRecommendations.settings.v1';
    const page = rankingPage(['FIRST-1'], {
        seed:[[settings,{enabled:true,epoch:'test',browse:{arrows:false,libraryTaste:false,previewWindow:4,futureOption:'keep'}}]],
    });
    const m=page.model;
    assert.equal(m.previewProfile(),'');
    const before=page.writes.length;
    assert.equal(m.setBrowseOptions({preheat:false,previewWindow:99}),false);
    assert.equal(page.writes.length,before);
    assert.equal(m.browseOptions().preheat,true);
    assert.equal(m.setBrowseOptions(m.previewProfiles.saveData),true);
    assert.equal(page.writes.length,before+1);
    assert.equal(m.previewProfile(),'saveData');
    const state=page.values.get(settings);
    assert.equal(state.enabled,true);
    assert.equal(state.epoch,'test');
    assert.equal(state.browse.arrows,false);
    assert.equal(state.browse.libraryTaste,false);
    assert.equal(state.browse.previewWindow,4);
    assert.equal(state.browse.futureOption,'keep');
    assert.equal(page.requests(),0);
});


test('动态图未就绪只查下一部地址；急翻保留近处，停稳再补至窗口上限', async () => {
    let now=1000, serial=0;
    const timers=new Map(), images=[], lookups=[], bytes=[];
    const codes=Array.from({length:12},(_,i)=>'FLOW-'+String(i+1).padStart(2,'0'));
    const page=rankingPage(codes,{noPreview:true,
        performance:{now:()=>now},
        onCreate(tag,img){if(tag==='img')images.push(img);},
        onTimeout(callback,delay){timers.set(++serial,{callback,delay});return serial;},
        onClearTimeout(id){timers.delete(id);},
        warmPreview:async code=>{lookups.push(code);return {url:'https://fixture.invalid/'+code};},
        preloadPreview:async (url,live)=>{if(!live())return {};bytes.push(url.split('/').at(-1));
            return {blob:new Blob(['fixture'],{type:'image/png'})};},
    });
    const flush=()=>new Promise(resolve=>setImmediate(resolve));
    page.control('native-cockpit').click();
    const get=name=>page.body.children.at(-1).controls.get(name);
    await flush();
    assert.deepEqual(lookups,codes.slice(0,2));
    assert.deepEqual(bytes,[codes[0]]);
    images.filter(img=>typeof img.onload === 'function').at(-1).onload();
    await flush();
    assert.deepEqual(bytes,codes.slice(0,8));
    now+=100;
    get('next').click();
    await flush();
    images.filter(img=>typeof img.onload === 'function').at(-1).onload();
    await flush();
    assert.match(get('warm-count').textContent,/优先准备近处/);
    assert.deepEqual(bytes,codes.slice(0,8));
    now+=650;
    for(const {callback,delay} of [...timers.values()]) if(delay===650)callback();
    await flush();
    assert.doesNotMatch(get('warm-count').textContent,/优先准备近处/);
    assert.deepEqual(bytes,codes.slice(0,9));
    get('close').click();
});

test('驾驶舱确认旧大图失效后，手动重试排除已知坏地址并显示新图', async () => {
    const old = 'https://example.invalid/old.png', next = 'https://example.invalid/new.png';
    const reads = [], bytes = [], images = [];
    const page = rankingPage(['OLD-1'], {
        cachedPreview: () => old,
        onCreate(tag,img) { if (tag === 'img') images.push(img); },
        warmPreview: async (_code,_live,_priority,retry,exclude) => {
            reads.push([retry,exclude]); return {url:exclude === old ? next : old};
        },
        preloadPreview: async url => {
            bytes.push(url);
            return url === old ? {gone:true} : {blob:new Blob(['fixture'],{type:'image/png'})};
        },
    });
    page.list.children[0].querySelector('.laosiji-cockpit-start').click();
    const get = name => page.body.children.at(-1).controls.get(name);
    const flush = () => new Promise(resolve => setImmediate(resolve));
    await flush();
    assert.equal(get('retry').hidden,false);
    assert.deepEqual(bytes,[old]);
    get('retry').click();
    await flush();
    assert.deepEqual(reads.at(-1),[true,old]);
    assert.deepEqual(bytes,[old,next]);
    images.find(img=>String(img.src).startsWith('blob:')).onload();
    assert.equal(get('picture').dataset.kind,'sheet');
    get('close').click();
});

test('从推荐卡开始保留明确选中的作品，跳过队列内其他已处理作品，不改变原生顺序', () => {
    const page = rankingPage(['ONE-1','TWO-2','THR-3','FOUR-4','FIVE-5']);
    const codes = page.entries().map(card=>card.dataset.code);
    assert.equal(codes.length,5);
    const [anchor, saved, preference, watched, next] = codes;
    const now = Date.now();
    page.values.set(page.key('saved.'+anchor),{code:anchor,saved:true,updatedAt:now});
    page.values.set(page.key('saved.'+saved),{code:saved,saved:true,updatedAt:now});
    page.values.set(page.key('feedback.'+preference),{code:preference,action:'more',updatedAt:now});
    page.values.set(page.key('watch.'+watched),{code:watched,action:'watched',updatedAt:now});
    // Keep the painted shelf stable so this simulates a click before remote repaint.
    page.entries()[0].querySelector('.laosiji-cockpit-start').click();
    const get=name=>page.body.children.at(-1).controls.get(name);
    assert.equal(get('title').textContent.trim().split(' ')[0],anchor);
    assert.equal(get('progress').textContent,'1 / 2');
    get('next').click();
    assert.equal(get('title').textContent.trim().split(' ')[0],next);
    get('previous').click();
    assert.equal(get('title').textContent.trim().split(' ')[0],anchor);
    get('close').click();
    page.list.children[0].querySelector('.laosiji-cockpit-start').click();
    assert.equal(get('progress').textContent,'1 / 5');
});

test('演员推荐按明确偏好，类似演员排除共同作品并要求双方独立类别样本', () => {
    const model = rankingPage().model;
    const labels={a:'Anchor',b:'Co-star',c:'Indirect',d:'Similar',e:'Inherited only',f:'Blocked',g:'Male sample',h:'Unverified',i:'男優, 641 部影片',j:'One、Two',k:'Conflicting'};
    const gender={a:1,b:1,c:1,d:1,e:1,f:1,g:2,i:1,j:1,k:3};
    const work = (code,actorIds,tagsAuthoritative=true)=>[code,{code,actorIds,tags:['Sample'],tagsAuthoritative,
        actorLabels:Object.fromEntries(actorIds.map(id=>[id,labels[id]])),
        actorGenders:Object.fromEntries(actorIds.map(id=>[id,gender[id]]))}];
    const all = new Map([
        work('001',['a','b']),work('002',['b','c']),work('003',['a']),work('004',['a']),
        work('005',['d']),work('006',['d']),work('007',['e'],false),work('008',['e'],false),
        work('009',['f']),work('010',['f']),
        ...['g','h','i','j','k'].flatMap(id=>[work(id+'1',[id]),work(id+'2',[id])]),
    ]);
    const data={saved:[{code:'005',saved:true,updatedAt:1}],tag:[{code:'sample',label:'Sample',direction:'more'}]};
    const result=model.actorDiscovery(all,data,{anchor:'a',blockedActors:{f:true}});
    assert.deepEqual([...result.similar.map(x=>x.id)],['d']);
    assert.equal(result.similar[0].anchorSample,3);
    assert.equal(result.similar[0].sample,2);
    assert.equal(model.actorDiscovery(all,data).picks[0].id,'d');
    assert.deepEqual([...model.actorDiscovery(all,data,{anchor:'g'}).similar],[]);
    assert.deepEqual([...model.actorDiscovery(all,data,{anchor:'a',scope:'all',blockedActors:{f:true}}).similar.map(x=>x.id)].sort(),['d','g','h','k']);
    assert.equal(model.actorDiscovery(all,data).anchors.some(x=>['g','h','i','j','k'].includes(x.id)), false);
    assert.equal(model.mergeWork({actorGenders:{a:1}},{actorGenders:{a:2}}).actorGenders.a,3);
    assert.equal(model.mergeWork({actorGenders:{a:1}},{actorGenders:{b:2}}).actorGenders.a,1);
});


test('演员少推精确匹配站内 ID，影响下一批且和作品反馈、类别偏好独立', () => {
    const {model} = rankingPage();
    const muted = {code:'actor-a',label:'Aster',direction:'less'};
    const works = new Map([
        ['A-1',{code:'A-1',url:'/v/a1',actorIds:['actor-a'],actorNames:['Aster'],tags:['Amber']}],
        ['B-2',{code:'B-2',url:'/v/b2',actorIds:['actor-b'],actorNames:['Aster'],tags:['Amber']}],
    ]);
    const data = {event:[],feedback:[],actorPreference:[muted],tag:[],limit:2};
    const ranked = model.rank(works,new Map(),[],data,()=>false,()=>0);
    assert.deepEqual([...ranked.map(work=>work.code)],['B-2','A-1']);
    assert.match(ranked[1].reasons.join(' '),/已少推的演员 · Aster/);
    assert.equal(ranked[0].mutedActors.length,0);
    assert.equal(ranked[1].lessTags.length,0);
    assert.equal(model.rank(works,new Map(),[],{...data,feedback:[{code:'A-1',action:'dismiss'}]},()=>false).length,1);
});


test('清除显式偏好保留其他时期、待看、已看、评分、站内导入片单与自动学习', () => {
    const page = rankingPage();
    const key = page.key;
    const records = {
        'tag.amber':{code:'amber',label:'Amber'},
        'actorPreference.a1':{code:'a1',label:'Aster',direction:'less'},
        'list.manual':{code:'manual',manual:true},
        'feedback.ONE-1':{code:'ONE-1',action:'more'},
        'feedback.TWO-2':{code:'TWO-2',action:'dismiss'},
        'list.native':{code:'native',preferred:true},
        'feedback.SAVED-3':{code:'SAVED-3',action:'save'},
        'feedback.DONE-4':{code:'DONE-4',action:'watched'},
        'watch.DONE-5':{code:'DONE-5',action:'watched'},
        'review.RATE-6':{code:'RATE-6',stars:4},
        'event.one':{code:'ONE-1',updatedAt:Date.now()},
    };
    for (const [name,value] of Object.entries(records)) page.values.set(key(name),value);
    const other = page.model.dataKey('other','tag','amber');
    page.values.set(other,records['tag.amber']);
    assert.equal(page.model.clearExplicitPreferences('test').count,5);
    for (const name of Object.keys(records).slice(5)) assert.equal(page.values.get(key(name)),records[name]);
    assert.equal(page.values.has(other),true);
    assert.equal(page.model.clearExplicitPreferences('test').count,0);
});


test('待看跨页移除中间作品后，状态与右键导航指向同一部', async () => {
    const codes=['FIRST-1','SECOND-2','THIRD-3'];
    const prefix='laosijiRecommendations.data.v1.test.';
    const seed=codes.map((code,index)=>[prefix+'saved.'+code,{code,saved:true,updatedAt:3-index}]);
    const images=[];
    const page=rankingPage(codes,{
        seed,noPreview:true,
        onCreate(tag,img) {
            if(tag==='img') { img.decode=async()=>{}; images.push(img); }
        },
        warmPreview:async code=>({url:'https://fixture.invalid/'+code}),
        preloadPreview:async url=>url.endsWith('SECOND-2')
            ? {onDemandOnly:true} : {blob:new Blob(['fixture'],{type:'image/png'})},
    });
    page.control('saved').click();
    page.control('resume').click();
    const get=name=>page.body.children.at(-1).controls.get(name);
    const flush=()=>new Promise(resolve=>setImmediate(resolve));
    await flush();
    images.find(img=>typeof img.onload==='function' && String(img.src).startsWith('blob:')).onload();
    await flush();
    assert.match(get('warm-count').textContent,/^下一部（SECOND-2）大图仅按需查看/);
    page.values.set(prefix+'saved.SECOND-2',{code:'SECOND-2',saved:false,updatedAt:50});
    page.state.window.listeners.get('focus')();
    page.runTimer();
    assert.match(get('warm-count').textContent,/^下一部（THIRD-3）大图已解码/);
    get('next').click();
    assert.match(get('title').textContent,/^THIRD-3/);
    get('close').click();
});
