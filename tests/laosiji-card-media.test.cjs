const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '../src/laosiji/javdb-card-media.js'), 'utf8');
const origin = 'https://example.invalid';
const work = code => ({ code, url: origin + '/v/' + code });
const a = work('A-1');
const b = work('B-2');
const tick = () => new Promise(resolve => setImmediate(resolve));
const event = { preventDefault() {}, stopPropagation() {} };

class NodeStub {
    children = [];
    dataset = {};
    open = true;
    isConnected = true;
    setAttribute() {}
    closest() { return null; }
    append(...nodes) {
        for (const node of nodes) node.parentElement = this;
        this.children.push(...nodes);
    }
    after(node) {
        const siblings = this.parentElement.children;
        siblings.splice(siblings.indexOf(this) + 1, 0, node);
        node.parentElement = this.parentElement;
    }
    querySelector(selector) { return this.children.find(node => '.' + node.className === selector); }
    replaceChildren(...nodes) { this.children = []; this.append(...nodes); }
}

function page({ status = 200, headers = {}, login = false, mismatch = false, images = [], redirected = false, timeout = false, payload = 'sample' } = {}) {
    const config = { enabled: true, epoch: 'one' };
    const calls = [];
    const accepted = [];
    const listeners = {};
    let active = 0;
    let peak = 0;
    const doc = {
        querySelector: () => login,
        querySelectorAll(selector) {
            assert.match(selector, /preview-images img/);
            return images.map(value => ({
                getAttribute: attr => attr === 'src' ? '/thumb/only.jpg' : null,
                closest: () => value ? { getAttribute: attr => attr === 'href' ? value : null } : null,
            }));
        },
    };
    const document = {
        addEventListener(type, callback) { listeners[type] = callback; },
        createElement(tag) {
            if (tag === 'template') return { content: doc };
            return new NodeStub();
        },
    };
    const sandbox = {
        document, window: document, location: { origin, href: origin + '/' },
        URL, Blob, AbortController, clearTimeout,
        setTimeout: timeout ? callback => queueMicrotask(callback) : setTimeout,
        FileReader: class {
            readAsDataURL(blob) { this.result = 'data:' + blob.type + ';base64,AA=='; this.onload(); }
        },
        async fetch(url, options) {
            calls.push(url);
            assert.equal(options.redirect, 'error');
            assert.equal(options.mode, 'same-origin');
            assert.equal(options.credentials, 'same-origin');
            peak = Math.max(++active, peak);
            try {
                await tick();
                options.signal.throwIfAborted();
                const type = url.startsWith(origin + '/v/') ? 'text/html' : 'image/jpeg';
                const response = new Response(payload, { status, headers: { 'Content-Type': type, ...headers } });
                return { status, url, redirected, headers: response.headers, body: response.body };
            } finally { active--; }
        },
    };
    const api = vm.runInNewContext(source + '\nlaosijiCardMedia', sandbox)({
        model: { config: () => config },
        readDetail(root, url) {
            assert.equal(root, doc);
            return { url, code: mismatch ? 'other' : url.split('/').pop(), tags: ['sample'] };
        },
        onWork(item, epoch, root) { assert.equal(root, doc); accepted.push([item.code, epoch]); },
    });
    function card(item) {
        const footer = new NodeStub();
        const metadata = new NodeStub();
        const save = new NodeStub();
        footer.append(new NodeStub(), metadata, save);
        api.bind(footer, item, true);
        api.bind(footer, item, true);
        assert.equal(footer.children.length, 4);
        assert.equal(footer.children[3], save);
        const panel = footer.children[2];
        const [summary, message, grid] = panel.children;
        return { panel, message, grid, click: () => summary.onclick(event), load: () => api.load(item, config.epoch, metadata), metadata };
    }
    return { api, card, doc, config, calls, accepted, listeners, peak: () => peak };
}

test('binding is inert, detail and image requests coalesce across cards, and reopening uses memory', async () => {
    const p = page({ images: ['/original/1.jpg', '/original/2.jpg', '/original/3.jpg'] });
    const left = p.card(a);
    const duplicate = p.card(a);
    const right = p.card(b);
    await tick();
    assert.deepEqual(p.calls, []);
    const results = await Promise.all([left.click(), duplicate.click(), left.load(), right.click()]);
    assert.equal(results[2], '已读取本片资料');
    assert.equal(p.peak(), 1);
    assert.deepEqual(p.calls, [a.url, b.url, origin + '/original/1.jpg']);
    assert.deepEqual(p.accepted, [[a.code, 'one'], [b.code, 'one']]);
    assert.equal(left.grid.children.length, 2);
    assert.equal(duplicate.grid.children.length, 2);
    assert.match(left.grid.children[0].src, /^data:image\/jpeg/);
    await left.grid.children[1].children[1].onclick(event);
    assert.deepEqual(p.calls, [a.url, b.url, origin + '/original/1.jpg', origin + '/original/2.jpg']);
    await left.click();
    await left.click();
    assert.equal(p.calls.length, 4);
});

