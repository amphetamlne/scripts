const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const artifact = fs.readFileSync(path.join(__dirname, '..', 'laosiji-new.js'), 'utf8');
const start = artifact.indexOf('function laosijiPreviewLoader(');
const end = artifact.indexOf('const laosijiRecommendations =', start);
assert.ok(start >= 0 && end > start);
const { laosijiPreviewLoader, laosijiPreviewBackground, laosijiPreviewViewport } =
    vm.runInNewContext(artifact.slice(start, end) +
        '({laosijiPreviewLoader, laosijiPreviewBackground, laosijiPreviewViewport})', { URL, setTimeout });
const tick = () => new Promise(resolve => setImmediate(resolve));

test('warm and manual previews share two slots and the per-code in-flight/cache entry', async () => {
    const keep = new Map(), starts = [], release = new Map();
    let active = 0, max = 0, thirdVisible = true;
    const get = laosijiPreviewLoader({
        read: async key => keep.get(key),
        write: async (key, value) => keep.set(key, { value, cachedAt: Date.now() }),
        sessionRead: () => '', sessionWrite() {},
        sources: () => ['sample'], wait: async () => {},
        makeBackground: live => ({ stopped: () => !live(), blocked: () => false, forSource: () => () => {} }),
        load: async (_source, code) => {
            starts.push(code);
            max = Math.max(max, ++active);
            await new Promise(resolve => release.set(code, resolve));
            active--;
            return 'https://fixture.invalid/' + code;
        },
    });
    const first = get('A-1', () => true), second = get('B-2', () => true);
    assert.equal(get('A-1'), first);
    const queued = get('C-3', () => thirdVisible);
    await tick();
    assert.deepEqual(starts, ['A-1', 'B-2']);
    assert.equal(max, 2);
    thirdVisible = false;
    release.get('A-1')();
    assert.equal((await first).url, 'https://fixture.invalid/A-1');
    assert.equal((await queued).url, '');
    release.get('B-2')();
    await second;
    assert.equal((await get('A-1', () => true)).url, 'https://fixture.invalid/A-1');
    assert.deepEqual(starts, ['A-1', 'B-2']);
});

test('viewport schedules only visible cards and does not start queued cards that left view', async () => {
    let observe, enabled = true;
    class Observer {
        constructor(callback) { observe = callback; }
        observe() {}
        unobserve() {}
    }
    const calls = [];
    const preheat = laosijiPreviewViewport({
        viewport: Observer, visiblePage: () => true, enabled: () => enabled,
        warm: (code, live) => new Promise(resolve => calls.push({code, live, resolve})),
    });
    const [a, b, c, unseen] = Array.from({length: 4}, () => ({isConnected: true}));
    const entry = (target, visibility) => ({target, isIntersecting: visibility, intersectionRatio: Number(visibility)});
    preheat.sync([[a, 'A-1'], [b, 'B-2'], [c, 'C-3'], [unseen, 'D-4']]);
    await tick();
    assert.equal(calls.length, 0);
    observe([entry(a, true), entry(b, true), entry(c, true)]);
    await tick();
    assert.deepEqual(calls.map(call => call.code), ['A-1', 'B-2']);
    observe([entry(a, false), entry(c, false)]);
    assert.equal(calls[0].live(), false);
    calls[0].resolve({});
    await tick();
    assert.equal(calls.length, 2);
    enabled = false;
    observe([entry(unseen, true)]);
    calls[1].resolve({});
    await tick();
    assert.equal(calls.length, 2);
});

test('automatic source fetches are allowlisted, anonymous, bounded and stop on limits', async () => {
    const calls = [];
    const waits = [];
    const background = laosijiPreviewBackground(async (url, options) => {
        calls.push({url, options});
        return url.endsWith('/restricted')
            ? {status: 429, finalUrl: url, responseHeaders: 'Retry-After: 30'}
            : {ok: true, status: 200, finalUrl: url, responseText: '<title>fixture</title>'};
    }, {now: () => 1000, wait: async ms => waits.push(ms)});
    const token = background(() => true);
    const get = token.forSource();
    await assert.rejects(get('https://fixture.invalid/unlisted'));
    const base = 'https://projectjav.com/';
    await get(base + 'search');
    await get(base + 'detail');
    await assert.rejects(get(base + 'extra'), /budget/);
    await assert.rejects(token.forSource()(base + 'restricted'), /stopped/);
    assert.equal(token.blocked(), true);
    await assert.rejects(background(() => true).forSource()(base + 'no-retry'));
    assert.equal(calls.length, 3);
    assert.ok(calls.every(({options}) => options.anonymous && options.redirect === 'error'));
    assert.deepEqual(waits, [0, 850, 1700]);
});
