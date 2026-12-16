// ==UserScript==
// @name         JAV老司机-新
// @namespace    https://github.com/amphetamlne/scripts
// @version      3.5.64
// @description  JAV 站点浏览与资源管理增强：统一处理 JavBus、JavDB、JavLibrary 的番号识别、详情页与列表页操作、支持自调整页面布局比例；提供磁力聚合、115 匹配播放、改名与删除操作、115按模板整理；完整正片播放、多画质预告片播放与下载、三源预览图、高清2K封面下载、JavDB 无水印封面、跨站搜索跳转、标题翻译、卡片布局、页面缩放、移动端适配、剧照浏览、瀑布流和 JavDB 评分评价排序；支持 JavBus、JavDB、JavLibrary 分站独立的资源管理中心，管理演员、作品、鉴定记录、黑名单及备份恢复，并为 Sukebei、MissAV、Jable、123AV、Emby 等站点提供快捷入口。
// @author       ZiPenOk
// @icon         https://cloudflare-imgbed-5nw.pages.dev/file/1778560196416_laosiji.png
// @match        https://www.javlibrary.com/*
// @match        https://www.javbus.com/*
// @match        https://javdb.com/*
// @match        https://ltxlib.dpdns.org/*
// @match        https://javxy.cc.cd/trailer-player*
// @match        https://115.com/*
// @match        https://www.115.com/*
// @match        https://115vod.com/*
// @match        https://sukebei.nyaa.si/*
// @match        https://sehuatang.net/*
// @match        https://supjav.com/*
// @match        https://*.supremejav.com/supjav.php*
// @match        https://*.fc2stream.tv/*
// @match        https://*.evsishere.xyz/*
// @match        https://*.vvaassjjav.xyz/*
// @match        https://*.streamtape.com/*
// @match        https://*.teresapoliticallearn.com/*
// @match        https://*.voe.sx/*
// @match        https://*.voe-network.net/*
// @match        https://*.luminscdn.xyz/*
// @match        https://*.turbovidhls.com/*
// @match        https://*.emturbovid.com/*
// @match        https://javrate.com/*
// @match        https://www.javrate.com/*
// @match        https://hjd2048.com/2048/*
// @match        https://169bbs.com/*
// @match        https://jable.tv/*
// @match        https://www.jable.tv/*
// @match        https://123av.com/*
// @match        https://www.123av.com/*
// @match        https://sadie-shop.site/e/*
// @match        https://javday.app/*
// @match        https://www.javday.app/*
// @match        https://fc2cmadb.com/*
// @match        https://missav123.com/*
// @include      /^[^:]*?:\/\/(?:[^/]+\.)?(?:javlibrary\.com|javlib\.com|r86m\.com|s87n\.com|f101w\.com|c99i\.com|y94i\.com|e100k\.com)\/.*?$/
// @include      /^[^:]*?:\/\/(?:[^/]+\.)?(?:javbus\.com|dmmsee\.casa|busfan\.casa|busdmm\.casa)\/.*?$/
// @include      /^[^:]*?:\/\/(?:[^/]+\.)?javdb\d*\.com\/.*?$/
// @include      /^[^:]*?:\/\/(?:[^/]+\.)?(?:[^/]*169bbs[^/]*\.com|169bbs\.(?:net|org))\/.*?$/
// @include      /^[^:]*?:\/\/(?:[^/]+\.)?sehuatang\.(?:net|org|com)\/.*?$/
// @include      /^[^:]*?:\/\/(?:www\.)?(?:missav|njavtv)\.[^/]*?\/.*?$/
// @include      /^[^:]*?:\/\/emby\.[^/]*?\/web\/index\.html.*?$/
// @include      /^[^:]*?:\/\/10\.[^/]*?:[^/]*?\/web\/index\.html.*?$/
// @run-at       document-start
// @grant        GM_xmlhttpRequest
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_deleteValue
// @grant        GM_listValues
// @grant        GM_addValueChangeListener
// @grant        GM_removeValueChangeListener
// @grant        GM_setClipboard
// @grant        GM_registerMenuCommand
// @grant        GM_download
// @grant        GM_openInTab
// @grant        unsafeWindow
// @require      https://cdn.jsdelivr.net/npm/hls.js@1.7.2/dist/hls.min.js
// @connect      ltxlib.dpdns.org
// @connect      so.starcs.top
// @connect      *
// @license      GPL-3.0
// @homepageURL  https://github.com/ZiPenOk/scripts
// @supportURL   https://github.com/ZiPenOk/scripts/issues
// @downloadURL  https://github.com/ZiPenOk/scripts/raw/refs/heads/main/laosiji-new.js
// @updateURL    https://github.com/ZiPenOk/scripts/raw/refs/heads/main/laosiji-new.js

// ==/UserScript==
"use strict";

function laosijiSupjavEmbedKind(url) {
    if (url.protocol !== 'https:') return '';
    if (/(?:^|\.)supremejav\.com$/.test(url.hostname) && url.pathname === '/supjav.php') return 'relay';
    if (/(?:^|\.)(?:fc2stream\.tv|evsishere\.xyz|vvaassjjav\.xyz|streamtape\.com|teresapoliticallearn\.com|voe\.sx|voe-network\.net|luminscdn\.xyz|turbovidhls\.com|emturbovid\.com)$/.test(url.hostname)) return 'player';
    return '';
}

function laosijiSubtitleEmbedKind(url) {
    if (url.origin === 'https://sadie-shop.site' && /^\/e\/[^/]+\/?$/.test(url.pathname)) return '123av-player';
    return laosijiSupjavEmbedKind(url);
}

function laosiji115PlaybackId(url) {
    const official = url.origin === 'https://115vod.com';
    const master = /^(?:www\.)?115\.com$/.test(url.hostname)
        && url.pathname.startsWith('/web/lixian/master/video/');
    if (!official && !master) return '';
    const id = url.searchParams.get(official ? 'pickcode' : 'pick_code');
    return /^[a-z0-9]{1,64}$/i.test(id || '') ? id : '';
}

