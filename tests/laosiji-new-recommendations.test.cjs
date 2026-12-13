const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'laosiji-new.js'), 'utf8');
const start = source.indexOf('const laosijiRecommendations = (() => {');
const cockpit = source.indexOf('function laosijiRecommendationCockpit(', start);
const shelf = source.indexOf('function laosijiJavdbRecommendations(', cockpit);
const end = source.indexOf('const laosijiSubtitleOverlay =', shelf);
assert.ok(start >= 0 && start < cockpit && cockpit < shelf && shelf < end);
const app = new vm.Script(source.slice(start, cockpit) + source.slice(shelf, end)
    + '\nlaosijiJavdbRecommendations(deps);', { filename: 'laosiji-new.js (recommendations)' });

class Element {
    constructor(tag) {
        this.tag = tag;
        this.children = [];
        this.dataset = {};
        this.style = { setProperty() {} };
        this.attributes = new Map();
        this.controls = new Map();
    }
    append(...items) { this.children.push(...items); }
    replaceChildren(...items) { this.children = items; }
    setAttribute(name, value) { this.attributes.set(name, value); }
    addEventListener() {}
    querySelector(selector) {
        const key = selector.match(/^\[data-rec="([^"]+)"\]$/)?.[1];
        return key ? this.controls.get(key) || null : null;
    }
    set innerHTML(html) {
        for (const [, key] of html.matchAll(/data-rec="([^"]+)"/g)) this.controls.set(key, new Element('control'));
    }
}

function rankingPage(codes = ['FC2-PPV-12345', 'OTHER-42']) {
    const settings = 'laosijiRecommendations.settings.v1';
    const prefix = 'laosijiRecommendations.data.v1.test.';
    const values = new Map([[settings, { enabled: true, epoch: 'test' }]]);
    const writes = [];
    let requests = 0;
    for (const code of [...codes, 'OFFPAGE-42']) {
        values.set(prefix + 'work.' + code, { code, tags: code === '12345' ? [] : ['sample'], updatedAt: Date.now() });
    }
    const location = new URL('https://javdb.com/rankings?tag=fc2');
    const listed = codes.map((code, index) => ({
        code,
        querySelector(selector) {
            return selector.includes('a[href') ? { getAttribute: () => '/v/sample' + index } : null;
        },
        getClientRects: () => [1],
    }));
    let root;
    const list = { querySelectorAll: () => listed, before(element) { root = element; root.isConnected = true; } };
    const window = { addEventListener() {} };
    window.top = window;
    const deps = {
        resource: {
            getState: () => ({}), isWorkBlacklisted: () => false, whenReady: async () => {},
        },
        list: () => list, getCode: card => card.code, readScore: () => ({}),
        applyCardLayout() {}, hideCoverPreview() {},
    };
    const state = {
        location, window, deps, URL, URLSearchParams, crypto, performance,
        document: { createElement: tag => new Element(tag), querySelector: () => null, addEventListener() {} },
        IntersectionObserver: class { observe() {} disconnect() {} },
        MutationObserver: class { observe() {} },
        setInterval() {}, clearTimeout() {}, setTimeout() {},
        GM_addValueChangeListener() {},
        GM_getValue(key, fallback) { return values.get(key) ?? fallback; },
        GM_listValues: () => [...values.keys()],
        GM_setValue(key, value) { writes.push(key); values.set(key, value); },
        GM_deleteValue(key) { values.delete(key); },
        fetch: async () => { requests++; return { ok: false }; },
        AbortSignal,
    };
    app.runInNewContext(state);
    const control = name => root.controls.get(name);
    const entries = () => control('cards').children;
    function button(code, label) {
        const card = entries().find(node => node.dataset.code === code);
        assert.ok(card, code);
        const btn = card.children.flatMap(node => node.children || []).find(node => node.tag === 'button' && node.textContent === label);
        assert.ok(btn, label);
        return btn;
    }
    return {
        control, button, entries, writes, requests: () => requests,
        key: type => prefix + type, values, state,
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
    page.button(code, '不感兴趣').onclick();
    assert.equal(page.values.get(page.key('feedback.' + code)).action, 'dismiss');
    assert.equal(page.entries().some(card => card.dataset.code === code), false);
    page.control('undo').onclick();
    assert.equal(page.values.get(page.key('saved.' + code)).saved, true);
    assert.ok(page.button(code, '已加入待看'));
});
