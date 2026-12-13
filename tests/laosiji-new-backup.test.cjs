// 从用户脚本中只取备份预览所需的函数。不要加载整个脚本或启动真实页面。
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'laosiji-new.js'), 'utf8');
function extract(start, end) {
    const from = source.indexOf(start);
    const to = source.indexOf(end, from);
    assert.ok(from >= 0 && to > from && source.indexOf(start, from + 1) < 0, start);
    return source.slice(from, to);
}

const script = new vm.Script([
    extract('function rt(e){return String(e??"").replace(/[&<>', 'n(rt,"escapeHtml")'),
    extract('function yn(e){const t=String(e||"").trim().toLowerCase();return Object.prototype', 'n(yn,"normalizeSource")'),
    extract('function ir(e){return JSON.parse(JSON.stringify(e))}', 'n(ir,"clone")'),
    extract('function qs(e){const t=e?.data', 'n(qs,"prepareImport")'),
    extract('function Wt(){const e=dt(),t=dc()', 'function Sc()'),
    extract('function Sc(){const e=Dt();return{format:ho', 'n(Sc,"exportBackup")'),
    extract('async function O(h){Ht||await Ga();', 'n(O,"handleResourcePanelClick")'),
    extract('function U(h){if(h.target.closest("[data-resource-dialog-checkbox]")', 'n(U,"handleResourcePanelChange")'),
    'const He=rt;',
    extract('St.addEventListener("click",O),St.addEventListener("change",U)', ',St.addEventListener("input",V)'),
    'Wt();'
].join('\n'), { filename: 'laosiji-new.js (backup preview)' });

const tick = () => new Promise(resolve => setImmediate(resolve));
const valid = code => JSON.stringify({ works: { [code]: { code } } });
const file = (name, content, size = 100) => ({ name, size, text: async () => content });

function panel() {
    const listeners = {};
    const merges = [];
    let opened = 0;
    const slot = {
        set innerHTML(html) {
            const start = '<div data-resource-import-preview="1">';
            const end = '</div><div class="jav-resource-webdav">';
            const index = Fa.innerHTML.indexOf(start);
            assert.ok(index >= 0 && Fa.innerHTML.indexOf(end) > index);
            Fa.innerHTML = Fa.innerHTML.slice(0, index + start.length) + html + Fa.innerHTML.slice(Fa.innerHTML.indexOf(end));
        }
    };
    const Fa = {
        insertAdjacentHTML() {},
        querySelector(selector) {
            if (selector === '[data-resource-import-preview]') return slot;
            assert.equal(selector, '[data-resource-file-input]');
            return { click() { opened++; } };
        }
    };
    const state = {
        St: {
            isConnected: true,
            addEventListener(type, fn) { listeners[type] = fn; },
            dispatchEvent() {},
            remove() { this.isConnected = false; }
        },
        Fa, Event, document: { body: { style: {} }, documentElement: { style: {} } },
        Ra: { javdb: 'JavDB', javbus: 'JavBus' }, Dt: () => 'javdb', ho: 'laosiji-resource-library', oc: 3,
        dt: () => ({ works: {}, actors: {}, relations: {} }), dc: () => null, wu: () => ({}),
        mc: () => [], Vu: () => '', ya: null, ra: null, Nr: null, Rr: null, Vn: false, to: false,
        Ht: {}, Ba: false, ar: false, Br: false, Rt: 'backup', c() {}, $t: null, e: '', t: '',
        n: fn => fn, Pa() {}, ue: { showToast() {} }, ap: data => merges.push(data)
    };
    vm.createContext(state, { codeGeneration: { strings: false, wasm: false } });
    script.runInContext(state);
    const fire = (type, name, target) => listeners[type]({
        target: { closest: selector => selector === '[data-resource-' + name + ']' ? target : null }
    });
    const click = name => fire('click', name, {});
    return {
        state, merges, click, html: () => Fa.innerHTML,
        async choose(input) {
            assert.match(Fa.innerHTML, /data-resource-import="1"/);
            await click('import');
            assert.equal(opened, 1);
            opened = 0;
            fire('change', 'file-input', { files: [input] });
            await tick();
        }
    };
}

test('改选期间禁用确认，完成后只把新文件交给合并桩', async () => {
    const p = panel();
    await p.choose(file('A.json', valid('A')));
    const next = Promise.withResolvers();
    await p.choose(file('B.json', next.promise));
    assert.match(p.html(), /B\.json/);
    assert.match(p.html(), /正在读取/);
    assert.match(p.html(), /data-resource-import-apply="1" disabled/);
    await p.click('import-apply');
    assert.equal(p.merges.length, 0);
    next.resolve(valid('B'));
    await tick();
    assert.match(p.html(), /文件格式有效/);
    await p.click('import-apply');
    assert.equal(p.merges.length, 1);
    assert.deepEqual(Object.keys(p.merges[0].works), ['B']);
});

