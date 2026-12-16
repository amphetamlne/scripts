const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const artifact = fs.readFileSync(path.join(__dirname, '..', 'laosiji-new.js'), 'utf8');
const start = artifact.indexOf('function laosijiPreviewReferencePath(');
const end = artifact.indexOf('const laosijiRecommendations =', start);
assert.ok(start >= 0 && end > start);
const { laosijiPreviewLoader, laosijiPreviewBackground, laosijiPreviewIntent } =
    vm.runInNewContext(artifact.slice(start, end) +
        '({laosijiPreviewLoader, laosijiPreviewBackground, laosijiPreviewIntent})', { URL, Blob, AbortController, AbortSignal, setTimeout });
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

test('only cover click or deliberate hover schedules a list preview; opening cockpit cancels it', async () => {
    const agenda = new Map(), calls = [];
    let id = 0, enabled = true, prunes = 0;
    const preheat = laosijiPreviewIntent({
        now: () => 0, visiblePage: () => true, enabled: () => enabled,
        prune: () => { prunes++; },
        set: (run, delay) => { agenda.set(++id, {run,delay}); return id; },
        clear: key => agenda.delete(key),
        warm: async (code, live, priority) => { calls.push({code,live,priority}); return {}; },
    });
    const flush = delay => {
        for (const [key, timer] of agenda) if (timer.delay === delay) { agenda.delete(key);timer.run(); }
    };
    assert.equal(calls.length,0);
    preheat.enter('FAST-1',()=>true);
    preheat.leave('FAST-1');
    flush(180);
    assert.equal(calls.length,0);
    preheat.enter('HOVER-2',()=>true);
    flush(180);
    assert.deepEqual(calls.map(call=>call.code),['HOVER-2']);
    preheat.click('CLICK-3',()=>true);
    assert.equal(calls[0].live(),false);
    assert.equal(calls[1].priority,true);
    preheat.leave('CLICK-3');
    assert.equal(calls[1].live(),true);
    enabled = false;
    preheat.suspend();
    assert.equal(calls[1].live(),false);
    preheat.enter('OFF-4',()=>true);
    flush(180);
    assert.equal(calls.length,2);
    assert.ok(prunes >= 3);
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

test('ordinary redirect does not create an access-limit cooldown or get followed', async () => {
    const calls = [];
    let stopped = 0;
    const guards = laosijiPreviewBackground(async (url, options) => {
        calls.push({url, options});
        return {status:302, finalUrl:url, responseHeaders:'Location: https://projectjav.com/alternative'};
    }, {now:()=>1000,wait:async()=>{},loadStop:()=>0,loadPace:()=>0,saveStop:until=>{stopped=until;}});
    const guard = guards(()=>true,()=>1);
    await assert.rejects(guard.forSource()('https://projectjav.com/fixture'), /temporarily unavailable/);
    assert.equal(calls.length,1);
    assert.equal(calls[0].options.redirect,'error');
    assert.equal(guard.retryAt(),0);
    assert.equal(stopped,0);
    assert.equal(guard.softPause(),true);
});

test('entering cockpit gives the single slot to the current work; stale homepage work is aborted, not marked limited', async () => {
    let home = true, active = 0, peak = 0;
    const calls = [], controls = new Map(), cache = new Map(), stops = [];
    const request = url => {
        const code = url.split('/').at(-1);
        calls.push(code);
        peak = Math.max(peak, ++active);
        let complete;
        const promise = new Promise(resolve => { complete = value => { active--; resolve(value); }; });
        promise.abort = () => complete({status:0,error:{kind:'abort'}});
        controls.set(code, () => complete({status:200,ok:true,finalUrl:url,responseText:'fixture'}));
        return promise;
    };
    const makeBackground = laosijiPreviewBackground(request, {
        wait:async()=>{},loadStop:()=>0,loadPace:()=>0,saveStop:until=>stops.push(until),
    });
    const get = laosijiPreviewLoader({
        read:async key=>cache.get(key),write:async(key,value)=>cache.set(key,value),
        sessionRead:()=>'',sessionWrite(){},sources:()=>['projectjav'],wait:async()=>{},makeBackground,
        load:async (_source,code,transport)=>{
            try { await transport('https://projectjav.com/'+code); return 'https://projectjav.com/'+code+'.png'; }
            catch { return ''; }
        },
    });
    const a = get('HOME-1',()=>home), b = get('HOME-2',()=>home);
    await tick();
    assert.deepEqual(calls,['HOME-1']);
    home = false;
    const next = get('CURRENT-3',()=>!home,true);
    get.prune();
    assert.equal((await a).blocked,false);
    await b;
    await tick();
    assert.deepEqual(calls,['HOME-1','CURRENT-3']);
    assert.equal(peak,1);
    assert.deepEqual(stops,[]);
    assert.equal(cache.size,0);
    controls.get('CURRENT-3')();
    assert.match((await next).url,/CURRENT-3/);
    await tick();
    home = true;
    const same = get('SAME-4',()=>home);
    await tick();
    home = false;
    assert.equal(get('SAME-4',()=>!home,true),same);
    get.prune();
    assert.equal(active,1);
    controls.get('SAME-4')();
    assert.match((await same).url,/SAME-4/);
    assert.equal(calls.filter(code=>code==='SAME-4').length,1);
});

test('manual retry rechecks a cached miss but still honors the server stop', async () => {
    const misses=new Map([['thumb_preview_v1_RETRY-1',{value:{url:'',source:null},cachedAt:Date.now()}]]);
    const calls=[];
    let blocked=true;
    const get=laosijiPreviewLoader({
        read:async key=>misses.get(key),write:async(key,value)=>misses.set(key,{value,cachedAt:Date.now()}),
        sessionRead:()=>'',sessionWrite(){},sources:()=>['known'],wait:async()=>{},
        makeBackground:live=>({stopped:()=>blocked || !live(),blocked:()=>blocked,forSource:()=>()=>{}}),
        load:async (_source,code)=>{calls.push(code);return 'https://fixture.invalid/sheet.png';},
    });
    assert.equal((await get('RETRY-1')).url,'');
    assert.equal((await get.retry('RETRY-1',()=>true)).blocked,true);
    assert.equal(calls.length,0);
    blocked=false;
    assert.equal((await get.retry('RETRY-1',()=>true)).url,'https://fixture.invalid/sheet.png');
    assert.equal((await get.retry('RETRY-1',()=>true)).url,'https://fixture.invalid/sheet.png');
    assert.deepEqual(calls,['RETRY-1']);
});

test('known nonbufferable image uses no wire slot or 1200ms pacing budget; server stop still wins', async () => {
    let now = 1000, blocked = false;
    const waits = [], requests = [];
    const RealDate = Date;
    class Clock extends RealDate { static now() { return now; } }
    const loader = vm.runInNewContext(artifact.slice(start,end) + 'laosijiPreviewLoader', {
        URL, Blob, AbortController, AbortSignal, setTimeout, Date:Clock,
    });
    const get = loader({read:async()=>null, write:async()=>{}, sessionRead:()=>'', sessionWrite(){},
        sources:()=>['fixture'],
        wait:async ms=>{ waits.push(ms); now += ms; },
        makeBackground:()=>{
            return {stopped:()=>blocked, blocked:()=>blocked,
                acceptsImage:()=>false, forSource:()=>()=>assert.fail('nonbufferable should not be fetched')};
        },
        load:async (_source, code)=>{ requests.push([code,now]); return 'https://fixture.invalid/sheet.jpg'; },
    });
    await get('FIX-1');
    const img = await get.image('https://fixture.invalid/sheet.jpg',()=>true,true,'fixture');
    assert.equal(img.onDemandOnly,true);
    assert.equal(now,1000);
    await get('FIX-2');
    assert.deepEqual(requests,[['FIX-1',1000],['FIX-2',2200]]);
    assert.deepEqual(waits,[0,1200]);
    blocked = true;
    const paused = await get.image('https://fixture.invalid/sheet.jpg',()=>true,true,'fixture');
    assert.equal(paused.onDemandOnly,undefined);
    assert.equal(paused.blocked,true);
    assert.equal(now,2200);
});

test('three-source lookup rejects neighboring numbers and does not identify detail pages from related entries', () => {
    const a=artifact.indexOf('const nr={sources:');
    const b=artifact.indexOf(';const laosijiLoadPreview=',a);
    assert.ok(a>=0 && b>a);
    const nr=vm.runInNewContext(artifact.slice(start,end) + artifact.slice(a,b) + ';nr', {
        URL, Blob, AbortController, AbortSignal, setTimeout,
        ue:{getFc2Number(value){return /^(?:fc2[\s_-]*(?:ppv[\s_-]*)?)?(\d{6,9})$/i.exec(value)?.[1];}},
    });
    const wrong={href:'/movie/fix-1000-next',text:'FIX-1000'};
    const right={href:'/movie/fix100-good',text:'FIX-100'};
    assert.equal(nr.pickMatchingDetailLink([wrong,right],'FIX-100'),right);
    assert.equal(nr.isCodeMatched('prefixfix-100', 'FIX-100'), false);
    assert.equal(nr.isCodeMatched('FIX－100 Preview', 'FIX-100'), true);
    assert.equal(nr.isCodeMatched('/poster/A9Test-123_sample.jpg', 'A9TEST-123'), true);
    assert.equal(nr.isJavfreePreviewImage('https://img.fixture.invalid/fix-1000-1080p.jpg','FIX-100'),false);
    assert.equal(nr.isJavfreePreviewImage('https://img.fixture.invalid/fix-100-1080p.jpg','FIX-100'),true);
    assert.equal(nr.isCodeMatched('/movie/FC2PPV1234567_some', '1234567'),true);
    assert.equal(nr.isCodeMatched('/movie/FC2PPV12345678_some', '1234567'),false);
    assert.equal(nr.isCodeMatched('123456-789 sample', '123456-789'), true);
    const fake = (title,heading) => ({
        querySelector(sel) { return {textContent:sel==='title'?title:heading}; },
        querySelectorAll() { return [{textContent:'Related: FIX-100'}]; },
        body:{textContent:'Related: FIX-100'},
    });
    assert.equal(nr.isDetailMatched(fake('FIX-1000', 'FIX-1000'), 'https://fixture.invalid/movie/item-0?searchTerm=FIX-100','FIX-100'),false);
    assert.equal(nr.isDetailMatched(fake('Fixture feature', 'FIX 100'), 'https://fixture.invalid/movie/item-0','FIX-100'),true);
});

test('JavStore fetches the exact result, not the first partial or a lookalike host', async () => {
    const a=artifact.indexOf('const nr={sources:');
    const b=artifact.indexOf(';const laosijiLoadPreview=',a);
    const callLog=[];
    class FixtureParser {
        parseFromString(body) {
            if (body==='search') return {
                querySelectorAll:()=>[
                    'https://lookalikejavstore.net/fix-100.html',
                    '/something-fix-1000.html',
                    '/2026/fixture-fix100.html',
                ].map(href=>({getAttribute:()=>href})),
            };
            return {
                querySelector:sel=>sel==='title'?{textContent:'FIX-100'}:null,
                querySelectorAll:()=>[{textContent:'CLICK HERE',href:'https://img.fixture.invalid/fix-100.webp'}],
            };
        }
    }
    const nr=vm.runInNewContext(artifact.slice(start,end) + artifact.slice(a,b) + ';nr', {
        URL, Blob, AbortController, AbortSignal, setTimeout,
        ue:{getFc2Number:()=>''}, st:()=>{}, DOMParser:FixtureParser,
    });
    const result=await nr.javstore('FIX-100', async url=>{
        callLog.push(url);
        return {responseText:url.includes('?q=')?'search':'detail'};
    });
    assert.equal(result,'https://img.fixture.invalid/fix-100.webp');
    assert.deepEqual(callLog,['https://javstore.net/search?q=FIX-100','https://javstore.net/2026/fixture-fix100.html']);
});

test('cold lookup/image diagnostics separate task queue and deliberate pacing without changing request times', async () => {
    let time=1000;
    const order=[], values=new Map();
    const RealDate=Date;
    class Clock extends RealDate { static now() { return time; } }
    const lib=vm.runInNewContext(artifact.slice(start,end)+'({laosijiPreviewLoader,laosijiPreviewBackground})',{
        URL,Blob,AbortController,AbortSignal,setTimeout,Date:Clock,
    });
    const wait=async ms=>{time+=ms;};
    const source='https://projectjav.com/';
    const makeBackground=lib.laosijiPreviewBackground(async url=>{
        order.push([url,time]);
        if(url.endsWith('.jpg')){
            time+=50;
            return {status:200,ok:true,finalUrl:url,responseHeaders:'Content-Type: image/jpeg',response:new Uint8Array([1,2,3]).buffer};
        }
        time+=20;
        return {status:200,ok:true,finalUrl:url,responseText:'fixture'};
    },{now:()=>time,wait,loadStop:()=>0,loadPace:()=>0});
    const get=lib.laosijiPreviewLoader({read:async key=>values.get(key),write:async (key,value)=>{
        values.set(key,{value,cachedAt:time});
    },sessionRead:()=>'',sessionWrite(){},sources:()=>['projectjav'],wait,makeBackground,
        load:async(_source,_code,request)=>{await request(source+'search');await request(source+'detail');return source+'preview.jpg';},
    });
    const lookup=await get('NEW-101');
    assert.equal(lookup.queueMs,0);
    assert.equal(lookup.pacingMs,1180);
    const picture=await get.image(lookup.url,()=>true,true,lookup.source);
    assert.equal(picture.queueMs,0);
    assert.equal(picture.pacingMs,1180);
    assert.equal(picture.blob.size,3);
    assert.deepEqual(order,[[source+'search',1000],[source+'detail',2200],[source+'preview.jpg',3400]]);
    assert.equal((await get('NEW-101')).pacingMs,undefined,'persistent addresses do not keep prior timings');
});

test('only an explicitly excluded dead URL is skipped across positive caches and guarded providers', async () => {
    const old = 'https://fixture.invalid/old.jpg', fresh = 'https://fixture.invalid/new.jpg';
    let stopped = false;
    const calls = [];
    const cache = new Map([['thumb_preview_v1_A-1',{cachedAt:Date.now(),value:{url:old,source:'first'}}]]);
    const get = laosijiPreviewLoader({
        read: async key=>cache.get(key), write:async (key,value)=>cache.set(key,{value,cachedAt:Date.now()}),
        sessionRead:()=>old, sessionWrite(){}, sources:()=>['first','second'], wait:async()=>{},
        makeBackground:()=>({stopped:()=>stopped,blocked:()=>stopped,forSource:()=>async()=>({gone:true})}),
        load:async (source,_code,_request,excluded)=>{
            calls.push([source,excluded]); return source==='first'?old:fresh;
        },
    });
    assert.equal((await get('A-1')).url,old);
    assert.equal((await get.image(old,()=>true,true)).gone,true);
    assert.deepEqual(calls,[]);
    stopped=true;
    assert.equal((await get.retry('A-1',()=>true,old)).blocked,true);
    assert.deepEqual(calls,[]);
    stopped=false;
    assert.equal((await get.retry('A-1',()=>true,old)).url,fresh);
    assert.deepEqual(calls,[['first',old],['second',old]]);
});


test('cockpit uses two slots across different sources, with current work and same-source limits', async () => {
    const roots = ['https://javfree.me/', 'https://projectjav.com/'];
    const sources = [];
    const wire = [];
    const release = new Map();
    let live = 0, peak = 0;
    const wait = async () => {};
    const background = laosijiPreviewBackground(async (url, opts) => {
        assert.equal(opts.anonymous, true);
        wire.push(url);
        peak = Math.max(peak, ++live);
        const status = await new Promise(resolve => release.set(url,resolve));
        live--;
        return {status,ok:status===200,finalUrl:url,responseHeaders: status === 429 ? 'Retry-After: 90' : ''};
    }, {wait, now:()=>1000, loadStop:()=>0,saveStop(){},loadPace:()=>0,savePace(){}});
    const get = laosijiPreviewLoader({
        read:async ()=>null, write:async ()=>{}, sessionRead:()=>'',sessionWrite(){}, wait,
        sources:()=>roots, makeBackground:background,
        async load(source,code,request) {
            sources.push([source,code]);
            try { await request(source+code); return source+code+'.jpg'; }
            catch { return ''; }
        },
    });
    const current = get.cockpit('A',()=>true,true);
    const neighbor = get.cockpit('B',()=>true,false);
    const later = get.cockpit('C',()=>true,false);
    const focused = get.cockpit('D',()=>true,true);
    await tick();
    assert.deepEqual(wire,[roots[0]+'A',roots[1]+'B']);
    assert.equal(peak,2);
    release.get(roots[0]+'A')(200);
    await current;
    await tick();
    assert.deepEqual(wire,[roots[0]+'A',roots[1]+'B',roots[0]+'D']);
    release.get(roots[0]+'D')(429);
    assert.equal((await focused).blocked,true);
    release.get(roots[1]+'B')(200);
    assert.equal((await neighbor).url,'');
    assert.equal((await later).blocked,true);
    assert.equal(wire.length,3);
    assert.equal(peak,2);

    const sharedWire = [];
    const sharedRelease = new Map();
    const same = laosijiPreviewBackground(async url => {
        sharedWire.push(url);
        await new Promise(resolve=>sharedRelease.set(url,resolve));
        return {status:200,ok:true,finalUrl:url};
    },{wait, now:()=>1000, loadStop:()=>0,loadPace:()=>0});
    const first = same(()=>true).forSource()(roots[0]+'first');
    const secondUrl = 'https://www.javfree.me/second';
    const second = same(()=>true).forSource()(secondUrl);
    await tick();
    assert.deepEqual(sharedWire,[roots[0]+'first']);
    sharedRelease.get(roots[0]+'first')();
    await first;
    await tick();
    assert.deepEqual(sharedWire,[roots[0]+'first',secondUrl]);
    sharedRelease.get(secondUrl)();
    await second;
});


test('request start reservations and recovery deadlines are monotonic across two sources', async () => {
    for (const lateStatus of [200,429]) {
        let clock = 10000, saved = 0;
        const releases = new Map(), pacing = [], wire = [];
        const bg = laosijiPreviewBackground(async url => {
            wire.push([url,clock]);
            return new Promise(resolve=>releases.set(url,(status,retry)=>resolve({
                status,ok:status===200,finalUrl:url,responseHeaders:retry ? 'Retry-After: '+retry : '',
            })));
        },{now:()=>clock, wait:async ms=>{
            if (ms) await new Promise(resolve=>pacing.push([ms,resolve]));
        },loadStop:()=>0,saveStop:value=>saved=value,loadPace:()=>0});
        const a='https://javfree.me/a', b='https://projectjav.com/b';
        const older=bg(()=>true).forSource()(a).catch(()=>null);
        const newer=bg(()=>true).forSource()(b).catch(()=>null);
        await tick();
        assert.deepEqual(wire,[[a,10000]]);
        assert.equal(pacing.length,1);
        assert.equal(pacing[0][0],1200);
        clock=11200;
        pacing.shift()[1]();
        await tick();
        assert.deepEqual(wire,[[a,10000],[b,11200]]);
        releases.get(b)(429,30);
        await newer;
        assert.equal(saved,41200);
        releases.get(a)(lateStatus,lateStatus===429 ? 1 : 0);
        await older;
        assert.equal(saved,41200);
        await assert.rejects(bg(()=>true).forSource()(b),/cooling down/);
        clock=41201;
        const recovery=bg(()=>true).forSource()(b);
        await tick();
        releases.get(b)(200);
        assert.equal((await recovery).status,200);
        assert.equal(saved,0);
    }
});