function laosijiPlaybackSite(url) {
    const host = url.hostname.toLowerCase().replace(/^www\./, '');
    if (/^(?:missav123\.com|(?:missav|njavtv)\.[^.]+)$/.test(host)) return 'missav';
    return { '123av.com': '123av', 'jable.tv': 'jable', 'supjav.com': 'supjav',
        'javrate.com': 'javrate', 'javday.app': 'javday' }[host] || '';
}

function laosijiStripPlaybackVariant(value) {
    return String(value || '').replace(/[-_](?:UNCENSORED(?:[-_]LEAK(?:ED)?)?|CENSORED|LEAK(?:ED)?|CHINESE[-_]SUBTITLES?|SUBTITLES?|ENG[-_]SUB|ZH[-_]SUB)$/i, '');
}

function laosijiPreferredPlaybackSlugs(value, preference) {
    const slug = String(value || '').trim().toLowerCase();
    if (!/^[a-z0-9][a-z0-9_-]{1,79}$/.test(slug)) return [];
    const base = laosijiStripPlaybackVariant(slug);
    if (base !== slug) return [slug, base]; // Don't rewrite an explicitly chosen variant.
    if (!/^[a-z]{2,10}-\d{2,5}$/.test(slug) || slug.startsWith('heyzo-')) return [slug];
    const variants = { uncensored:'uncensored-leak', subtitle:'chinese-subtitle' };
    return ['uncensored','subtitle'].includes(preference) ? [slug + '-' + variants[preference], slug] : [slug];
}

function laosijiPlaybackPathCode(url) {
    const routes = {
        missav: /^\/(?:[a-z]{2}(?:-[a-z]{2})?\/)?([^/]+)\/?$/i,
        '123av': /^\/(?:[a-z]{2}(?:-[a-z]{2})?\/)?v\/([^/]+)\/?$/i,
        jable: /^\/videos\/([^/]+)\/?$/i,
        javrate: /^\/movie\/detail\/([^/]+)\/?$/i,
        javday: /^\/(?:index\.php\/)?videos\/([^/]+)\/?$/i,
    };
    const site = laosijiPlaybackSite(url);
    const slug = url.pathname.match(routes[site] || /$^/)?.[1];
    if (!slug) return '';
    let number;
    try { number = decodeURIComponent(slug).toUpperCase(); } catch { return ''; }
    number = laosijiStripPlaybackVariant(number);
    const fc2 = number.match(/^FC2[-_]?(?:PPV[-_]?)?(\d{6,9})$/);
    if (fc2) return `FC2-PPV-${fc2[1]}`;
    if (site === 'javrate' && !/[-_]/.test(number)) return '';
    const standard = number.match(/^([A-Z]{2,12})[-_]?(\d{2,9})(?:[-_](\d{1,5}))?$/);
    if (standard) return [standard[1], standard[2], standard[3]].filter(Boolean).join('-');
    return '';
}

