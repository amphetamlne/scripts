const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const root = path.join(__dirname, '..');
const bootstrap = fs.readFileSync(path.join(root,'src/laosiji/bootstrap.js'),'utf8');
const legacy = fs.readFileSync(path.join(root,'src/laosiji/legacy.js'),'utf8');
const theater = bootstrap.slice(bootstrap.indexOf('function laosijiSupjavEmbedKind('), bootstrap.indexOf('// Foreground and warmup'));
const overlay = legacy.slice(0, legacy.indexOf('if (!laosijiSubtitleEmbedKind'));
assert.match(theater,/function laosijiWebTheater/);
assert.ok(theater.includes('function laosijiPlaybackPathCode'));
assert.ok(overlay.includes('rememberSubtitle'));
const origin = 'https://missav123.com';
const demo = origin + '/cn/demo-461-uncensored-leak';
const bare = origin + '/cn/fixture-602';
const javrate = 'https://www.javrate.com/movie/detail/fixture.html';
const rateFrame = 'https://www.javrate.com/player/v2';
const supjav = 'https://supjav.com/12345.html';
const relay = 'https://frame.supremejav.com/supjav.php';
const player = 'https://frame.fc2stream.tv/fixture';
(async () => {
    const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--disable-gpu']});
    try {
        const context = await browser.newContext({offline:true,serviceWorkers:'block',viewport:{width:1000,height:720}});
        const page = await context.newPage();
        page.setDefaultTimeout(4500);
        const errors = [], network = [];
        page.on('pageerror',error=>errors.push(error.message));
        await context.route('**/*',route => {
            const url = route.request().url();
            network.push(url);
            const fixtures = {
                [javrate]: '<iframe allowfullscreen src="' + rateFrame + '" style="width:640px;height:360px"></iframe>',
                [rateFrame]: '<input type=range aria-label="站内进度">',
                [supjav]: '<title>DEMO-461 | Fixture</title><iframe src="' + relay + '" style="width:640px;height:360px"></iframe>',
                [relay]: '<iframe src="' + player + '" style="width:500px;height:250px"></iframe>',
                [player]: '<video style="width:480px;height:230px"></video>',
            };
            if (Object.hasOwn(fixtures,url)) return route.fulfill({contentType:'text/html; charset=utf-8',body:'<!doctype html>'+fixtures[url]});
            if (url !== demo && url !== bare) return route.abort();
            const layout = url === demo
                ? '<section id="player" style="width:640px"><div class="video-wrapper" style="height:320px"><video style="width:100%;height:100%"></video></div><div class="player-controls" style="height:33px"><input type=range aria-label="进度"></div></section>'
                : '<video style="width:640px;height:360px"></video>';
            return route.fulfill({contentType:'text/html; charset=utf-8',body:'<!doctype html><title>Offline fixture</title>'+layout});
        });
        async function configure() {
            await page.evaluate(() => {
                const payload = {code:'demo-461-uncensored-leak',title:'Fixture subtitles',ext:'srt',
                    content:'1\n00:00:00,000 --> 00:00:02,000\nSynthetic subtitle\n'};
                const values = new Map([['laosijiSubtitle.latest.v1', payload]]);
                const attach = Element.prototype.attachShadow;
                window.fixtureShadow = new WeakMap();
                Element.prototype.attachShadow = function(options) {
                    const layer = attach.call(this, options);
                    fixtureShadow.set(this, layer);
                    return layer;
                };
                Object.assign(window,{
                    GM_getValue:(key,fallback)=>values.get(key) ?? fallback,
                    GM_setValue:(key,data)=>values.set(key,data), GM_listValues:()=>[...values.keys()],
                    GM_deleteValue:key=>values.delete(key), GM_addValueChangeListener(){}, GM_registerMenuCommand(){},
                });
            });
            await page.evaluate('void 0;\n'+theater+'\n'+overlay);
        }
        await page.goto(demo);
        await configure();
        const anchor = page.locator('#player[data-laosiji-web-theater]');
        const progress = page.getByRole('slider',{name:'进度'});
        await anchor.waitFor();
        await progress.waitFor();
        const bar = page.locator('[data-laosiji-web-theater-controls]');
        const bounds = await bar.boundingBox();
        assert.ok(bounds.y + bounds.height <= 721 && bounds.y >= 680, JSON.stringify(bounds));
        const subtitle = page.locator('[data-laosiji-subtitle-host]');
        await subtitle.waitFor({state:'attached'});
        await page.waitForFunction(() => {
            const host = document.querySelector('[data-laosiji-subtitle-host]');
            return fixtureShadow.get(host)?.textContent?.includes('Fixture subtitles');
        });
        await page.evaluate(() => {
            history.pushState({},'', '/cn/demo-461-9');
            window.dispatchEvent(new PopStateEvent('popstate'));
        });
        await page.waitForFunction(() => {
            const host = document.querySelector('[data-laosiji-subtitle-host]');
            return fixtureShadow.get(host)?.textContent?.includes('等待此视频的字幕');
        });
        await page.getByRole('button',{name:'退出网页全屏'}).click();
        assert.equal(await bar.count(),0);
        assert.equal(await page.locator('.player-controls > input').count(),1);
        await page.goto(bare);
        await configure();
        const video = page.locator('video');
        await page.locator('video[data-laosiji-web-theater]').waitFor();
        assert.equal(await video.evaluate(node=>node.controls),true);
        await page.getByRole('button',{name:'退出网页全屏'}).click();
        assert.equal(await video.evaluate(node=>node.controls),false);
        await page.goto(javrate);
        await configure();
        const frame = page.locator('iframe[src$="/player/v2"]');
        const rateProgress = page.frameLocator('iframe').getByRole('slider',{name:'站内进度'});
        await page.getByRole('button',{name:'网页全屏',exact:true}).waitFor();
        assert.equal(await frame.getAttribute('data-laosiji-web-theater'),null);
        assert.equal(await rateProgress.isVisible(),true);
        await page.getByRole('button',{name:'网页全屏',exact:true}).click();
        assert.notEqual(await frame.getAttribute('data-laosiji-web-theater'),null);
        await page.getByRole('button',{name:'退出网页全屏'}).click();
        assert.equal(await frame.getAttribute('data-laosiji-web-theater'),null);
        assert.equal(await rateProgress.isVisible(),true);
        assert.deepEqual(errors,[]);
        assert.deepEqual(network,[demo,bare,javrate,rateFrame]);
        const payload = {code:'DEMO-461', title:'Fixture subtitles',ext:'srt',
            content:'1\n00:00:00,000 --> 00:00:02,000\nSynthetic subtitle\n'};
        await page.addInitScript(({payload,source}) => {
            const values = new Map([['laosijiSubtitle.latest.v1',payload]]);
            const attach = Element.prototype.attachShadow;
            window.fixtureShadow = new WeakMap();
            Element.prototype.attachShadow = function(options) {
                const layer = attach.call(this,options); fixtureShadow.set(this,layer); return layer;
            };
            Object.assign(window,{
                GM_getValue:(key,fallback)=>values.get(key) ?? fallback,
                GM_setValue:(key,data)=>values.set(key,data), GM_listValues:()=>[...values.keys()],
                GM_deleteValue:key=>values.delete(key), GM_addValueChangeListener(){}, GM_registerMenuCommand(){},
            });
            (0,eval)(source);
        }, {payload,source:"const laosijiRecommendations = { monitorPlayback(){} };\n"+theater+'\n'+overlay});
        await page.goto(supjav);
        const playbackFrame = page.frames().find(f=>f.url()===player);
        assert.ok(playbackFrame, 'offline player was loaded');
        await playbackFrame.waitForFunction(() => fixtureShadow.get(document.querySelector('[data-laosiji-subtitle-host]'))
            ?.textContent?.includes('Fixture subtitles'));
        assert.deepEqual(errors,[]);
        assert.deepEqual(network,[demo,bare,javrate,rateFrame,supjav,relay,player]);
        console.log('PASS: offline playback variants, Javrate theater opt-in, and SupJav relay subtitle attachment');
    } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
