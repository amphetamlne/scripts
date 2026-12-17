// Optional offline integration test: CHROMIUM_PATH=/path/to/chromium node tests/laosiji-popup.browser.cjs
// Requires a local Playwright installation. No downloads, no real pages.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const source = fs.readFileSync(path.join(__dirname, '..', 'laosiji-new.js'), 'utf8');
function segment(first, after) {
    const start = source.indexOf(first);
    const end = source.indexOf(after, start);
    assert.ok(start !== -1 && end > start, first);
    return source.slice(start, end);
}
const app = [
    'void 0;',
    segment('function laosijiPreviewLoader(', 'const laosijiRecommendations = (() => {'),
    segment('const laosijiRecommendations = (() => {', 'const laosijiSubtitleOverlay ='),
    segment('const Vi=(()=>{', 'et.expose("__LAOSIJI_DIALOG_OPEN_DETAIL__"'),
    segment('function laosijiJavdbWorkAnchor(', 'Wc.init();'),
].join('\n').replaceAll('javdb\\d*\\.com', 'fixture\\.invalid');
const css = source.split('\n').filter(line =>
    /^\.(jav-card-grid|jav-card|jav-card-cover|jav-card-link|javdb-card-grid|javdb-card-grid \.item \.javdb-card-link\.box)\{/.test(line)
).join('\n');
assert.match(css, /\.jav-card-link\{display:flex/);
const origin = 'https://fixture.invalid';
const category = '<a href="/tags?c1=7">Azure</a>';
const additional = ['Gold', 'Amber', 'Copper', 'Indigo', 'Ivory', 'Lilac', 'Slate'].map((label, i) =>
    ' <a href="/tags?c1=' + (i + 8) + '">' + label + '</a>').join('');
const row = '<div class="panel-block"><strong>類別</strong><span class="value">' + category +
    additional + '</span></div>';
const detailFacts = '<div class="panel-block"><strong>日期:</strong><span class="value">2026-10-10</span></div>'
    + '<div class="panel-block"><strong>時長:</strong><span class="value">90 分鐘</span></div>';
const detail = `<section class="movie-panel-info" data-code="TEST-01">${detailFacts}
    <div class="panel-block first-block"><span class="value">TEST-01</span></div>
    <div class="panel-block"><a class="actor-female" href="/actors/a1">Aster</a>
        <a class="actor-female" href="/actors/b2">Birch</a></div>
    <div class="panel-block jav-actor-info"><span class="jav-actor-entry" data-actor-id="a1">
        <strong class="jav-actor-name">Aster:</strong><span class="jav-actor-facts">190cm</span>
    </span></div><a href="/v/item2">Next</a></section>`;
const card = id => `<article class="item jav-card javdb-grid-card" data-code="TEST-0${id}">
    <a class="box jav-card-link javdb-card-link" href="/v/item${id}">
        <div class="cover jav-card-cover javdb-cover-frame"></div>
        <div class="video-title">TEST-0${id}</div>
    </a>${id === 1 ? category + additional : ''}</article>`;
const list = `<style>${css}</style><div class="movie-list jav-card-grid javdb-card-grid"
    style="--jav-card-columns:2">${card(1)}${card(2)}</div>`;

// Only storage, application services and layout helpers are stubs. The dialog
// capture listener, iframe load callback, model and card renderers run in Chromium.
function services(seed) {
    const data = new Map(seed ?? [
        ['laosijiRecommendations.settings.v1', { enabled: true, epoch: 'test', browse:{autoCategories:false} }],
        ['laosijiRecommendations.data.v1.test.work.TEST-02', { code: 'TEST-02', tags: ['Silver'], updatedAt: Date.now() }],
    ]);
    window.previewFixture = { blocked: true, retryAt: Date.now() + 300000 };
    window.resourceOpenLog = [];
    window.previewIntents = [];
    const getCode = card => card?.matches('.item') ? card.dataset.code : undefined;
    Object.assign(window, {
        GM_getValue: (key, fallback) => structuredClone(data.get(key) ?? fallback),
        GM_setValue: (key, value) => data.set(key, structuredClone(value)),
        GM_listValues: () => [...data.keys()], GM_deleteValue: key => data.delete(key),
        GM_addValueChangeListener() {},
        Q: { dialogOpenDetail: true }, n: f => f, or: f => e => e.key === 'Escape' && f(e),
        Xe: (id, textContent) => document.head.append(Object.assign(document.createElement('style'), { id, textContent })),
        rt: text => text, hn() {}, gn() {}, Be: console.error, Tn: { hide() {} },
        ue: { extractCode: text => text.match(/TEST-\d+/)?.[0] }, at: { getCardCode: getCode },
        deps: {
            resource: {
                getState: () => window.fixtureLibrary || {}, getSourceAdapter: () => null,
                getWorkFlags: item => ({favorite:!!item.favorite, blocked:!!item.blocked}),
                isWorkBlacklisted: work => !!window.fixtureLibrary?.works?.[work.code]?.blocked,
                whenReady: async () => {},
                open: view => window.resourceOpenLog.push(view),
            },
            actorInfoEnabled: () => true, panelCode: panel => panel.querySelector('.first-block .value')?.textContent,
            list: (doc = document) => doc.querySelector('.movie-list'), getCode, readScore: () => ({}),
            detailCode: () => 'TEST-01', applyCardLayout() {}, hideCoverPreview() {}, cachedPreview: () => '',
            warmPreview: async (code, live) => { window.previewIntents.push(code); return window.previewFixture; },
            attachCardTools(card) {
                const slot = card.querySelector('.javdb-card-tools');
                if (!slot) return;
                const bar = document.createElement('span'); bar.className = 'jav-card-quick-actions';
                const button = document.createElement('button'); button.textContent = 'Fixture Quick Action';
                button.onclick = () => { window.quickActionCode = getCode(card); };
                bar.append(button); slot.append(bar);
            },
            shortcutGroups: code => [{label:'站点',items:[
                {label:'Fixture A',url:'https://launcher.invalid/search?q='+code},
                {label:'Fixture B',url:'https://launcher.invalid/info/'+code},
                {label:'Reject',url:'javascript:void(0)'},
            ]}, {key:'video',label:'视频站',items:[
                {label:'Video A',url:'https://launcher.invalid/a/'+code},
                {label:'Video B',url:'https://launcher.invalid/b/'+code},
            ]}],
        },
    });
}

async function run(browser) {
    const context = await browser.newContext({ offline: true, serviceWorkers: 'block', viewport: { width: 920, height: 800 } });
    const requests = [];
    const errors = [];
    const page = await context.newPage();
    page.setDefaultTimeout(3500);
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
    const popup = origin + '/v/item1?hideNav=1';
    const next = origin + '/v/item2';
    const native = origin + '/tags?c1=8';
    const standalone = origin + '/v/item1';
    const results = origin + '/search?q=needle&type=1';
    const daily = origin + '/rankings/movies?type=daily';
    const daily2 = daily + '&page=2';
    const weekly = origin + '/rankings/movies?type=weekly';
    const chartTop = origin + '/rankings/movies?type=top';
    const month = origin + '/rankings/movies?type=monthly';
    const chartNav = `<nav><div class="navbar-menu">
        <a href="${daily}">日榜</a><a href="${weekly}">周榜</a><a href="${month}">月榜</a>
        <a href="${chartTop}">TOP 250</a></div></nav>`;
    const chartCards = (...ids) => '<div class="movie-list jav-card-grid javdb-card-grid">'
        + ids.map(card).join('') + '</div>';
    const genre = origin + '/tags?c1=7';
    const third = origin + '/v/item3';
    const sheet = origin + '/sheet.svg';
    const secondSheet = origin + '/second-sheet.svg';
    const photos = [origin + '/one.png', origin + '/two.png'];
    const thirdStill = origin + '/third-still.png';
    const pixel = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=', 'base64');
    const documents = new Map([
        [third, detail.replaceAll('TEST-01', 'TEST-03').replace('</section>', row + '</section>') +
            '<div class="tile-images preview-images"><a href="/one.png"><img data-src="/thumb-a.png"></a><a href="/two.png"><img src="/thumb-b.png"></a><img src="/thumb-c.png"></div>'],
        [origin + '/', list],
        [results, '<form action="/search"><input name="q" value="needle"></form>'
            + '<div style="height:1100px"></div>' + list + '<div style="height:1800px"></div>'],
        [popup, detail],
        [origin + '/v/item2?hideNav=1', '<section class="movie-panel-info"><div class="panel-block first-block"><span class="value">TEST-02</span></div>' + row + '</section>'],
        [standalone, detail.replace('</section>', row + '</section>')],
        [genre, '<main>Category</main>'],
        [next, '<section class="movie-panel-info" data-code="TEST-02">' +
            '<div class="panel-block first-block"><span class="value">TEST-02</span></div>' +
            row.replace('Azure', 'Silver') + detailFacts + '</section>'],
        [native, '<main>Tag index</main>'],
        [daily, chartNav + chartCards(2,1) + `<a class="pagination-next" href="${daily2}">下一页</a>`],
        [daily2, chartNav + chartCards(3)],
        [weekly, chartNav + chartCards(2,3)],
    ]);
    const continuationDelays = new Map(), onRequestArrival = new Map();
    await context.route('**/*', async route => {
        const url = route.request().url();
        requests.push(url);
        onRequestArrival.get(url)?.();
        if (continuationDelays.has(url)) await continuationDelays.get(url);
        if (url === sheet || url === secondSheet) return route.fulfill({contentType: 'image/svg+xml',
            body: '<svg xmlns="http://www.w3.org/2000/svg" width="1500" height="3100"><rect width="1500" height="3100" fill="#335"/></svg>'});
        if (photos.includes(url) || url === thirdStill || /^https:\/\/fixture\.invalid\/buffer\/TEST-0[123]\.png$/.test(url))
            return route.fulfill({ contentType: 'image/png', body: pixel });
        if (!documents.has(url)) return route.abort();
        return route.fulfill({ contentType: 'text/html; charset=utf-8', body: '<!doctype html>' + documents.get(url) });
    });
    const seedState = () => page.evaluate(() => GM_listValues().map(key => [key, GM_getValue(key)]));
    const hydrate = async (seed, bufferEnabled = false) => {
        await page.evaluate(services, seed);
        if (bufferEnabled === 'preview-index') await page.evaluate(() => {
            window.localPreviewIndex = {};
            deps.readCachedPreview = async code => window.localPreviewIndex[code] || 0;
        });
        else if (bufferEnabled) await page.evaluate(mode => {
            window.fixtureBufferedBytes = [];
            window.fixturePreviewLookups = [];
            const exactNext = ['next-demand','next-decode'].includes(mode);
            const blobs = new WeakMap(), urls = new Map();
            window.fixtureDecoded = [];
            let nextCode;
            if (exactNext) {
                const create = URL.createObjectURL.bind(URL);
                URL.createObjectURL = blob => {
                    const url = create(blob);
                    if (blobs.has(blob)) urls.set(url,blobs.get(blob));
                    return url;
                };
                const decode = HTMLImageElement.prototype.decode;
                HTMLImageElement.prototype.decode = async function () {
                    const code = urls.get(this.src);
                    if (mode === 'next-decode' && code && code === nextCode) {
                        await new Promise(resolve=>{window.fixtureReleaseNextDecode=resolve;});
                    }
                    await decode.call(this);
                    if (code) window.fixtureDecoded.push(code);
                };
            }
            deps.preloadPreview = async (url, live, focused) => {
                if (!live() || mode === 'native-fallback' || mode === 'native-no-address') return {};
                window.fixtureBufferedBytes.push(url);
                const code = new URL(url).pathname.split('/').at(-1).replace(/\.png$/, '');
                if (mode === 'next-demand' && code === nextCode) return {onDemandOnly:true};
                if (focused && ['delay-preview','demand-preview'].includes(mode) && window.fixtureBufferedBytes.length === 1) {
                    await new Promise(resolve=>{ window.fixtureReleaseImage=resolve; });
                    if (!live()) return {};
                    if (mode === 'demand-preview') return {onDemandOnly:true};
                }
                const png = atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=');
                const blob = new Blob([Uint8Array.from(png, c=>c.charCodeAt(0))], {type:'image/png'});
                blobs.set(blob,code);
                return {blob,pacingMs:120};
            };
            if (mode === 'demand-preview') deps.displayPreview = async (display,live) => {
                if (live()) await display(new AbortController().signal);
                return {};
            };
            deps.warmPreview = async (code,_live,focused) => {
                window.fixturePreviewLookups.push({code,focused});
                if (exactNext && !focused && !nextCode) {
                    window.fixtureNeighborCode = nextCode = code;
                }
                if (mode === 'demand-preview' && focused && window.fixturePreviewLookups.length === 1) {
                    return {url:location.origin+'/sheet.svg',source:'javfree'};
                }
                if (mode === 'miss-then-warm' && code === 'TEST-01') return {};
                if (mode !== 'native-no-address') return {url:'https://fixture.invalid/buffer/' + (mode === 'shared-preview' && ['TEST-091','TEST-092'].includes(code) ? 'shared' : code) + '.png',
                    source:code === 'TEST-093' ? 'https://unverified.example/private' : code === 'TEST-02' ? 'projectjav' : 'javfree', pacingMs:40};
                if (code === 'TEST-084') await new Promise(resolve => setTimeout(resolve, 1050));
                return {};
            };
        }, bufferEnabled);
        await page.evaluate(app + '\nVi.sync(); deps.openTools = (anchor, inlineHost, onClose) => Vi.open(anchor, { inlineHost, onClose, cockpitCode: anchor.dataset.cockpitCode }); laosijiJavdbRecommendations(deps); window.fixtureWorkbench = () => laosijiOpenBrowseWorkbench();');
    };
    const visit = async (url, bufferEnabled = false) => {
        const seed = page.url() === 'about:blank' ? null : await seedState();
        await page.goto(url);
        await hydrate(seed, bufferEnabled);
    };
    await visit(origin + '/');
    const ordinary = page.locator('.movie-list > .item[data-code="TEST-01"]');
    const rec = page.locator('.laosiji-rec-card[data-code="TEST-01"]');
    const tag = (card, name) => card.locator('.laosiji-list-tags > button.laosiji-list-tag').filter({ hasText: name });
    const save = card => card.locator('button').filter({ hasText: '加入待看' });
    const pressed = async (node, value) => assert.equal(await node.getAttribute('aria-pressed'), String(value));
    const frame = page.frameLocator('.jav-dialog-open-frame');
    const popupTag = label => frame.locator('.laosiji-detail-tag-preferences > button').filter({ hasText: label });
    const choose = async (surface, chip, action) => {
        const extra = await chip.evaluate(node => !!node.closest('.laosiji-card-extra-tags'));
        if (extra && !await chip.isVisible()) await surface.locator('.laosiji-card-metadata > summary').click();
        await chip.click();
        const editor = surface.locator('.laosiji-tag-editor');
        await editor.getByRole('button', {name: action, exact: true}).click();
        assert.equal(await chip.getAttribute('aria-expanded'), 'false');
    };
    const popupSave = frame.locator('button.laosiji-popup-save');
    const open = async card => {
        await card.locator('.jav-card-cover').click();
        await frame.locator('html.jav-dialog-popup-page').waitFor({ state: 'attached' });
        await frame.locator('.movie-panel-info').evaluate((panel, html) => panel.insertAdjacentHTML('beforeend', html), row);
        assert.equal(await frame.locator('a[href*="/tags?"]').first().getAttribute('href'), '/tags?c1=7');
    };
    await page.locator('.movie-list').evaluate((grid, html) => grid.insertAdjacentHTML('beforeend', html), card(3));
    await page.locator('.movie-list > .item[data-code="TEST-03"] .laosiji-list-preferences').waitFor();
    assert.deepEqual(errors, []);
    const checkBounds = async target => {
        const bounds = await target.evaluate(card => {
            const footer = card.querySelector('.laosiji-list-preferences');
            return [card.getBoundingClientRect().bottom, footer?.getBoundingClientRect().bottom];
        });
        assert.ok(bounds[0] + 1 >= bounds[1], 'card / footer bottoms: ' + bounds);
    };
    const checkActionBar = async (card, oneLine) => {
        const entry = card.getByRole('button', {name:'从这张开始'});
        const actions = card.locator('.laosiji-feedback-actions button');
        const bar = await card.locator('.laosiji-card-actions').boundingBox();
        const launch = await entry.boundingBox();
        const first = await actions.first().boundingBox();
        assert.ok(launch.x >= bar.x && launch.x + launch.width <= bar.x + bar.width + 1);
        assert.ok(Math.abs(launch.height - first.height) <= 1, 'launch and feedback controls share height');
        if (oneLine) {
            assert.ok(Math.abs(launch.y - first.y) <= 1, 'launch and feedback controls share their row');
            assert.ok(launch.x + launch.width <= first.x, 'no collision');
        }
        assert.equal(await entry.evaluate(el => el.parentElement.parentElement.classList.contains('laosiji-card-actions')), true);
    };
    await checkBounds(ordinary);
    await checkBounds(rec);
    await rec.getByRole('button', {name:'Fixture Quick Action'}).click();
    assert.equal(await page.evaluate(() => window.quickActionCode), 'TEST-01');
    assert.equal(await page.locator('.jav-dialog-open-frame').count(),0);
    for (const target of [rec,ordinary]) assert.equal(await target.locator('.jav-card-quick-actions').count(),1);
    await page.setViewportSize({ width: 1912, height: 914 });
    await page.locator('.movie-list').evaluate(grid => grid.style.setProperty('--jav-card-columns', '5'));
    await checkActionBar(ordinary, true);
    await checkActionBar(rec, true);
    for (const item of [ordinary, rec]) {
        assert.ok((await item.locator('.laosiji-list-dense').boundingBox()).height <= 88);
    }
    assert.ok((await page.locator('.movie-list > .item[data-code="TEST-03"] .laosiji-list-dense').boundingBox()).height <= 61);
    await page.locator('.movie-list').evaluate(grid => grid.style.setProperty('--jav-card-columns', '2'));
    await page.setViewportSize({ width: 390, height: 800 });
    const dynamic = page.locator('.movie-list > .item[data-code="TEST-03"]');
    const workbench = page.locator('#laosiji-recommendations');
    const workbenchBox = await workbench.boundingBox();
    assert.ok(workbenchBox.x >= 0 && workbenchBox.x + workbenchBox.width <= 391);
    assert.equal(await workbench.locator('[data-rec="summary-saved"]').isVisible(),true);
    const compactRec = await rec.boundingBox();
    assert.ok(compactRec.width >= 150, 'mobile recommendation card has room for its actions');

    if (process.env.LAOSIJI_SCREENSHOT_DIR) await page.screenshot({
        path:path.join(process.env.LAOSIJI_SCREENSHOT_DIR,'workbench-mobile.png')
    });

    await checkBounds(ordinary);
    await checkBounds(dynamic);
    await checkActionBar(ordinary, false);
    await save(dynamic).click();
    assert.equal(await save(dynamic).textContent(), '已加入待看');
    await save(dynamic).click();
    await tag(page.locator('.movie-list > .item[data-code="TEST-02"]'), 'Silver').waitFor();
    assert.equal(await page.locator('.movie-list > .item[data-code="TEST-03"] button.laosiji-list-tag').count(), 0);
    const feedback = (card, label) => card.locator('.laosiji-feedback-actions').getByRole('button', { name: label, exact: true });
    for (const item of [ordinary, rec]) {
        assert.equal(await item.locator('.laosiji-list-tags button').count(), 8);
        const details = item.locator('.laosiji-card-metadata > summary');
        assert.equal(await details.textContent(), '资料 +3');
        assert.equal(await tag(item, 'Azure').isVisible(), true);
        assert.equal(await tag(item, 'Slate').isVisible(), false);
        assert.equal(await item.locator('.laosiji-card-stills > summary').isVisible(), false);
        const footprint = await item.boundingBox();
        await details.focus();
        await page.keyboard.press('Enter');
        assert.equal((await item.boundingBox()).height, footprint.height, 'details must not stretch any card in the grid row');
        assert.equal(await tag(item, 'Slate').isVisible(), true);
        assert.equal(await item.locator('.laosiji-card-stills > summary').isVisible(), true);
        assert.deepEqual(await item.locator('.laosiji-feedback-actions button').allTextContents(),
            ['加入待看', '多推类似', '这部不感兴趣']);
        await checkBounds(item);
    }
    await ordinary.getByRole('button',{name:'预览 4 星'}).click();
    await page.waitForFunction(() => document.querySelector('.laosiji-rec-card[data-code="TEST-01"] [aria-label="预览 4 星"]')?.getAttribute('aria-pressed') === 'true');
    await choose(ordinary, tag(ordinary, 'Slate'), '感兴趣（多推）');
    await pressed(tag(rec, 'Slate'), true);
    await choose(rec, tag(rec, 'Slate'), '少推这个类别');
    assert.equal(await tag(ordinary, 'Slate').getAttribute('data-tag-direction'), 'less');
    assert.equal(await page.locator('[data-rec="tag-preferences"]').locator('button[aria-label="取消少推：Slate"]').count(), 1);
    await page.locator('[data-rec="undo"]').click();
    await pressed(tag(ordinary, 'Slate'), true);
    await choose(rec, tag(rec, 'Slate'), '取消标签偏好');
    await pressed(tag(ordinary, 'Slate'), false);
    await feedback(ordinary, '多推类似').click();
    await pressed(feedback(rec, '已记录偏好'), true);
    await feedback(ordinary, '这部不感兴趣').click();
    await pressed(feedback(ordinary, '已标记这部不感兴趣'), true);
    await rec.waitFor({ state: 'detached' });
    const notice = page.locator('.laosiji-feedback-notice');
    assert.match(await notice.textContent(), /不感兴趣/);
    await notice.getByRole('button', {name:'撤销', exact:true}).click();
    await pressed(feedback(ordinary, '已记录偏好'), true);
    assert.equal(await rec.count(), 0);
    await page.evaluate(() => {
        GM_deleteValue('laosijiRecommendations.data.v1.test.feedback.TEST-01');
        window.dispatchEvent(new Event('focus'));
    });
    await rec.waitFor();
    assert.equal(page.url(), origin + '/');
    assert.deepEqual(requests, [origin + '/']);
    const batch = () => page.locator('.laosiji-rec-card').evaluateAll(cards => cards.map(card => card.dataset.code));
    const initial = await batch();
    await choose(ordinary, tag(ordinary, 'Azure'), '感兴趣（多推）');
    await pressed(tag(ordinary, 'Azure'), true);
    await pressed(tag(rec, 'Azure'), true);
    await choose(rec, tag(rec, 'Azure'), '取消标签偏好');
    await pressed(tag(ordinary, 'Azure'), false);
    await choose(rec, tag(rec, 'Azure'), '感兴趣（多推）');
    assert.deepEqual(await batch(), initial);
    await save(ordinary).click();
    assert.equal(await save(rec).textContent(), '已加入待看');
    assert.deepEqual(requests, [origin + '/']);
    await open(rec);
    await pressed(popupTag('Azure'), true);
    await pressed(popupTag('Gold'), false);
    assert.equal(await popupSave.textContent(), '已加入待看');
    await pressed(frame.getByRole('button',{name:'预览 4 星'}),true);
    await popupSave.click();
    await choose(frame, popupTag('Gold'), '感兴趣（多推）');
    await pressed(popupTag('Gold'), true);
    await page.locator('.jav-dialog-open-close').click();
    assert.equal(await save(ordinary).textContent(), '加入待看');
    await pressed(tag(ordinary, 'Gold'), true);
    await pressed(tag(rec, 'Gold'), true);
    await save(rec).click();
    await open(ordinary);
    await pressed(popupTag('Gold'), true);
    await choose(frame, popupTag('Azure'), '少推这个类别');
    assert.equal(await popupTag('Azure').getAttribute('data-tag-direction'), 'less');
    assert.equal(await tag(ordinary, 'Azure').getAttribute('data-tag-direction'), 'less');
    await frame.getByText('Next', { exact: true }).click();
    await pressed(popupTag('Silver'), false);
    assert.equal(await popupSave.textContent(), '加入待看');
    await popupSave.click();
    assert.equal(await save(page.locator('.movie-list > .item[data-code="TEST-02"]')).textContent(), '已加入待看');
    assert.equal(await save(ordinary).textContent(), '已加入待看');
    await frame.locator('a[href="/tags?c1=8"]').click();
    await frame.getByText('Tag index').waitFor();
    assert.equal(await popupSave.count(), 0);
    assert.equal(await popupTag('Gold').count(), 0);
    await page.keyboard.press('Escape');
    await page.locator('.jav-dialog-open-frame').waitFor({ state: 'detached' });
    assert.equal(await tag(ordinary, 'Azure').getAttribute('data-tag-direction'), 'less');
    assert.equal(await tag(rec, 'Azure').getAttribute('data-tag-direction'), 'less');
    for (const target of [ordinary, rec]) {
        const metadata = target.locator('details.laosiji-card-metadata');
        if (await metadata.getAttribute('open') === null) await metadata.locator(':scope > summary').click();
        const actor = id => target.locator('.laosiji-actor[data-actor-id="' + id + '"]');
        assert.match(await actor('a1').innerText(), /190cm/);
        assert.doesNotMatch(await actor('b2').innerText(), /190cm/);
        assert.equal(new URL(await actor('a1').locator('a').first().getAttribute('href'), origin).href, origin + '/actors/a1');
    }
    // The same actor's control is shared across the ordinary and recommendation card.
    const actorToggle = (item, id) => item.locator('.laosiji-actor[data-actor-id="' + id + '"] .laosiji-actor-preference');
    const actorBefore = await batch();
    const originalNative = await page.locator('.movie-list > .item').evaluateAll(cards=>cards.map(card=>card.dataset.code));
    const ordinaryInfo = ordinary.locator('.laosiji-card-metadata');
    if (await ordinaryInfo.getAttribute('open') === null) await ordinaryInfo.locator(':scope > summary').click();
    await actorToggle(ordinary,'a1').click();
    await pressed(actorToggle(ordinary,'a1'),true);
    await pressed(actorToggle(rec,'a1'),true);
    await pressed(actorToggle(rec,'b2'),false);
    assert.deepEqual(await batch(),actorBefore);
    assert.deepEqual(await page.locator('.movie-list > .item').evaluateAll(cards=>cards.map(card=>card.dataset.code)),originalNative);
    assert.equal(page.url(),origin+'/');
    await page.locator('.laosiji-feedback-notice').getByRole('button',{name:'撤销',exact:true}).click();
    await pressed(actorToggle(ordinary,'a1'),false);
    await pressed(actorToggle(rec,'a1'),false);

    assert.equal(page.url(), origin + '/');
    assert.deepEqual(requests, [origin + '/', popup, popup, next, native]);
    await dynamic.locator('details.laosiji-card-metadata > summary').click();
    await dynamic.locator('.laosiji-load-metadata').click();
    await tag(dynamic, 'Azure').waitFor();
    const expected = [origin + '/', popup, popup, next, native, third];
    assert.deepEqual(requests, expected);
    const stills = dynamic.locator('details.laosiji-card-stills');
    const toggle = stills.locator('summary');
    const verifyImage = async (count, label) => {
        await stills.getByRole('status').filter({hasText: label}).waitFor();
        const image = stills.locator('img');
        await image.waitFor();
        assert.equal(await image.evaluate(async node => { await node.decode(); return node.naturalWidth; }), 1);
        assert.deepEqual(requests, [...expected, ...photos.slice(0, count)]);
    };
    await toggle.click();
    await verifyImage(1, '第 1 / 2 张');
    await stills.getByRole('button', {name: '下一张'}).click();
    await verifyImage(2, '第 2 / 2 张');
    await toggle.click();
    await toggle.click();
    await verifyImage(2, '第 1 / 2 张');
    // Only explicit choices persist. Ranking reasons update on a fresh batch.
    await visit(origin + '/');
    await pressed(tag(ordinary, 'Gold'), true);
    assert.equal(await tag(ordinary, 'Azure').getAttribute('data-tag-direction'), 'less');
    assert.equal(await rec.count(), 0); // already saved, even after a fresh page
    await page.evaluate(() => {
        for (const id of ['TEST-01','TEST-02']) GM_deleteValue('laosijiRecommendations.data.v1.test.saved.' + id);
        window.dispatchEvent(new Event('focus'));
    });
    await rec.waitFor();
    assert.match(await rec.textContent(), /含已少推的类别 · Azure/);
    assert.match(await rec.textContent(), /你偏好的类别 · Gold/);
    // Standalone details already request the first category list. Fulfill it in memory.
    const genreLoaded = page.waitForResponse(genre);
    await visit(standalone);
    await genreLoaded;
    const gold = page.locator('.laosiji-detail-tag-preferences > button').filter({ hasText: 'Gold' });
    await pressed(gold, true);
    await choose(page, gold, '取消标签偏好');
    await pressed(gold, false);
    await visit(origin + '/');
    await pressed(tag(rec, 'Gold'), false);
    assert.doesNotMatch(await rec.textContent(), /你偏好的类别 · Gold/);
    assert.deepEqual(requests, [...expected, ...photos, origin + '/', standalone, genre, origin + '/']);
    assert.deepEqual(errors, []);
    await page.locator('[data-rec="cockpit"]').click();
    const cockpit = page.locator('#laosiji-recommendation-cockpit');
    const mode = name => cockpit.locator('[data-cockpit="mode-' + name + '"]');
    const toolFrame = cockpit.frameLocator('[data-cockpit="native-tools"] iframe');
    await pressed(mode('preview'), true);
    await cockpit.locator('[data-cockpit="retry"]').waitFor();
    const beforeRetry = requests.length;
    await cockpit.locator('[data-cockpit="retry"]').click();
    assert.equal(requests.length, beforeRetry);
    await page.setViewportSize({width:1912,height:914});
    await mode('card').click();
    const current = await cockpit.locator('[data-cockpit="title"]').textContent();
    const tagPanel = cockpit.locator('footer [data-cockpit="tag-controls"]');
    const toggleTags = tagPanel.locator(':scope > summary');
    assert.notEqual(await tagPanel.getAttribute('open'), null);
    assert.equal(await cockpit.locator('[data-cockpit="card-meta"] button.laosiji-list-tag').count(), 0);
    const inlineTags = cockpit.locator('[data-cockpit="tags"] > button');
    assert.ok((await inlineTags.count()) >= 2);
    const neutral = cockpit.locator('[data-cockpit="tags"] > button[data-tag-direction="neutral"]').first();
    assert.equal(await neutral.isVisible(), true);
    const initialRequestCount = requests.length;
    const targetLabel = await neutral.textContent();
    await neutral.press('-');
    const changed = inlineTags.filter({ hasText:targetLabel });
    assert.equal(await changed.getAttribute('data-tag-direction'), 'less');
    assert.equal(await changed.isVisible(), true);
    await changed.press('0');
    assert.equal(requests.length, initialRequestCount);
    await cockpit.locator('[data-cockpit="picture"]').focus();
    const mediaBefore = await cockpit.locator('[data-cockpit="media"]').boundingBox();
    await page.keyboard.press('t');
    const footerChip = tagPanel.locator('[data-cockpit="tags"] > button').first();
    await footerChip.waitFor();
    assert.equal(await footerChip.evaluate(node => node === document.activeElement), true);
    assert.deepEqual(await cockpit.locator('[data-cockpit="media"]').boundingBox(), mediaBefore);
    await footerChip.press('Enter');
    const tagEditor = tagPanel.locator('.laosiji-tag-editor');
    await tagEditor.waitFor();
    await page.keyboard.press('Escape');
    assert.equal(await tagEditor.count(), 0);
    assert.ok(await footerChip.isVisible());
    await page.keyboard.press('Escape');
    assert.equal(await tagPanel.getAttribute('open'), null);
    assert.equal(await toggleTags.isVisible(), true);
    const links = cockpit.locator('[data-cockpit="shortcuts"]');
    const primary = links.getByRole('link', {name:'Fixture A'});
    assert.match(await primary.getAttribute('href'), /q=TEST-0[12]$/);
    assert.equal(await primary.getAttribute('target'), '_blank');
    assert.equal(await primary.getAttribute('rel'), 'noopener noreferrer');
    assert.equal(await links.getByText('Reject').count(), 0);
    assert.equal(await links.getByRole('link',{name:'Video B'}).isVisible(),true);
    assert.equal(await cockpit.getByRole('button',{name:'预览 4 星'}).isVisible(),true);
    assert.match(await cockpit.locator('[data-cockpit="facts"]').textContent(), /2026-10-10/);
    assert.ok((await cockpit.locator('[data-cockpit="media"]').boundingBox()).width > 1450);
    assert.equal(await cockpit.locator('iframe').count(), 0);
    await mode('tools').click();
    await toolFrame.locator('.laosiji-popup-save').waitFor();
    assert.equal(await cockpit.locator('#jav-dialog-open-root').getAttribute('data-inline'), '');
    assert.ok((await cockpit.locator('[data-cockpit="native-tools"]').boundingBox()).width > 1450);
    assert.equal(page.url(), origin + '/');
    assert.equal(await cockpit.locator('[data-cockpit="title"]').textContent(), current);
    await mode('card').click();
    assert.equal(await cockpit.locator('iframe').count(), 0);
    await pressed(mode('card'), true);
    assert.notEqual(await tagPanel.getAttribute('open'),null);
    const cockpitChip = tag(tagPanel, "Gold");
    const cockpitLabel = await cockpitChip.textContent();
    const cockpitRequests = requests.length;
    await cockpitChip.click();
    await page.keyboard.press('Escape');
    assert.equal(await cockpit.isVisible(), true);
    assert.equal(await cockpitChip.getAttribute('aria-expanded'), 'false');
    await choose(cockpit, cockpitChip, '少推这个类别');
    assert.equal(await cockpitChip.getAttribute('data-tag-direction'), 'less');
    assert.equal(await tagEditor.count(),0);
    assert.notEqual(await tagPanel.getAttribute('open'),null);
    assert.equal(await cockpitChip.evaluate(el=>document.activeElement===el),true);
    assert.equal(await cockpit.locator('[data-cockpit="title"]').textContent(), current);
    const source = current.includes('TEST-01') ? ordinary : page.locator('.movie-list > .item[data-code="TEST-02"]');
    assert.equal(await tag(source, cockpitLabel).getAttribute('data-tag-direction'), 'less');
    assert.equal(requests.length, cockpitRequests);
    await page.keyboard.press('Escape');
    assert.equal(await tagPanel.getAttribute('open'), null);
    await page.evaluate(url => { window.previewFixture = { url }; }, sheet);
    await page.setViewportSize({width: 1912, height: 914});
    await mode('preview').click();
    const picture = cockpit.locator('[data-cockpit="picture"]');
    const info = cockpit.locator('#laosiji-cockpit-info');
    const infoToggle = cockpit.locator('[data-cockpit="info-toggle"]');
    await picture.locator('img.rec-cockpit-sheet').waitFor();
    await picture.locator('img').evaluate(img => img.decode());
    const wide = await picture.boundingBox();
    assert.ok(wide.width > 1450 && wide.height > 700, JSON.stringify(wide));
    assert.match(await cockpit.locator('header [data-cockpit="header-code"]').textContent(),/^TEST-/);
    if (process.env.LAOSIJI_SCREENSHOT_DIR) await page.screenshot({
        path:path.join(process.env.LAOSIJI_SCREENSHOT_DIR,'cockpit-desktop.png')
    });

    await picture.evaluate(view => { view.scrollTop = 300; });
    assert.equal(await picture.evaluate(view => view.scrollTop), 300);
    assert.equal(await cockpit.evaluate(modal => modal.scrollTop), 0);
    assert.equal(await info.isVisible(), true);
    await infoToggle.click();
    assert.equal(await info.isVisible(), false);
    assert.ok((await picture.boundingBox()).width > wide.width + 250);
    await infoToggle.click();
    await page.setViewportSize({width: 390, height: 800});
    assert.ok((await picture.boundingBox()).width > 360);
    await infoToggle.click();
    assert.equal(await info.isVisible(), false);
    const mobileStage = await picture.boundingBox();
    assert.ok(mobileStage.height > 550, JSON.stringify(mobileStage));
    const mobileBar = await cockpit.locator('.rec-cockpit-footer-bar').boundingBox();
    assert.ok(mobileBar.x >= 0 && mobileBar.x+mobileBar.width <= 391);
    assert.ok(mobileBar.y+mobileBar.height <= 801);
    assert.equal(await cockpit.locator('header [data-cockpit="header-code"]').isVisible(),true);
    assert.equal(await cockpit.locator('[data-cockpit="save"]').isVisible(),true);
    if (process.env.LAOSIJI_SCREENSHOT_DIR) await page.screenshot({
        path:path.join(process.env.LAOSIJI_SCREENSHOT_DIR,'cockpit-mobile.png')
    });
    await infoToggle.click();
    assert.equal(await info.isVisible(), true);
    assert.ok((await info.boundingBox()).width <= 390);
    assert.equal(await cockpit.locator('[data-cockpit="title"]').textContent(), current);
    assert.equal(requests.filter(url => url === sheet).length, 1);
    assert.deepEqual(errors, []);
    // Complete the search → second card → media/tools → resume origin workflow.
    await page.setViewportSize({ width: 920, height: 800 });
    await visit(results);
    await page.evaluate(url => {
        window.previewFixture = { url };
        GM_setValue('laosijiRecommendations.data.v1.test.saved.TEST-01', { code:'TEST-01', saved:false, updatedAt:Date.now() });
        GM_setValue('laosijiRecommendations.data.v1.test.saved.TEST-02', { code:'TEST-02', saved:true, updatedAt:Date.now() });
    }, sheet);
    const resultsSecond = page.locator('.movie-list > .item[data-code="TEST-02"]');
    const resultsFirst = page.locator('.movie-list > .item[data-code="TEST-01"]');
    const start = resultsSecond.getByRole('button', {name:'从这张开始'});
    const searchFilters = page.locator('[data-laosiji-result-filters]');
    const beforeLoaded = requests.length;
    const savedOnly = searchFilters.getByRole('button', {name:'只看待看'});
    await savedOnly.click();
    assert.equal(await resultsFirst.isVisible(), false);
    assert.equal(await resultsSecond.isVisible(), true);
    await searchFilters.getByRole('button', {name:'只看已有预览'}).click();
    assert.match(await searchFilters.textContent(), /未加载结果未检查/);
    await searchFilters.getByRole('button', {name:'全部已加载'}).click();
    assert.equal(requests.length, beforeLoaded);
    await start.scrollIntoViewIfNeeded();
    const originalTop = (await resultsSecond.boundingBox()).y;
    await start.click();
    assert.match(await cockpit.locator('[data-cockpit="title"]').textContent(), /^TEST-02/);
    assert.equal(await cockpit.locator('[data-cockpit="progress"]').textContent(), '2 / 2');
    await picture.locator('img.rec-cockpit-sheet').evaluate(img => img.decode());
    await picture.evaluate(view => { view.scrollTop = 250; });
    const uniqueStart = requests.filter(url => url === sheet).length;
    await mode('card').click();
    await mode('preview').click();
    await picture.locator('img').waitFor();
    assert.equal(await picture.evaluate(view => view.scrollTop), 250);
    assert.equal(requests.filter(url => url === sheet).length, uniqueStart);
    const progressBar = cockpit.locator('[data-cockpit="sheet-progress"]');
    await progressBar.waitFor();
    await page.waitForFunction(() => document.querySelector('[data-cockpit="sheet-progress"]').value > 0);
    await cockpit.getByRole('link', {name:'站内详情'}).click();
    await toolFrame.locator('.laosiji-popup-save').waitFor();
    assert.equal(await cockpit.locator('#jav-dialog-open-root').getAttribute('data-inline'), '');
    assert.equal(await page.locator('#jav-dialog-open-root').count(), 1);
    await cockpit.getByRole('link', {name:'返回预览'}).focus();
    await page.keyboard.press('Escape');
    assert.equal(await cockpit.locator('#jav-dialog-open-root').count(), 0);
    assert.equal(await picture.evaluate(view => view.scrollTop), 250);
    assert.equal(await picture.evaluate(view => document.activeElement === view), true);
    assert.equal(await cockpit.getByRole('button', {name:'返回原处'}).isVisible(), true);
    const dismiss = cockpit.locator('[data-cockpit="dismiss"]');
    await dismiss.click();
    await cockpit.locator('[data-cockpit="undo"]').click();
    assert.match(await cockpit.locator('[data-cockpit="feedback-status"]').textContent(), /已撤销/);
    assert.match(await cockpit.locator('[data-cockpit="title"]').textContent(), /^TEST-02/);
    await cockpit.locator('[data-cockpit="close"]').click();
    assert.equal(await page.url(), results);
    assert.equal(await page.locator('input[name="q"]').inputValue(), 'needle');
    assert.ok(Math.abs((await resultsSecond.boundingBox()).y - originalTop) < 3, 'keep origin card at the same viewport offset');
    assert.equal(await start.evaluate(el => el === document.activeElement), true);
    await savedOnly.click();
    await start.click();
    assert.equal(await cockpit.locator('[data-cockpit="progress"]').textContent(), '1 / 1');
    await cockpit.locator('[data-cockpit="close"]').click();
    assert.equal(await savedOnly.getAttribute('aria-pressed'), 'true');
    assert.equal(await resultsFirst.isVisible(), false);
    await searchFilters.getByRole('button', {name:'全部已加载'}).click();
    await resultsFirst.getByRole('button', {name:'从这张开始'}).click();
    await cockpit.getByRole('button', {name:'待看并继续'}).click();
    assert.match(await cockpit.locator('[data-cockpit="title"]').textContent(), /^TEST-02/);
    await cockpit.getByRole('button', {name:'撤销',exact:true}).click();
    assert.match(await cockpit.locator('[data-cockpit="title"]').textContent(), /^TEST-01/);
    await cockpit.locator('[data-cockpit="close"]').click();
    assert.equal(await save(resultsFirst).textContent(), '加入待看');
    await resultsFirst.getByRole('button', {name:'从这张开始'}).click();
    await picture.locator('img.rec-cockpit-sheet').waitFor();
    await picture.evaluate(view => { view.scrollTop = 100; });
    await picture.hover();
    await page.mouse.wheel(0,120);
    await page.waitForFunction(() => document.querySelector('[data-cockpit="picture"]').scrollTop > 100);
    assert.match(await cockpit.locator('[data-cockpit="title"]').textContent(), /^TEST-01/);
    await picture.evaluate(view => { view.scrollTop = view.scrollHeight; });
    // The first edge pulse arms only. A fast tail cannot switch, even with large deltas.
    const wheelBurst = (delta, count) => picture.evaluate((view, [deltaY,n]) => {
        for (let i=0;i<n;i++) view.dispatchEvent(new WheelEvent('wheel',{deltaY,deltaMode:0,bubbles:true,cancelable:true}));
    }, [delta,count]);
    await wheelBurst(140,5);
    assert.match(await cockpit.locator('[data-cockpit="title"]').textContent(), /^TEST-01/);
    await page.waitForTimeout(320);
    await wheelBurst(140,1);
    await cockpit.locator('[data-cockpit="title"]').filter({hasText:'TEST-02'}).waitFor();
    await picture.locator('img.rec-cockpit-sheet').waitFor();
    assert.equal(await picture.evaluate(view=>view.scrollTop),0);
    await wheelBurst(-140,4);
    assert.match(await cockpit.locator('[data-cockpit="title"]').textContent(), /^TEST-02/);
    await page.waitForTimeout(740);
    await wheelBurst(-140,1);
    await cockpit.locator('[data-cockpit="title"]').filter({hasText:'TEST-01'}).waitFor();
    assert.ok(await picture.evaluate(view=>view.scrollHeight-view.clientHeight-view.scrollTop < 4));
    await picture.evaluate(view => { view.scrollTop = 100; });
    await page.keyboard.press('ArrowDown');
    await page.waitForFunction(() => document.querySelector('[data-cockpit="picture"]').scrollTop > 350);
    assert.match(await cockpit.locator('[data-cockpit="title"]').textContent(), /^TEST-01/);
    const beforeForward = await picture.evaluate(view=>view.scrollTop);
    await page.keyboard.press('ArrowRight');
    await cockpit.locator('[data-cockpit="title"]').filter({hasText:'TEST-02'}).waitFor();
    await page.keyboard.press('ArrowLeft');
    await cockpit.locator('[data-cockpit="title"]').filter({hasText:'TEST-01'}).waitFor();
    await picture.locator('img.rec-cockpit-sheet').waitFor();
    assert.equal(await picture.evaluate(view => view.scrollTop), beforeForward);
    await picture.evaluate(view => { view.scrollTop = 230; });
    await mode('card').click();
    await mode('preview').click();
    assert.equal(await picture.evaluate(view => view.scrollTop), 230);
    await cockpit.locator('[data-cockpit="close"]').click();
    assert.equal(await page.url(), results);
    await page.locator('[data-rec="saved"]').click();
    const resume = page.locator('[data-rec="resume"]');
    await resume.click();
    assert.match(await cockpit.locator('[data-cockpit="title"]').textContent(), /^TEST-02/);
    await cockpit.getByRole('button', {name:'标记已看',exact:true}).click();
    assert.match(await cockpit.locator('[data-cockpit="batch-status"]').textContent(), /待看已处理完/);
    await cockpit.getByRole('button', {name:'撤销',exact:true}).click();
    assert.match(await cockpit.locator('[data-cockpit="title"]').textContent(), /^TEST-02/);
    await cockpit.locator('[data-cockpit="close"]').click();
    assert.equal(await page.locator('[data-rec="saved"]').textContent(), '待看 (1)');
    const bufferStart = requests.length;
    await visit(results, true);
    await resultsFirst.getByRole('button', {name:'从这张开始'}).click();
    await cockpit.locator('[data-cockpit="warm-count"]').filter({hasText:'大图已缓存 2 / 2'}).waitFor();
    const bufferedSheet = picture.locator('img.rec-cockpit-sheet');
    await bufferedSheet.evaluate(img => img.decode());
    const diagnostic = cockpit.locator('[data-cockpit="preview-diagnostics"]');
    const timing = diagnostic.locator('[data-cockpit="preview-timing"]');
    await diagnostic.locator('summary').click();
    assert.match(await timing.textContent(), /图片来源：JavFree.*画面就绪 \d+ ms/);
    assert.match(await timing.textContent(), /查址任务控速等待 40 ms.*图片任务控速等待 120 ms/);
    assert.doesNotMatch(await timing.textContent(), /https?:/);
    await diagnostic.locator('summary').click();
    assert.match(await bufferedSheet.getAttribute('src'), /^blob:/);
    assert.equal(await page.evaluate(() => fixtureBufferedBytes.length), 2);
    await cockpit.locator('[data-cockpit="next"]').click();
    await bufferedSheet.evaluate(img => img.decode());
    assert.match(await bufferedSheet.getAttribute('src'), /^blob:/);
    assert.equal(await page.evaluate(() => fixtureBufferedBytes.length), 2);
    assert.match(await timing.textContent(), /复用已缓存图片.*图片来源：ProjectJAV/);
    assert.doesNotMatch(await timing.textContent(), /控速等待/);
    assert.deepEqual(requests.slice(bufferStart).filter(url => url.startsWith('https:')), [results]);
    assert.deepEqual(errors, []);
    const sharedPage = origin + '/search?q=shared-preview&type=1';
    documents.set(sharedPage, chartCards(91,92,93,94,95,96,97));
    await visit(sharedPage, 'shared-preview');
    await page.locator('.movie-list [data-code="TEST-091"]').getByRole('button', {name:'从这张开始'}).click();
    await cockpit.locator('[data-cockpit="warm-count"]').filter({hasText:'大图已缓存 7 / 7'}).waitFor();
    const shared = picture.locator('img.rec-cockpit-sheet');
    await shared.evaluate(img => img.decode());
    const readyUrl = await shared.getAttribute('src');
    await cockpit.locator('[data-cockpit="next"]').click();
    await shared.evaluate(img => img.decode());
    assert.equal(await shared.getAttribute('src'),readyUrl);
    // Advance beyond the first work's retained window, but keep the second reference.
    await cockpit.locator('[data-cockpit="next"]').click();
    assert.doesNotMatch(await timing.textContent(), /图片来源|https?:|unverified/);
    for (let index=0; index<3; index++) await cockpit.locator('[data-cockpit="next"]').click();
    assert.match(await cockpit.locator('[data-cockpit="title"]').textContent(), /^TEST-096/);
    for (let index=0; index<4; index++) await cockpit.locator('[data-cockpit="previous"]').click();
    assert.match(await cockpit.locator('[data-cockpit="title"]').textContent(), /^TEST-092/);
    await shared.evaluate(img => img.decode());
    assert.equal(await shared.getAttribute('src'),readyUrl);
    assert.deepEqual(await page.evaluate(() => fixtureBufferedBytes.filter(url => url.endsWith('/shared.png'))),
        ['https://fixture.invalid/buffer/shared.png']);
    await page.keyboard.press('Escape');
    const chartsStart = requests.length;
    await visit(daily);
    await page.locator('[data-rec="native-cockpit"]').click();
    assert.match(await cockpit.locator('[data-cockpit="title"]').textContent(), /^TEST-02/);
    await page.keyboard.press('ArrowRight');
    assert.match(await cockpit.locator('[data-cockpit="title"]').textContent(), /^TEST-01/);
    const nextSeed = await seedState();
    await cockpit.getByRole('link', {name:'下一页榜单'}).click();
    await page.waitForURL(daily2);
    await hydrate(nextSeed);
    await cockpit.waitFor();
    assert.match(await cockpit.locator('[data-cockpit="title"]').textContent(), /^TEST-03/);
    assert.equal(await page.evaluate(() => sessionStorage.getItem('laosijiCockpitBoardIntent.v1')), null);
    const weeklySeed = await seedState();
    await cockpit.getByRole('link', {name:'周榜'}).click();
    await page.waitForURL(weekly);
    await hydrate(weeklySeed);
    await cockpit.waitFor();
    assert.match(await cockpit.locator('[data-cockpit="title"]').textContent(), /^TEST-02/);
    assert.deepEqual(requests.slice(chartsStart), [daily,daily2,weekly]);
    assert.deepEqual(errors, []);
    await cockpit.locator('[data-cockpit="close"]').click();
    await visit(daily2);
    assert.equal(await cockpit.count(),0); // Direct page visits stay native unless the setting is explicitly enabled.
    await page.locator('[data-rec="native-cockpit"]').click();
    await cockpit.getByRole('button',{name:'看站内剧照'}).click();
    const nativeStills = cockpit.locator('.laosiji-card-stills');
    await nativeStills.getByRole('status').filter({hasText:'第 1 / 2 张'}).waitFor();
    await page.keyboard.press('ArrowDown');
    await nativeStills.getByRole('status').filter({hasText:'第 2 / 2 张'}).waitFor();
    const imgBox = await nativeStills.locator('img').boundingBox();
    await page.mouse.move(imgBox.x + imgBox.width / 2, imgBox.y + Math.min(imgBox.height / 2, 20));
    await page.mouse.wheel(0,-130);
    await nativeStills.getByRole('status').filter({hasText:'第 1 / 2 张'}).waitFor();
    assert.match(await cockpit.locator('[data-cockpit="title"]').textContent(), /^TEST-03/);
    await cockpit.locator('[data-cockpit="close"]').click();
    const settingsMenu = page.locator('[data-rec="settings"] summary');
    await settingsMenu.click();
    await page.getByRole('button', {name:'浏览与推荐设置',exact:true}).click();
    const preferences = page.getByRole('dialog',{name:'浏览与推荐设置'});
    const savedBeforeProfiles = await page.evaluate(() => GM_listValues().filter(k=>k.includes('.saved.')).sort()
        .map(k=>[k,GM_getValue(k)]));
    const profile = preferences.getByRole('combobox',{name:'选择方案'});
    const applyProfile = preferences.getByRole('button',{name:'应用方案',exact:true});
    const homeClick = preferences.getByRole('checkbox',{name:'列表：点击封面时预热'});
    const taste = preferences.getByRole('checkbox',{name:'资源库收藏和已看参与推荐排序'});
    await taste.uncheck();
    assert.equal(await applyProfile.isDisabled(),true);
    await profile.selectOption('saveData');
    assert.equal(await homeClick.isChecked(),true);
    await preferences.getByText(/仍可手动打开预览和读取类别/).waitFor();
    const changePreview = preferences.getByRole('list',{name:'方案将修改的选项'});
    await changePreview.getByText('驾驶舱默认画面：三源预览 → 卡片',{exact:true}).waitFor();
    assert.equal(await changePreview.getByText(/预热窗口/).count(),0);
    if (process.env.LAOSIJI_SCREENSHOT_DIR) await page.screenshot({
        path:path.join(process.env.LAOSIJI_SCREENSHOT_DIR,'settings.png')
    });

    await applyProfile.click();
    assert.equal(await homeClick.isChecked(),false);
    assert.equal(await taste.isChecked(),false);
    assert.equal(await preferences.getByLabel('驾驶舱默认画面').inputValue(),'card');
    await preferences.getByText('当前预览方案：省流浏览',{exact:true}).waitFor();
    await preferences.getByRole('button',{name:'撤销方案'}).click();
    assert.equal(await homeClick.isChecked(),true);
    assert.equal(await taste.isChecked(),false);
    await profile.selectOption('cockpit');
    await applyProfile.click();
    const hover = preferences.getByRole('checkbox',{name:'列表：停留在封面上时预热'});
    assert.equal(await hover.isChecked(),false);
    assert.equal(await preferences.getByRole('checkbox',{name:'驾驶舱：预热后续大图'}).isChecked(),true);
    await hover.check();
    await preferences.getByText('当前预览方案：自定义',{exact:true}).waitFor();
    assert.equal(await preferences.getByRole('button',{name:'撤销方案'}).isVisible(),true);
    await profile.selectOption('balanced');
    await applyProfile.click();
    await preferences.getByText('当前预览方案：均衡浏览',{exact:true}).waitFor();
    assert.equal(await taste.isChecked(),false);
    assert.deepEqual(await page.evaluate(() => GM_listValues().filter(k=>k.includes('.saved.')).sort()
        .map(k=>[k,GM_getValue(k)])),savedBeforeProfiles);
    // Keep the legacy network-specific fixtures pinned to their original configuration.
    await taste.check();
    await preferences.getByRole('checkbox',{name:'驾驶舱：停留时自动读取缺失类别'}).uncheck();
    const autoBoards = preferences.getByRole('checkbox',{name:'打开原生榜单后自动进驾驶舱'});
    assert.equal(await autoBoards.isChecked(), false);
    const nativeEntry = preferences.getByRole('checkbox',{name:'显示原生列表的驾驶舱入口'});
    await nativeEntry.uncheck();
    assert.equal(await autoBoards.isEnabled(), false);
    assert.equal(await page.locator('[data-rec="native-cockpit"]').isVisible(), false);
    await nativeEntry.check();
    await preferences.getByLabel('驾驶舱默认画面').selectOption('card');
    const warmCockpit = preferences.getByRole('checkbox',{name:'驾驶舱：预热后续大图'});
    const warmWindow = preferences.getByLabel('驾驶舱：预热窗口（含当前）');
    assert.equal(await warmWindow.inputValue(),'8');
    await warmWindow.selectOption('6');
    await warmCockpit.uncheck();
    assert.equal(await warmWindow.isDisabled(),true);
    assert.equal(await preferences.getByRole('checkbox',{name:'列表：点击封面时预热'}).isChecked(),true);
    await warmCockpit.check();
    await warmWindow.selectOption('8');
    await preferences.getByRole('button',{name:'管理收藏与黑名单'}).click();
    assert.deepEqual(await page.evaluate(() => resourceOpenLog), ['works']);
    await page.evaluate(() => fixtureWorkbench());
    assert.equal(await page.locator('[data-rec="saved"]').getAttribute('aria-pressed'),'true');
    await page.locator('[data-rec="recommended"]').click();
    await page.locator('[data-rec="native-cockpit"]').click();
    await pressed(mode('card'),true);
    await cockpit.locator('[data-cockpit="close"]').click();
    assert.deepEqual(errors, []);
    await visit(origin + '/');
    await page.evaluate(() => {
        GM_deleteValue('laosijiRecommendations.data.v1.test.saved.TEST-01');
        GM_deleteValue('laosijiRecommendations.data.v1.test.feedback.TEST-01');
        window.dispatchEvent(new Event('focus'));
    });
    await ordinary.getByRole('button',{name:'从这张开始'}).click();
    assert.equal(await picture.evaluate(el => document.activeElement === el),true);
    await page.keyboard.press('Space');
    assert.equal(await page.evaluate(() => GM_getValue('laosijiRecommendations.data.v1.test.saved.TEST-01').saved),true);
    await page.keyboard.press('Enter');
    assert.equal(await page.evaluate(() => GM_getValue('laosijiRecommendations.data.v1.test.feedback.TEST-01').action),'more');
    await page.keyboard.press('z');
    assert.equal(await page.evaluate(() => GM_getValue('laosijiRecommendations.data.v1.test.feedback.TEST-01',null)),null);
    await page.keyboard.press('4');
    await pressed(cockpit.getByRole('button',{name:'预览 4 星'}),true);
    await page.keyboard.press('Escape');
    assert.equal(await cockpit.isVisible(),false);
    assert.deepEqual(errors, []);
    // Personalized feed follows actual next page links without leaving the original tab.
    const stream = origin + '/search?q=stream&type=1';
    const stream2 = stream + '&page=2', stream3 = stream + '&page=3';
    const wrong = origin + '/search?q=other&type=1&page=2';
    const skipped = stream + '&page=7';
    const range = (start, n) => Array.from({length:n}, (_, i) => i + start);
    const nav = href => '<a class="pagination-next" href="' + href + '">下一页</a>';
    documents.set(stream, chartCards(...range(21,10)) + nav(wrong) + nav(stream2));
    documents.set(stream2, chartCards(21, ...range(31,10)) + nav(skipped) + nav(stream3));
    documents.set(stream3, chartCards(31, ...range(41,3)) + nav(wrong));
    let releasePage;
    continuationDelays.set(stream2, new Promise(resolve => { releasePage = resolve; }));
    await visit(stream);
    await page.evaluate(() => {
        const key = 'laosijiRecommendations.data.v1.test.';
        GM_setValue(key + 'saved.TEST-031', {code:'TEST-031', saved:true, updatedAt:Date.now()});
        GM_setValue(key + 'feedback.TEST-032', {code:'TEST-032', action:'more', updatedAt:Date.now()});
    });
    const requestStart = requests.indexOf(stream);
    const pendingPage = new Promise(resolve => onRequestArrival.set(stream2, resolve));
    await page.locator('[data-rec="cockpit"]').click();
    const progress = cockpit.locator('[data-cockpit="progress"]');
    const titleNode = cockpit.locator('[data-cockpit="title"]');
    assert.equal(await progress.textContent(), '1 / 10');
    const seen = new Set([await titleNode.textContent()]);
    for (let i=2; i<=10; i++) {
        await page.keyboard.press('ArrowRight');
        const value = await titleNode.textContent();
        assert.ok(!seen.has(value), value);
        seen.add(value);
    }
    assert.equal(await progress.textContent(), '10 / 10');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    const stableTitle = await titleNode.textContent();
    await pendingPage;
    assert.equal(requests.filter(u => u === stream2).length, 1);
    assert.equal(await page.locator('.movie-list > .item').count(), 10);
    releasePage();
    await cockpit.locator('[data-cockpit="progress"]').getByText('11 / 18', {exact:true}).waitFor();
    assert.notEqual(await titleNode.textContent(), stableTitle);
    for (let i=11; i<=21; i++) {
        const value = await titleNode.textContent();
        assert.ok(!seen.has(value), value);
        assert.doesNotMatch(value, /TEST-03[12]/);
        seen.add(value);
        if (i < 21) {
            await page.keyboard.press('ArrowRight');
            await progress.getByText(new RegExp('^' + (i+1) + ' / ')).waitFor();
        }
    }
    assert.equal(await progress.textContent(), '21 / 21');
    assert.equal(await page.url(), stream);
    assert.deepEqual(requests.slice(requestStart), [stream, stream2, stream3]);
    await page.keyboard.press('ArrowLeft');
    assert.equal(await progress.textContent(), '20 / 21');
    await page.keyboard.press('Escape');
    assert.equal(await cockpit.isVisible(), false);
    assert.deepEqual(errors, []);
    const closing = origin + '/search?q=close-stream&type=1', closing2 = closing + '&page=2';
    documents.set(closing, chartCards(...range(61,3)) + nav(closing2));
    documents.set(closing2, chartCards(...range(71,3)));
    let releaseClosing;
    continuationDelays.set(closing2, new Promise(resolve => { releaseClosing = resolve; }));
    await visit(closing);
    const started = new Promise(resolve => onRequestArrival.set(closing2, resolve));
    await page.locator('[data-rec="cockpit"]').click();
    await started;
    await page.keyboard.press('Escape');
    releaseClosing();
    assert.equal(await cockpit.isVisible(), false);
    assert.equal(await page.evaluate(() => GM_getValue('laosijiRecommendations.data.v1.test.work.TEST-071', null)), null);
    assert.equal(await page.url(), closing);
    assert.equal(requests.filter(u => u === closing2).length, 1);
    const fallbackPage = origin + '/search?q=preview-fallback&type=1';
    documents.set(fallbackPage, chartCards(3));
    const beforeFallback = requests.length;
    await visit(fallbackPage, 'native-fallback');
    await page.locator('[data-rec="cockpit"]').click();
    await mode('preview').click();
    await picture.locator('img[src="' + photos[0] + '"]').waitFor();
    assert.equal(await picture.getAttribute('data-kind'), 'still');
    assert.deepEqual(requests.slice(beforeFallback), [fallbackPage, third, photos[0]]);
    await page.keyboard.press('ArrowDown');
    await picture.locator('img[src="' + photos[1] + '"]').waitFor();
    assert.equal(await picture.getAttribute('data-kind'), 'still');
    assert.deepEqual(requests.slice(beforeFallback), [fallbackPage, third, ...photos]);
    await page.keyboard.press('Escape');
    await page.mouse.move(0,0);
    const intentPage = origin + '/search?q=intent&type=1';
    documents.set(intentPage, '<style>.movie-list .cover{min-height:80px}</style>' + chartCards(1,2,3));
    await visit(intentPage);
    const idle = page.locator('.movie-list [data-code="TEST-01"] .cover');
    const intentional = page.locator('.movie-list [data-code="TEST-02"] .cover');
    await idle.dispatchEvent('pointerover',{pointerType:'mouse'});
    await idle.dispatchEvent('pointerout',{pointerType:'mouse'});
    assert.deepEqual(await page.evaluate(() => previewIntents),[]);
    await intentional.hover();
    await page.waitForFunction(() => previewIntents.includes('TEST-02'));
    assert.deepEqual(await page.evaluate(() => previewIntents),['TEST-02']);
    await page.mouse.move(0,0);
    const noAddressPage = origin + '/search?q=no-preview-address&type=1';
    documents.set(noAddressPage, chartCards(83,84));
    const noAddressDetail = origin + '/v/item84';
    documents.set(noAddressDetail, detail.replaceAll('TEST-01', 'TEST-084').replace('</section>', row + '</section>') + '<main><div class="tile-images preview-images"><a href="/one.png"><img data-src="/thumb-a.png"></a></div></main>');
    const noAddressFrom = requests.length;
    await page.evaluate(() => {
        const key = 'laosijiRecommendations.settings.v1';
        const settings = GM_getValue(key);
        const browse = {...settings.browse,initialView:'preview'};
        delete browse.autoCategories; // New production default; other cases opt out to pin their network assertions.
        GM_setValue(key,{...settings,browse});
    });
    await visit(noAddressPage, 'native-no-address');
    await page.locator('.movie-list [data-code="TEST-083"]').getByRole('button',{name:'从这张开始'}).click();
    // The first work is crossed before the 400ms intent threshold.
    await page.keyboard.press('ArrowRight');
    await cockpit.locator('[data-cockpit="tag-toggle"]').getByText(/全部类别 · 8/).waitFor();
    await picture.locator('img[src="' + photos[0] + '"]').waitFor();
    assert.match(await cockpit.locator('[data-cockpit="title"]').textContent(), /^TEST-084/);
    const actualTiming = await cockpit.locator('[data-cockpit="preview-timing"]').textContent();
    assert.match(actualTiming, /站内剧照.*查址.*画面就绪/);
    assert.doesNotMatch(actualTiming, /https?:|TEST-/);
    assert.deepEqual(requests.slice(noAddressFrom), [noAddressPage, noAddressDetail, photos[0]]);
    await page.keyboard.press('Escape');
    const tagsPage = origin + '/search?q=auto-tags&type=1';
    const tagPageDetail = origin + '/v/item86';
    const skipTagDetail = origin + '/v/item85';
    documents.set(tagsPage, chartCards(85,86));
    documents.set(tagPageDetail, detail.replaceAll('TEST-01','TEST-086').replace('</section>', row + '</section>')
        + '<div class="tile-images preview-images"><a href="/one.png"><img data-src="/thumb-a.png"></a></div>');
    documents.set(skipTagDetail, detail.replaceAll('TEST-01','TEST-085'));
    const tagsStart = requests.length;
    await visit(tagsPage);
    await page.locator('[data-rec="native-cockpit"]').click();
    await page.keyboard.press('ArrowRight');
    await cockpit.locator('[data-cockpit="tag-toggle"]').getByText(/全部类别 · 8/).waitFor();
    await picture.locator('img[src="' + photos[0] + '"]').waitFor();
    assert.equal(await picture.getAttribute('data-kind'),'still');
    assert.match(await cockpit.locator('[data-cockpit="preview"]').textContent(), /站内剧照.*来源限制/);
    assert.equal(await cockpit.locator('[data-cockpit="retry"]').isVisible(),true);
    assert.deepEqual(requests.slice(tagsStart), [tagsPage, tagPageDetail, photos[0]]);
    await page.keyboard.press('Escape');
    await page.evaluate(() => {
        const key = 'laosijiRecommendations.settings.v1';
        const settings = GM_getValue(key);
        GM_setValue(key,{...settings,browse:{...settings.browse,autoCategories:false}});
    });
    const favoritesPage = origin + '/search?q=favorites&type=1';
    documents.set(favoritesPage, chartCards(1,2,3));
    await visit(favoritesPage);
    await page.evaluate(base => {
        window.fixtureLibrary = {works:{
            'COLLECT-1':{code:'COLLECT-1',title:'first',url:base+'/v/favorite-1',favorite:true,createdAt:100},
            'COLLECT-2':{code:'COLLECT-2',title:'second',url:base+'/v/favorite-2',favorite:true,createdAt:200},
            'COLLECT-3':{code:'COLLECT-3',title:'not openable',url:'https://reject.invalid/v/favorite-3',favorite:true,createdAt:300},
            'COLLECT-4':{code:'COLLECT-4',title:'blocked',url:base+'/v/favorite-4',favorite:true,blocked:true,createdAt:400},
        }};
        window.dispatchEvent(new Event('focus'));
    }, origin);
    const beforeFavorites = requests.length;
    const discoverySummary = page.locator('[data-rec="discover-drawer"] summary');
    const favoriteEntry = page.locator('[data-rec="favorite-cockpit"]');
    assert.equal(await favoriteEntry.evaluate(el => el.hidden), true);
    await discoverySummary.click();
    const favoriteSource = page.getByRole('button',{name:'驾驶舱看收藏 · 2',exact:true});
    await favoriteSource.waitFor();
    assert.equal(await page.locator('[data-rec="favorite-source-status"]').textContent(), '1 部收藏尚无站内详情链接');
    await favoriteSource.click();
    assert.match(await cockpit.locator('[data-cockpit="context"]').textContent(), /资源库收藏/);
    assert.match(await cockpit.locator('[data-cockpit="title"]').textContent(), /^COLLECT-2/);
    await page.keyboard.press('ArrowRight');
    assert.match(await cockpit.locator('[data-cockpit="title"]').textContent(), /^COLLECT-1/);
    assert.equal(await cockpit.locator('[data-cockpit="next"]').isDisabled(),true);
    await page.keyboard.press('Escape');
    assert.equal(await favoriteSource.evaluate(el => document.activeElement === el),true);
    assert.equal(requests.length, beforeFavorites);
    await page.evaluate(base => {
        window.fixtureLibrary.actors = {
            alpha:{starId:'alpha',name:'Fixture Actor',collectionOrder:1},
            beta:{starId:'beta',name:'Fixture Actor',collectionOrder:2},
        };
        Object.assign(window.fixtureLibrary.works,{
            'LINKED-1':{code:'LINKED-1',title:'first by ID',url:base+'/v/linked-1',actorIds:['alpha']},
            'LINKED-2':{code:'LINKED-2',title:'first by name only',url:base+'/v/linked-2',actorNames:['Fixture Actor']},
            'LINKED-3':{code:'LINKED-3',title:'no link',actorIds:['alpha']},
            'LINKED-4':{code:'LINKED-4',title:'blocked exact ID',url:base+'/v/linked-4',actorIds:['alpha'],blocked:true},
        });
        window.dispatchEvent(new Event('focus'));
    }, origin);
    const actorChoice = page.getByRole('combobox',{name:'选择收藏演员'});
    const actorTrigger = page.getByRole('button',{name:'驾驶舱看演员作品',exact:true});
    await actorChoice.waitFor();
    await actorChoice.selectOption('beta');
    assert.equal(await actorTrigger.isDisabled(),true);
    await actorChoice.selectOption('alpha');
    assert.equal(await actorTrigger.isEnabled(),true);
    assert.match(await page.locator('[data-rec="actor-library-status"]').textContent(), /另有 1 部缺详情链接/);
    await actorTrigger.click();
    assert.match(await cockpit.locator('[data-cockpit="title"]').textContent(), /^LINKED-1/);
    assert.equal(await cockpit.locator('[data-cockpit="progress"]').textContent(),'1 / 1');
    await page.keyboard.press('Escape');
    assert.equal(await actorTrigger.evaluate(el=>document.activeElement===el),true);
    assert.equal(requests.length,beforeFavorites);
    await discoverySummary.click();
    await page.locator('[data-rec="favorite-cockpit"][hidden]').waitFor({state:'attached'});
    await page.evaluate(() => {
        window.fixtureLibrary.works['COLLECT-1'].favorite = false;
        window.dispatchEvent(new Event('focus'));
    });
    await discoverySummary.click();
    await page.getByRole('button',{name:'驾驶舱看收藏 · 1',exact:true}).waitFor();
    assert.equal(requests.length,beforeFavorites);
    const indexPage = origin + '/search?q=preview-index&type=1';
    documents.set(indexPage, chartCards(1,2));
    await visit(indexPage, 'preview-index');
    const indexBefore = requests.length;
    const previewFilter = page.getByRole('button',{name:'只看已有预览',exact:true});
    await previewFilter.click();
    await page.locator('[data-laosiji-result-filters]').getByText(/已加载卡片暂无匹配/).waitFor();
    await page.evaluate(() => {
        window.localPreviewIndex['TEST-02'] = Date.now() + 180000;
        window.dispatchEvent(new Event('focus'));
    });
    await page.locator('.movie-list > .item[data-code="TEST-02"]').waitFor();
    assert.equal(await page.locator('.movie-list > .item[data-code="TEST-01"]').isVisible(),false);
    assert.equal(await previewFilter.getAttribute('aria-pressed'),'true');
    assert.equal(await page.url(),indexPage);
    assert.equal(requests.length,indexBefore);
    const longQueuePage = origin + '/search?q=long-sequence';
    documents.set(longQueuePage, chartCards(...range(101,49)));
    await visit(longQueuePage);
    const beforeLongQueue = requests.length;
    await page.locator('[data-rec="cockpit"]').click();
    const loop = await cockpit.evaluate(async root => {
        const grab = key => root.querySelector('[data-cockpit="' + key + '"]');
        const tick = () => new Promise(resolve => setTimeout(resolve,0));
        const send = key => grab('picture').dispatchEvent(new KeyboardEvent('keydown',{key,bubbles:true,cancelable:true}));
        const titles = [];
        for (let n=0; n<49; n++) {
            await tick(); titles.push(grab('title').textContent);
            if (n<48) send('ArrowRight');
        }
        const tail = grab('progress').textContent;
        const reversed = [];
        for (let n=0; n<48; n++) {
            send('ArrowLeft'); await tick(); reversed.push(grab('title').textContent);
        }
        return {titles,reversed,tail,head:grab('progress').textContent};
    });
    assert.equal(new Set(loop.titles).size,49);
    assert.equal(loop.tail,'49 / 49');
    assert.equal(loop.head,'1 / 49');
    assert.deepEqual(loop.reversed,loop.titles.slice(0,-1).reverse());
    assert.equal(requests.length,beforeLongQueue);
    assert.equal(await page.url(),longQueuePage);
    await page.keyboard.press('Escape');
    // The legacy framing URL returns a same-origin blank document and fires load.
    // The ordinary detail URL can still work; the script must not fake readiness or retry silently.
    const blankList = origin + '/search?q=popup-blank';
    const blankDetail = origin + '/v/item6?hideNav=1';
    const normalDetail = origin + '/v/item6';
    documents.set(blankList, list.replace(card(1), card(6)));
    documents.set(blankDetail, '<main></main>');
    documents.set(normalDetail, detail.replaceAll('TEST-01','TEST-06'));
    await visit(blankList);
    const blankCard = page.locator('.movie-list > .item[data-code="TEST-06"]');
    await blankCard.locator('.jav-card-cover').click();
    const fallback = page.locator('.jav-dialog-work-state');
    await fallback.getByText('TEST-06',{exact:true}).waitFor();
    const retry = fallback.getByRole('button',{name:'重试详情'});
    await retry.waitFor({timeout:8500});
    await fallback.getByText('弹窗没能显示详情，可以重试或在新标签打开。').waitFor();
    assert.equal(await fallback.getAttribute('data-phase'),'retry');
    assert.equal(await fallback.locator('.jav-dialog-work-actions button[data-work-action="retry"]').count(),1);
    assert.equal(await fallback.locator('.jav-dialog-work-card').evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
    if (process.env.LAOSIJI_SCREENSHOT_DIR) await page.screenshot({
        path:path.join(process.env.LAOSIJI_SCREENSHOT_DIR,'detail-recovery.png')
    });

    assert.equal(requests.filter(url=>url===blankDetail).length,1);
    assert.equal(requests.filter(url=>url===normalDetail).length,0);
    const fallbackSave = fallback.getByRole('button',{name:'加入待看'});
    await fallbackSave.click();
    await fallback.getByRole('button',{name:'已加入待看'}).waitFor();
    await retry.click();
    await frame.locator('.movie-panel-info').waitFor();
    await fallback.waitFor({state:'hidden'});
    assert.equal(requests.filter(url=>url===normalDetail).length,1);
    await page.keyboard.press('Escape');
    await page.locator('.jav-dialog-open-frame').waitFor({state:'detached'});
    // A slow document may hydrate after the retry UI appears, without another load event.
    await blankCard.locator('.jav-card-cover').click();
    await retry.waitFor({timeout:8500});
    await retry.focus();
    const beforeLateDetails = requests.filter(url=>url===blankDetail || url===normalDetail).length;
    await frame.locator('main').evaluate(main => {
        const info = document.createElement('div');
        info.className = 'movie-panel-info';
        info.textContent = 'Late test details';
        main.append(info);
    });
    await fallback.waitFor({state:'hidden'});
    assert.equal(await page.locator('.jav-dialog-open-frame').evaluate(node=>document.activeElement===node),true);
    assert.equal(requests.filter(url=>url===blankDetail || url===normalDetail).length,beforeLateDetails);
    // Late hydration can also *remove* a previously visible detail, or hide its parent.
    await frame.locator('main').evaluate(main=>{main.style.opacity='0';});
    await retry.waitFor({timeout:2500});
    assert.equal(await fallback.getAttribute('data-phase'),'retry');
    await frame.locator('main').evaluate(main=>{main.style.opacity='';});
    await fallback.waitFor({state:'hidden'});
    await frame.locator('main').evaluate(main=>{main.replaceChildren();});
    await retry.waitFor({timeout:2500});
    await frame.locator('main').evaluate(main=>{
        main.innerHTML='<div class="video-panel">此处只有通用框架</div>';
    });
    assert.equal(await fallback.isVisible(),true);
    assert.equal(requests.filter(url=>url===blankDetail || url===normalDetail).length,beforeLateDetails);
    await page.keyboard.press('Escape');
    await page.locator('.jav-dialog-open-frame').waitFor({state:'detached'});
    // Same-origin storage models userscript state shared by two independent tabs.
    // No value listener or repaint is needed for action-time reconciliation.
    const peer = await context.newPage();
    const pendingTest = origin + '/search?q=pending-two-tabs';
    documents.set(pendingTest, chartCards(1,2,3));
    const sharedStore = (subscribe = false) => {
        const prefix = 'fixture-cross-tab:';
        window.GM_getValue = (key, fallback) => JSON.parse(localStorage.getItem(prefix+key) ?? 'null') ?? fallback;
        window.GM_setValue = (key, value) => localStorage.setItem(prefix+key, JSON.stringify(value));
        window.GM_listValues = () => Object.keys(localStorage).filter(k=>k.startsWith(prefix)).map(k=>k.slice(prefix.length));
        window.GM_deleteValue = key => localStorage.removeItem(prefix+key);
        if (subscribe) window.GM_addValueChangeListener = (name, handler) => {
            window.addEventListener('storage',event => {
                if (event.key === prefix+name) handler(name,JSON.parse(event.oldValue),JSON.parse(event.newValue),true);
            });
        };
    };
    await page.goto(pendingTest);
    await peer.goto(pendingTest);
    await page.evaluate(services);
    await peer.evaluate(services);
    await page.evaluate(sharedStore);
    await peer.evaluate(sharedStore);
    const pfx = 'laosijiRecommendations.data.v1.test.';
    const bookmark = 'laosijiRecommendations.pendingResume.v1';
    await page.evaluate(({pfx,bookmark})=>{
        GM_setValue('laosijiRecommendations.settings.v1',{enabled:true,epoch:'test',browse:{autoCategories:false}});
        for (let i=1;i<=3;i++) {
            const code='TEST-0'+i;
            GM_setValue(pfx+'work.'+code,{code,url:location.origin+'/v/item'+i,updatedAt:i});
            GM_setValue(pfx+'saved.'+code,{code,saved:true,updatedAt:50-i});
        }
        GM_setValue(bookmark,'TEST-02');
    },{pfx,bookmark});
    await page.evaluate(app + '\nlaosijiJavdbRecommendations(deps);');
    const bench=page.locator('#laosiji-recommendations');
    const summarySaved=bench.locator('[data-rec="summary-saved"]');
    await bench.evaluate(node=>{node.open=false;});
    assert.equal(await summarySaved.textContent(),'待看 3');
    await summarySaved.click();
    assert.equal(await bench.locator('[data-rec="saved"]').getAttribute('aria-pressed'),'true');
    await peer.evaluate(k=>GM_setValue(k,{code:'TEST-02',action:'watched',updatedAt:100}),pfx+'watch.TEST-02');
    await page.evaluate(()=>{window.previewIntents=[];document.querySelector('[data-rec="resume"]').click();});
    assert.match(await cockpit.locator('[data-cockpit="title"]').textContent(),/^TEST-01/);
    assert.equal(await page.evaluate(k=>GM_getValue(k),bookmark),'TEST-01');
    assert.equal(await page.evaluate(()=>window.previewIntents.includes('TEST-02')),false);
    await peer.evaluate(k=>GM_setValue(k,{code:'TEST-01',saved:false,updatedAt:110}),pfx+'saved.TEST-01');
    assert.match(await cockpit.locator('[data-cockpit="title"]').textContent(),/^TEST-01/);
    await cockpit.locator('[data-cockpit="next"]').click();
    assert.match(await cockpit.locator('[data-cockpit="title"]').textContent(),/^TEST-03/);
    assert.equal(await cockpit.locator('[data-cockpit="previous"]').isDisabled(),true);
    await cockpit.locator('[data-cockpit="close"]').click();
    // A stale explicit selection must not open a different work.
    await peer.evaluate(k=>GM_setValue(k,{code:'TEST-03',saved:false,updatedAt:120}),pfx+'saved.TEST-03');
    const stale = bench.locator('.laosiji-rec-card[data-code="TEST-03"] .laosiji-cockpit-start');
    await stale.evaluate(node=>node.click());
    assert.equal(await cockpit.isVisible(),false);
    assert.match(await bench.locator('[data-rec="status"]').textContent(),/已不在待看/);
    // Save from the list and jump directly back to the watchlist.
    await ordinary.locator('.laosiji-feedback-actions button').first().click();
    await page.getByRole('button',{name:'查看待看',exact:true}).click();
    assert.equal(await summarySaved.textContent(),'待看 1');
    const type = bench.getByLabel('本机记录类型');
    const searchRecords = bench.getByLabel('搜索本机记录');
    await type.selectOption('watched');
    await bench.locator('.laosiji-rec-card[data-code="TEST-02"]').waitFor();
    await searchRecords.fill('not a match');
    await bench.getByText('没有匹配的本机记录。').waitFor();
    await bench.getByRole('button',{name:'清除搜索',exact:true}).click();
    await bench.locator('.laosiji-rec-card[data-code="TEST-02"]').waitFor();
    await peer.evaluate(k=>GM_setValue(k,{code:'TEST-03',stars:4,updatedAt:130}),pfx+'review.TEST-03');
    await type.selectOption('rated');
    await searchRecords.fill('test03');
    await bench.locator('.laosiji-rec-card[data-code="TEST-03"]').waitFor();
    await bench.locator('[data-rec="settings"] > summary').click();
    await bench.locator('[data-rec="browse-settings"]').click();
    await profile.selectOption('saveData');
    await applyProfile.click();
    await preferences.getByRole('button',{name:'关闭',exact:true}).click();
    await peer.evaluate(()=> {
        const k='laosijiRecommendations.settings.v1';
        const config=GM_getValue(k);
        GM_setValue(k,{...config,browse:{...config.browse,preheat:true,previewWindow:6}});
    });
    await bench.locator('[data-rec="browse-settings"]').click();
    await preferences.getByRole('button',{name:'撤销方案'}).click();
    assert.equal(await preferences.getByLabel('驾驶舱：预热窗口（含当前）').inputValue(),'6');
    assert.equal(await preferences.getByRole('checkbox',{name:'驾驶舱：预热后续大图'}).isChecked(),true);
    assert.equal(await preferences.getByLabel('驾驶舱默认画面').inputValue(),'preview');
    await preferences.getByRole('button',{name:'关闭',exact:true}).click();
    await peer.close();
    await visit(pendingTest,'miss-then-warm');
    await page.locator('.movie-list .item[data-code="TEST-01"] .laosiji-cockpit-start').click();
    const warmCount = cockpit.locator('[data-cockpit="warm-count"]');
    await cockpit.locator('[data-cockpit="retry"]').waitFor({timeout:7000});
    // A normal miss still exposes Retry, but must not stop the next two works from warming and decoding.
    await warmCount.filter({hasText:'大图已缓存 2 / 3'}).waitFor();
    await warmCount.filter({hasText:/下一部.*大图已解码/}).waitFor();
    assert.equal(await page.evaluate(()=>fixtureBufferedBytes.length),2);
    await cockpit.locator('[data-cockpit="next"]').click();
    const nextPrepared = await cockpit.locator('[data-cockpit="picture"]').evaluate(el=>[
        el.dataset.kind,el.getAttribute('aria-busy'),el.querySelector('img')?.complete,
    ]);
    assert.deepEqual(nextPrepared,['sheet','false',true]);
    await cockpit.locator('[data-cockpit="next"]').click();
    await cockpit.locator('img.rec-cockpit-sheet').waitFor();
    assert.match(await cockpit.locator('[data-cockpit="title"]').textContent(), /^TEST-03/);
    assert.equal(await page.evaluate(()=>fixtureBufferedBytes.length),2);
    await cockpit.locator('[data-cockpit="close"]').click();
    // Both user entry points locate the next address during a delayed foreground transfer,
    // download it after the current image settles, and reuse the actual decoded PNG on switch.
    const previewEntry = origin + '/search?q=preview-entry';
    documents.set(previewEntry,chartCards(1,2,3));
    for (const mode of ['delay-preview','demand-preview']) {
        await page.goto(previewEntry);
        await hydrate([['laosijiRecommendations.settings.v1',{enabled:true,epoch:'preview-entry',
            browse:{preheat:true,autoCategories:false,continuous:false}}]],mode);
        const requestsBeforeOpening=requests.length;
        assert.equal(await page.evaluate(()=>fixturePreviewLookups.length),0);
        const entry = mode === 'delay-preview' ? page.locator('[data-rec="cockpit"]')
            : page.locator('.movie-list .item[data-code="TEST-01"] .laosiji-cockpit-start');
        await entry.click();
        await page.waitForFunction(()=>fixturePreviewLookups.length===2 && typeof fixtureReleaseImage==='function');
        const initial = await page.evaluate(()=>({
            reads:fixturePreviewLookups.map(x=>x.focused), downloads:fixtureBufferedBytes.length,
        }));
        assert.deepEqual(initial, {reads:[true,false],downloads:1});
        await page.evaluate(()=>fixtureReleaseImage());
        await warmCount.filter({hasText:/下一部.*大图已解码/}).waitFor();
        const nextCode = await page.evaluate(()=>fixturePreviewLookups[1].code);
        const matches = () => page.evaluate(code=>fixtureBufferedBytes.filter(url=>url.endsWith('/'+code+'.png')).length,nextCode);
        assert.equal(await matches(),1);
        const beforeSwitch=requests.length;
        await cockpit.locator('[data-cockpit="next"]').click();
        assert.match(await cockpit.locator('[data-cockpit="title"]').textContent(),new RegExp('^'+nextCode));
        assert.equal(await cockpit.locator('img.rec-cockpit-sheet').evaluate(img=>img.complete && img.naturalWidth===1),true);
        assert.equal(await matches(),1);
        assert.equal(requests.length,beforeSwitch);
        assert.equal(beforeSwitch-requestsBeforeOpening,mode==='demand-preview'?1:0);
        await cockpit.locator('[data-cockpit="close"]').click();
    }
    for (const entryKind of ['recommended','card']) {
        for (const mode of ['next-demand','next-decode']) {
            await page.goto(previewEntry);
            await hydrate([['laosijiRecommendations.settings.v1',{enabled:true,epoch:'preview-exact-next',
                browse:{preheat:true,autoCategories:false,continuous:false}}]], mode);
            const entry = entryKind === 'recommended' ? page.locator('[data-rec="cockpit"]')
                : page.locator('.movie-list .item[data-code="TEST-01"] .laosiji-cockpit-start');
            await entry.click();
            await page.waitForFunction(()=>!!window.fixtureNeighborCode);
            const nextCode = await page.evaluate(()=>fixtureNeighborCode);
            const readState = suffix => warmCount.filter({hasText:'下一部（'+nextCode+'）'+suffix});
            const nextImg = origin+'/buffer/'+nextCode+'.png';
            if (mode === 'next-demand') {
                await page.waitForFunction(()=>fixtureDecoded.some(code=>code!==fixtureNeighborCode));
                await readState('大图仅按需查看').waitFor();
                assert.equal(await readState('大图已解码').count(),0);
                assert.equal((await cockpit.locator('img.rec-cockpit-sheet').getAttribute('src')) === nextImg, false);
            } else {
                await page.waitForFunction(()=>typeof fixtureReleaseNextDecode==='function');
                await warmCount.filter({hasText:'大图已缓存 3 / 3'}).waitFor();
                await readState('大图未就绪').waitFor();
                assert.equal(await readState('大图已解码').count(),0);
                await page.evaluate(()=>fixtureReleaseNextDecode());
                await readState('大图已解码').waitFor();
            }
            const before = requests.length;
            const bytes = await page.evaluate(url=>fixtureBufferedBytes.filter(item=>item===url).length,nextImg);
            await page.keyboard.press('ArrowRight');
            assert.match(await cockpit.locator('[data-cockpit="title"]').textContent(),new RegExp('^'+nextCode));
            await cockpit.locator('img.rec-cockpit-sheet').waitFor();
            if (mode === 'next-decode') {
                assert.equal(await cockpit.locator('img.rec-cockpit-sheet').evaluate(img=>img.complete && img.naturalWidth>0),true);
                assert.equal(requests.length,before);
                assert.equal(await page.evaluate(url=>fixtureBufferedBytes.filter(item=>item===url).length,nextImg),bytes);
            } else assert.deepEqual(requests.slice(before),[nextImg]);
            await page.keyboard.press('Escape');
        }
    }

    // Exercise frames 2 and 3 of one work separately from work-to-work navigation.
    const galleryPage = origin+'/search?q=third-still';
    documents.set(galleryPage,chartCards(3));
    const oldGallery = documents.get(third);
    documents.set(third,oldGallery.replace('<img src="/thumb-c.png">','<a href="/third-still.png"><img data-src="/thumb-c.png"></a>'));
    await page.goto(galleryPage);
    await hydrate([['laosijiRecommendations.settings.v1',{enabled:true,epoch:'gallery-stills',
        browse:{preheat:false,autoCategories:false,continuous:false}}]],'native-fallback');
    await page.locator('.movie-list .item[data-code="TEST-03"] .laosiji-cockpit-start').click();
    await picture.locator('img[src="'+photos[0]+'"]').waitFor();
    for (const [prior,url] of [[photos[0],photos[1]],[photos[1],thirdStill]]) {
        let release;
        const offset = requests.length;
        continuationDelays.set(url,new Promise(resolve=>{release=resolve;}));
        const started = new Promise(resolve=>onRequestArrival.set(url,resolve));
        await page.keyboard.press('ArrowDown');
        await started;
        assert.equal(await picture.getAttribute('aria-busy'),'true');
        assert.equal(await picture.locator('img').getAttribute('src'),prior);
        release();
        const frame = picture.locator('img[src="'+url+'"]');
        await frame.waitFor();
        assert.equal(await frame.evaluate(async img => {
            await img.decode();
            await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
            return img.complete && img.naturalWidth>0 && img.getBoundingClientRect().width>0;
        }),true);
        assert.equal(await picture.getAttribute('aria-busy'),'false');
        assert.deepEqual(requests.slice(offset),[url]);
        continuationDelays.delete(url);
        onRequestArrival.delete(url);
    }
    const galleryOffset = requests.length;
    await page.keyboard.press('ArrowUp');
    await picture.locator('img[src="'+photos[1]+'"]').waitFor();
    await page.keyboard.press('ArrowDown');
    await picture.locator('img[src="'+thirdStill+'"]').waitFor();
    assert.deepEqual(requests.slice(galleryOffset),[]);
    await page.keyboard.press('Escape');
    documents.set(third,oldGallery);
    const rewindPage = origin+'/search?q=rewind-preview';
    documents.set(rewindPage,chartCards(1,2));
    const galleryFrames = [...photos,thirdStill];
    const mediaPath = 'laosijiRecommendations.data.v1.rewind.cockpit.';
    const catalog = ['TEST-01','TEST-02'];
    const titleCode = async () => (await cockpit.locator('[data-cockpit="title"]').textContent()).trim().split(' ')[0];
    const waitForImg = url => picture.locator('img[src="'+url+'"]').waitFor();
    const scrollTop = () => picture.evaluate(view=>view.scrollTop);
    for (const entryKind of ['recommended','card','pending']) {
        for (const type of ['sheet','still']) {
            await page.goto(rewindPage);
            const now = Date.now();
            const seed = [['laosijiRecommendations.settings.v1',{enabled:true,epoch:'rewind',
                browse:{preheat:false,autoCategories:false,continuous:false,initialView:'preview'}}]];
            if (type === 'sheet') seed.push([mediaPath+'sheets',{
                'TEST-01':{at:now,url:sheet}, 'TEST-02':{at:now,url:secondSheet},
            }]);
            else seed.push([mediaPath+'frames',Object.fromEntries(catalog.map(code=>[code,{at:now,urls:galleryFrames}]))]);
            if (entryKind === 'pending') {
                catalog.forEach((code,index)=>{
                    seed.push(['laosijiRecommendations.data.v1.rewind.work.'+code,{code,url:origin+'/v/item'+(index+1),updatedAt:now}]);
                    seed.push(['laosijiRecommendations.data.v1.rewind.saved.'+code,{code,saved:true,updatedAt:now-index}]);
                });
            }
            await hydrate(seed,type==='still' ? 'native-no-address' : false);
            const entry = entryKind === 'recommended' ? page.locator('[data-rec="cockpit"]')
                : entryKind === 'pending' ? page.locator('[data-rec="resume"]')
                : page.locator('.movie-list .item[data-code="TEST-01"] .laosiji-cockpit-start');
            if (entryKind === 'pending') await page.locator('[data-rec="saved"]').click();
            const requestStart = requests.length;
            await entry.click();
            const first = await titleCode();
            const other = catalog.find(code=>code!==first);
            const sheets = {'TEST-01':sheet,'TEST-02':secondSheet};
            await waitForImg(type==='sheet' ? sheets[first] : photos[0]);
            assert.equal(await scrollTop(),0);
            if (type === 'sheet') {
                assert.equal(await picture.evaluate(view=>view.scrollTop=240),240);
            } else {
                await page.keyboard.press('ArrowDown');
                await waitForImg(photos[1]);
                await page.keyboard.press('ArrowDown');
                await waitForImg(thirdStill);
            }
            await page.keyboard.press('ArrowRight');
            assert.equal(await titleCode(),other);
            await waitForImg(type==='sheet' ? sheets[other] : photos[0]);
            assert.equal(await scrollTop(),0);
            const beforeRewind = requests.length;
            if (entryKind === 'card') await cockpit.locator('[data-cockpit="previous"]').click();
            else await page.keyboard.press('ArrowLeft');
            assert.equal(await titleCode(),first);
            await waitForImg(type==='sheet' ? sheets[first] : thirdStill);
            if (type === 'sheet') assert.equal(await scrollTop(),240);
            assert.equal(requests.length,beforeRewind,'the restored media was already loaded');
            await page.keyboard.press('ArrowRight');
            assert.equal(await titleCode(),other);
            await waitForImg(type==='sheet' ? sheets[other] : photos[0]);

            if (type === 'still' && entryKind === 'recommended') {
                await page.evaluate(({key,code})=>{
                    const frames=GM_getValue(key);
                    frames[code].urls=frames[code].urls.slice(0,2);
                    GM_setValue(key,frames);
                },{key:mediaPath+'frames',code:first});
                await page.keyboard.press('ArrowLeft');
                assert.equal(await titleCode(),first);
                await waitForImg(photos[0]);
            }
            if (type === 'sheet' && entryKind === 'pending') {
                await page.keyboard.press('ArrowLeft');
                await waitForImg(sheets[first]);
                assert.equal(await scrollTop(),240);
            }
            await cockpit.locator('[data-cockpit="close"]').click();
            assert.deepEqual(requests.slice(requestStart),type==='sheet' ? [sheets[first],sheets[other]] : galleryFrames);
            if (type === 'sheet' && entryKind === 'card') {
                await entry.click();
                await waitForImg(sheets[first]);
                assert.equal(await scrollTop(),0,'a fresh card entry starts at the top');
                await cockpit.locator('[data-cockpit="close"]').click();
            }
            if (type === 'sheet' && entryKind === 'pending') {
                await visit(rewindPage);
                await page.locator('[data-rec="saved"]').click();
                await page.locator('[data-rec="resume"]').click();
                assert.equal(await titleCode(),first,'the pending resume restores the work across reload');
                await waitForImg(sheets[first]);
                assert.equal(await scrollTop(),0,'the scroll position stays in memory only');
                await cockpit.locator('[data-cockpit="close"]').click();
            }
        }
    }

    // Open the same workbench entry on a male actor detail route, with no movie grid.
    const actorIndex = origin+'/actors/m4';
    documents.set(actorIndex, '<main><h1 class="actor-section-name">Cedar</h1><span class="symbol male"></span>'
        + '<a class="actor-female" href="/actors/a1">Aster</a><a href="/actors/d2">Dahlia</a>'
        + '<a href="/actors/n3">Unverified</a><a class="actor-female" href="/actors/z8">男優, 641 部影片</a></main>');
    await visit(actorIndex);
    await page.setViewportSize({width:390,height:800});
    await page.evaluate(() => {
        GM_setValue('laosijiRecommendations.settings.v1',{enabled:true,epoch:'actors-test',browse:{autoCategories:false}});
        const p='laosijiRecommendations.data.v1.actors-test.';
        const labels={a1:'Aster',d2:'Dahlia',b2:'Birch',m4:'Cedar',n3:'Unverified',z8:'One、Two'};
        const gender={d2:1,b2:1,z8:1}; // Aster and Cedar get their evidence from the current DOM.
        const works=[['A1',['a1']],['A2',['a1']],['D1',['d2']],['D2',['d2']],['S1',['a1','b2']],
            ['M1',['m4']],['M2',['m4']],['N1',['n3']],['N2',['n3']],['Z1',['z8']]];
        for(const [code,actorIds] of works) GM_setValue(p+'work.'+code,{code,actorIds,tags:['Azure'],tagsAuthoritative:true,
            actorLabels:Object.fromEntries(actorIds.map(id=>[id,labels[id]])),
            actorGenders:Object.fromEntries(actorIds.map(id=>[id,gender[id]])),updatedAt:Date.now()});
        for(const code of ['D1','M1','N1','Z1']) GM_setValue(p+'saved.'+code,{code,saved:true,updatedAt:Date.now()});
    });
    const beforeActors = requests.length;
    await page.locator('[data-rec="actor-discover"]').focus();
    await page.keyboard.press('Enter');
    const actors = page.locator('[data-rec="actor-discovery"]');
    const choice = actors.getByRole('combobox',{name:'参照演员'});
    const scope = actors.getByRole('combobox',{name:'演员范围'});
    await actors.getByRole('heading',{name:'为你推荐',exact:true}).waitFor();
    assert.equal(await scope.inputValue(),'female');
    assert.equal(await choice.count(),0);
    assert.equal(await actors.getByRole('link',{name:'看作品：Dahlia',exact:true}).getAttribute('href'),origin+'/actors/d2');
    assert.doesNotMatch(await actors.textContent(),/男優|One、Two/);
    const similar = actors.getByRole('button',{name:'找类似',exact:true});
    await similar.focus();
    await page.keyboard.press('Enter');
    assert.equal(await choice.inputValue(),'');
    assert.deepEqual(await choice.locator('option').evaluateAll(items=>items.map(item=>item.value)),['','a1','d2','b2']);
    await choice.selectOption('a1');
    await actors.getByRole('heading',{name:'类似于 Aster',exact:true}).waitFor();
    assert.match(await actors.locator('.laosiji-actor-results').textContent(),/独立样本 3\/2 部/);
    assert.doesNotMatch(await actors.locator('.laosiji-actor-results').textContent(),/共同出演|Cedar|Birch|Unverified/);
    const forYou = actors.getByRole('button',{name:'为你推荐',exact:true});
    await forYou.focus();
    await page.keyboard.press('Enter');
    await scope.selectOption('all');
    await actors.getByRole('link',{name:'看作品：Cedar',exact:true}).waitFor();
    await actors.getByRole('link',{name:'看作品：Unverified',exact:true}).waitFor();
    await scope.selectOption('female');
    assert.equal(await actors.getByRole('link',{name:'看作品：Cedar',exact:true}).count(),0);
    const fits = await actors.locator('.laosiji-actor-result').first().evaluate(el=>{
        const rect=el.getBoundingClientRect();
        return rect.left>=0 && rect.right<=window.innerWidth;
    });
    assert.ok(fits,'actor result fits a 390 px viewport');
    assert.equal(requests.length,beforeActors,'actor discovery uses local evidence and current DOM');
    if (process.env.LAOSIJI_SCREENSHOT_DIR) await page.screenshot({
        path:path.join(process.env.LAOSIJI_SCREENSHOT_DIR,'actor-discovery.png')
    });

    // Exercise record notifications and all clear actions on an isolated, synthetic store.
    const governancePage = origin+'/';
    const recordsPeer = await context.newPage();
    await page.setViewportSize({width:920,height:800});
    await page.goto(governancePage);
    await recordsPeer.goto(governancePage);
    for (const tab of [page,recordsPeer]) {
        await tab.evaluate(services);
        await tab.evaluate(sharedStore,true);
    }
    await page.evaluate(() => {
        GM_setValue('laosijiRecommendations.settings.v1',{enabled:true,epoch:'governance',
            browse:{autoCategories:false,preheat:false}});
        const prefix='laosijiRecommendations.data.v1.governance.';
        GM_setValue(prefix+'work.TEST-01',{code:'TEST-01',url:'/v/item1',title:'First fixture',updatedAt:Date.now()});
        GM_setValue(prefix+'work.TEST-02',{code:'TEST-02',url:'/v/item2',title:'Second fixture',updatedAt:Date.now()});
        GM_setValue(prefix+'watch.TEST-02',{code:'TEST-02',action:'watched',updatedAt:9});
        GM_setValue(prefix+'review.TEST-01',{code:'TEST-01',stars:4,updatedAt:9});
        GM_setValue(prefix+'tag.amber',{code:'amber',label:'Amber'});
        GM_setValue(prefix+'actorPreference.a1',{code:'a1',label:'Aster',direction:'less'});
        GM_setValue(prefix+'event.fixture',{code:'TEST-01',updatedAt:Date.now()});
        GM_setValue(prefix+'cockpit.frames',{TEST:{urls:['blob:fixture']}});
        window.fixtureCacheCalls=0;
        deps.clearPreviewCache=async()=>{window.fixtureCacheCalls++;return 2;};
    });
    for (const tab of [page,recordsPeer]) await tab.evaluate(app+'\nVi.sync(); laosijiJavdbRecommendations(deps);');
    const savedTab = tab => tab.locator('[data-rec="saved"]');
    await save(page.locator('.movie-list [data-code="TEST-01"]')).click();
    const peerSummary = recordsPeer.locator('[data-rec="summary-saved"]');
    await recordsPeer.waitForFunction(()=>document.querySelector('[data-rec="summary-saved"]')?.textContent==='待看 1');
    await peerSummary.click();
    await recordsPeer.locator('.laosiji-rec-card').filter({hasText:'TEST-01'}).waitFor();
    // Home shortcut and the open record tab use the same persisted count.
    assert.equal(await savedTab(recordsPeer).textContent(),'待看 (1)');
    const recordKind = recordsPeer.getByLabel('本机记录类型');
    await recordKind.selectOption('watched');
    const watchedCard = recordsPeer.locator('.laosiji-rec-card').filter({hasText:'TEST-02'});
    await watchedCard.waitFor();
    assert.equal(await watchedCard.locator('.laosiji-feedback-actions').isVisible(),false);
    const recordSearch = recordsPeer.getByLabel('搜索本机记录');
    await recordSearch.fill('no-match');
    await recordsPeer.getByRole('button',{name:'清除搜索',exact:true}).waitFor();
    await recordKind.selectOption('rated');
    await recordSearch.fill('TEST01');
    const ratedCard = recordsPeer.locator('.laosiji-rec-card').filter({hasText:'TEST-01'});
    await ratedCard.getByRole('button',{name:'从这张开始'}).click();
    await recordsPeer.locator('[data-cockpit="close"]').click();
    assert.equal(await recordKind.inputValue(),'rated');
    assert.equal(await recordSearch.inputValue(),'TEST01');
    assert.equal(await ratedCard.getByRole('button',{name:'从这张开始'}).evaluate(node=>node===document.activeElement),true);
    await recordsPeer.close();

    const snap = () => page.evaluate(() => Object.fromEntries(['tag','actorPreference','saved','watch','review','event','cockpit'].map(type=>[type,
        GM_listValues().filter(key=>key.startsWith('laosijiRecommendations.data.v1.'+GM_getValue('laosijiRecommendations.settings.v1').epoch+'.'+type+'.')).length])));
    await page.locator('[data-rec="settings"] > summary').click();
    await page.locator('[data-rec="browse-settings"]').click();
    const settings = page.getByRole('dialog',{name:'浏览与推荐设置'});
    const before = await snap();
    page.once('dialog',dialog=>dialog.dismiss());
    await settings.getByRole('button',{name:'清除显式偏好',exact:true}).click();
    assert.deepEqual(await snap(),before);
    page.once('dialog',dialog=>dialog.accept());
    await settings.getByRole('button',{name:'清除预览缓存',exact:true}).click();
    await settings.getByText('另移除 2 条三源缓存',{exact:false}).waitFor();
    assert.equal(await page.evaluate(()=>fixtureCacheCalls),1);
    assert.deepEqual(await snap(),{...before,cockpit:0});
    page.once('dialog',dialog=>dialog.accept());
    await settings.getByRole('button',{name:'清除显式偏好',exact:true}).click();
    assert.deepEqual(await snap(),{...before,cockpit:0,tag:0,actorPreference:0});
    await page.evaluate(()=>GM_setValue('laosijiRecommendations.data.v1.governance.cockpit.frames',{TEST:{urls:['blob:retained']}}));
    page.once('dialog',dialog=>dialog.accept());
    await settings.getByRole('button',{name:'清除浏览学习记录',exact:true}).click();
    const final = await snap();
    assert.equal(final.event,0);
    assert.equal(final.cockpit,1);
    for (const type of ['saved','watch','review']) assert.equal(final[type],before[type]);
    await settings.getByRole('button',{name:'关闭',exact:true}).click();
    // While the foreground image is still downloading, remove two intervening
    // pending works through another tab's real card controls.
    const movingQueue = origin+'/search?q=moving-pending';
    documents.set(movingQueue,chartCards(1,2,3,4));
    const queuePeer = await context.newPage();
    await queuePeer.goto(movingQueue);
    await page.goto(movingQueue);
    for (const tab of [page,queuePeer]) {
        await tab.evaluate(services);
        await tab.evaluate(sharedStore,true);
    }
    await page.evaluate(() => {
        const epoch='moving-pending', prefix='laosijiRecommendations.data.v1.'+epoch+'.';
        GM_deleteValue('laosijiRecommendations.pendingResume.v1');
        GM_setValue('laosijiRecommendations.settings.v1',{enabled:true,epoch,
            browse:{autoCategories:false,preheat:true,continuous:false,initialView:'preview',previewWindow:4}});
        for (let i=1;i<=4;i++) {
            const code='TEST-0'+i;
            GM_setValue(prefix+'work.'+code,{code,url:location.origin+'/v/item'+i,updatedAt:Date.now()});
            GM_setValue(prefix+'saved.'+code,{code,saved:true,updatedAt:5-i});
        }
        window.queueLookups=[];
        window.queueTransfers=[];
        let blockedLookup;
        deps.warmPreview=async(code,live)=>{
            queueLookups.push(code);
            if(code==='TEST-02') {
                await new Promise(resolve=>{blockedLookup={live,resolve};});
                if(!live()) return {cancelled:true};
            }
            return {url:location.origin+'/buffer/'+code+'.png',source:'javfree'};
        };
        deps.prunePreview=()=>{
            if(blockedLookup && !blockedLookup.live()) {
                blockedLookup.resolve();
                blockedLookup=null;
            }
        };
        deps.preloadPreview=async(url,live)=>{
            const code=new URL(url).pathname.split('/').at(-1).replace(/\.png$/,'');
            queueTransfers.push(code);
            if(code==='TEST-01') await new Promise(resolve=>{window.releaseFirstPending=resolve;});
            if(!live()) return {cancelled:true};
            const bytes=Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII='),c=>c.charCodeAt(0));
            return {blob:new Blob([bytes],{type:'image/png'})};
        };
    });
    for (const tab of [page,queuePeer]) await tab.evaluate(app+'\nVi.sync(); laosijiJavdbRecommendations(deps);');
    await page.bringToFront();
    await page.locator('[data-rec="saved"]').click();
    await page.locator('[data-rec="resume"]').click();
    assert.equal(await titleCode(),'TEST-01','the delayed test starts with the first pending item');
    await page.waitForFunction(()=>typeof releaseFirstPending==='function' && queueLookups.includes('TEST-02'));
    await warmCount.filter({hasText:'下一部（TEST-02）大图未就绪'}).waitFor();
    assert.deepEqual(await page.evaluate(()=>({lookups:queueLookups, transfers:queueTransfers})),
        {lookups:['TEST-01','TEST-02'],transfers:['TEST-01']});
    const removePending = codes => queuePeer.evaluate(ids=>{
        for(const id of ids) {
            const card=document.querySelector('.movie-list > .item[data-code="'+id+'"]');
            card.querySelector('.laosiji-feedback-actions button').click();
        }
    },codes);
    const beforeQueueNavigation=requests.length;
    await removePending(['TEST-02','TEST-03']);
    await page.waitForFunction(()=>queueLookups.includes('TEST-04'));
    await warmCount.filter({hasText:'下一部（TEST-04）大图未就绪'}).waitFor();
    assert.equal(await titleCode(),'TEST-01');
    assert.deepEqual(await page.evaluate(()=>({lookups:queueLookups, transfers:queueTransfers})),
        {lookups:['TEST-01','TEST-02','TEST-04'],transfers:['TEST-01']});
    // A feedback pulse outside the effective neighbors should not requeue anything.
    await queuePeer.evaluate(()=>GM_setValue('laosijiRecommendations.recordsChanged.v1',{epoch:'moving-pending',id:'unrelated'}));
    await page.evaluate(()=>releaseFirstPending());
    await warmCount.filter({hasText:'下一部（TEST-04）大图已解码'}).waitFor();
    assert.equal(await titleCode(),'TEST-01');
    await page.keyboard.press('ArrowRight');
    assert.equal(await titleCode(),'TEST-04');
    assert.equal(await picture.locator('img.rec-cockpit-sheet').evaluate(img=>img.complete && img.naturalWidth>0),true);
    assert.deepEqual(await page.evaluate(()=>({lookups:queueLookups, transfers:queueTransfers})),
        {lookups:['TEST-01','TEST-02','TEST-04'],transfers:['TEST-01','TEST-04']});
    assert.equal(requests.length,beforeQueueNavigation);
    await page.keyboard.press('ArrowLeft');
    assert.equal(await titleCode(),'TEST-01');
    await removePending(['TEST-04']);
    await warmCount.filter({hasText:/^大图已缓存 1 \/ 1$/}).waitFor();
    await page.keyboard.press('ArrowRight');
    assert.equal(await titleCode(),'TEST-01');
    assert.equal(requests.length,beforeQueueNavigation);
    assert.deepEqual(await page.evaluate(()=>queueTransfers),['TEST-01','TEST-04']);
    await cockpit.locator('[data-cockpit="close"]').click();
    await queuePeer.close();

    assert.deepEqual(errors, []);
    console.log('PASS: offline card interactions and serial personalized continuation across native pages');
}

(async () => {
    const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ['--disable-gpu'] });
    try { await run(browser); } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