function laosijiWebTheater(site) {
    if (!site || window.top !== window) return;
    const enabledKey = `laosijiWebTheater.enabled.${site}`;
    // Javrate's embedded controls can disappear in script-managed theater.
    // Keep its site layout by default; a user's explicit choice still wins.
    const defaultEnabled = site !== 'javrate';
    const sites = {
        missav: { path: /^\/(?:[a-z]{2}(?:-[a-z]{2})?\/)?[^/]+\/?$/i, roots: '#player, #video-player, .plyr, .video-wrapper, .video-container' },
        '123av': { path: /^\/(?:[a-z]{2}(?:-[a-z]{2})?\/)?v\/[^/]+\/?$/i, roots: '.watch__main .player, .watch__main .player__frame' },
        jable: { path: /^\/videos\/[^/]+\/?$/i, roots: '#player, #video-player, .fp-player, .flowplayer, .video-holder, .video-player' },
        supjav: { path: /^\/(?:[a-z]{2}(?:-[a-z]{2})?\/)?\d+\.html$/i, roots: '.video-wrap #dz_video, #dz_video' },
        javrate: { path: /^\/movie\/detail\/[^/]+\/?$/i, roots: 'iframe[src*="/player/v2"], #player, #video-player, .video-player' },
        javday: { path: /^\/(?:index\.php\/)?videos\/[^/]+\/?$/i, roots: '#J_prismPlayer, #video-section .J_prismPlayer' },
    };
    const adapter = sites[site];
    if (!adapter) return;
    const native = '.plyr, .dplayer, .jwplayer, .video-js, .art-video-player, .prism-player, .flowplayer';
    const rootAttr = 'data-laosiji-web-theater';
    const controlsAttr = 'data-laosiji-web-theater-controls';
    const timeline = '.plyr__controls,.vjs-control-bar,.jw-controlbar,.dplayer-controller,.art-controls,.prism-controlbar,.fp-controls,.player-controls,[data-player-controls]';
    let theaterControls, nativeVideo;
    const siteAttr = 'data-laosiji-web-theater-active';
    const lineAttr = 'data-laosiji-web-theater-lines';
    const ancestorAttr = 'data-laosiji-web-theater-unclip';
    const chromeAttr = 'data-laosiji-web-theater-hide-chrome';
    const clipAttr = 'data-laosiji-web-theater-remove-clip';
    const subtitleHost = '[data-laosiji-subtitle-host]';
    const unclip = new Set();
    const clipped = new Set();
    const headers = new Set();
    let activePlayer;
    let lineList;
    let visible = false;
    let page = '';
    let desired = true;
    let queued = false;
    let previousFocus;

    function start() {
        const style = document.createElement('style');
        style.id = 'laosiji-web-theater-style';
        style.textContent = `
            html[${siteAttr}],html[${siteAttr}] body{overflow:hidden!important;overscroll-behavior:none}
            [${ancestorAttr}]{transform:none!important;translate:none!important;rotate:none!important;scale:none!important;
                perspective:none!important;filter:none!important;backdrop-filter:none!important;will-change:auto!important;
                contain:none!important;content-visibility:visible!important}
            [${chromeAttr}]{visibility:hidden!important;pointer-events:none!important}
            [${clipAttr}]{overflow:visible!important;clip:auto!important;clip-path:none!important;mask:none!important;
                isolation:auto!important;z-index:auto!important;opacity:1!important;mix-blend-mode:normal!important}
            [${rootAttr}]{position:fixed!important;inset:0!important;z-index:10000000!important;box-sizing:border-box!important;
                display:block!important;width:100vw!important;height:100vh!important;height:100dvh!important;
                min-width:0!important;min-height:0!important;max-width:none!important;max-height:none!important;
                margin:0!important;padding:0!important;aspect-ratio:auto!important;transform:none!important;
                translate:none!important;rotate:none!important;scale:none!important;
                border-radius:0!important;background:#000!important;overflow:hidden!important}
            [${rootAttr}] :is(.player__frame,.plyr__video-wrapper,.plyr__video-embed,.dplayer-video-wrap,.jw-media,.vjs-tech,.prism-player,.art-video-player,.art-video-wrap){
                width:100%!important;height:100%!important;max-height:none!important;aspect-ratio:auto!important}
            [${rootAttr}] .plyr__video-embed{padding:0!important}
            video[${rootAttr}],[${rootAttr}] video{max-width:100%!important;max-height:100%!important;
                object-fit:contain!important;background:#000!important}
            [${rootAttr}] video,[${rootAttr}] iframe{width:100%!important;height:100%!important}
            [${rootAttr}] [${controlsAttr}]{position:absolute!important;left:0!important;right:0!important;bottom:0!important;
                top:auto!important;z-index:4!important;max-width:100%;box-sizing:border-box}
            [${rootAttr}]:popover-open{border:0!important}
            [${rootAttr}]:popover-open::backdrop{background:#000}
            #laosiji-web-theater-tools{position:fixed;top:max(8px,env(safe-area-inset-top));right:max(10px,env(safe-area-inset-right));
                display:flex;gap:6px;z-index:10000030;opacity:.58}
            #laosiji-web-theater-tools[popover]{bottom:auto;left:auto;margin:0;padding:0;border:0;
                width:max-content;height:max-content;overflow:visible;background:transparent}
            #laosiji-web-theater-tools:hover,#laosiji-web-theater-tools:focus-within{opacity:1}
            #laosiji-web-theater-tools button{min-height:30px;padding:3px 9px;border:1px solid #fff5;border-radius:5px;
                background:#15171be6;color:white;font:13px/1.4 system-ui,sans-serif;cursor:pointer}
            #laosiji-web-theater-tools[hidden],#laosiji-web-theater-tools [hidden],
            html:has(:fullscreen) #laosiji-web-theater-tools{display:none!important}
            [${lineAttr}]{position:fixed!important;top:48px!important;right:max(10px,env(safe-area-inset-right))!important;
                z-index:10000025!important;width:max-content!important;max-width:calc(100vw - 20px)!important;
                max-height:60vh!important;overflow:auto!important;padding:8px!important;background:#15171bf2!important;
                border:1px solid #fff5!important;border-radius:6px!important}
            html:has(:fullscreen) [${lineAttr}]{display:none!important}
        `;
        (document.head || document.documentElement).append(style);
        const tools = document.createElement('div');
        tools.id = 'laosiji-web-theater-tools';
        tools.hidden = true;
        const mode = document.createElement('button');
        mode.type = 'button';
        const lines = document.createElement('button');
        lines.type = 'button';
        lines.textContent = '线路';
        lines.setAttribute('aria-expanded', 'false');
        lines.hidden = true;
        tools.append(lines, mode);
        document.body.append(tools);
        const topLayer = new Set();

        function removeLayer(element) {
            if (!topLayer.delete(element)) return;
            if (element.matches(':popover-open')) element.hidePopover();
            element.removeAttribute('popover');
        }

        function showLayer(element) {
            if (!element?.isConnected || !element.showPopover) return false;
            if (topLayer.has(element) && element.matches(':popover-open')) return true;
            if (element.hasAttribute('popover') && !topLayer.has(element)) return false;
            element.setAttribute('popover', 'manual');
            topLayer.add(element);
            try {
                element.showPopover();
                if (element.matches(':popover-open')) return true;
            } catch {}
            removeLayer(element);
            return false;
        }

        function syncJavRateLayers(player) {
            if (site !== 'javrate') return false;
            if (player !== activePlayer || !player) {
                for (const element of topLayer) removeLayer(element);
            }
            if (!player) return false;
            const fullscreen = document.fullscreenElement;
            if (fullscreen) return topLayer.has(player);
            const captionHost = document.querySelector(`${subtitleHost}:not([hidden])`);
            for (const element of topLayer) {
                if (element !== player && element !== tools && element !== captionHost) removeLayer(element);
            }
            if (!showLayer(player)) return false;
            showLayer(tools);
            showLayer(captionHost);
            return true;
        }

        function showLines(show) {
            if (lineList) lineList.toggleAttribute(lineAttr, show);
            lines.setAttribute('aria-expanded', String(Boolean(show && lineList)));
        }

        function syncControls(player) {
            const controls = player?.querySelector(timeline);
            if (theaterControls && theaterControls !== controls) {
                theaterControls.removeAttribute(controlsAttr);
                theaterControls = null;
            }
            if (controls && theaterControls !== controls) {
                const css = getComputedStyle(controls);
                // A sibling in normal flow otherwise falls below the newly full-height media.
                if (/^(static|relative)$/.test(css.position) &&
                    (controls.parentElement === player || controls.getBoundingClientRect().bottom > player.getBoundingClientRect().bottom + 1)) {
                    controls.setAttribute(controlsAttr, '');
                    theaterControls = controls;
                }
            }
            if (nativeVideo && nativeVideo !== player) {
                nativeVideo.controls = false;
                nativeVideo = null;
            }
            if (player?.tagName === 'VIDEO' && !player.controls) {
                player.controls = true;
                nativeVideo = player;
            }
        }

        function updateView(player, wanted) {
            const next = Boolean(player && wanted);
            if (activePlayer && (activePlayer !== player || !next)) activePlayer.removeAttribute(rootAttr);
            if (next && !visible) previousFocus = document.activeElement;
            if (next) player.setAttribute(rootAttr, '');
            tools.hidden = !player;
            const raised = syncJavRateLayers(next ? player : undefined);
            syncControls(next ? player : null);
            if (next !== visible || activePlayer !== player) {
                for (const ancestor of unclip) ancestor.removeAttribute(ancestorAttr);
                for (const ancestor of clipped) ancestor.removeAttribute(clipAttr);
                unclip.clear();
                clipped.clear();
                for (let ancestor = next && !raised ? player.parentElement : null; ancestor; ancestor = ancestor.parentElement) {
                    const css = getComputedStyle(ancestor);
                    if (site === 'javrate' && ancestor !== document.body && ancestor !== document.documentElement) {
                        ancestor.setAttribute(clipAttr, '');
                        clipped.add(ancestor);
                    }
                    const createsBoundary = ['transform', 'translate', 'rotate', 'scale', 'perspective', 'filter', 'backdrop-filter']
                        .some(property => !['', 'none'].includes(css.getPropertyValue(property)));
                    if (!createsBoundary && css.contain === 'none' && css.willChange === 'auto' && css.contentVisibility === 'visible') continue;
                    ancestor.setAttribute(ancestorAttr, '');
                    unclip.add(ancestor);
                }
            }
            if (visible && !next) {
                showLines(false);
                if (previousFocus?.isConnected && tools.contains(document.activeElement)) previousFocus.focus({ preventScroll: true });
            }
            if (site === 'missav' || site === 'javrate') {
                for (const chrome of headers) {
                    if (!next || raised || chrome.contains(player)) {
                        chrome.removeAttribute(chromeAttr);
                        headers.delete(chrome);
                    }
                }
                if (next && !raised) {
                    for (const chrome of document.querySelectorAll('header,nav,[role="banner"],[role="navigation"],#navbar,.navbar,.fixed,.sticky')) {
                        if (headers.has(chrome) || chrome.contains(player) || player.contains(chrome) || tools.contains(chrome)) continue;
                        const bounds = chrome.getBoundingClientRect();
                        if (bounds.width < Math.min(innerWidth * 0.55, 420) || bounds.height < 20 || bounds.height > 160 || bounds.top > 65 || bounds.bottom < 5) continue;
                        if (!chrome.matches('header,nav,[role="banner"],[role="navigation"],#navbar,.navbar')
                            && !['fixed', 'sticky'].includes(getComputedStyle(chrome).position)) continue;
                        chrome.setAttribute(chromeAttr, '');
                        headers.add(chrome);
                    }
                }
            }
            activePlayer = player;
            visible = next;
            document.documentElement.toggleAttribute(siteAttr, next);
            lines.hidden = !next || !lineList;
            mode.textContent = next ? '退出网页全屏' : '网页全屏';
            mode.setAttribute('aria-pressed', String(next));
        }

        function isVideoPage() {
            if (!adapter.path.test(location.pathname)) return false;
            if (site !== 'missav') return true;
            const part = location.pathname.split('/').filter(Boolean).at(-1);
            return Boolean(part && (laosijiPlaybackPathCode(location) || /\d/.test(part)));
        }

        function pickPlayer() {
            if (site === 'javday') {
                const prism = document.querySelector(adapter.roots);
                return prism && prism.getBoundingClientRect().width > 0 && getComputedStyle(prism).visibility === 'visible' ? prism : null;
            }
            if (site === 'javrate') {
                const frame = [...document.querySelectorAll('iframe[src*="/player/v2"]')].find(item => {
                    const url = new URL(item.src);
                    return url.origin === location.origin && /^\/player\/v2\/?$/.test(url.pathname) && item.getBoundingClientRect().width > 0;
                });
                if (frame) return frame;
            }
            const size = node => {
                if (!node || node.closest('[hidden], .trailer-overlay, .laosiji-full-video-player, #laosiji-recommendation-cockpit')) return 0;
                const rect = node.getBoundingClientRect();
                const visibility = getComputedStyle(node).visibility;
                return rect.width >= 150 && rect.height >= 70 && visibility === 'visible' ? rect.width * rect.height : 0;
            };
            const known = [...document.querySelectorAll(adapter.roots)];
            const usable = known.filter(node => size(node) && (site === 'supjav' || site === '123av'
                || node.matches(native) || node.querySelector('video, iframe[src]')));
            const wrapped = usable.filter(node => node.querySelector(timeline));
            if (wrapped.includes(activePlayer)) return activePlayer;
            if (wrapped.length) return wrapped.sort((a, b) => size(b) - size(a))[0];
            if (usable.includes(activePlayer)) return activePlayer;
            if (usable.length) return usable.sort((a, b) => size(b) - size(a))[0];
            const individual = [...document.querySelectorAll('video, main iframe[allowfullscreen][src], article iframe[allowfullscreen][src]')];
            if (individual.includes(activePlayer) && size(activePlayer)) return activePlayer;
            const largest = individual.filter(size).sort((a, b) => size(b) - size(a))[0];
            return largest?.closest(native) || largest;
        }

        function reconcile() {
            queued = false;
            const route = location.pathname;
            if (page !== route) {
                page = route;
                desired = GM_getValue(enabledKey, defaultEnabled);
                showLines(false);
            }
            if (!isVideoPage()) { updateView(undefined, false); return; }
            const availableLines = site === 'supjav' ? document.querySelector('.video-wrap .btns') : null;
            if (lineList !== availableLines) {
                showLines(false);
                lineList = availableLines;
            }
            updateView(pickPlayer(), desired);
        }

        function refresh() {
            if (queued) return;
            queued = true;
            requestAnimationFrame(reconcile);
        }

        mode.onclick = () => {
            desired = !visible;
            updateView(activePlayer, desired);
        };
        lines.onclick = () => showLines(!lineList?.hasAttribute(lineAttr));
        document.addEventListener('keydown', event => {
            if (!visible || event.defaultPrevented || event.key !== 'Escape' || document.fullscreenElement
                || document.querySelector('#jav-dialog-open-root, .jav-subtitle-overlay, .jav-subtitle-preview-overlay, .trailer-overlay')
                || event.composedPath()[0]?.closest?.('input,textarea,select,[contenteditable="true"]')) return;
            if (lineList?.hasAttribute(lineAttr)) { showLines(false); return; }
            desired = false;
            updateView(activePlayer, false);
        });
        GM_registerMenuCommand(`自动网页全屏（${site}）`, () => {
            const enabled = !GM_getValue(enabledKey, defaultEnabled);
            GM_setValue(enabledKey, enabled);
            desired = enabled;
            refresh();
        });
        new MutationObserver(records => {
            if (records.some(record => record.target !== tools && !tools.contains(record.target))) refresh();
        }).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['src', 'hidden'] });
        document.addEventListener('loadedmetadata', refresh, true);
        document.addEventListener('load', refresh, true);
        if (site === 'javrate') document.addEventListener('fullscreenchange', refresh);
        window.addEventListener('resize', refresh);
        window.addEventListener('popstate', refresh);
        window.navigation?.addEventListener('currententrychange', refresh);
        reconcile();
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
    else start();
}