test('当前格式的导出结果可预览，读取和取消不重建相邻表单', async () => {
    const p = panel();
    p.state.dt = () => ({ works: { A: {}, B: {} }, actors: { C: {} }, relations: {} });
    const backup = p.state.Sc();
    p.state.Fa.innerHTML = p.html().replace('data-webdav-filename="1"', 'data-test-marker="keep"');
    await p.choose(file('backup.json', JSON.stringify(backup)));
    assert.match(p.html(), /演员 1<\/span><span>作品 2/);
    assert.match(p.html(), /文件格式有效/);
    await p.click('import-cancel');
    assert.match(p.html(), /data-test-marker="keep"/);
    assert.doesNotMatch(p.html(), /data-resource-import-apply/);
    assert.equal(p.merges.length, 0);
});

for (const result of ['成功', '失败']) {
    test('同名旧文件迟到' + result + '不影响新预览', async () => {
        const p = panel();
        const old = Promise.withResolvers();
        await p.choose(file('same.json', old.promise));
        await p.choose(file('same.json', valid('new')));
        if (result === '成功') old.resolve(valid('old'));
        else old.reject(new Error('offline'));
        await tick();
        assert.match(p.html(), /文件格式有效/);
        await p.click('import-apply');
        assert.deepEqual(Object.keys(p.merges[0].works), ['new']);
    });
}

test('取消读取后，旧结果不能恢复预览', async () => {
    const p = panel();
    const old = Promise.withResolvers();
    await p.choose(file('cancel.json', old.promise));
    await p.click('import-cancel');
    old.resolve(valid('cancel'));
    await tick();
    assert.doesNotMatch(p.html(), /data-resource-import-apply/);
    await p.click('import-apply');
    assert.equal(p.merges.length, 0);
});

test('读取中切换视图或关闭面板，不重绘已离开的页面', async () => {
    for (const close of [false, true]) {
        const p = panel();
        const old = Promise.withResolvers();
        await p.choose(file('leave.json', old.promise));
        if (close) await p.click('close');
        else p.state.Rt = 'works';
        p.state.Fa.innerHTML = 'other';
        old.resolve(valid('leave'));
        await tick();
        assert.equal(p.html(), 'other');
        if (!close) {
            p.state.Rt = 'backup';
            p.state.Wt();
            assert.match(p.html(), /文件格式有效/);
        }
    }
});

test('超限文件不读取，旧读取结果不能覆盖超限提示', async () => {
    const p = panel();
    const old = Promise.withResolvers();
    await p.choose(file('old.json', old.promise));
    await p.choose({ name: 'large.json', size: 25 * 1024 * 1024 + 1, text: assert.fail });
    old.resolve(valid('old'));
    await tick();
    assert.match(p.html(), /文件超过 25 MB 限制/);
    await p.click('import-apply');
    assert.equal(p.merges.length, 0);
});

test('读取失败、无效 JSON、错误站点及无效记录均不能确认，下一次选择可以恢复', async () => {
    const p = panel();
    await p.choose(file('initial.json', valid('initial')));
    for (const input of [
        { name: 'bad.json', size: 10, async text() { throw new Error('offline'); } },
        file('bad.json', '{'),
        file('bad.json', '{"source":"javbus","works":{}}'),
        file('bad.json', '{"works":{"bad":null}}')
    ]) {
        await p.choose(input);
        assert.match(p.html(), /jav-resource-import-errors/);
        assert.match(p.html(), /data-resource-import-apply="1" disabled/);
        await p.click('import-apply');
        assert.equal(p.merges.length, 0);
    }
    await p.choose(file('<ok>.json', valid('ok'), 25 * 1024 * 1024));
    assert.match(p.html(), /&lt;ok&gt;\.json/);
    assert.match(p.html(), /文件格式有效/);
    await p.click('import-apply');
    assert.equal(p.merges.length, 1);
});

test('无备份结构或缺少当前站点数据的 JSON 不能合并', async () => {
    const p = panel();
    for (const value of [
        {}, { theme: 'test' }, { format: 'laosiji-resource-library', version: 3 },
        { works: null, blacklist: { ignored: [] } },
        { sources: { javbus: { works: {} } } }
    ]) {
        await p.choose(file('unrelated.json', JSON.stringify(value)));
        assert.match(p.html(), /未找到当前站点可识别的资源备份数据/);
        assert.match(p.html(), /data-resource-import-apply="1" disabled/);
        await p.click('import-apply');
        assert.equal(p.merges.length, 0);
    }
});