test('already loaded details are passive and external images never load', async () => {
    const p = page({ images: ['https://external.invalid/sample.jpg', 'data:image/png,raw', null] });
    p.api.remember(a, p.doc);
    const left = p.card(a);
    await left.click();
    assert.match(left.message.textContent, /没有找到原站提供的剧照大图/);
    assert.deepEqual(p.calls, []);
    for (const url of [origin + '/other', 'https://external.invalid/v/a', 'javascript:noop()']) {
        assert.equal(await p.card({ code: 'C', url }).load(), '暂无可用详情');
    }
    assert.deepEqual(p.calls, []);
});

test('closing one consumer preserves the other, queued closed cards never start', async () => {
    const p = page({ images: ['/thumb/1'] });
    const left = p.card(a);
    const right = p.card(b);
    const jobs = [left.click(), left.load(), right.click()];
    await Promise.resolve();
    await right.click();
    await left.click();
    assert.equal((await Promise.all(jobs))[1], '已读取本片资料');
    assert.deepEqual(p.calls, [a.url]);
    assert.equal(left.grid.children.length, 0);
});

test('pause, detach, navigation and metadata collapse cancel active and queued work', async () => {
    for (const action of ['pause', 'detach', 'pagehide', 'close']) {
        const p = page();
        const cards = [p.card(a), p.card(b)];
        const jobs = cards.map(card => card.load());
        await Promise.resolve();
        assert.equal(p.calls.length, 1);
        if (action === 'pause') p.config.enabled = false;
        if (action === 'detach') cards.forEach(card => card.metadata.isConnected = false);
        if (action === 'close') cards.forEach(card => card.metadata.open = false);
        if (action === 'pagehide') p.listeners.pagehide();
        p.api.cleanup();
        assert.deepEqual(await Promise.all(jobs), ['已取消', '已取消']);
        assert.deepEqual(p.accepted, []);
        assert.equal(p.calls.length, 1);
    }
});

test('denial, login, unexpected detail and Retry-After all stop the shared queue without retries', async () => {
    for (const options of [{ status: 401 }, { status: 403 }, { status: 429 }, { headers: { 'Retry-After': '120' } },
        { redirected: true }, { mismatch: true }, { login: true }, { headers: { 'Content-Type': 'application/json' } }]) {
        const p = page(options);
        const [first, second] = await Promise.all([p.card(a).load(), p.card(b).load()]);
        assert.match(first, /停止|不支持|不匹配|未提供/);
        assert.match(second, /暂停/);
        assert.match(await p.card(a).load(), /暂停/);
        assert.deepEqual(p.calls, [a.url]);
        assert.deepEqual(p.accepted, []);
    }
});

test('collapsing during the first detail image never queues the next', async () => {
    const p = page({ images: ['/thumb/1.jpg', '/thumb/2.jpg'] });
    p.api.remember(a, p.doc);
    const left = p.card(a);
    const pending = left.click();
    await Promise.resolve();
    await Promise.resolve();
    await left.click();
    await pending;
    assert.deepEqual(p.calls, [origin + '/thumb/1.jpg']);
    assert.ok(left.grid.children[0].hidden);
});

test('timeout aborts the active fetch and holds the rest of the queue', async () => {
    const p = page({ timeout: true });
    const results = await Promise.all([p.card(a).load(), p.card(b).load()]);
    assert.match(results[0], /超时/);
    assert.match(results[1], /暂停/);
    assert.deepEqual(p.calls, [a.url]);
    assert.deepEqual(p.accepted, []);
});

test('oversized original without Content-Length stops before the next image', async () => {
    const p = page({ images: ['/thumb/1.jpg', '/thumb/2.jpg'], payload: 'x'.repeat(4 * 1024 * 1024 + 1) });
    p.api.remember(a, p.doc);
    const left = p.card(a);
    await left.click();
    assert.deepEqual(p.calls, [origin + '/thumb/1.jpg']);
    assert.match(left.message.textContent, /过大/);
    assert.ok(left.grid.children[0].hidden);
});