laosijiWebTheater(laosijiPlaybackSite(location));

// Foreground and warmup share one guarded slot. Priority changes order, never the transport or cooldown.
function laosijiPreviewReferencePath(value) {
    try {
        const path = new URL(value, 'https://preview-reference.invalid').pathname;
        try { return decodeURIComponent(path); } catch { return path; }
    } catch { return ''; }
}

function laosijiPreviewCodeMatches(value, code) {
    const normalize = text => String(text || '').normalize('NFKC').replace(/[‐‑‒–—−]/g, '-');
    const expected = normalize(code).trim();
    const fc2 = /^(?:fc2[-_\s]*(?:ppv[-_\s]*)?)?(\d{6,9})$/i.exec(expected);
    let pattern;
    if (fc2) pattern = '(?:fc2[-_\\s]*(?:ppv[-_\\s]*)?)?' + fc2[1];
    else {
        const parts = expected.split(/[-_\s]+/);
        if (!parts.length || parts.length > 4 || !/^\d+[a-z]?$/i.test(parts.at(-1))
            && !/^[a-z][a-z\d]*?\d+[a-z]?$/i.test(expected)) return false;
        if (parts.some(part => !/^[a-z\d]{1,20}$/i.test(part))) return false;
        const compact = parts.length === 1 && /^([a-z]+)(\d+[a-z]?)$/i.exec(expected);
        if (compact) pattern = compact[1] + '[-_\\s]*' + compact[2];
        else pattern = parts.reduce((result, part, idx) => {
            if (!idx) return part;
            return result + (/^\d+$/.test(parts[idx - 1]) && /^\d/.test(part) ? '[-_\\s]+' : '[-_\\s]*') + part;
        }, '');
    }
    return new RegExp('(?:^|[^a-z0-9])' + pattern + '(?![a-z0-9])', 'i').test(normalize(value));
}

