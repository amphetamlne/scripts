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
        '({laosijiPreviewLoader, laosijiPreviewBackground, laosijiPreviewViewport})', { URL, Blob, setTimeout });
const tick = () => new Promise(resolve => setImmediate(resolve));

test('one slot, manual and focused jobs promote the existing queue entry without duplicating it', async () => {
    const keep = new Map(), starts = [], release = new Map();
    let active = 0, max = 0, thirdVisible = true, foreground = true;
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
    await tick();
    const queued = get('C-3', () => thirdVisible);
    const ahead = get('D-4', () => true);
    assert.equal(get('D-4', () => foreground, true), ahead);
    assert.equal(get('A-1'), first);
    // A late promotion of the current in-flight job must not start a duplicate
    // or demote the queued user's next preview.
    await tick();
    assert.deepEqual(starts, ['A-1']);
    assert.equal(max, 1);
    thirdVisible = false;
    release.get('A-1')();
    assert.equal((await first).url, 'https://fixture.invalid/A-1');
    assert.equal((await queued).url, '');
    await tick();
    assert.deepEqual(starts, ['A-1', 'D-4']);
    foreground = false;
    release.get('D-4')();
    await ahead;
    await tick();
    assert.deepEqual(starts, ['A-1', 'D-4', 'B-2']);
    release.get('B-2')();
    await second;
    assert.equal((await get('A-1', () => true)).url, 'https://fixture.invalid/A-1');
    assert.equal(max, 1);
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
    assert.deepEqual(waits, [0, 1200, 2400]);
});


test('access limits stop queued and manual previews even when the user prioritizes one', async () => {
    let clock = 1000, stop;
    const calls = [];
    const cache = new Map([['CACHED', 'https://fixture.invalid/cached.svg']]);
    let unblockTransport;
    const blockedResponse = new Promise(resolve => { unblockTransport = resolve; });
    const makeBackground = laosijiPreviewBackground(async (url, options) => {
        calls.push({url, options});
        return blockedResponse;
    }, {now: () => clock, wait: async () => {}, loadStop: () => undefined, saveStop: value => { stop = value; }});
    const get = laosijiPreviewLoader({
        read: async () => undefined, write: async () => assert.fail('block must not be cached as a miss'),
        sessionRead: code => cache.get(code), sessionWrite: () => assert.fail('no result'),
        sources: () => ['sample', 'another'], wait: async () => {}, makeBackground,
        load: async (source, code, request) => {
            try { await request('https://projectjav.com/' + source + '/' + code); } catch {}
        },
    });
    const background = get('A-1', () => true);
    await tick();
    const focused = get('B-2', () => true, true);
    const manual = get('C-3');
    unblockTransport({status: 429, responseHeaders: 'Retry-After: 900'});
    assert.equal((await background).blocked, true);
    assert.equal((await focused).blocked, true);
    assert.equal((await focused).retryAt, 901000);
    assert.equal((await manual).blocked, true);
    assert.equal((await get('CACHED')).url, cache.get('CACHED'));
    clock += 300001;
    assert.equal((await get('NEW')).blocked, true);
    assert.equal(stop, 901000);
    assert.equal(calls.length, 1);
    assert.equal(calls[0].options.anonymous, true);
    assert.equal(calls[0].options.redirect, 'error');
});


test('rotate the first source on new lookups while keeping fallbacks serial', async () => {
    const calls = [];
    const queue = laosijiPreviewLoader({
        read: async () => undefined, write: async () => {}, sessionRead: () => '', sessionWrite() {},
        sources: () => ['red', 'green', 'blue'], wait: async () => {},
        makeBackground: live => ({stopped: () => !live(), blocked: () => false, forSource: () => () => {}}),
        load: async (source, code) => {
            calls.push(source + ':' + code);
            return source === 'red' && code === 'B-2' ? '' : 'https://fixture.invalid/preview';
        },
    });
    for (const id of ['A-1', 'B-1', 'C-1', 'B-2']) await queue(id);
    assert.deepEqual(calls, ['red:A-1', 'green:B-1', 'blue:C-1', 'red:B-2', 'green:B-2']);
});


test('binary preheat and lookup share one guarded slot; unknown image hosts and oversized bodies are not fetched or cached', async () => {
    const starts = [];
    const known = 'https://projectjav.com/image.jpg';
    let complete;
    const response = new Promise(resolve => { complete = resolve; });
    const makeBackground = laosijiPreviewBackground(async (url, options) => {
        starts.push({url, options});
        if (url.endsWith('large.jpg')) {
            options.onprogress({loaded:5 * 1024 * 1024});
            return {status:0, ok:false};
        }
        await response;
        return {status:200, ok:true, finalUrl:url, responseHeaders:'Content-Type: image/jpeg', response:new Uint8Array([1,2,3]).buffer};
    }, {loadStop:()=>0,loadPace:()=>0,wait:async()=>{}});
    const get = laosijiPreviewLoader({read:async()=>null,write:async()=>{},sessionRead:()=>'',sessionWrite(){},
        sources:()=>['test'], load:async (source, code) => { starts.push({code}); return 'https://fixture.invalid/known'; },
        makeBackground, wait:async()=>{},
    });
    const img = get.image(known, () => true);
    assert.equal(get.image(known, () => true,true), img);
    await tick();
    const lookup = get('TEST-1', () => true, true);
    await tick();
    assert.equal(starts.length, 1);
    assert.equal(starts[0].options.anonymous, true);
    assert.equal(starts[0].options.responseType, 'arraybuffer');
    complete();
    assert.equal((await img).blob.size, 3);
    assert.equal((await lookup).url, 'https://fixture.invalid/known');
    assert.equal(starts[1].code, 'TEST-1');
    assert.equal((await get.image('https://images.fixture.invalid/sheet.jpg', () => true)).blob, undefined);
    assert.equal(starts.length, 2);
    const large = await get.image('https://projectjav.com/large.jpg', () => true);
    assert.equal(large.blob, undefined);
    assert.equal(large.blocked, false, 'local cap is not a server rejection');
});

