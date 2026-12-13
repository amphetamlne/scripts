const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const bootstrap = fs.readFileSync(path.join(root,'src/laosiji/bootstrap.js'),'utf8');
const legacy = fs.readFileSync(path.join(root,'src/laosiji/legacy.js'),'utf8');
const chunk = (text,start,end) => {
    const a = text.indexOf(start), b = text.indexOf(end,a+1);
    assert.ok(a !== -1 && b > a);
    return text.slice(a,b);
};
const helpers = vm.runInNewContext(
    chunk(bootstrap,'function laosijiPlaybackSite','function laosijiWebTheater')
    + chunk(legacy,'    function matchesPlaybackCode','    function rememberSubtitle')
    + '({laosijiPlaybackPathCode,laosijiPreferredPlaybackSlugs,findHistoryMatch,matchesPlaybackCode,historyCode})',
    {URL});
const asList = (...args) => [...helpers.laosijiPreferredPlaybackSlugs(...args)];

test('普通播放编号的首选版本、普通入口和已经明确的后缀不互相覆盖', () => {
    assert.deepEqual(asList('demo-461','uncensored'),['demo-461-uncensored-leak','demo-461']);
    assert.deepEqual(asList('demo-461','subtitle'),['demo-461-chinese-subtitle','demo-461']);
    assert.deepEqual(asList('demo-461','censored'),['demo-461']);
    assert.deepEqual(asList('demo-461-uncensored-leak','subtitle'),['demo-461-uncensored-leak','demo-461']);
    assert.deepEqual(asList('fc2-ppv-123456','uncensored'),['fc2-ppv-123456']);
    assert.deepEqual(asList('demo-461/other','uncensored'),[]);
    assert.match(legacy,/function c\(u,f=Q.fullVideoPreference\)\{return laosijiPreferredPlaybackSlugs\(Tp\(u\),f\)\}/);
    assert.match(legacy,/const missav=O\?U:laosijiPreferredPlaybackSlugs\(o\(w\),Q.fullVideoPreference\)/);
});

test('后缀变体与同一码的本机字幕精确匹配，不借用同系列编号', () => {
    const canonical = helpers.laosijiPlaybackPathCode(new URL('https://missav123.com/cn/demo-461-uncensored-leak'));
    assert.equal(canonical,'DEMO-461');
    assert.equal(helpers.historyCode('demo-461-uncensored-leak'), canonical);
    assert.equal(helpers.historyCode('demo-461-chinese-subtitle'), canonical);
    const same = {code:'demo-461-uncensored-leaked',key:'1'}, wrong = {code:'demo-461-9'};
    assert.equal(helpers.findHistoryMatch(canonical, wrong,[same]),same);
    assert.equal(helpers.findHistoryMatch(canonical, wrong,[]),undefined);
    assert.equal(helpers.findHistoryMatch('DEMO-461-7',same,[]),undefined);
    assert.equal(helpers.matchesPlaybackCode(same,canonical),true);
    assert.equal(helpers.findHistoryMatch('Titles: DEMO-461 and DEMO-462',same,[{code:'DEMO-462'}]),undefined);
});