function laosijiPreviewLoader({ read, write, sessionRead, sessionWrite, sources, load, makeBackground, wait = delay => new Promise(done => setTimeout(done, delay)) }) {
    const inFlight = new Map(), jobs = [];
    const active = new Set();
    let nextStart = 0, priorityOrder = 0, sourceCursor = 0;
    const missing = () => ({ url: '', source: null });
    const valid = item => item?.value && item.cachedAt > Date.now() - (item.value.url ? 12 * 3600000 : 20 * 60000);
    async function resolve(code, job) {
        const signal = job.controller.signal;
        const guard = makeBackground(job.live, job.priority, signal);
        let taskPacing = 0;
        const pacing = () => Math.round(taskPacing + (guard.pacingMs?.() || 0));
        const unavailable = () => ({ ...missing(), cancelled:signal.aborted || !job.live(), pacingMs:pacing(), blocked: guard.blocked(), retryAt: guard.retryAt?.() || 0,
            ...(guard.softPause?.() ? {softPause:true} : {}) });
        if (guard.stopped()) return unavailable();
        // An image already known to be on-demand does not start a request in this lane.
        if (job.image && guard.acceptsImage?.(code, job.provenance) === false) {
            return { ...unavailable(), onDemandOnly: true };
        }
        const pacingStart = Date.now();
        const slot = Math.max(nextStart, pacingStart);
        const reserved = nextStart = slot + 1200;
        try { await laosijiPreviewWait(wait, slot - pacingStart, signal); }
        catch (error) {
            if (nextStart === reserved) nextStart = slot;
            if (signal.aborted) return unavailable();
            throw error;
        }
        if (slot > pacingStart) taskPacing = Math.max(0, Date.now() - pacingStart);
        if (signal.aborted || guard.stopped()) {
            if (nextStart === reserved) nextStart = slot;
            return unavailable();
        }
        if (job.display) {
            try { await guard.reserveStart?.(); }
            catch { return unavailable(); }
            if (!guard.stopped()) await job.display(signal);
            return unavailable();
        }
        if (job.image) {
            try {
                const response = await guard.forSource('image', job.provenance)(code);
                return !guard.stopped() && response?.blob ? { blob: response.blob, pacingMs:pacing() }
                    : { ...unavailable(), onDemandOnly: Boolean(response?.onDemandOnly), ...(response?.gone ? {gone:true} : {}) };
            } catch { return unavailable(); }
        }
        const order = [...new Set(sources())];
        const start = order.length ? sourceCursor++ % order.length : 0;
        // Balance normal traffic across the configured sources, not failover around a restriction.
        for (const source of [...order.slice(start), ...order.slice(0, start)]) {
            if (guard.stopped()) break;
            const url = await load(source, code, guard.forSource(), job.exclude);
            if (url && url !== job.exclude && !guard.stopped()) {
                const result = { url, source };
                sessionWrite(code, url);
                await write(`thumb_preview_v1_${code}`, result);
                return {...result,pacingMs:pacing()};
            }
        }
        if (!guard.stopped() && job.priority() && !job.exclude) await write(`thumb_preview_v1_${code}`, missing());
        return unavailable();
    }

    function pump() {
        for (let i = jobs.length - 1; i >= 0; i--) {
            if (!jobs[i].live()) {
                const [stale] = jobs.splice(i, 1);
                stale.finish({...missing(), cancelled:true});
            }
        }
        while (jobs.length && active.size < 2) {
            const index = jobs.reduce((best, next, i) => next.priority() > jobs[best].priority() ? i : best, 0);
            const job = jobs[index];
            // Only cockpit lookups/transfers can overlap. Native on-demand display has no output
            // response metadata here, so reserve an exclusive slot until its image settles.
            if (active.size && (job.display || !job.cockpit || [...active].some(item => item.display || !item.cockpit))) return;
            jobs.splice(index, 1);
            active.add(job);
            const queueMs = Math.max(0, Date.now() - job.queuedAt);
            resolve(job.code, job).then(result => job.finish({...result, queueMs}), job.fail)
                .finally(() => { active.delete(job); pump(); });
        }
    }

    const get = (code, visible, prioritized = !visible, image = false, provenance, refreshMissing = false, exclude = '', cockpit = false) => {
        const id = image ? String(code || '') : String(code || '').trim().toUpperCase();
        if (!id) return Promise.resolve(missing());
        const cacheId = image ? 'image:' + id : exclude ? 'retry:' + id + ':' + exclude : id;
        const quick = !image && sessionRead(id);
        if (quick && quick !== exclude) return Promise.resolve().then(() => read(`thumb_preview_v1_${id}`)).then(entry =>
            ({url:quick, source:valid(entry) && entry.value.url === quick ? entry.value.source : null}),
        () => ({url:quick, source:null}));
        const subscriber = { live: visible || (() => true), order: prioritized ? ++priorityOrder : 0 };
        const channel = !visible ? 'manual' : prioritized ? 'focused' : visible;
        const existing = inFlight.get(cacheId);
        if (existing && !existing.controller.signal.aborted) {
            if (refreshMissing) existing.refreshMissing = true;
            if (provenance && !existing.provenance) existing.provenance = provenance;
            existing.subscribers.set(channel, subscriber);
            return existing.task;
        }
        const subscribers = new Map([[channel, subscriber]]);
        const job = { code:id, subscribers, image, provenance, refreshMissing, exclude, cockpit, controller:new AbortController() };
        job.live = () => !job.controller.signal.aborted && [...subscribers.values()].some(check => check.live());
        job.priority = () => Math.max(0, ...['manual', 'focused'].map(channel => {
            const check = subscribers.get(channel);
            return check?.live() ? check.order : 0;
        }));
        job.task = Promise.resolve().then(async () => {
            if (!image) {
                const item = await read(`thumb_preview_v1_${id}`);
                if (valid(item) && (item.value.url ? item.value.url !== exclude : !job.refreshMissing)) return item.value;
            }
            if (!job.live()) return {...missing(), cancelled:true};
            return new Promise((finish, fail) => { Object.assign(job, {finish,fail,queuedAt:Date.now()}); jobs.push(job); pump(); });
        }).finally(() => { if (inFlight.get(cacheId) === job) inFlight.delete(cacheId); });
        inFlight.set(cacheId, job);
        return job.task;
    };
    get.retry = (code, visible, exclude) => get(code, visible, true, false, undefined, true, exclude);
    get.cockpit = (code, visible, prioritized, retry, exclude) =>
        get(code, visible, prioritized, false, undefined, !!retry, exclude, true);
    get.image = (url, visible, prioritized = false, source, cockpit = false) =>
        get(url, visible, prioritized, true, source, false, '', cockpit);
    get.display = (display, live) => new Promise((finish, fail) => {
        const order = ++priorityOrder;
        const controller = new AbortController();
        jobs.push({display, live, priority:() => order, controller, queuedAt:Date.now(), finish, fail, cockpit:true});
        pump();
    });
    get.prune = () => {
        for (const job of active) if (!job.live()) job.controller.abort();
        pump();
    };
    return get;
}