test('Retry-After pauses all traffic; recovery starts with current only and gradually shortens spacing', async () => {
    let time = 1000, pace, calls = [];
    let cooling;
    const makeBackground = laosijiPreviewBackground(async url => {
        calls.push({url,time});
        if (url.endsWith('/rate')) return {status:429,responseHeaders:'Retry-After: 600',finalUrl:url};
        return {status:200,ok:true,finalUrl:url,responseText:'ok'};
    }, {now:()=>time,wait:async delay=>{time += delay;},loadStop:()=>0,loadPace:()=>0,
        saveStop:until=>{cooling=until;},savePace:value=>{pace=value;}});
    const current = makeBackground(()=>true,()=>9);
    const preheat = makeBackground(()=>true,()=>0);
    const base = 'https://projectjav.com/';
    await assert.rejects(current.forSource()(base+'rate'), /stopped/);
    assert.equal(cooling,601000);
    assert.equal(pace,3600);
    time = 501000;
    await assert.rejects(current.forSource()(base+'early'));
    time = cooling;
    await assert.rejects(preheat.forSource()(base+'queued'));
    assert.equal(calls.length,1);
    await current.forSource()(base+'resume');
    assert.equal(cooling,0);
    for (let i=0; i<3; i++) await preheat.forSource()(base+'ok'+i);
    assert.equal(pace,2880);
    assert.ok(calls.slice(2).every((item,i) => item.time-calls[i+1].time >= 3600));
});


test('来自既有三源的外部 CDN 只能走浏览器 CORS，拒绝后不会继续探测同域', async () => {
    const cross = [];
    const guardFactory = laosijiPreviewBackground(async()=>assert.fail('未知 CDN 不能调用特权请求'), {
        loadStop:()=>0,loadPace:()=>0,wait:async()=>{},
        corsRequest:async url=>{
            cross.push(url);
            if (url.includes('reject')) throw Error('CORS blocked');
            return {status:200,ok:true,finalUrl:url,blob:new Blob(['fixture'],{type:'image/jpeg'})};
        },
    });
    const guard = guardFactory(()=>true);
    const good = 'https://cdn.fixture.example.org/frame.jpg';
    assert.equal(guard.acceptsImage(good,undefined),false);
    assert.equal(guard.acceptsImage(good,'unverified'),false);
    assert.equal(guard.acceptsImage('https://192.168.1.10/frame.jpg','javfree'),false);
    assert.equal(guard.acceptsImage('https://cdn.fixture.example.org:999/frame.jpg','javfree'),false);
    assert.equal(guard.acceptsImage(good,'javfree'),true);
    assert.equal((await guard.forSource('image','javfree')(good)).blob.size,7);
    const reject = 'https://reject.fixture.example.org/frame.jpg';
    assert.equal((await guard.forSource('image','javfree')(reject)).onDemandOnly,true);
    assert.equal(guard.acceptsImage('https://reject.fixture.example.org/other.jpg','javfree'),false);
    assert.deepEqual(cross,[good,reject]);
});

test('503 without Retry-After slows the shared lane but does not embargo a focused retry', async () => {
    let time = 1000, savedStop = 0;
    const calls = [];
    const guard = laosijiPreviewBackground(async url => {
        calls.push({url,time});
        return url.endsWith('/transient') ? {status:503,finalUrl:url}
            : {status:200,ok:true,finalUrl:url,responseText:'fixture'};
    }, {now:()=>time,wait:async delay=>{time += delay;},loadStop:()=>0,loadPace:()=>0,
        saveStop:until=>{savedStop=until;},savePace:()=>{}});
    const before = guard(()=>true,()=>1);
    const base = 'https://projectjav.com/';
    await assert.rejects(before.forSource()(base+'transient'), /temporarily unavailable/);
    assert.equal(before.softPause(),true);
    assert.equal(before.retryAt(),0);
    assert.equal(savedStop,0);
    const background = guard(()=>true,()=>0);
    assert.equal(background.stopped(),true);
    await assert.rejects(background.forSource()(base+'no-auto'));
    const focused = guard(()=>true,()=>2);
    assert.equal(focused.stopped(),false);
    await focused.forSource()(base+'user');
    assert.equal(calls.length,2);
    assert.ok(calls[1].time - calls[0].time >= 3600);
    time += 20000;
    await background.forSource()(base+'resume');
    assert.equal(calls.length,3);
});