test('空备份显示空库提示，旧式备份和仅含黑名单的备份仍可预览', async () => {
    const p = panel();
    await p.choose(file('empty.json', JSON.stringify(p.state.Sc())));
    assert.match(p.html(), /备份中没有可合并的记录/);
    assert.doesNotMatch(p.html(), /data-resource-import-apply="1" disabled/);
    for (const value of [
        { works: { A: { code: 'A' } } },
        { sources: { javdb: { blacklist: { codeKeywords: ['DEMO'] } } } }
    ]) {
        await p.choose(file('legacy.json', JSON.stringify(value)));
        assert.match(p.html(), /文件格式有效/);
        assert.doesNotMatch(p.html(), /备份中没有可合并的记录/);
        await p.click('import-apply');
    }
    assert.deepEqual(Object.keys(p.merges[0].works), ['A']);
    assert.equal(p.merges[1].blacklist.codeKeywords[0], 'DEMO');
});

test('未知版本显示兼容性提示，仍可确认已识别的记录', async () => {
    const p = panel();
    for (const version of [999, '<future>']) {
        const backup = { ...p.state.Sc(), version, data: { works: { A: { code: 'A' } } } };
        await p.choose(file('future.json', JSON.stringify(backup)));
        assert.match(p.html(), /此备份版本未经验证/);
        assert.doesNotMatch(p.html(), /<future>/);
        await p.click('import-apply');
    }
    assert.equal(p.merges.length, 2);
    assert.deepEqual(Object.keys(p.merges[0].works), ['A']);
});

test('本地预览按实际合并键计算新增和已有记录，预览和取消不写入', async () => {
    const p = panel();
    const current = {
        works: { shared: { code: 'other' }, existingCode: {} },
        actors: { actor: {} },
        relations: { link: {} },
    };
    p.state.Ht.sources = { javdb: current, javbus: { works: { elsewhere: {} } } };
    const before = JSON.stringify(p.state.Ht);
    await p.choose(file('impact.json', JSON.stringify({
        works: { shared: { code: 'diff' }, elsewhere: { code: 'existingCode' } },
        actors: { actor: {} },
        relations: { newLink: {} },
    })));
    assert.match(p.html(), /合并影响（JavDB）/);
    assert.match(p.html(), /作品<\/th><td>1<\/td><td>1<\/td>/);
    assert.match(p.html(), /演员<\/th><td>0<\/td><td>1<\/td>/);
    assert.match(p.html(), /关联<\/th><td>1<\/td><td>0<\/td>/);
    await p.click('import-cancel');
    assert.doesNotMatch(p.html(), /合并影响/);
    assert.equal(JSON.stringify(p.state.Ht), before);
    assert.equal(p.merges.length, 0);
});

test('分站备份只统计当前站点，空备份不显示影响表也不初始化站点数据', async () => {
    const p = panel();
    p.state.Ht.sources = { javbus: { works: { one: {} } } };
    p.state.Dt = () => 'javbus';
    await p.choose(file('sites.json', JSON.stringify({sources: {
        javdb: { works: { other: {}, ignored: {} } },
        javbus: { works: { one: {} } },
    }})));
    assert.match(p.html(), /合并影响（JavBus）/);
    assert.match(p.html(), /作品<\/th><td>0<\/td><td>1<\/td>/);
    await p.choose(file('empty.json', JSON.stringify({source: 'javbus', works: {}})));
    assert.match(p.html(), /备份中没有可合并的记录/);
    assert.doesNotMatch(p.html(), /合并影响/);
    await p.choose(file('other.json', JSON.stringify({source: 'javdb', works: {one: {}}})));
    assert.doesNotMatch(p.html(), /合并影响/);
    assert.deepEqual(Object.keys(p.state.Ht.sources), ['javbus']);
    assert.equal(p.merges.length, 0);
});

test('黑名单按对象键和去重后的精确关键词单列，确认沿用原合并参数', async () => {
    const p = panel();
    p.state.Ht.sources = { javdb: { blacklist: {
        actors: { one: {} }, works: {}, codeKeywords: ['TAG'], titleKeywords: ['same'],
    } } };
    await p.choose(file('blocked.json', JSON.stringify({blacklist: {
        actors: { one: {}, two: {} }, works: { example: {} },
        codeKeywords: [' TAG ', 'TAG', 'tag'], titleKeywords: ['same'],
    }})));
    assert.match(p.html(), /黑名单演员<\/th><td>1<\/td><td>1<\/td>/);
    assert.match(p.html(), /黑名单作品<\/th><td>1<\/td><td>0<\/td>/);
    assert.match(p.html(), /黑名单番号关键词<\/th><td>1<\/td><td>1<\/td>/);
    assert.match(p.html(), /黑名单标题关键词<\/th><td>0<\/td><td>1<\/td>/);
    assert.equal(p.merges.length, 0);
    await p.click('import-apply');
    assert.equal(p.merges.length, 1);
    assert.equal(p.merges[0].source, 'javdb');
    assert.deepEqual(Array.from(p.merges[0].blacklist.codeKeywords), ['TAG', 'tag']);
});