function laosijiPreviewWait(wait, ms, signal) {
    if (!signal) return wait(ms);
    return new Promise((resolve, reject) => {
        if (signal.aborted) { resolve(); return; }
        const done = () => { signal.removeEventListener('abort', done); resolve(); };
        signal.addEventListener('abort', done, {once:true});
        Promise.resolve().then(() => signal.aborted ? undefined : wait(ms)).then(done, error => {
            signal.removeEventListener('abort', done);
            reject(error);
        });
    });
}

async function laosijiCorsPreviewImage(url, limit, signal) {
    const response = await fetch(url, {
        mode:'cors', credentials:'omit', redirect:'error', referrerPolicy:'no-referrer',
        signal:signal ? AbortSignal.any([signal, AbortSignal.timeout(6000)]) : AbortSignal.timeout(6000),
    });
    const headers = [...response.headers].map(([name,value]) => name + ': ' + value).join('\n');
    const info = {status:response.status, ok:response.ok, finalUrl:response.url, responseHeaders:headers};
    if (!response.ok || /^retry-after:/im.test(headers)) return info;
    if (!/^image\/(?:jpeg|png|webp|avif)(?:;|$)/i.test(response.headers.get('content-type') || '')
        || Number(response.headers.get('content-length')) > limit || !response.body) {
        void response.body?.cancel();
        return {...info, onDemandOnly:true};
    }
    const reader = response.body.getReader();
    const chunks = [];
    let total = 0;
    try {
        for (;;) {
            const {value, done} = await reader.read();
            if (done) break;
            total += value.byteLength;
            if (total > limit) {
                await reader.cancel();
                return {...info, onDemandOnly:true};
            }
            chunks.push(value);
        }
        const blob = new Blob(chunks, {type:response.headers.get('content-type').split(';',1)[0]});
        return {...info, blob};
    } finally { reader.releaseLock(); }
}

function laosijiPreviewBackground(request, {
    now = Date.now, wait = delay => new Promise(done => setTimeout(done, delay)),
    corsRequest = typeof fetch === 'function' ? laosijiCorsPreviewImage : null,
    loadStop = () => { try { return sessionStorage.getItem('laosijiPreviewWarmStop'); } catch {} },
    saveStop = until => { try { sessionStorage.setItem('laosijiPreviewWarmStop', String(until)); } catch {} },
    loadPace = () => { try { return sessionStorage.getItem('laosijiPreviewWarmPace'); } catch {} },
    savePace = interval => { try { sessionStorage.setItem('laosijiPreviewWarmPace', String(interval)); } catch {} },
} = {}) {
    const hosts = new Set(['javfree.me', 'www.javfree.me', 'javstore.net', 'www.javstore.net', 'projectjav.com', 'www.projectjav.com']);
    const baseline = 1200, maxBytes = 4 * 1024 * 1024;
    const corsFailures = new Set();
    const publicMediaHost = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/i;
    const sourceNames = new Set(['javfree','javstore','projectjav']);
    let stoppedUntil = Number(loadStop()) || 0, nextRequest = 0, softUntil = 0;
    let pace = Math.max(baseline, Math.min(14400, Number(loadPace()) || baseline));
    let recovering = Boolean(stoppedUntil), successes = 0;
    const sourceTails = new Map();
    const blocked = () => now() < stoppedUntil;
    function allowed(url) {
        return url.protocol === 'https:' && hosts.has(url.hostname) && !url.username && !url.password && !url.port;
    }

    function corsEligible(url, provenance) {
        return Boolean(corsRequest && sourceNames.has(provenance) && !corsFailures.has(url.hostname)
            && url.protocol === 'https:' && !url.username && !url.password && !url.port
            && publicMediaHost.test(url.hostname)
            && !/\.(?:local|internal|localhost|home|lan|test|invalid|onion|arpa)$/i.test(url.hostname)
            && /\.(?:jpe?g|png|webp|avif)$/i.test(url.pathname));
    }

    function slowDown() {
        pace = Math.min(14400, Math.max(3600, pace * 2));
        nextRequest = Math.max(nextRequest, now() + pace);
        successes = 0;
        savePace(pace);
    }

    function stop(retry, fallback) {
        const next = /^\d+$/.test(retry || '') ? now() + Number(retry) * 1000 : Date.parse(retry || '');
        const deadline = Number.isFinite(next) && next > now() ? next : now() + fallback;
        stoppedUntil = Math.max(stoppedUntil, deadline);
        recovering = true;
        slowDown();
        saveStop(stoppedUntil);
        throw new Error('Preview warmup stopped');
    }

    return (live, priority = () => 1, signal) => {
        let transientFailure = false, sourcePacing = 0;
        const softPause = () => transientFailure || !priority() && now() < softUntil;
        const stopped = () => blocked() || softPause() || signal?.aborted || !live() || recovering && !priority();
        function pauseAfterFailure() {
            transientFailure = true; // Stop this lookup instead of cycling through the other sources.
            slowDown();
            softUntil = now() + Math.max(20000, pace * 3);
            throw new Error('Preview temporarily unavailable');
        }
        async function reserveStart() {
            if (stopped()) throw new Error('Preview waiting, cooling down, or no longer visible');
            const start = now();
            const slot = Math.max(nextRequest, start);
            const reserved = nextRequest = slot + pace;
            try { await laosijiPreviewWait(wait, slot - start, signal); }
            catch (error) {
                if (nextRequest === reserved) nextRequest = slot;
                throw error;
            }
            if (slot > start) sourcePacing += Math.max(0, now() - start);
            if (stopped()) {
                if (nextRequest === reserved) nextRequest = slot;
                throw new Error('Preview waiting, cooling down, or no longer visible');
            }
            nextRequest = Math.max(nextRequest, now() + pace);
        }
        return {
            stopped, reserveStart,
            pacingMs: () => sourcePacing,
            blocked: () => blocked() || softPause(),
            softPause: () => !blocked() && softPause(),
            retryAt: () => blocked() ? stoppedUntil : 0,
            acceptsImage: (input, source) => {
                try { const url = new URL(input); return allowed(url) || corsEligible(url, source); }
                catch { return false; }
            },
            forSource(kind = 'page', provenance) {
                let requests = 0;
                const image = kind === 'image';
                return async input => {
                    if (stopped()) throw new Error('Preview waiting, cooling down, or no longer visible');
                    const url = new URL(input);
                    const browser = image && !allowed(url) && corsEligible(url, provenance);
                    if (!browser && !allowed(url)) throw new Error('Unexpected preview URL');
                    if (++requests > (image ? 1 : 2)) throw new Error('Preview source budget reached');
                    const source = browser ? provenance : url.hostname.replace(/^www\./, '').split('.')[0];
                    const prior = sourceTails.get(source) || Promise.resolve();
                    let release;
                    const done = new Promise(resolve => { release = resolve; });
                    const tail = prior.then(() => done);
                    sourceTails.set(source, tail);
                    await prior;
                    try {
                        await reserveStart();
                        let oversized = false, pending;
                        const binary = image ? {
                            responseType: 'arraybuffer',
                            onprogress(event) { if (event.loaded > maxBytes) { oversized = true; pending?.abort?.(); } },
                        } : {};
                        const started = now();
                        const recoveryDeadline = stoppedUntil;
                        let response;
                        if (browser) {
                            try { response = await corsRequest(url.href, maxBytes, signal); }
                            catch (error) {
                                if (signal?.aborted || !live()) throw error;
                                corsFailures.add(url.hostname);
                                return {onDemandOnly:true};
                            }
                        } else {
                            pending = request(url.href, { anonymous:true, redirect:'error', timeout:6000, ...binary });
                            const cancel = () => pending?.abort?.();
                            if (oversized || signal?.aborted) cancel();
                            signal?.addEventListener('abort', cancel, {once:true});
                            try { response = await pending; }
                            catch (error) {
                                if (oversized || signal?.aborted || !live()) throw error;
                                pauseAfterFailure();
                            } finally { signal?.removeEventListener('abort', cancel); }
                        }
                        if (oversized) throw new Error('Preview image too large');
                        const headers = String(response?.responseHeaders || '');
                        const retry = headers.match(/^retry-after\s*:\s*([^\r\n]+)/im)?.[1]?.trim();
                        if (retry || response?.status === 429) stop(retry, 60000);
                        if ([401, 403].includes(response?.status)
                            || response?.finalUrl && new URL(response.finalUrl).origin !== url.origin
                            || !image && /<input[^>]*type=["']?password\b/i.test(response?.responseText || '')) stop('', 300000);
                        if (signal?.aborted || !live() || blocked()) throw new Error('Preview no longer available');
                        if (image && (response?.status === 404 || response?.status === 410)) return {gone:true};
                        // A generic redirect may just be a canonical URL. Don't follow it
                        // in the background or turn it into an access-denied cooldown.
                        if (!response?.status || response.status >= 500 || response.status >= 300 && response.status < 400) pauseAfterFailure();
                        if (!live() || !response.ok || response.status !== 200) throw new Error('Preview not available');
                        let result = response;
                        if (image && browser) {
                            if (response.onDemandOnly || !response.blob?.size || response.blob.size > maxBytes) return {onDemandOnly:true};
                            result = {blob:response.blob};
                        } else if (image) {
                            const mime = headers.match(/^content-type:\s*(image\/(?:jpeg|png|webp|avif))(?:[;\s]|$)/im)?.[1];
                            const bytes = response.response;
                            if (!mime || !bytes?.byteLength) throw new Error('Unsupported preview image');
                            if (bytes.byteLength > maxBytes) return {onDemandOnly:true};
                            result = { blob: new Blob([bytes], { type: mime }) };
                        } else if (String(response.responseText || '').length > 2 * 1024 * 1024) throw new Error('Preview not available');
                        if (recovering && recoveryDeadline === stoppedUntil && started >= recoveryDeadline) {
                            recovering = false;
                            stoppedUntil = 0;
                            saveStop(0);
                        }
                        if (++successes >= 4) {
                            successes = 0;
                            pace = Math.max(baseline, Math.round(pace * .8));
                            savePace(pace);
                        }
                        return result;
                    } finally {
                        release?.();
                        if (sourceTails.get(source) === tail) sourceTails.delete(source);
                    }
                };
            },
        };
    };
}

// No speculative work from viewport visibility. Maintain only the latest cover intent.
function laosijiPreviewIntent({ warm, prune, enabled, visiblePage = () => !document.hidden,
    set = setTimeout, clear = clearTimeout, now = Date.now }) {
    let intent, timer;
    const recent = new Map();
    const eligible = code => /^[A-Z0-9][A-Z0-9_-]{1,47}$/.test(code || '');
    const active = owner => intent === owner && enabled() && visiblePage() && owner.live()
        && (!owner.clicked || now() < owner.until);
    function finish(owner) {
        if (intent !== owner) return;
        clear(timer);
        intent = null;
        prune?.();
    }
    function start(owner) {
        if (!active(owner) || owner.started) return;
        owner.started = true;
        Promise.resolve(warm(owner.code, () => active(owner), owner.clicked)).then(result => {
            if (result?.url || result?.blocked && !result.softPause) {
                recent.set(owner.code, result.retryAt || now() + 20000);
                if (recent.size > 100) recent.delete(recent.keys().next().value);
            }
        }).catch(() => {});
    }
    function assign(code, live, clicked) {
        if (!eligible(code) || !enabled() || !visiblePage() || (recent.get(code) || 0) > now()) return;
        const old = intent;
        if (old?.code === code && active(old)) {
            if (clicked && !old.clicked) {
                old.clicked = true;
                old.until = now() + 8000;
                clear(timer);
                start(old);
                timer = set(() => finish(old), 8000);
            }
            return;
        }
        clear(timer);
        const owner = intent = {code,live,clicked,until:now()+8000,started:false};
        prune?.();
        if (clicked) {
            start(owner);
            timer = set(() => finish(owner), 8000);
        } else timer = set(() => start(owner), 180);
    }
    return {
        enter: (code, live) => assign(code, live, false),
        click: (code, live) => assign(code, live, true),
        leave(code) { if (intent?.code === code && !intent.clicked) finish(intent); },
        suspend() { if (intent) finish(intent); },
    };
}
