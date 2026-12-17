function laosijiRecommendationCockpit({ model, list, readCard, resolvePreview, warmPreview, preloadPreview, displayPreview, prunePreview, cachedPreview, openDetail, openTools, shortcutGroups, boardLinks, boardNext, recommendationNext, onBoardLink, decorateCard, readCardTags, getCardStills, cleanCardReads, cachedCardStills, writeFeedback, undoFeedback, feedbackTicket, filterPending, onPendingPosition, onVisible, onClose, candidates, getContext }) {
    const root = document.createElement('div');
    root.id = 'laosiji-recommendation-cockpit';
    root.hidden = true;
    root.innerHTML = `
        <style>
        #laosiji-recommendation-cockpit {
            --cockpit-bg:#0e1116;--cockpit-panel:#151a21;--cockpit-raised:#1c242d;--cockpit-line:#313c48;
            --cockpit-muted:#a9b5c4;--cockpit-accent:#9be6cd;--cockpit-focus:#b7f7e1;
            color-scheme:dark;font:14px/1.45 system-ui,-apple-system,"Microsoft YaHei",sans-serif;
        }
        #laosiji-recommendation-cockpit[hidden],#laosiji-recommendation-cockpit [hidden]{display:none!important}
        #laosiji-recommendation-cockpit{position:fixed;inset:0;z-index:10000090;background:var(--cockpit-bg);color:#eef2f7;
            display:grid;grid-template-rows:auto minmax(0,1fr) auto auto;overflow:auto;padding:clamp(10px,2.5vw,32px);gap:10px}
        #laosiji-recommendation-cockpit:is([data-mode="preview"],[data-mode="card"],[data-mode="tools"]) {
            grid-template: "head head" auto "media info" minmax(0,1fr) "foot foot" auto / minmax(0,1fr) clamp(210px,20vw,320px);
            padding:clamp(8px,1.2vw,20px);overflow:hidden;gap:8px 14px;
        }
        #laosiji-recommendation-cockpit:is([data-mode="preview"],[data-mode="card"],[data-mode="tools"]) header {grid-area:head}
        #laosiji-recommendation-cockpit:is([data-mode="preview"],[data-mode="card"],[data-mode="tools"]) .rec-cockpit-media {grid-area:media;min-height:0}
        #laosiji-recommendation-cockpit:is([data-mode="preview"],[data-mode="card"],[data-mode="tools"]) footer {grid-area:foot}
        #laosiji-recommendation-cockpit:is([data-mode="preview"],[data-mode="card"],[data-mode="tools"]) .rec-cockpit-info {grid-area:info;min-height:0;overflow:auto;overscroll-behavior:contain;box-sizing:border-box}
        #laosiji-recommendation-cockpit:is([data-mode="preview"],[data-mode="card"],[data-mode="tools"]) :is(header,footer,.rec-cockpit-media,.rec-cockpit-info) {width:100%;min-width:0}
        #laosiji-recommendation-cockpit:is([data-mode="preview"],[data-mode="card"],[data-mode="tools"])[data-info="closed"] {
            grid-template: "head" auto "media" minmax(0,1fr) "foot" auto / minmax(0,1fr);
        }
        #laosiji-recommendation-cockpit:is([data-mode="preview"],[data-mode="card"],[data-mode="tools"])[data-info="closed"] .rec-cockpit-info {display:none}
        #laosiji-recommendation-cockpit .rec-cockpit-info {width:min(100%,1060px);margin:0 auto;min-width:0;overflow-wrap:anywhere;
            display:flex;flex-direction:column;gap:6px}
        #laosiji-recommendation-cockpit .rec-cockpit-shortcuts {margin-top:3px;border-top:1px solid #424b5b;padding:8px 0}
        #laosiji-recommendation-cockpit .rec-cockpit-boards {border-top:1px solid #424b5b;padding:6px 0}
        #laosiji-recommendation-cockpit .rec-cockpit-boards summary {cursor:pointer}
        #laosiji-recommendation-cockpit .rec-cockpit-boards div {display:flex;flex-wrap:wrap;gap:4px;margin-top:5px}
        #laosiji-recommendation-cockpit .rec-cockpit-shortcuts div {display:flex;gap:5px;flex-wrap:wrap;margin-top:5px}
        #laosiji-recommendation-cockpit .rec-cockpit-shortcuts a {text-decoration:none;display:inline-flex;align-items:center;font-size:.85rem}
        #laosiji-recommendation-cockpit .rec-cockpit-facts {font-size:.83rem;margin:0}
        #laosiji-recommendation-cockpit .rec-cockpit-facts div {display:grid;grid-template-columns:max-content 1fr;gap:8px;padding:3px 0}
        #laosiji-recommendation-cockpit .rec-cockpit-facts dt {color:#b4bdcb}
        #laosiji-recommendation-cockpit .rec-cockpit-facts dd {margin:0}
        #laosiji-recommendation-cockpit .rec-cockpit-shortcuts summary {cursor:pointer;margin-top:6px}
        #laosiji-recommendation-cockpit .rec-cockpit-picture {overscroll-behavior:contain;overflow-anchor:none}
        #laosiji-recommendation-cockpit .rec-cockpit-picture[aria-busy=true] {background:#10151b}
        #laosiji-recommendation-cockpit .rec-cockpit-picture[aria-busy=true] img {opacity:.72}
        #laosiji-recommendation-cockpit:is([data-mode="preview"],[data-mode="card"],[data-mode="tools"]) .rec-cockpit-tools {padding:4px;gap:5px}
        #laosiji-recommendation-cockpit[data-mode="preview"] .rec-cockpit-picture:focus-visible {outline:2px solid #a7e2d2;outline-offset:-2px}
        #laosiji-recommendation-cockpit[data-mode="preview"] img.rec-cockpit-sheet {width:100%;height:auto;max-height:none}
        #laosiji-recommendation-cockpit header,#laosiji-recommendation-cockpit footer{width:min(100%,1060px);margin:0 auto;
            display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
        #laosiji-recommendation-cockpit .rec-cockpit-media{margin:0 auto;width:min(100%,1060px);min-height:140px;
            background:#080a0d;border:1px solid #343b47;display:grid;grid-template-rows:minmax(0,1fr) auto;
            overscroll-behavior:contain;overflow:hidden}
        #laosiji-recommendation-cockpit .rec-cockpit-picture{min-height:0;display:grid;place-items:center;overflow:auto;touch-action:pan-y}
        #laosiji-recommendation-cockpit img{display:block;max-width:100%;max-height:100%;height:100%;object-fit:contain;user-select:none}
        #laosiji-recommendation-cockpit .rec-cockpit-picture[data-kind="cover"]{overflow:hidden;contain:paint}
        #laosiji-recommendation-cockpit .rec-cockpit-picture .rec-cockpit-cover{transition:transform .12s}
        @media (hover:hover) {
            #laosiji-recommendation-cockpit[data-mode="card"] .rec-cockpit-picture .rec-cockpit-cover:hover{transform:scale(1.2)}
        }
        #laosiji-recommendation-cockpit .rec-cockpit-picture[data-zoom="1"] .rec-cockpit-cover{transform:scale(1.35)}
        @media(prefers-reduced-motion:reduce) {
            #laosiji-recommendation-cockpit .rec-cockpit-picture .rec-cockpit-cover{transition:none}
        }
        #laosiji-recommendation-cockpit img.rec-cockpit-sheet{max-height:none;height:auto;align-self:start}
        #laosiji-recommendation-cockpit .rec-cockpit-tools{display:flex;justify-content:center;gap:6px;align-items:center;flex-wrap:wrap;padding:8px}
        #laosiji-recommendation-cockpit button,#laosiji-recommendation-cockpit .button{min-height:34px;background:#202733;color:inherit;
            border:1px solid #424b5b;border-radius:4px;padding:4px 10px;cursor:pointer;font:inherit}
        #laosiji-recommendation-cockpit button[aria-pressed="true"]{color:#bfe8db;border-color:#77b6a6}
        #laosiji-recommendation-cockpit button:disabled{opacity:.55;cursor:default}
        #laosiji-recommendation-cockpit small{color:#b4bdcb}
        #laosiji-recommendation-cockpit footer {justify-content:center;gap:4px;position:relative}
        #laosiji-recommendation-cockpit footer > .rec-cockpit-footer-bar,
        #laosiji-recommendation-cockpit footer > [data-cockpit="feedback-line"] {width:auto}
        #laosiji-recommendation-cockpit footer > [data-cockpit="feedback-line"] {border:1px solid #424b5b;border-radius:4px}
        @media (max-width:800px) {
            #laosiji-recommendation-cockpit footer > [data-cockpit="feedback-line"] {
                position:absolute;bottom:100%;left:50%;transform:translateX(-50%);max-width:100%;width:max-content;
                z-index:2;background:#202733
            }
        }
        #laosiji-recommendation-cockpit .rec-cockpit-footer-bar {display:flex;align-items:center;justify-content:center;gap:4px;flex-wrap:wrap}
        #laosiji-recommendation-cockpit .rec-cockpit-footer-bar .laosiji-cover-rating {display:flex;align-items:center;gap:4px;flex:0 1 auto}
        #laosiji-recommendation-cockpit .rec-cockpit-footer-bar .laosiji-cover-rating button {min-height:27px;padding:2px 5px}
        #laosiji-recommendation-cockpit .rec-cockpit-footer-bar [data-cockpit="rating"] {display:flex}
        #laosiji-recommendation-cockpit .rec-cockpit-tag-strip {display:flex;align-items:center;gap:4px;min-width:0;max-width:100%}
        #laosiji-recommendation-cockpit .rec-cockpit-tag-strip > .laosiji-list-tags {flex:0 1 auto;gap:3px}
        #laosiji-recommendation-cockpit .rec-cockpit-tag-strip > .laosiji-list-tags > button {min-height:26px;padding:2px 5px;font-size:.82rem}
        #laosiji-recommendation-cockpit .rec-cockpit-tag-strip > .laosiji-list-tags .laosiji-tag-editor {
            position:absolute;bottom:calc(100% + 4px);left:50%;transform:translateX(-50%);z-index:4;
            width:min(440px,100%);background:#202733;padding:6px
        }
        #laosiji-recommendation-cockpit .rec-cockpit-tag-control summary {
            cursor:pointer;padding:3px 6px;border:1px solid #424b5b;border-radius:4px;font-size:.82rem
        }
        #laosiji-recommendation-cockpit .rec-cockpit-tag-control summary:focus-visible {outline:2px solid #a7e2d2}
        #laosiji-recommendation-cockpit .rec-cockpit-tag-panel {
            position:absolute;bottom:calc(100% + 4px);left:50%;transform:translateX(-50%);
            z-index:5;width:min(440px,100%);max-height:min(40vh,260px);overflow:auto;overscroll-behavior:contain;
            box-sizing:border-box;padding:9px;background:#202733;border:1px solid #677283;border-radius:6px
        }
        #laosiji-recommendation-cockpit .rec-cockpit-tag-panel p {margin:0 0 4px;font-size:.82rem}
        #laosiji-recommendation-cockpit .rec-cockpit-tag-panel .laosiji-list-tag {min-height:27px;padding:2px 6px;font-size:.82rem}
        @media(max-width:800px){
            #laosiji-recommendation-cockpit .rec-cockpit-footer-bar {row-gap:3px;max-width:100%}
            #laosiji-recommendation-cockpit .rec-cockpit-footer-bar > :is(.rec-cockpit-feedback,.rec-cockpit-footer-nav) {display:contents}
            #laosiji-recommendation-cockpit .rec-cockpit-footer-bar :is(button,.button) {min-height:28px;font-size:.82rem;padding-inline:5px}
            #laosiji-recommendation-cockpit .rec-cockpit-footer-bar .laosiji-cover-rating > span {display:none}
        }
        #laosiji-recommendation-cockpit .rec-cockpit-feedback,#laosiji-recommendation-cockpit .rec-cockpit-footer-nav {justify-content:center}
        #laosiji-recommendation-cockpit [data-cockpit="feedback-status"] {color:#bfe8db;text-align:center}
        #laosiji-recommendation-cockpit [data-cockpit="next"]:not(:disabled) {background:#285446;border-color:#78b6a3;color:#ecfff7}
        #laosiji-recommendation-cockpit [data-cockpit="sheet-progress"] {width:min(11ch,25vw);height:7px;accent-color:#78b6a3}
        #laosiji-recommendation-cockpit [data-cockpit="batch-status"] {text-align:center}
        #laosiji-recommendation-cockpit [data-cockpit="title"]{margin:0;color:inherit;font-size:1rem;overflow-wrap:anywhere}
        #laosiji-recommendation-cockpit footer>div{width:100%}
        #laosiji-recommendation-cockpit [data-cockpit="native-tools"]{min-width:0;min-height:0;height:100%}
        #laosiji-recommendation-cockpit [data-cockpit="card-meta"] .laosiji-list-preferences{padding:0}
        #laosiji-recommendation-cockpit [data-cockpit="card-meta"] .laosiji-card-stills img{height:auto;max-height:45vh}
        #laosiji-recommendation-cockpit .rec-cockpit-nav{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
        #laosiji-recommendation-cockpit .rec-cockpit-keyhelp {position:relative;font-size:.8rem}
        #laosiji-recommendation-cockpit .rec-cockpit-keyhelp summary {cursor:pointer}
        #laosiji-recommendation-cockpit .rec-cockpit-keyhelp div {position:absolute;z-index:5;right:0;top:115%;padding:8px;
            background:#202733;border:1px solid #424b5b;border-radius:4px;width:max-content;max-width:min(300px,70vw)}
        #laosiji-recommendation-cockpit .rec-cockpit-nav output{min-width:6ch;text-align:center}
        #laosiji-recommendation-cockpit [data-cockpit="categories"]{overflow-wrap:anywhere}
        #laosiji-recommendation-cockpit [data-cockpit="preview-diagnostics"] {font-size:.8rem;color:#b4bdcb}
        #laosiji-recommendation-cockpit [data-cockpit="preview-diagnostics"] summary {cursor:pointer}
        #laosiji-recommendation-cockpit [data-cockpit="preview-timing"] {display:block}
        #laosiji-recommendation-cockpit button:focus-visible,#laosiji-recommendation-cockpit a:focus-visible{outline:2px solid #a7e2d2;outline-offset:2px}
        @media(max-width:560px){
            #laosiji-recommendation-cockpit{grid-template-rows:auto minmax(120px,1fr) auto auto;gap:8px}
            #laosiji-recommendation-cockpit header{align-items:flex-start}
            #laosiji-recommendation-cockpit .rec-cockpit-tools{justify-content:flex-start}
        }
        @media(max-width:800px){
            #laosiji-recommendation-cockpit [data-cockpit="wheel-tip"] {display:none}
            #laosiji-recommendation-cockpit:is([data-mode="preview"],[data-mode="card"],[data-mode="tools"]):not([data-info="closed"]) {
                grid-template: "head" auto "media" minmax(0,1fr) "foot" auto / minmax(0,1fr);
            }
            #laosiji-recommendation-cockpit:is([data-mode="preview"],[data-mode="card"],[data-mode="tools"]) header>.rec-cockpit-heading {display:none}
            #laosiji-recommendation-cockpit:is([data-mode="preview"],[data-mode="card"],[data-mode="tools"]) header {display:grid;justify-content:stretch;gap:4px}
            #laosiji-recommendation-cockpit:is([data-mode="preview"],[data-mode="card"],[data-mode="tools"]) .rec-cockpit-nav {gap:4px}
            #laosiji-recommendation-cockpit:is([data-mode="preview"],[data-mode="card"],[data-mode="tools"]) button,
            #laosiji-recommendation-cockpit:is([data-mode="preview"],[data-mode="card"],[data-mode="tools"]) .button {font-size:.875rem;padding-inline:6px}
            #laosiji-recommendation-cockpit:is([data-mode="preview"],[data-mode="card"],[data-mode="tools"]) .rec-cockpit-info {
                grid-area:media;align-self:end;justify-self:stretch;max-height:75%;z-index:1;
                padding:10px;border:1px solid #424b5b;border-radius:6px;background:#11151b;
            }
            #laosiji-recommendation-cockpit:is([data-mode="preview"],[data-mode="card"],[data-mode="tools"])[data-info="auto"] .rec-cockpit-info {display:none}
        }
        #laosiji-recommendation-cockpit header {box-sizing:border-box;padding:0 2px 2px;flex-wrap:nowrap}
        #laosiji-recommendation-cockpit .rec-cockpit-heading {display:flex;min-width:0;align-items:center;gap:9px}
        #laosiji-recommendation-cockpit .rec-cockpit-heading-label {color:var(--cockpit-muted);font-size:12px;white-space:nowrap}
        #laosiji-recommendation-cockpit [data-cockpit="header-code"] {font-size:1.05rem;font-weight:680;letter-spacing:.025em;
            color:#f4f8fd;font-variant-numeric:tabular-nums;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
        #laosiji-recommendation-cockpit [data-cockpit="context"] {white-space:nowrap;overflow:hidden;text-overflow:ellipsis;
            padding-inline-start:9px;border-inline-start:1px solid var(--cockpit-line);max-width:17ch}
        #laosiji-recommendation-cockpit .rec-cockpit-modes {background:var(--cockpit-panel);border:1px solid var(--cockpit-line);
            padding:3px;border-radius:10px;gap:2px;flex-wrap:nowrap}
        #laosiji-recommendation-cockpit .rec-cockpit-session {flex-shrink:0;flex-wrap:nowrap}
        #laosiji-recommendation-cockpit button,#laosiji-recommendation-cockpit .button {
            background:var(--cockpit-panel);border-color:var(--cockpit-line);border-radius:7px;
            font-weight:520;box-shadow:none;white-space:nowrap
        }
        #laosiji-recommendation-cockpit :is(button,.button):not(:disabled):hover {background:var(--cockpit-raised);border-color:#566577}
        #laosiji-recommendation-cockpit :is(button,.button,summary):focus-visible {outline:2px solid var(--cockpit-focus);outline-offset:2px}
        #laosiji-recommendation-cockpit .rec-cockpit-modes button {min-height:28px;border-color:transparent;background:transparent}
        #laosiji-recommendation-cockpit .rec-cockpit-modes button[aria-pressed="true"] {
            background:#253932;color:var(--cockpit-accent);border-color:#426559
        }
        #laosiji-recommendation-cockpit [data-cockpit="progress"] {padding:4px 8px;min-width:0;
            border-radius:6px;color:#dce5ee;background:#19212a;font-variant-numeric:tabular-nums;font-weight:620;white-space:nowrap}
        #laosiji-recommendation-cockpit .rec-cockpit-media {box-sizing:border-box;border-radius:11px;
            border-color:var(--cockpit-line);background:#07090c}
        #laosiji-recommendation-cockpit [data-cockpit="media-actions"] {box-sizing:border-box;min-height:27px;
            justify-content:center;background:#13181f;border-top:1px solid #242e3a;color:var(--cockpit-muted)}
        #laosiji-recommendation-cockpit [data-cockpit="media-actions"] button {min-height:25px;font-size:12px}
        #laosiji-recommendation-cockpit .rec-cockpit-info {border-radius:11px;background:var(--cockpit-panel);
            border:1px solid var(--cockpit-line);padding:11px;gap:10px}
        #laosiji-recommendation-cockpit .rec-cockpit-info h2 {line-height:1.36;letter-spacing:.01em}
        #laosiji-recommendation-cockpit .rec-cockpit-info h2 ~ small:not(:empty) {display:block;margin-top:3px}
        #laosiji-recommendation-cockpit small {color:var(--cockpit-muted)}
        #laosiji-recommendation-cockpit footer {justify-content:stretch;box-sizing:border-box}
        #laosiji-recommendation-cockpit footer>.rec-cockpit-footer-bar {width:100%;box-sizing:border-box;min-width:0;
            justify-content:flex-start;gap:4px 9px;padding:3px 6px;background:var(--cockpit-panel);
            border:1px solid var(--cockpit-line);border-radius:10px}
        #laosiji-recommendation-cockpit .rec-cockpit-footer-bar .rec-cockpit-tools {padding:1px 0}
        #laosiji-recommendation-cockpit .rec-cockpit-footer-bar .rec-cockpit-footer-nav {margin-inline-start:auto}
        #laosiji-recommendation-cockpit .rec-cockpit-footer-bar button:not([data-cockpit="next"]),
        #laosiji-recommendation-cockpit .rec-cockpit-footer-bar a.button {min-height:29px}
        #laosiji-recommendation-cockpit .rec-cockpit-footer-bar [data-cockpit="next"]:not(:disabled) {
            min-height:29px;background:#9be6cd;color:#102923;border-color:#b4f6df;font-weight:700
        }
        #laosiji-recommendation-cockpit .rec-cockpit-tag-strip {flex:1 0 100%;box-sizing:border-box;gap:7px;
            justify-content:flex-start;border-bottom:1px solid #283240;padding:1px 0 3px}
        #laosiji-recommendation-cockpit .rec-cockpit-tag-control summary {border-radius:6px;color:#cee2ec;white-space:nowrap}
        #laosiji-recommendation-cockpit .rec-cockpit-footer-bar [data-cockpit="rating"] {flex:0 1 auto}
        #laosiji-recommendation-cockpit .rec-cockpit-footer-bar .laosiji-cover-rating {min-width:0;flex-wrap:wrap}
        #laosiji-recommendation-cockpit footer>[data-cockpit="feedback-line"] {position:absolute;bottom:calc(100% + 5px);
            left:50%;transform:translateX(-50%);width:max-content;max-width:100%;z-index:2;
            background:var(--cockpit-raised);border-color:#485b6a;border-radius:8px;box-sizing:border-box;padding:5px 8px}
        @media(max-width:1100px) {
            #laosiji-recommendation-cockpit [data-cockpit="context"] {display:none}
        }
        @media(max-width:800px) {
            #laosiji-recommendation-cockpit:is([data-mode="preview"],[data-mode="card"],[data-mode="tools"]) {
                padding-block:6px;row-gap:5px
            }
            #laosiji-recommendation-cockpit:is([data-mode="preview"],[data-mode="card"],[data-mode="tools"]) header {
                grid-template:"label session" auto "modes modes" auto/minmax(0,1fr) auto;align-items:center;gap:3px 6px
            }
            #laosiji-recommendation-cockpit:is([data-mode="preview"],[data-mode="card"],[data-mode="tools"]) header>.rec-cockpit-heading {
                grid-area:label;display:flex
            }
            #laosiji-recommendation-cockpit .rec-cockpit-heading-label {display:none}
            #laosiji-recommendation-cockpit .rec-cockpit-modes {grid-area:modes;justify-self:start;max-width:100%;flex-wrap:wrap}
            #laosiji-recommendation-cockpit .rec-cockpit-session {grid-area:session;justify-self:end}
            #laosiji-recommendation-cockpit .rec-cockpit-session button {min-height:29px}
            #laosiji-recommendation-cockpit [data-cockpit="media-actions"] {min-height:24px}

            #laosiji-recommendation-cockpit footer>.rec-cockpit-footer-bar {justify-content:flex-start;gap:3px 5px}
            #laosiji-recommendation-cockpit .rec-cockpit-tag-strip {gap:4px}
            #laosiji-recommendation-cockpit [data-cockpit="quick-tags"] > button:nth-of-type(n+3) {display:none}
            #laosiji-recommendation-cockpit [data-cockpit="quick-tags"] > button {max-width:21vw;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
        }
        #laosiji-recommendation-cockpit .rec-cockpit-tag-strip:has(details[open]) > [data-cockpit="quick-tags"] {display:none}
        #laosiji-recommendation-cockpit .rec-cockpit-tag-control[open] {display:flex;align-items:center;gap:6px;flex:1;min-width:0}
        #laosiji-recommendation-cockpit .rec-cockpit-tag-control[open] > summary {flex:none}
        #laosiji-recommendation-cockpit .rec-cockpit-tag-panel {position:static;transform:none;flex:1;min-width:0;
            width:auto;max-height:none;overflow:visible;padding:0;background:transparent;border:0;border-radius:0}
        #laosiji-recommendation-cockpit [data-cockpit="tags"] {display:flex;flex-wrap:nowrap;gap:4px;overflow-x:auto;
            overscroll-behavior-x:contain;scrollbar-width:thin;padding:2px 2px 3px}
        #laosiji-recommendation-cockpit [data-cockpit="tags"] > button {flex:none;white-space:nowrap}
        #laosiji-recommendation-cockpit [data-cockpit="tag-editor-mount"] > .laosiji-tag-editor {
            position:absolute;bottom:calc(100% + 6px);right:0;z-index:5;width:min(430px,100%);box-sizing:border-box;
            padding:8px;background:var(--cockpit-raised);border:1px solid #526174;border-radius:8px
        }
        #laosiji-recommendation-cockpit [data-cockpit="tag-editor-mount"]:empty {display:none}
        #laosiji-recommendation-cockpit footer>[data-tag-notice] {left:auto;right:0;transform:none}
        </style>
        <header>
            <div class="rec-cockpit-heading">
                <span class="rec-cockpit-heading-label">浏览驾驶舱</span>
                <strong data-cockpit="header-code"></strong>
                <small data-cockpit="context"></small>
            </div>
            <div class="rec-cockpit-nav rec-cockpit-modes" role="group" aria-label="显示方式">
                <button data-cockpit="mode-preview" type="button" aria-pressed="false">三源预览</button>
                <button data-cockpit="mode-card" type="button" aria-pressed="true">卡片</button>
                <button data-cockpit="mode-tools" type="button" aria-pressed="false" hidden>站内工具</button>
                <button data-cockpit="info-toggle" type="button" aria-controls="laosiji-cockpit-info" aria-expanded="false" hidden>显示作品信息</button>
            </div>
            <div class="rec-cockpit-nav rec-cockpit-session" aria-label="作品导航">
                <output data-cockpit="progress" aria-label="作品进度"></output>
                <details class="rec-cockpit-keyhelp" data-cockpit="keys-help">
                    <summary>键盘</summary>
                    <div>← → 换作品 · ↑ ↓ 看图<br>空格 加入或移出待看 · 回车 多推类似<br>1–5 评分 · X 不感兴趣 · Z 撤销<br>T 标签偏好 · V 卡片／预览 · J 快捷跳转 · Esc 返回</div>
                </details>
                <button data-cockpit="close" type="button">回列表</button>
            </div>
        </header>
        <section class="rec-cockpit-media" data-cockpit="media" aria-label="作品预览">
            <div class="rec-cockpit-picture" data-cockpit="picture"></div>
            <div data-cockpit="native-tools" hidden aria-label="当前作品站内工具"></div>
            <div class="rec-cockpit-tools" data-cockpit="media-actions">
                <button data-cockpit="zoom" type="button" aria-pressed="false" hidden>放大封面</button>
                <button data-cockpit="frame-prev" type="button" hidden>上一张图</button>
                <small data-cockpit="preview" role="status"></small>
                <progress data-cockpit="sheet-progress" value="0" max="100" aria-label="长图阅读位置" hidden></progress>
                <button data-cockpit="frame-next" type="button" hidden>下一张图</button>
                <button data-cockpit="external" type="button" hidden>查找三源预览</button>
                <button data-cockpit="retry" type="button" hidden>手动重试</button>
                <button data-cockpit="stills-fallback" type="button" hidden>看站内剧照</button>
                <small data-cockpit="wheel-tip">左右换作品 · 上下或滚轮看图</small>
            </div>
        </section>
        <aside id="laosiji-cockpit-info" class="rec-cockpit-info" aria-label="作品信息">
            <div>
                <h2 data-cockpit="title"></h2>
                <small data-cockpit="info-context"></small>
                <small data-cockpit="categories"></small>
                <small data-cockpit="reason"></small>
                <dl class="rec-cockpit-facts" data-cockpit="facts" hidden></dl>
                <div><small data-cockpit="warm-count" hidden></small></div>
                <details data-cockpit="preview-diagnostics" hidden>
                    <summary>预览诊断</summary>
                    <output data-cockpit="preview-timing" aria-label="本次预览用时"></output>
                </details>
                <details data-cockpit="reason-details" hidden><summary>更多推荐依据</summary><ul data-cockpit="reason-list"></ul></details>
            </div>
            <div data-cockpit="card-meta" hidden></div>
            <div>
                <small data-cockpit="feed" role="status"></small>
                <button data-cockpit="boards" type="button" hidden>读取站内榜单</button>
            </div>
            <details class="rec-cockpit-boards" data-cockpit="source-boards" hidden>
                <summary>切换原生榜单</summary>
                <div data-cockpit="board-list"></div>
            </details>
            <nav class="rec-cockpit-shortcuts" data-cockpit="shortcuts" aria-label="本片快捷跳转" hidden></nav>
        </aside>
        <footer>
            <div class="rec-cockpit-footer-bar">
                <div class="rec-cockpit-tag-strip" data-cockpit="tag-strip" hidden>
                    <div data-cockpit="quick-tags" class="laosiji-list-tags" aria-label="部分类别"></div>
                    <details class="rec-cockpit-tag-control" data-cockpit="tag-controls">
                        <summary data-cockpit="tag-toggle" aria-keyshortcuts="T">全部类别</summary>
                        <div class="rec-cockpit-tag-panel">
                            <div data-cockpit="tag-editor-mount"></div>
                            <div data-cockpit="tags" class="laosiji-list-tags" aria-label="本片标签"></div>
                            <button type="button" data-cockpit="read-tags" hidden>读取本片标签</button>
                            <small data-cockpit="tag-status" role="status"></small>
                        </div>
                    </details>
                </div>
                <div class="rec-cockpit-tools rec-cockpit-feedback" role="group" aria-label="作品反馈">
                    <button data-cockpit="save" type="button" aria-keyshortcuts="Space" aria-pressed="false">加入待看</button>
                    <button data-cockpit="like" type="button" aria-keyshortcuts="Enter" aria-pressed="false">多推类似</button>
                    <button data-cockpit="dismiss" type="button" title="这部作品不感兴趣，跳过">跳过这部</button>
                    <a data-cockpit="detail" class="button" href="#">站内详情</a>
                    <button data-cockpit="quick" type="button" hidden>快捷跳转</button>
                </div>
                <div class="rec-cockpit-tools rec-cockpit-footer-nav" role="group" aria-label="继续浏览">
                    <button data-cockpit="previous" type="button" aria-keyshortcuts="ArrowLeft">上一部</button>
                    <button data-cockpit="next" type="button" aria-keyshortcuts="ArrowRight">下一部</button>
                    <button data-cockpit="save-next" type="button" hidden>待看并继续</button>
                    <button data-cockpit="finish-pending" type="button" hidden>标记已看并继续</button>
                    <button data-cockpit="batch" type="button">换一批</button>
                    <a data-cockpit="board-next" class="button" hidden>下一页榜单</a>
                    <button data-cockpit="end-return" type="button" hidden>返回原处</button>
                </div>
                <div data-cockpit="rating"></div>
            </div>
            <div class="rec-cockpit-tools" data-cockpit="feedback-line" hidden>
                <small data-cockpit="feedback-status" role="status" aria-live="polite"></small>
                <button data-cockpit="undo" type="button" hidden>撤销</button>
            </div>
            <small data-cockpit="batch-status" role="status" hidden></small>
        </footer>`;
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-label', '浏览驾驶舱');
    const get = key => root.querySelector(`[data-cockpit="${key}"]`);
    const history = [];
    const pastBatches = new Set();
    const continued = new Set(), consumedPages = new Set();
    const feedBatchSize = 8, forwardBuffer = 3;
    let feedHref = '', feedTask, feedEpoch = 0, feedAutoPaused = false, feedDry = false;
    let autoAt = '', wantNext = null, feedHint = '';
    const continuous = () => Boolean(context && !anchorSession?.native && !anchorSession?.library && !anchorSession?.pending
        && model.config().enabled && model.browseOptions().continuous);

    const warmResults = new Map();
    const warming = new Set();
    const warmedImages = new Map(), windowDone = new Set(), paintedImages = new Map(), paintedSources = new Map();
    const windowLimit = () => model.browseOptions().previewWindow, retainBehind = 4;

    let motionUntil = 0, motionTimer, pendingWindowKey;
    const pending = new Map();
    const imageCache = new Map();
    let decodeTask;
    function prepareNeighborPaint() {
        if (decodeTask || !model.browseOptions().preheat || root.hidden || document.hidden || mode === 'tools') return;
        const near = visibleWindow().slice(1, 3);
        const work = near.find(work => {
            const {url,decodeFailed} = warmedImages.get(work.code)?.result || {};
            return url?.startsWith('blob:') && url !== visibleMediaUrl && !decodeFailed && !imageCache.has(url) && windowIncludes(work.code);
        });
        if (!work) return;
        const entry = warmedImages.get(work.code);
        const url = entry.result.url;
        const img = document.createElement('img');
        if (typeof img.decode !== 'function') return;
        img.src = url; // Local blob only. Preparing the image adds no network traffic.
        const own = {url};
        decodeTask = own;
        void Promise.resolve().then(() => img.decode()).then(() => {
            if (!root.hidden && warmedImages.get(work.code) === entry && windowIncludes(work.code)
                && visibleMediaUrl !== url && !imageCache.has(url)) {
                imageCache.set(url, img);
                if (imageCache.size > 12) imageCache.delete(imageCache.keys().next().value);
                syncWarmCount();
            }
        }, () => { if (entry.result) entry.result.decodeFailed = true; }).finally(() => {
            if (decodeTask !== own) return;
            decodeTask = null;
            prepareNeighborPaint();
        });
    }
    const progressByWork = new Map();
    let progressEpoch;
    let anchorSession;
    let dismissed;
    let noticeTicket;
    let visibleMediaUrl = '';
    let pictureRequest, presentation;
    let landing = 'start';
    let cursor = -1;
    let current;
    let frameIndex = 0;
    let previews = [];
    let isSheet = false;
    let boardBusy = false;
    let externalBusy = false;
    let nextExternal = 0;
    let siteQueue = Promise.resolve();
    let siteStart = 0;
    let siteCooldown = 0;
    let activeRequest;
    let generation = 0;
    let categoryTimer;
    let shownAt = 0;
    let mediaReady = false;
    let mode = 'preview';
    let beforeTools = 'preview';
    let retryAt = 0, softPause = false, timing;
    root.dataset.info = 'auto';
    const narrow = window.matchMedia?.('(max-width:800px)');
    function updateInfoToggle() {
        const button = get('info-toggle');
        const open = root.dataset.info === 'open' || (root.dataset.info === 'auto' && !narrow?.matches);
        button.hidden = !current;
        button.setAttribute('aria-expanded', String(Boolean(current && open)));
        button.textContent = open ? '隐藏作品信息' : '显示作品信息';
    }
    narrow?.addEventListener('change', updateInfoToggle);
    get('info-toggle').onclick = () => {
        if (!current) return;
        root.dataset.info = get('info-toggle').getAttribute('aria-expanded') === 'true' ? 'closed' : 'open';
        updateInfoToggle();
    };
    let releaseTools;
    let exposureTimer;
    let context;
    let focusBefore;
    const scopeKey = (type, code) => model.dataKey(model.config().epoch, type, code);
    get('dismiss').title = '只跳过这部；要调整类别请用底栏标签。';
    const delay = ms => new Promise(resolve => setTimeout(resolve, ms));

    const sourceLabels = new Map([['javfree','JavFree'],['projectjav','ProjectJAV'],['javstore','JavStore']]);
    function showTiming() {
        if (!timing) return;
        const fields = [timing.path];
        if (timing.source) fields.push(`图片来源：${timing.source}`);
        if (timing.lookupQueue != null) fields.push(`查址任务排队 ${timing.lookupQueue} ms`);
        if (timing.imageQueue != null) fields.push(`图片任务排队 ${timing.imageQueue} ms`);
        if (timing.lookupPacing > 0) fields.push(`查址任务控速等待 ${timing.lookupPacing} ms`);
        if (timing.imagePacing > 0) fields.push(`图片任务控速等待 ${timing.imagePacing} ms`);
        if (timing.address != null) fields.push(`查址（含排队）${timing.address} ms`);
        if (timing.ready != null) {
            if (timing.address != null && timing.path !== '站内剧照') {
                fields.push(`查址后（等候、下载与解码）${Math.max(0,timing.ready-timing.address)} ms`);
            }
            fields.push(`画面就绪 ${timing.ready} ms`);
        }
        get('preview-timing').textContent = fields.filter(Boolean).join(' · ');
    }
    function markAddress(result) {
        if (timing?.path === '查找三源' && timing.address == null) {
            timing.address = Math.round(performance.now() - timing.start);
            if (Number.isFinite(result?.queueMs)) timing.lookupQueue = result.queueMs;
            if (Number.isFinite(result?.pacingMs)) timing.lookupPacing = result.pacingMs;
            showTiming();
        }
    }

    function articleUrl(value) {
        const href = model.absoluteUrl(value);
        return href && new URL(href).origin === location.origin ? href : '';
    }

    function queuePage(url, valid, strict = false) {
        const run = async () => {
            if (!valid() || Date.now() < siteCooldown) return null;
            await delay(Math.max(0, 850 - (Date.now() - siteStart)));
            if (!valid() || Date.now() < siteCooldown) return null;
            siteStart = Date.now();
            const controller = new AbortController();
            activeRequest = controller;
            try {
                const response = await fetch(url, { credentials: 'same-origin',
                    ...(strict ? {redirect:'error'} : {}),
                    signal: AbortSignal.any([controller.signal, AbortSignal.timeout(6500)]) });
                if (response.headers.get('Retry-After') || [401, 403, 429].includes(response.status)) {
                    const raw = response.headers.get('Retry-After');
                    const seconds = /^\d+$/.test(raw || '') ? Number(raw) * 1000 : Date.parse(raw) - Date.now();
                    siteCooldown = Date.now() + Math.max(60000, seconds || 0);
                }
                if (!response.ok || !articleUrl(response.url) || strict && response.url !== url) return null;
                if (!strict) return new DOMParser().parseFromString(await response.text(), 'text/html');
                if (Number(response.headers.get('Content-Length')) > 2097152) { await response.body?.cancel(); return null; }
                const reader = response.body?.getReader();
                if (!reader) return null;
                const chunks = new TextDecoder();
                let html = '', total = 0;
                try {
                    for (;;) {
                        const {value, done} = await reader.read();
                        if (done) break;
                        total += value.byteLength;
                        if (total > 2097152 || !valid()) { await reader.cancel(); return null; }
                        html += chunks.decode(value, {stream:true});
                    }
                } finally { reader.releaseLock(); }
                const template = document.createElement('template');
                template.innerHTML = html + chunks.decode();
                return template.content;
            } catch { return null; }
            finally { if (activeRequest === controller) activeRequest = null; }
        };
        const task = siteQueue.then(run);
        siteQueue = task.catch(() => null);
        return task;
    }

    function chartLinks(doc, base) {
        const labels = [[/月榜/, 'JavDB 月榜'], [/[周週]榜/, 'JavDB 周榜'], [/[热熱]播/, 'JavDB 热播'], [/TOP\s*250/i, 'JavDB TOP250']];
        const entries = new Map();
        for (const anchor of doc.querySelectorAll('a[href*="/rankings"]')) {
            const url = articleUrl(model.absoluteUrl(anchor.getAttribute('href'), base));
            if (!url || /actors|actresses/i.test(new URL(url).pathname) || /演員|演员/.test(anchor.textContent)) continue;
            for (const [pattern, label] of labels) {
                if (pattern.test(model.clean(anchor.textContent)) && !entries.has(label)) entries.set(label, url);
            }
        }
        return entries;
    }

    async function loadBoards(viewEpoch) {
        if (boardBusy) return;
        boardBusy = true;
        const storeEpoch = model.config().epoch;
        const alive = () => !root.hidden && viewEpoch === generation && model.config().epoch === storeEpoch;
        const marker = model.dataKey(storeEpoch, 'cockpit', 'boards');
        let cache;
        const seen = new Set();
        try {
            cache = GM_getValue(marker, {});
            const todo = new Map(chartLinks(document, location.href));
            if (!todo.has('JavDB 月榜') && !cache['JavDB 月榜']?.url) {
                const seed = [...document.querySelectorAll('a[href*="/rankings/movies"]')]
                    .map(node => articleUrl(node.href)).find(Boolean) || todo.get('JavDB 热播');
                if (seed) {
                    const doc = await queuePage(seed, alive);
                    if (doc && alive()) {
                        for (const [label, href] of chartLinks(doc, seed)) if (!todo.has(label)) todo.set(label, href);
                    }
                }
            }
            for (const label of ['JavDB 月榜', 'JavDB 周榜', 'JavDB 热播', 'JavDB TOP250']) {
                if (!alive()) return;
                const seed = todo.get(label) || cache[label]?.url;
                const url = articleUrl(seed);
                if (!url || !/^\/rankings(?:\/|$)/.test(new URL(url).pathname) || seen.has(url)) continue;
                if (cache[label]?.url === url && cache[label]?.at > Date.now() - 12 * 3600000) continue;
                seen.add(url);
                const doc = await queuePage(url, alive);
                if (!doc || !alive()) continue;
                for (const [name, href] of chartLinks(doc, url)) if (!todo.has(name)) todo.set(name, href);
                publishBoard(doc, url, label);
            }
        } finally {
            boardBusy = false;
            if (alive() && cache) {
                if (continuous() && current) {
                    feedDry = false;
                    void refillRecommendations();
                } else refreshBatch(current?.code);
                get('feed').textContent = history.length ? '已更新榜单候选' : '未取得可推荐的榜单作品';
                get('boards').disabled = false;
            }
        }
        function publishBoard(doc, url, label) {
            seen.add(url);
            const at = Date.now();
            const entries = [...(list(doc)?.querySelectorAll(':scope > .item') || [])].slice(0, 30).map((node, index) =>
                readCard(node, url, { charts: { [label]: { at, position: index + 1 } } })).filter(Boolean);
            if (!entries.length) return;
            model.rememberWorks(entries, storeEpoch);
            cache[label] = { url, at };
            GM_setValue(marker, cache);
        }
    }

    function knownStills(work) {
        const saved = GM_getValue(scopeKey('cockpit', 'frames'), {})[work.code];
        return Array.isArray(saved?.urls) && saved.at > Date.now() - (saved.urls.length ? 12 * 3600000 : 20 * 60000)
            ? saved.urls : null;
    }
    function loadManifest(work, valid) {
        const file = scopeKey('cockpit', 'frames');
        const saved = knownStills(work);
        if (saved?.length) return Promise.resolve(saved);
        if (getCardStills) return getCardStills(work, valid).catch(() => []);
        if (saved) return Promise.resolve(saved);
        if (pending.get(work.code)?.valid()) return pending.get(work.code).task;
        const url = articleUrl(work.url);
        if (!url) return Promise.resolve([]);
        const epoch = model.config().epoch;
        const task = queuePage(url, valid, true).then(doc => {
            if (!doc || !valid() || model.config().epoch !== epoch || doc.querySelector('input[type="password"], #challenge-form')) return [];
            const original = href => {
                if (!href) return false;
                const src = new URL(href);
                return !src.username && !src.password && !src.port
                    && (src.origin === location.origin || src.protocol === 'https:' && /^c\d+\.jdbstatic\.com$/i.test(src.hostname))
                    && /\.(?:jpe?g|avif|webp|png)$/i.test(src.pathname);
            };
            const urls = [...new Set([...doc.querySelectorAll('.tile-images.preview-images img, #sample-waterfall img')]
                .map(image => [image.closest('a[href]')?.getAttribute('href'), image.getAttribute('data-src'), image.getAttribute('src')]
                    .map(value => model.absoluteUrl(value, url)).find(original)).filter(Boolean))].slice(0, 30);
            const entries = { ...GM_getValue(file, {}), [work.code]: { at: Date.now(), urls } };
            GM_setValue(file, Object.fromEntries(Object.entries(entries).sort((a, b) => b[1].at - a[1].at).slice(0, 90)));
            return urls;
        }).catch(() => []).finally(() => {
            if (pending.get(work.code)?.task === task) pending.delete(work.code);
        });
        pending.set(work.code, {task, valid});
        return task;
    }

    function savePosition() {
        const view = get('picture');
        const kind = view.dataset.kind;
        if (!current || !visibleMediaUrl || !mediaReady || !['sheet','still'].includes(kind)) return;
        const key = current.code;
        progressByWork.delete(key);
        progressByWork.set(key, { url: visibleMediaUrl, kind, top: view.scrollTop || 0 });
        if (progressByWork.size > 48) progressByWork.delete(progressByWork.keys().next().value);
    }

    function picture(url, sheet = false, fallback = false) {
        const view = get('picture');
        pictureRequest?.cancel?.();
        const request = {};
        pictureRequest = request;
        const alive = () => pictureRequest === request && !root.hidden;
        const zoom = get('zoom');
        const cached = imageCache.get(url);
        const image = url ? cached || document.createElement('img') : null;
        const defer = Boolean(!fallback && image && !cached);
        const progress = !fallback && progressByWork.get(current?.code);
        const kind = sheet ? 'sheet' : fallback ? 'cover' : 'still';
        function paint() {
            if (!alive()) return;
            visibleMediaUrl = url || '';
            view.replaceChildren(...(image ? [image] : []));
            view.dataset.zoom = '0';
            view.dataset.kind = kind;
            view.scrollTop = 0;
            view.setAttribute('aria-busy', 'false');
            zoom.hidden = !url || !fallback;
            zoom.setAttribute('aria-pressed', 'false');
            get('sheet-progress').hidden = true;
            get('sheet-progress').value = 0;
        }
        function ready() {
            request.release?.();
            if (!alive()) return;
            request.cancel = null;
            if (defer) paint();
            if (!fallback) {
                mediaReady = true;
                if (timing && timing.ready == null) {
                    timing.ready = Math.round(performance.now() - timing.start);
                    showTiming();
                }
            }
            if (sheet && landing === 'end') {
                view.scrollTop = view.scrollHeight;
                landing = 'start';
            } else if (progress?.url === url && progress.kind === kind) {
                view.scrollTop = Math.min(progress.top, Math.max(0, view.scrollHeight - view.clientHeight));
            }
            if (sheet) {
                get('preview').textContent = '整片抽帧拼图 · 可向下滚动';
                if (current) {
                    paintedImages.set(current.code, url);
                    if (timing?.source) paintedSources.set(current.code, timing.source);
                    else paintedSources.delete(current.code);
                }
            } else if (!fallback) get('preview').textContent = `站内剧照 ${frameIndex + 1} / ${previews.length}`
                + (presentation?.sourcePaused ? ' · ' + cooldownMessage(true) : '');
            updateSheetProgress();
            imageCache.delete(url);
            imageCache.set(url, image);
            if (imageCache.size > 12) imageCache.delete(imageCache.keys().next().value);
            syncWarmCount();
            if (!fallback) void fillWindow();
        }
        if (!defer) paint();
        else {
            view.setAttribute('aria-busy', 'true');
            get('preview').textContent = sheet ? '正在加载预览大图…' : '正在加载站内剧照…';
        }
        if (!image) return;
        image.alt = sheet ? '整片抽帧预览图' : fallback ? '作品封面' : `剧照 ${frameIndex + 1} / ${previews.length}`;
        image.draggable = false;
        image.classList.toggle('rec-cockpit-sheet', sheet);
        image.classList.toggle('rec-cockpit-cover', fallback);
        image.referrerPolicy = 'no-referrer';
        image.onload = ready;
        image.onerror = () => {
            request.release?.();
            if (!alive()) return;
            request.cancel = null;
            view.setAttribute('aria-busy', 'false');
            if (!fallback) {
                get('stills-fallback').hidden = !decorateCard;
                get('preview').textContent = presentation?.sourcePaused
                    ? '站内剧照加载失败 · ' + cooldownMessage(true)
                    : '预览图片加载失败，可重试或看站内剧照';
                if (sheet) {
                    get('retry').hidden = false;
                    isSheet = false;
                    const failed = warmedImages.get(current?.code)?.result;
                    if (failed?.url === url) discardBuffered(current.code);
                }
                get('external').hidden = !!warmPreview;
                if ((!sheet || url.startsWith('blob:')) && presentation) {
                    presentation.fallbackSettled = true;
                    fillWindow();
                }
            }
            // Keep the already painted cover if the preview itself failed.
            if (defer && view.dataset.kind === 'cover' && view.children.length) return;
            if (!fallback && current?.cover && current.cover !== url) picture(current.cover, false, true);
            else { view.replaceChildren(); zoom.hidden = true; }
            updateSheetProgress();
        };
        if (!cached) {
            if (!fallback) request.cancel = () => {
                image.onload = null;
                image.onerror = null;
                image.removeAttribute('src');
                request.release?.();
            };
            if (sheet && !url.startsWith('blob:') && displayPreview) {
                let started = false;
                void displayPreview(signal => new Promise(resolve => {
                    if (!alive() || signal.aborted) { resolve(); return; }
                    started = true;
                    const abort = () => request.cancel?.();
                    const timer = setTimeout(() => {
                        if (alive()) image.onerror?.();
                        image.removeAttribute('src');
                    }, 6000);
                    request.release = () => {
                        clearTimeout(timer);
                        signal.removeEventListener('abort', abort);
                        resolve();
                    };
                    signal.addEventListener('abort', abort, {once:true});
                    image.src = url;
                }), () => alive() && !document.hidden).then(result => {
                    if (started || !alive()) return;
                    if (result?.blocked) {
                        retryAt = result.retryAt || 0;
                        softPause = !!result.softPause;
                        view.setAttribute('aria-busy', 'false');
                        showCooldown();
                        get('retry').hidden = false;
                    } else image.onerror?.();
                }).catch(() => { if (alive()) image.onerror?.(); });
            } else image.src = url;
        } else ready();
    }

    function updateSheetProgress() {
        const view = get('picture');
        const progress = get('sheet-progress');
        const max = view.scrollHeight - view.clientHeight;
        progress.hidden = view.dataset.kind !== 'sheet' || !mediaReady || !(max > 0);
        if (progress.hidden) return;
        progress.value = Math.max(0, Math.min(100, Math.round(100 * view.scrollTop / max)));
    }

    function restoredFrame(work) {
        const progress = progressByWork.get(work.code);
        const index = progress?.kind === (isSheet ? 'sheet' : 'still') ? previews.indexOf(progress.url) : -1;
        if (progress && index < 0) progressByWork.delete(work.code);
        if (!isSheet && landing === 'end') {
            landing = 'start';
            setFrame(previews.length - 1);
        } else setFrame(index < 0 ? 0 : index);
    }

    function setFrame(index) {
        frameIndex = index;
        get('frame-prev').hidden = get('frame-next').hidden = previews.length < 2;
        get('frame-prev').disabled = index <= 0;
        get('frame-next').disabled = index >= previews.length - 1;
        get('preview').textContent = isSheet ? '整片抽帧拼图 · 可向下滚动' : `站内剧照 ${index + 1} / ${previews.length}`;
        picture(previews[index], isSheet);
    }

    function updateButtons(work) {
        const action = GM_getValue(scopeKey('feedback', work.code), null)?.action;
        const like = action === 'more';
        get('dismiss').setAttribute('aria-pressed', String(action === 'dismiss'));
        const saved = model.pendingSaved({
            saved: [GM_getValue(scopeKey('saved', work.code), null)].filter(Boolean),
            feedback: [GM_getValue(scopeKey('feedback', work.code), null)].filter(Boolean),
            watch: [GM_getValue(scopeKey('watch', work.code), null)].filter(Boolean),
        }).length > 0;
        get('like').textContent = like ? '已记录偏好' : '多推类似';
        get('like').setAttribute('aria-pressed', String(like));
        get('save').textContent = saved ? '已加入待看' : '加入待看';
        get('save').setAttribute('aria-pressed', String(saved));
        get('save-next').hidden = Boolean(saved) || Boolean(anchorSession?.pending) || cursor < 0 || cursor + 1 >= history.length;
    }

    function rememberDwell() {
        if (!current || !mediaReady || document.hidden) return;
        const seconds = Math.floor((performance.now() - shownAt) / 1000);
        if (seconds >= 3) model.record(current.code, entry => { entry.preview = Math.max(entry.preview || 0, Math.min(20, seconds)); });
    }

    const failedPreviewUrls = new Map();
    function primePreview(code, foreground, retry = false, exclude = '') {
        const existing = warmResults.get(code);
        if (existing?.result?.url && existing.result.url !== exclude) return Promise.resolve({url:existing.result.url,source:existing.result.source});
        if (existing && !foreground && !existing.foreground) return existing.task;
        const stillAhead = () => preloadPreview ? preheatIncludes(code) : !root.hidden && !document.hidden && model.config().enabled
            && model.browseOptions().preheat && history.slice(cursor,cursor + 6).some(work => work.code === code);
        const record = { result: null, foreground: !!foreground };
        const live = foreground
            ? () => foreground() && !document.hidden && model.config().enabled
            : stillAhead;
        const task = Promise.resolve(warmPreview(code, live, !!foreground, retry, exclude, true)).then(result => {
            record.result = result;
            // Access limits are enforced centrally. Don't pin a failed local warmup promise forever.
            if (!result?.url && warmResults.get(code) === record) warmResults.delete(code);
            return result;
        }, () => {
            if (warmResults.get(code) === record) warmResults.delete(code);
            return null;
        });
        record.task = task;
        warmResults.set(code, record);
        return task;
    }

    function eligiblePending(order, limit = order.length) {
        return anchorSession?.pending && filterPending ? filterPending(order, limit) : order.slice(0, limit);
    }

    function visibleWindow() {
        const at = Math.max(0, cursor);
        if (!anchorSession?.pending || !filterPending) return history.slice(at, at + windowLimit());
        const work = history[at];
        if (!work) return [];
        // Keep the foreground work visible even if another tab removes it from pending.
        return [work, ...eligiblePending(history.slice(at + 1), windowLimit() - 1)];
    }

    function retainedWindow(window = visibleWindow()) {
        return [...history.slice(Math.max(0, cursor - retainBehind), Math.max(0, cursor)), ...window];
    }

    function pendingWindowSignature(window) {
        return anchorSession?.pending && filterPending ? JSON.stringify(window.map(work => work.code)) : undefined;
    }
    const windowActive = () => !root.hidden && !document.hidden && mode !== 'tools' && model.config().enabled;
    function windowIncludes(code) {
        return windowActive() && (current?.code === code || visibleWindow().some(work => work.code === code));
    }
    function warmingWindow() {
        if (mode === 'preview' && !mediaReady && !presentation?.fallbackSettled) return visibleWindow().slice(0, 2);
        return model.browseOptions().adaptivePreheat && performance.now() < motionUntil
            ? visibleWindow().slice(0, 3) : visibleWindow();
    }
    const previewWarmReady = () => mode !== 'preview'
        || presentation?.previewStarted && !presentation.sourcePaused;
    function preheatIncludes(code) {
        return windowActive() && model.browseOptions().preheat
            && previewWarmReady() && warmingWindow().some(work => work.code === code);
    }
    function navigationTarget(direction, eligible) {
        if (cursor < 0) return undefined;
        for (let i = cursor + direction; i >= 0 && i < history.length; i += direction) {
            if (!eligible || eligible.has(history[i].code)) return history[i];
        }
    }

    function pendingCodes() {
        return anchorSession?.pending && filterPending
            ? new Set(eligiblePending(history).map(work => work.code)) : undefined;
    }

    function decodedSheet(code) {
        const url = warmedImages.get(code)?.result?.url;
        return imageCache.has(url) || imageCache.has(paintedImages.get(code));
    }

    function syncWarmCount() {
        const node = get('warm-count');
        const desired = visibleWindow();
        node.hidden = !preloadPreview || !model.browseOptions().preheat || !desired.length || mode === 'tools';
        if (!node.hidden) {
            const ready = desired.filter(work => warmedImages.get(work.code)?.result?.url || imageCache.has(paintedImages.get(work.code))).length;
            const addresses = desired.filter(work => warmResults.get(work.code)?.result?.url || warmedImages.get(work.code)?.source).length;
            const limited = desired.filter(work => {
                const entry = warmedImages.get(work.code);
                return entry?.result?.onDemandOnly && !imageCache.has(paintedImages.get(work.code));
            }).length;
            const next = desired[1];
            const state = !next ? '' : decodedSheet(next.code) ? '大图已解码'
                : warmedImages.get(next.code)?.result?.onDemandOnly ? '大图仅按需查看' : '大图未就绪';
            node.textContent = (next ? `下一部（${next.code}）${state} · ` : '') + `大图已缓存 ${ready} / ${desired.length}`
                + (addresses > ready ? ` · 地址已找到 ${addresses}` : '')
                + (limited ? ` · ${limited} 张仅支持按需查看` : '')
                + (warmingWindow().length < desired.length ? ' · 优先准备近处' : '');
        }
    }
    function discardBuffered(code) {
        const url = warmedImages.get(code)?.result?.url;
        warmedImages.delete(code);
        if (url && ![...warmedImages.values()].some(entry => entry.result?.url === url)) {
            imageCache.delete(url);
            URL.revokeObjectURL(url);
        }
    }
    function reusableBuffer(url, except) {
        for (const item of warmedImages.values()) {
            if (item !== except && item.source === url && item.result?.url) return item.result.url;
        }
        return '';
    }
    function trimWindow(clear = false) {
        if (!preloadPreview) return;
        const window = clear || cursor < 0 ? [] : visibleWindow();
        pendingWindowKey = pendingWindowSignature(window);
        const wanted = new Set(clear || cursor < 0 ? [] : retainedWindow(window).map(work => work.code));
        for (const code of warmedImages.keys()) if (!wanted.has(code)) discardBuffered(code);
        for (const code of warmResults.keys()) if (!wanted.has(code)) warmResults.delete(code);
        for (const code of windowDone) if (!wanted.has(code)) windowDone.delete(code);
        for (const code of paintedImages.keys()) if (!wanted.has(code)) {
            paintedImages.delete(code);
            paintedSources.delete(code);
        }
        syncWarmCount();
    }

    function bufferedImage(code, url, focused, retry, source) {
        if (!preloadPreview) return Promise.resolve({});
        const existing = warmedImages.get(code);
        if (existing?.source === url && existing.result && !existing.result.blocked
            && (existing.result.url || !retry && existing.result.onDemandOnly && !(source && !existing.provenance))) {
            const {queueMs,pacingMs,...cached} = existing.result;
            return Promise.resolve(cached);
        }
        if (existing?.source === url && existing.task && !focused) return existing.task;
        if (existing?.source !== url) discardBuffered(code);
        // Same URL consumers attach to a single queued transfer; foreground only promotes its order.
        const entry = { source: url, provenance:source, result: null };
        const shared = reusableBuffer(url, existing);
        if (shared) {
            entry.result = {url: shared, queueMs: 0};
            warmedImages.set(code, entry);
            syncWarmCount();
            return Promise.resolve(entry.result);
        }
        const live = () => focused ? windowIncludes(code) && focused() : preheatIncludes(code);
        const task = Promise.resolve(preloadPreview(url, live, Boolean(focused), source)).then(result => {
            if (warmedImages.get(code) !== entry) {
                return warmedImages.get(code)?.task || {};
            }
            const retained = !root.hidden && retainedWindow().some(work => work.code === code);
            if (!retained) {
                warmedImages.delete(code);
                return {};
            }
            entry.result = {
                url: result?.blob ? reusableBuffer(url, entry) || URL.createObjectURL(result.blob) : '',
                blocked: result?.blocked,
                retryAt: result?.retryAt, softPause: result?.softPause,
                cancelled: result?.cancelled, onDemandOnly: result?.onDemandOnly, gone:result?.gone, queueMs:result?.queueMs, pacingMs:result?.pacingMs,
            };
            syncWarmCount();
            return entry.result;
        }, () => {
            if (warmedImages.get(code) === entry) warmedImages.delete(code);
            return {};
        });
        entry.task = task;
        warmedImages.set(code, entry);
        return task;
    }

    function fillWindow() {
        if (!preloadPreview || !warmPreview || !model.browseOptions().preheat || root.hidden || document.hidden
            || mode === 'tools' || !previewWarmReady()) return;
        prepareNeighborPaint();
        const ahead = warmingWindow();
        const unsettled = mode === 'preview' && !mediaReady && !presentation?.fallbackSettled;
        const limit = unsettled ? 1 : 2;
        for (const work of ahead) {
            if (warming.size >= limit) break;
            const {code} = work;
            if (code === current?.code || warming.has(code) || windowDone.has(code) || !preheatIncludes(code)) continue;
            warming.add(code);
            void (async () => {
                const result = await primePreview(code);
                if (result?.blocked || !preheatIncludes(code)) return false;
                if (!result?.url) {
                    if (!result?.cancelled) windowDone.add(code);
                    return !result?.cancelled;
                }
                // While the current image is still in flight, reserve the second slot for
                // locating its neighbor. Leave binary transfers behind the foreground.
                if (mode === 'preview' && !mediaReady && !presentation?.fallbackSettled) return false;
                const image = await bufferedImage(code, result.url, null, false, result.source);
                if (image?.blocked) return false;
                if (image?.url) prepareNeighborPaint();
                if (image?.url || image?.onDemandOnly || preheatIncludes(code) && !image?.cancelled) windowDone.add(code);
                return true;
            })().then(refill => {
                warming.delete(code);
                if (refill || !preheatIncludes(code)) fillWindow();
                else if (unsettled && (mediaReady || presentation?.fallbackSettled)) fillWindow();
            }, () => { warming.delete(code); });
        }
    }

    async function showSiteStills(work, alive, wait = false) {
        const active = () => alive() && mode === 'preview' && !document.hidden;
        if (!active()) return;
        // No speculative detail downloads while someone is rapidly moving across cards.
        if (wait && !knownStills(work)?.length) {
            get('preview').textContent = '暂无三源预览 · 可尝试站内剧照';
            const remaining = 400 - (performance.now() - shownAt);
            if (remaining > 0) await delay(remaining);
        }
        if (!active()) return;
        if (timing) { timing.path = '站内剧照'; showTiming(); }
        get('preview').textContent = '正在准备站内剧照…';
        const frames = await loadManifest(work, active);
        if (!active()) return;
        if (presentation) presentation.fallbackSettled = true;
        get('retry').hidden = false;
        void fillWindow();
        if (!frames.length) {
            get('preview').textContent = '未取得预览或站内剧照，可手动重试';
            return;
        }
        isSheet = false;
        previews = frames;
        get('stills-fallback').hidden = true;
        restoredFrame(work);
    }

    function loadCurrentSheet(work, url, alive, retry = false, source) {
        const currentPane = () => alive() && mode === 'preview';
        const start = async cached => {
            if (!currentPane()) return;
            if (timing) {
                if (Number.isFinite(cached?.queueMs)) timing.imageQueue = cached.queueMs;
                if (Number.isFinite(cached?.pacingMs)) timing.imagePacing = cached.pacingMs;
                showTiming();
            }
            if (cached?.blocked) {
                retryAt = cached.retryAt || 0;
                softPause = !!cached.softPause;
                showCooldown();
                get('retry').hidden = false;
                return;
            }
            if (cached?.gone) {
                failedPreviewUrls.delete(work.code);
                failedPreviewUrls.set(work.code, url);
                if (failedPreviewUrls.size > 32) failedPreviewUrls.delete(failedPreviewUrls.keys().next().value);
            }
            if (preloadPreview && !cached?.url && !cached?.onDemandOnly) {
                // A binary-cache miss is not an access grant. If the preview can't be shown,
                // use the current work's own gallery, not another fetch around the rejected source.
                await showSiteStills(work, currentPane);
                return;
            }
            if (timing) timing.source = sourceLabels.get(source) || '';
            previews = [cached?.url || url];
            isSheet = true;
            restoredFrame(work);
        };
        if (!preloadPreview) { start(); return Promise.resolve(); }
        get('preview').textContent = '正在准备当前预览大图…';
        return bufferedImage(work.code, url, currentPane, retry, source).then(start);
    }

    function clearTools() {
        const close = releaseTools;
        releaseTools = null;
        close?.();
    }

    function syncCardMeta(work) {
        const host = get('card-meta');
        host.hidden = !decorateCard || !work || mode === 'tools';
        const tagControls = get('tag-controls');
        const tags = get('tags');
        tags._tagEditorMount = get('tag-editor-mount');
        const strip = get('tag-strip'), quickTags = get('quick-tags');
        const wasHidden = tagControls.hidden;
        strip.hidden = tagControls.hidden = !decorateCard || !work || mode === 'tools' || !model.config().enabled;
        if (tagControls.dataset.work !== work?.code || tagControls.hidden || wasHidden) {
            const restore = tagControls.open && tagControls.contains(document.activeElement);
            tags._closeTagEditor?.(false);
            quickTags._closeTagEditor?.(false);
            tagsFocusedViaKey = false;
            tagControls.open = !tagControls.hidden;
            if (restore) (mode === 'preview' ? get('picture') : get('close')).focus({preventScroll:true});
            tagControls.dataset.work = work?.code || '';
            get('tag-status').textContent = '';
            get('read-tags').disabled = false;
            tagControls._request = null;
        }
        const current = decorateCard && work ? decorateCard(host, work, tags, quickTags) || work : work;
        const count = model.categoryNames(current?.tags || []).length;
        get('tag-toggle').textContent = count ? `全部类别 · ${count}` : current?.tagsAuthoritative ? '类别' : '读取类别';
        quickTags.hidden = !count;
        tags.hidden = !count;
        get('read-tags').hidden = !readCardTags || !current?.url || !!current.tagsAuthoritative;
        get('tag-toggle').onclick = event => {
            if (count || tagControls.open || get('read-tags').hidden || get('read-tags').disabled) return;
            event.preventDefault();
            tagControls.open = true;
            get('read-tags').focus({preventScroll:true});
            get('read-tags').click();
        };
        get('read-tags').onclick = async () => {
            if (tagControls.hidden || !tagControls.open || get('read-tags').disabled) return;
            const epoch = model.config().epoch;
            const token = tagControls._request = {};
            get('read-tags').disabled = true;
            const status = get('tag-status');
            status.textContent = '正在读取…';
            const result = await readCardTags(current, epoch, tagControls);
            if (tagControls._request !== token) return;
            get('read-tags').disabled = result === '已读取本片资料' || result === '暂无类别与演员';
            status.textContent = result === '已取消' ? '' : result.replace('暂无类别与演员', '没有找到本片标签');
        };
        const fields = Array.isArray(current?.detailFacts) ? current.detailFacts : [];
        const facts = get('facts');
        facts.hidden = !fields.length || mode === 'tools';
        const signature = JSON.stringify(fields);
        if (facts.dataset.signature === signature) return;
        facts.dataset.signature = signature;
        facts.replaceChildren(...fields.map(({label, text, href}) => {
            const row = document.createElement('div');
            const term = document.createElement('dt');
            const value = document.createElement('dd');
            term.textContent = label;
            let url;
            try { if (href) url = new URL(href); } catch {}
            if (url?.origin === location.origin && ['https:', 'http:'].includes(url.protocol)) {
                const link = document.createElement('a');
                link.href = url.href;
                link.target = '_blank';
                link.rel = 'noopener noreferrer';
                link.textContent = text;
                value.append(link);
            } else value.textContent = text;
            row.append(term, value);
            return row;
        }));
    }

    function renderBoardLinks() {
        const box = get('source-boards');
        const data = boardLinks?.() || [];
        box.hidden = !data.length;
        box.open = Boolean(anchorSession?.native && data.length > 1);
        const links = data.map(({label, href, current}) => {
            const node = document.createElement('a');
            node.href = href;
            node.className = 'button';
            node.textContent = label;
            if (current) {
                node.setAttribute('aria-current', 'page');
                node.onclick = event => event.preventDefault();
            } else node.onclick = event => {
                if (!(event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)) onBoardLink?.(href);
            };
            return node;
        });
        get('board-list').replaceChildren(...links);
    }

    function renderShortcuts(work) {
        const area = get('shortcuts');
        const groups = [];
        for (const group of work ? shortcutGroups?.(work.code) || [] : []) {
            const links = [];
            for (const item of group.items || []) {
                try {
                    const url = new URL(item.url);
                    if (url.protocol !== 'https:' || url.username || url.password || !item.label) continue;
                    links.push({ label: item.label, url: url.href });
                } catch {}
            }
            if (links.length) groups.push({ key: group.key, label: group.label, links });
        }
        area.hidden = !groups.length;
        get('quick').hidden = !groups.length;
        const signature = JSON.stringify(groups);
        if (area.dataset.signature === signature) return;
        area.dataset.signature = signature;
        const makeLink = ({label, url}) => {
            const link = document.createElement('a');
            link.className = 'button';
            link.href = url;
            link.target = '_blank';
            link.rel = 'noopener noreferrer';
            link.textContent = label;
            return link;
        };
        const title = document.createElement('strong');
        title.textContent = '本片快捷跳转';
        const main = document.createElement('div');
        main.append(...groups.flatMap(group => group.key === 'video' ? group.links.map(makeLink) : [makeLink(group.links[0])]));
        const more = groups.filter(group => group.key !== 'video' && group.links.length > 1).map(({label, links}) => {
            const panel = document.createElement('details');
            const summary = document.createElement('summary');
            summary.textContent = '更多' + label;
            const extra = document.createElement('div');
            extra.append(...links.slice(1).map(makeLink));
            panel.append(summary, extra);
            return panel;
        });
        area.replaceChildren(...(groups.length ? [title, main, ...more] : []));
    }

    get('quick').onclick = () => {
        const area = get('shortcuts');
        if (area.hidden) return;
        root.dataset.info = 'open';
        updateInfoToggle();
        area.scrollIntoView?.({block:'nearest'});
        area.querySelector('a')?.focus({preventScroll:true});
    };

    function show(work, { retry = false, enterAt = 'start' } = {}) {
        const occurrence = presentation = {};
        clearTimeout(motionTimer);
        if (!current) motionUntil = 0;
        else if (work?.code !== current.code && performance.now() - shownAt < 650) motionUntil = performance.now() + 650;
        if (motionUntil > performance.now()) motionTimer = setTimeout(() => {
            if (root.hidden || occurrence !== presentation) return;
            motionUntil = 0;
            syncWarmCount();
            void fillWindow();
        }, Math.ceil(motionUntil - performance.now()));
        clearTimeout(categoryTimer);
        cleanCardReads?.();
        // Page previews become stale while this surface owns the screen.
        // Give the new foreground a chance to adopt a same-work transfer before pruning.
        if (prunePreview) Promise.resolve().then(prunePreview);
        landing = enterAt === 'end' ? 'end' : 'start';
        sheetEdge = null;
        if (mode === 'tools' && work?.code !== current?.code) {
            mode = 'preview';
            clearTools();
        }
        savePosition();
        // Explicit backward navigation keeps the last displayed frame. A new work
        // reached by forward navigation or by the scroll edge keeps its own landing rule.
        if (enterAt !== 'restore' && current && work && current.code !== work.code) progressByWork.delete(work.code);
        pictureRequest?.cancel?.();
        pictureRequest = null;
        get('picture').setAttribute('aria-busy', 'false');
        rememberDwell();
        clearTimeout(exposureTimer);
        current = work || null;
        mediaReady = false;
        shownAt = performance.now();
        timing = mode === 'preview' && current ? {start:shownAt,path:'查找三源'} : null;
        get('preview-diagnostics').hidden = !timing;
        if (timing) showTiming();
        frameIndex = 0;
        previews = [];
        isSheet = false;
        get('frame-prev').hidden = get('frame-next').hidden = get('external').hidden = get('retry').hidden = get('stills-fallback').hidden = true;
        get('batch-status').textContent = '';
        get('batch-status').hidden = true;
        retryAt = 0;
        softPause = false;
        for (const button of ['like', 'save', 'dismiss', 'detail', 'rating']) get(button).hidden = !work;
        updateNavigation(work);
        get('save-next').hidden = true;
        get('feed').textContent = work ? '' : '当前范围暂无可推荐作品';
        root.dataset.mode = mode;
        get('picture').tabIndex = mode === 'preview' ? 0 : -1;
        updateInfoToggle();
        get('mode-preview').setAttribute('aria-pressed', String(mode === 'preview'));
        get('mode-card').setAttribute('aria-pressed', String(mode === 'card'));
        get('mode-tools').hidden = !work || !openTools;
        get('mode-tools').setAttribute('aria-pressed', String(mode === 'tools'));
        get('native-tools').hidden = mode !== 'tools';
        get('picture').hidden = get('media-actions').hidden = mode === 'tools';
        syncCardMeta(work);
        renderShortcuts(work);
        trimWindow();
        prepareNeighborPaint();
        const controls = model.browseOptions();
        get('keys-help').hidden = !controls.arrows;
        const hints = [controls.arrows ? '左右换作品 · 上下看图' : '',
            controls.wheel ? (controls.wheelTurn ? '滚轮看图；边缘停一下再滚才换作品' : '滚轮看图') : ''].filter(Boolean);
        get('wheel-tip').textContent = hints.join(' · ');
        get('wheel-tip').hidden = !work || mode === 'tools' || !hints.length;
        get('preview').textContent = !work ? '' : mode === 'preview' ? '三源预览已优先排队…' : '点「三源预览」看这部的图';
        get('header-code').textContent = work?.code || '浏览驾驶舱';
        get('title').textContent = work ? `${work.code} ${work.title || ''}` : '';
        const categories = decorateCard ? [] : model.categoryNames(work?.tags || []).slice(0, 3);
        get('categories').textContent = categories.length ? categories.join(' · ') + '　' : '';
        const reasons = work ? [...new Set([work.reason, ...(work.reasons || [])])].filter(Boolean) : [];
        get('reason').textContent = reasons[0] || '';
        const reasonDetails = get('reason-details');
        reasonDetails.open = false;
        reasonDetails.hidden = reasons.length < 2;
        get('reason-list').replaceChildren(...reasons.slice(1, 6).map(text => {
            const item = document.createElement('li');
            item.textContent = text;
            return item;
        }));
        const readyBeforePaint = mode === 'preview' && (warmedImages.get(work?.code)?.result?.url || paintedImages.get(work?.code));
        if (mode !== 'tools' && !imageCache.has(readyBeforePaint)) picture(work?.cover, false, true);
        maybeRefill();
        if (anchorSession?.pending) onPendingPosition?.(work?.code || '');
        if (!work) return;
        get('detail').textContent = mode === 'tools' ? (beforeTools === 'card' ? '返回卡片' : '返回预览') : '站内详情';
        get('detail').href = work.url;
        get('detail').dataset.cockpitCode = work.code;
        get('rating').hidden = !model.config().enabled;
        get('rating').replaceChildren(model.renderCoverRating(work.code, {compact:true}));
        updateButtons(work);
        const token = generation;
        const alive = () => !root.hidden && token === generation && occurrence === presentation && current === work;
        exposureTimer = setTimeout(() => { if (alive() && !document.hidden) onVisible(work); }, 900);
        if (readCardTags && mode !== 'tools' && work.url && model.browseOptions().autoCategories) {
            const epoch = model.config().epoch;
            const valid = () => alive() && mode !== 'tools' && model.browseOptions().autoCategories;
            categoryTimer = setTimeout(() => {
                if (!valid() || document.hidden || get('read-tags').hidden || get('read-tags').disabled) return;
                // Current work only; reuse an explicit read or fallback detail fetch for the same work.
                void readCardTags(work, epoch, valid).then(() => {
                    if (!valid()) return;
                    syncCardMeta(work);
                    paintKnownStillsDuringPause();
                });
            }, 700);
        }
        if (mode !== 'preview') {
            if (warmPreview && mode === 'card' && model.browseOptions().preheat) {
                if (preloadPreview) {
                    primePreview(work.code).then(result => {
                        if (alive() && result?.url) void bufferedImage(work.code, result.url, null, false, result.source).then(fillWindow);
                        else if (alive() && !result?.blocked) void fillWindow();
                    });
                } else {
                    for (const upcoming of history.slice(cursor, cursor + 6)) primePreview(upcoming.code);
                }
            }
            return;
        }
        if (warmPreview) occurrence.previewStarted = true;
        const existing = GM_getValue(scopeKey('cockpit', 'sheets'), {})[work.code];
        const retained = warmedImages.get(work.code)?.result?.url;
        const painted = paintedImages.get(work.code);
        const ready = retained || (imageCache.has(painted) ? painted : '');
        if (ready) {
            if (timing) {
                timing.path = '复用已缓存图片';
                timing.source = sourceLabels.get(warmedImages.get(work.code)?.provenance) || paintedSources.get(work.code) || '';
                showTiming();
            }
            previews = [ready];
            isSheet = true;
            restoredFrame(work);
            get('stills-fallback').hidden = true;
            void fillWindow();
            return;
        }
        const recentUrl = model.absoluteUrl(cachedPreview?.(work.code));
        const excluded = retry ? failedPreviewUrls.get(work.code) : '';
        const sheet = [existing?.at > Date.now() - 12 * 3600000 ? model.absoluteUrl(existing.url) : '', recentUrl]
            .find(url => url && url !== excluded) || '';
        if (warmPreview) {
            if (sheet) {
                if (timing) { timing.path = '复用已找到的地址'; showTiming(); }
                const provenance = preloadPreview && sheet === recentUrl && !warmedImages.get(work.code)?.result?.url
                    ? primePreview(work.code, () => alive() && mode === 'preview') : Promise.resolve(null);
                void provenance.then(item => {
                    if (alive()) return loadCurrentSheet(work, sheet, alive, retry, model.absoluteUrl(item?.url) === sheet ? item?.source : undefined);
                }).then(() => {
                    if (alive()) {
                        get('stills-fallback').hidden = previews.length > 0 || !decorateCard;
                        void fillWindow();
                    }
                });
            } else {
                const foreground = primePreview(work.code, () => alive() && mode === 'preview', retry, excluded);
                foreground.then(async result => {
                    if (!alive() || mode !== 'preview') return;
                    markAddress(result);
                    const url = model.absoluteUrl(result?.url);
                    if (url) {
                        await loadCurrentSheet(work, url, alive, retry, result.source);
                    } else if (result?.blocked) {
                        retryAt = result.retryAt || 0;
                        softPause = !!result.softPause;
                        showCooldown();
                        get('retry').hidden = false;
                    } else if (preloadPreview) await showSiteStills(work, alive, true);
                    else {
                        get('preview').textContent = '暂无三源预览，已显示封面';
                        get('retry').hidden = false;
                    }
                    if (alive()) {
                        get('stills-fallback').hidden = previews.length > 0 || !decorateCard;
                        void fillWindow();
                    }
                }).catch(() => {
                    if (alive() && mode === 'preview') {
                        get('preview').textContent = '三源预览暂不可用，可手动重试';
                        get('retry').hidden = false;
                        get('stills-fallback').hidden = !decorateCard;
                    }
                });
            }
            if (preloadPreview && !retry) void Promise.resolve().then(() => { if (alive()) fillWindow(); });
            if (!preloadPreview && !retry && model.browseOptions().preheat) for (const upcoming of history.slice(cursor + 1, cursor + 6)) primePreview(upcoming.code);
            return;
        }
        if (sheet) { previews = [sheet]; isSheet = true; restoredFrame(work); }
        (sheet ? Promise.resolve([]) : loadManifest(work, alive)).then(frames => {
            if (!alive()) return;
            get('external').hidden = false;
            if (frames.length && !isSheet) { previews = frames; restoredFrame(work); }
            else if (!isSheet) get('preview').textContent = '站内暂无可用剧照';
        }).catch(() => {
            if (alive()) get('preview').textContent = '预览暂不可用';
        });
    }

    function cooldownMessage(short = false) {
        const time = retryAt > Date.now() ? new Date(retryAt).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : '';
        return softPause
            ? (short ? '预览来源已降速' : '来源暂时不稳定，预热已降速 · 可手动优先重试')
            : time ? `来源限制访问 · ${time} 后可手动重试` + (short ? '' : '；也可先看站内剧照') : '来源查询可重试';
    }

    function paintKnownStillsDuringPause() {
        if (!current || root.hidden || document.hidden || mode !== 'preview' || !presentation?.sourcePaused
            || previews.length) return;
        // Only reuse already verified current-work URLs, never look for a new provider during a stop.
        const frames = cachedCardStills?.(current) || [];
        if (!frames.length) return;
        isSheet = false;
        previews = frames;
        if (timing) { timing.path = '站内剧照'; showTiming(); }
        get('stills-fallback').hidden = true;
        restoredFrame(current);
    }

    function showCooldown() {
        if (presentation) presentation.sourcePaused = true;
        prunePreview?.();
        if (timing) { timing.path = softPause ? '临时降速' : '等待来源许可'; showTiming(); }
        get('preview').textContent = cooldownMessage();
        paintKnownStillsDuringPause();
    }

    function updateNavigation(work = current) {
        const canContinue = continuous() && (!feedDry || !!feedHref || !!feedTask);
        const nextButton = get('next');
        nextButton.disabled = (cursor < 0 || cursor + 1 >= history.length) && !canContinue;
        nextButton.textContent = cursor + 1 >= history.length && continuous() && canContinue ? '继续加载' : '下一部';
        get('previous').disabled = cursor <= 0;
        get('batch').disabled = !history.length;
        get('batch').hidden = !!anchorSession || continuous();
        get('batch-status').hidden = true;
        const finish = get('finish-pending');
        finish.hidden = !work || !anchorSession?.pending;
        finish.textContent = cursor + 1 < history.length ? '标记已看并继续' : '标记已看';
        get('end-return').hidden = canContinue || Boolean(work && cursor + 1 < history.length);
        const nextPage = get('board-next');
        const nextHref = anchorSession?.native ? boardNext?.() : '';
        nextPage.hidden = !work || cursor + 1 < history.length || !nextHref;
        if (nextHref) {
            nextPage.href = nextHref;
            nextPage.onclick = event => {
                if (!(event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)) onBoardLink?.(nextHref);
            };
        }
        if (!work || cursor + 1 >= history.length) {
            get('batch-status').hidden = false;
            get('batch-status').textContent = !work ? (anchorSession?.pending ? '本次待看已处理完' : '当前范围暂无可浏览作品')
                : anchorSession?.native ? (nextHref ? '当前页已读完，可继续下一页榜单' : '当前页已读完，可返回列表查看更多')
                    : anchorSession?.library ? '已读到收藏末尾，可返回工作台'
                        : anchorSession ? '已到当前列表末尾' : '已到本批末尾，可换一批';
            if (continuous()) get('batch-status').textContent = feedTask ? '正在接下一批推荐…'
                : feedHint || (canContinue ? '可继续加载推荐' : '当前来源已没有更多符合偏好的作品');
        }
        get('progress').textContent = history.length ? (cursor + 1) + ' / ' + history.length : '0 / 0';
        syncWarmCount();
    }

    function refreshBatch(retained) {
        const limit = continuous() ? Math.max(10, history.length) : 24;
        const batch = candidates(pastBatches, continued, limit);
        const byCode = new Map(batch.map(work => [work.code, work]));
        const stable = history.map(work => byCode.get(work.code)).filter(Boolean);
        const seen = new Set(stable.map(work => work.code));
        history.splice(0, history.length, ...[...stable, ...batch.filter(work => !seen.has(work.code))].slice(0, limit));
        const position = history.findIndex(work => work.code === retained);
        cursor = history.length ? Math.max(0, position) : -1;
        if (position < 0 && history[cursor]) progressByWork.delete(history[cursor].code);
        show(history[cursor]);
    }

    function refillRecommendations(advance = false) {
        if (!continuous() || root.hidden) return;
        if (advance && !wantNext) wantNext = {code:current?.code, cursor};
        if (feedTask) return;
        const token = feedEpoch, epoch = model.config().epoch, source = location.pathname + location.search;
        const alive = () => token === feedEpoch && !root.hidden && model.config().epoch === epoch
            && source === location.pathname + location.search && continuous();
        function pick() {
            const excluded = new Set([...pastBatches, ...history.map(work => work.code)]);
            return candidates(excluded, continued, feedBatchSize).filter(work => !excluded.has(work.code)).slice(0, feedBatchSize);
        }
        const task = Promise.resolve().then(async () => {
            if (!alive()) return;
            let batch = pick();
            const href = feedHref;
            // Only one real adjacent page per refill; don't scan through non-matching pages.
            if (!batch.length && href && (!feedAutoPaused || advance) && !consumedPages.has(href)
                && !document.hidden && (mode !== 'tools' || advance)) {
                if (Date.now() < siteCooldown) {
                    feedHint = '来源暂时限制访问，可先看已有作品，稍后重试';
                } else {
                    const data = await queuePage(href, alive, true);
                    if (!alive()) return;
                    const gated = data?.querySelector('input[type="password"], meta[http-equiv="refresh" i], #challenge-form, .g-recaptcha, .h-captcha');
                    if (gated) siteCooldown = Math.max(siteCooldown, Date.now() + 60000);
                    const grid = data && !gated && list(data);
                    const rows = grid && [...grid.querySelectorAll(':scope > .item')].slice(0, 60)
                        .map(item => readCard(item, href)).filter(Boolean);
                    if (!rows?.length) {
                        feedAutoPaused = true;
                        siteCooldown = Math.max(siteCooldown, Date.now() + 5000);
                        feedHint = '未能读取原站下一页，可稍后手动重试';
                    } else {
                        model.rememberWorks(rows, epoch);
                        for (const work of rows) continued.add(work.code);
                        consumedPages.add(href);
                        feedHref = laosijiJavdbNextPage(data, href);
                        // Rank against the latest feedback, including anything changed while the request was in flight.
                        batch = pick();
                        feedAutoPaused = !batch.length;
                        feedHint = !batch.length && feedHref ? '这一页没有合适作品，可继续检查下一页' : '';
                    }
                }
            }
            if (!alive()) return;
            if (batch.length) {
                history.push(...batch);
                feedDry = false;
                // Preserve navigation for the whole current sequence. trimWindow()
                // independently keeps only nearby media, not a decoded image per entry.
                const proceed = wantNext && wantNext.code === current?.code && wantNext.cursor === cursor;
                wantNext = null;
                if (proceed || cursor < 0) {
                    cursor = Math.min(cursor + 1, history.length - 1);
                    show(history[cursor]);
                } else void fillWindow();
            } else feedDry = !feedHref;
        }).catch(() => {
            if (alive()) { feedAutoPaused = true; feedHint = '推荐补充失败，可稍后重试'; }
        }).finally(() => {
            if (feedTask !== task) return;
            feedTask = null;
            wantNext = null;
            if (alive()) {
                updateNavigation();
                if (current) updateButtons(current);
            }
        });
        feedTask = task;
        updateNavigation();
    }

    function maybeRefill() {
        if (!continuous() || root.hidden || document.hidden || mode === 'tools' || feedTask
            || feedDry || history.length - cursor - 1 > forwardBuffer || autoAt === (current?.code || '∅')) return;
        autoAt = current?.code || '∅';
        refillRecommendations();
    }
    function navigatePending(direction, enterAt = 'start') {
        const eligible = pendingCodes();
        const target = navigationTarget(direction, eligible);
        // Keep the visible work until deliberate navigation, without restoring its eligibility.
        history.splice(0, history.length, ...history.filter(work => eligible.has(work.code) || (!target && work === current && eligible.size)));
        if (!target && history.length) {
            cursor = history.indexOf(current);
            updateNavigation();
            return;
        }
        cursor = target ? history.indexOf(target) : -1;
        show(target, {enterAt});
    }

    function next() {
        if (anchorSession?.pending && filterPending) { navigatePending(1); return; }
        const target = navigationTarget(1);
        if (target) {
            wantNext = null;
            cursor++;
            show(target);
        } else if (continuous() && !get('next').disabled) refillRecommendations(true);
    }

    function close() {
        if (root.hidden) return;
        savePosition();
        pictureRequest?.cancel?.();
        pictureRequest = null;
        get('picture').setAttribute('aria-busy', 'false');
        rememberDwell();
        const returnToCard = anchorSession?.restore;
        clearTimeout(tagNoticeTimer);
        get('tags')._closeTagEditor?.(false);
        get('quick-tags')._closeTagEditor?.(false);
        current = null;
        generation++;
        root.hidden = true;
        clearTimeout(motionTimer);
        motionUntil = 0;
        clearTimeout(categoryTimer);
        cleanCardReads?.();
        if (mode === 'tools') mode = 'preview';
        clearTools();
        clearTimeout(exposureTimer);
        feedEpoch++;
        feedTask = null;
        wantNext = null;
        activeRequest?.abort();
        prunePreview?.();
        if (returnToCard) returnToCard();
        else focusBefore?.focus({ preventScroll: true });
        onClose?.();
    }

    get('close').onclick = close;
    get('end-return').onclick = close;
    get('next').onclick = next;
    get('batch').onclick = () => {
        if (anchorSession) return;
        const excluded = new Set([...pastBatches, ...history.map(work => work.code)]);
        const batch = candidates(excluded).filter(work => !excluded.has(work.code)).slice(0, 24);
        if (!batch.length) {
            const status = get('batch-status');
            status.hidden = false;
            status.textContent = '当前范围没有更多作品';
            return;
        }
        if (dismissed) notify('');
        for (const work of history) pastBatches.add(work.code);
        history.splice(0, history.length, ...batch);
        cursor = 0;
        if (mode === 'tools') {
            mode = 'preview';
            clearTools();
        }
        show(history[cursor]);
    };
    get('retry').onclick = () => {
        if (!current || mode !== 'preview' || get('retry').hidden) return;
        if (Date.now() < retryAt) { showCooldown(); return; }
        show(current, { retry: true });
    };
    get('previous').onclick = () => {
        wantNext = null;
        const previous = get('previous');
        const hadFocus = document.activeElement === previous;
        if (anchorSession?.pending && filterPending) navigatePending(-1, 'restore');
        else if (cursor > 0) show(history[--cursor], {enterAt:'restore'});
        if (hadFocus && previous.disabled) {
            (mode === 'preview' ? get('picture') : get('close')).focus({preventScroll:true});
        }
    };
    get('boards').onclick = () => {
        if (context?.pageOnly || boardBusy) return;
        get('boards').disabled = true;
        get('feed').textContent = '正在读取站内榜单…';
        loadBoards(generation).catch(() => {
            if (!root.hidden) get('feed').textContent = '榜单暂不可用';
        }).finally(() => { get('boards').disabled = false; });
    };
    let tagNoticeTimer, tagsFocusedViaKey = false;
    function notify(message, removed = null, allowUndo = true, tagged = false) {
        clearTimeout(tagNoticeTimer);
        const line = get('feedback-line');
        if (tagged) line.setAttribute('data-tag-notice', '');
        else line.removeAttribute('data-tag-notice');
        dismissed = removed;
        noticeTicket = message && allowUndo ? feedbackTicket?.() : null;
        get('feedback-status').textContent = message;
        get('feedback-line').hidden = !message;
        get('undo').hidden = !message || !allowUndo || !noticeTicket;
        if (tagged && message) tagNoticeTimer = setTimeout(() => {
            if (!line.contains(document.activeElement)) line.hidden = true;
        }, 5000);
    }
    get('tag-controls').addEventListener('focusout', event => {
        if (event.relatedTarget && !get('tag-controls').contains(event.relatedTarget)) tagsFocusedViaKey = false;
    });
    root.addEventListener('pointerdown', event => {
        for (const key of ['tags','quick-tags']) {
            const host = get(key);
            if (!host.contains(event.target) && !host._tagEditorMount?.contains(event.target)) host._closeTagEditor?.(false);
        }
    }, true);
    get('feedback-line').addEventListener('focusout', () => {
        if (!get('feedback-line').hasAttribute('data-tag-notice')) return;
        clearTimeout(tagNoticeTimer);
        tagNoticeTimer = setTimeout(() => {
            const line = get('feedback-line');
            if (!line.contains(document.activeElement)) line.hidden = true;
        }, 1200);
    });

    get('undo').onclick = () => {
        const moveFocus = document.activeElement === get('undo');
        const removed = dismissed;
        if (!noticeTicket || !undoFeedback?.(noticeTicket)) {
            notify('未能撤销，偏好可能已更新', null, false);
            return;
        }
        if (removed?.nextCode) {
            const index = history.findIndex(work => work.code === removed.work.code);
            if (current?.code === removed.nextCode && index >= 0) { cursor = index; show(history[cursor]); }
        } else if (removed && !history.some(work => work.code === removed.work.code)) {
            history.splice(removed.index, 0, removed.work);
            cursor = history.indexOf(removed.work);
            show(removed.work);
        }
        notify('已撤销', null, false);
        if (moveFocus) (get('next').disabled ? get('end-return') : get('next')).focus({ preventScroll: true });
    };

    get('like').onclick = () => {
        if (!current || get('like').getAttribute('aria-pressed') === 'true') return;
        if (!model.features(current).length) { notify('此作品缺少可用于推荐的特征', null, false); return; }
        if (!writeFeedback(current, 'more', { inCockpit: true })) { notify('偏好未保存，可重试', null, false); return; }
        updateButtons(current);
        notify('已记录多推类似');
    };
    function leavePendingQueue(message) {
        const removed = { work: current, index: cursor };
        if (filterPending) {
            const before = filterPending(history.slice(0, cursor));
            const after = filterPending(history.slice(cursor + 1));
            removed.index = before.length;
            history.splice(0, history.length, ...before, ...after);
        } else history.splice(cursor, 1);
        // At the end, return to the previous pending work, never the removed one.
        cursor = Math.min(removed.index, history.length - 1);
        show(history[cursor]);
        notify(message, removed);
        (get('undo').hidden ? get('close') : get('undo')).focus({ preventScroll:true });
    }
    get('save').onclick = () => {
        if (!current) return;
        const action = get('save').getAttribute('aria-pressed') === 'true' ? null : 'save';
        if (!writeFeedback(current, action, { inCockpit: true })) { notify('待看未保存，可重试', null, false); return; }
        updateButtons(current);
        if (!action && anchorSession?.pending) { leavePendingQueue('已移出待看'); return; }
        notify(action ? '已加入待看' : '已移出待看');
    };
    get('save-next').onclick = () => {
        if (!current || get('save-next').hidden || cursor + 1 >= history.length) return;
        const choice = { work: current, nextCode: history[cursor + 1].code };
        if (!writeFeedback(current, 'save', { inCockpit: true })) { notify('待看未保存，仍停在这部', null, false); return; }
        next();
        notify('已加入待看，继续下一部', choice);
        get('undo').focus({ preventScroll: true });
    };
    get('finish-pending').onclick = () => {
        if (!current || !anchorSession?.pending) return;
        if (!writeFeedback(current, 'watched', { inCockpit: true })) {
            notify('已看状态未保存，仍停在这部', null, false);
            return;
        }
        leavePendingQueue('已标记为已看');
    };
    get('dismiss').onclick = () => {
        if (!current || get('dismiss').getAttribute('aria-pressed') === 'true') return;
        const prior = { work: current, index: cursor };
        if (!writeFeedback(current, 'dismiss', { inCockpit: true })) { notify('偏好未保存，可重试', null, false); return; }
        updateButtons(current);
        if (!anchorSession) {
            history.splice(cursor, 1);
            cursor = Math.min(cursor, history.length - 1);
            show(history[cursor]);
        }
        notify('已标记仅这部不感兴趣，未更改类别', anchorSession ? null : prior);
    };
    get('detail').onclick = event => {
        if (!current || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        if (mode === 'tools') { setMode(beforeTools); return; }
        const state = model.config();
        model.record(current.code, entry => { entry.click = true; });
        GM_setValue(model.dataKey(state.epoch, 'attribution', current.code), { code: current.code, updatedAt: Date.now() });
        if (openTools) setMode('tools');
        else openDetail?.(get('detail'));
    };
    get('frame-prev').onclick = () => { if (frameIndex > 0) setFrame(frameIndex - 1); };
    get('frame-next').onclick = () => { if (frameIndex < previews.length - 1) setFrame(frameIndex + 1); };
    function setMode(next) {
        if (mode === next || (next === 'tools' && (!openTools || !current))) return;
        const returning = mode === 'tools' && next !== 'tools';
        if (next === 'tools') beforeTools = mode;
        mode = next;
        if (next !== 'tools') clearTools();
        generation++;
        if (root.hidden) return;
        show(current);
        if (returning && model.browseOptions().arrows) get('picture').focus({preventScroll:true});
        if (next === 'tools') {
            releaseTools = openTools(get('detail'), get('native-tools'), () => {
                releaseTools = null;
                if (mode === 'tools' && !root.hidden) setMode(beforeTools);
            });
        }
    }
    get('mode-preview').onclick = () => setMode('preview');
    get('mode-card').onclick = () => setMode('card');
    get('mode-tools').onclick = () => setMode('tools');
    const picturePanel = get('picture');
    let lastWheel = -Infinity, wheelTotal = 0, wheelDirection = 0, wheelHeld = false;
    let lastStillWheel = -Infinity, lastSheetWheel = -Infinity, lastSheetTurn = -Infinity, sheetEdge;
    function handleSheetWheel(event) {
        const controls = model.browseOptions();
        if (!controls.wheelTurn || picturePanel.dataset.kind !== 'sheet' || !mediaReady) return;
        const now = performance.now(), quiet = now - lastSheetWheel >= 280;
        lastSheetWheel = now;
        const direction = Math.sign(event.deltaY);
        const max = picturePanel.scrollHeight - picturePanel.clientHeight;
        if (max <= 12 || (direction > 0 ? picturePanel.scrollTop < max - 3 : picturePanel.scrollTop > 3)) {
            sheetEdge = null;
            return;
        }
        const next = cursor + direction;
        const canWait = direction > 0 && !get('next').disabled && continuous();
        if (!history[next] && !canWait) return;
        event.preventDefault();
        if (!sheetEdge || sheetEdge.code !== current.code || sheetEdge.direction !== direction) {
            sheetEdge = { code: current.code, direction, armed: false, distance: 0 };
            return;
        }
        if (quiet && now - lastSheetTurn >= 700) {
            sheetEdge.armed = true;
            sheetEdge.distance = 0;
        }
        if (!sheetEdge.armed) return;
        sheetEdge.distance += Math.abs(event.deltaY) * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 90 : 1);
        if (sheetEdge.distance < 90) return;
        lastSheetTurn = now;
        sheetEdge = null;
        if (anchorSession?.pending && filterPending) {
            navigatePending(direction, direction < 0 ? 'end' : 'start');
            return;
        }
        if (!history[next]) { refillRecommendations(true); return; }
        wantNext = null;
        cursor = next;
        show(history[cursor], { enterAt: direction < 0 ? 'end' : 'start' });
    }
    function stillGallery() {
        return get('card-meta').querySelector('.laosiji-card-stills');
    }
    get('stills-fallback').onclick = () => {
        const gallery = stillGallery();
        if (!gallery || mode !== 'preview') return;
        root.dataset.info = 'open';
        updateInfoToggle();
        const summary = gallery.querySelector('summary');
        if (!gallery.open) summary?.click();
        summary?.focus();
    };
    function moveGallery(direction) {
        const gallery = stillGallery();
        if (!gallery?.open || gallery.hidden || !gallery.getClientRects().length) return false;
        const buttons = gallery.querySelector('.laosiji-still-tools')?.querySelectorAll('button');
        if (!buttons?.length) return false;
        buttons[direction < 0 ? 0 : 1]?.click();
        return true;
    }
    function moveImage(direction, fromGallery = false) {
        if (mode !== 'preview' || !current) return;
        if ((fromGallery || !isSheet && previews.length < 2) && moveGallery(direction)) return;
        if (isSheet && picturePanel.dataset.kind === 'sheet') {
            const step = Math.max(70, Math.round(picturePanel.clientHeight * .78));
            picturePanel.scrollTop = Math.max(0, picturePanel.scrollTop + direction * step);
        } else if (previews[frameIndex + direction]) setFrame(frameIndex + direction);
    }

    picturePanel.addEventListener('wheel', event => {
        if (root.hidden || !current || mode !== 'preview' || !model.browseOptions().wheel || event.ctrlKey || event.shiftKey
            || !event.deltaY || Math.abs(event.deltaY) <= Math.abs(event.deltaX)
            || !event.cancelable) return;
        if (isSheet) { handleSheetWheel(event); return; }
        if (previews.length < 2) return;
        const now = performance.now();
        const direction = Math.sign(event.deltaY);
        if (now - lastWheel > 220) { wheelTotal = 0; wheelHeld = false; }
        else if (direction !== wheelDirection) wheelTotal = 0;
        lastWheel = now;
        wheelDirection = direction;
        const max = picturePanel.scrollHeight - picturePanel.clientHeight;
        const canScroll = max > 3 && (direction > 0 ? picturePanel.scrollTop < max - 3 : picturePanel.scrollTop > 3);
        if (canScroll) { wheelTotal = 0; wheelHeld = true; return; }
        event.preventDefault();
        if (wheelHeld || !previews[frameIndex + direction]) return;
        wheelTotal += Math.abs(event.deltaY) * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 80 : 1);
        if (wheelTotal < 72) return;
        wheelHeld = true;
        moveImage(direction);
    }, { passive:false });
    get('card-meta').addEventListener('wheel', event => {
        const image = stillGallery()?.querySelector('img:not([hidden])');
        const rect = image?.getBoundingClientRect();
        if (!model.browseOptions().wheel || mode !== 'preview' || !rect
            || event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom
            || event.ctrlKey || event.shiftKey || Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
        const now = performance.now(), fresh = now - lastStillWheel > 220;
        lastStillWheel = now;
        if (fresh && moveGallery(Math.sign(event.deltaY))) event.preventDefault();
    }, { passive:false });
    picturePanel.addEventListener('scroll', updateSheetProgress, { passive:true });
    window.addEventListener('resize', updateSheetProgress, { passive:true });
    get('zoom').onclick = () => {
        const zoom = picturePanel.dataset.zoom !== '1';
        picturePanel.dataset.zoom = zoom ? '1' : '0';
        get('zoom').setAttribute('aria-pressed', String(zoom));
    };
    let gesture;
    picturePanel.addEventListener('pointerdown', event => {
        if (event.pointerType === 'touch' && event.isPrimary) gesture = {id: event.pointerId, x: event.clientX, y: event.clientY};
    });
    picturePanel.addEventListener('pointercancel', () => { gesture = null; });
    picturePanel.addEventListener('pointerup', event => {
        const start = gesture;
        gesture = null;
        if (start?.id !== event.pointerId) return;
        const dx = event.clientX - start.x, dy = event.clientY - start.y;
        if (Math.abs(dx) >= 50 && Math.abs(dx) > Math.abs(dy) * 1.5) get(dx < 0 ? 'next' : 'previous').click();
    });
    get('external').onclick = async () => {
        if (warmPreview || !current || externalBusy || mode !== 'preview') return;
        if (Date.now() < nextExternal) { get('preview').textContent = '请稍等几秒再查第三方'; return; }
        const work = current, occurrence = presentation;
        const key = scopeKey('cockpit', 'sheets');
        const saved = GM_getValue(key, {})[work.code];
        externalBusy = get('external').disabled = true;
        get('preview').textContent = '正在查找抽帧拼图…';
        try {
            const result = saved && saved.at > Date.now() - (saved.url ? 12 * 3600000 : 20 * 60000) ? saved : await resolvePreview(work.code);
            const url = model.absoluteUrl(result?.url);
            if (result !== saved && scopeKey('cockpit', 'sheets') === key) {
                const cache = { ...GM_getValue(key, {}), [work.code]: { at: Date.now(), url, source:sourceLabels.has(result?.source) ? result.source : '' } };
                GM_setValue(key, Object.fromEntries(Object.entries(cache).sort((a, b) => b[1].at - a[1].at).slice(0, 60)));
            }
            if (root.hidden || current !== work || occurrence !== presentation || mode !== 'preview') return;
            if (!url) { get('preview').textContent = '没有找到抽帧拼图'; return; }
            if (timing) timing.source = sourceLabels.get(result?.source) || '';
            previews = [url];
            isSheet = true;
            setFrame(0);
        } catch { if (!root.hidden && current === work && occurrence === presentation) get('preview').textContent = '第三方预览暂不可用'; }
        finally {
            nextExternal = Date.now() + 2500;
            externalBusy = get('external').disabled = false;
        }
    };
    document.addEventListener('visibilitychange', () => {
        if (!document.hidden && !root.hidden) void fillWindow();
    });
    function toggleTags(open, choose = false) {
        const panel = get('tag-controls');
        if (panel.hidden) return false;
        tagsFocusedViaKey = Boolean(open && choose);
        if (!open) {
            get('tags')._closeTagEditor?.(false);
            get('quick-tags')._closeTagEditor?.(false);
        }
        panel.open = open;
        const choice = choose && (get('tags').querySelector('button:not(:disabled)')
            || (!get('read-tags').hidden && !get('read-tags').disabled && get('read-tags')));
        (choice || (open ? get('tag-toggle') : mode === 'preview' ? get('picture') : get('tag-toggle'))).focus({preventScroll:true});
        return true;
    }
    root.addEventListener('keydown', event => {
        if (document.querySelector('#jav-dialog-open-root:not([data-inline])')) return;
        if (event.key === 'Tab') {
            const controls = [...root.querySelectorAll('button:not(:disabled), a[href], summary, [tabindex="0"]')].filter(node =>
                !node.closest('[hidden]') && node.getClientRects().length);
            const boundary = event.shiftKey ? controls[0] : controls.at(-1);
            if (boundary && document.activeElement === boundary) {
                event.preventDefault();
                (event.shiftKey ? controls.at(-1) : controls[0]).focus();
            }
            return;
        }
        if (event.altKey || event.ctrlKey || event.metaKey || event.target.closest?.('select,input,textarea,[contenteditable],.laosiji-tag-editor')) return;
        const arrows = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'];
        if (event.repeat && ((model.browseOptions().arrows && arrows.includes(event.key)) || (['Enter',' '].includes(event.key) && event.target.closest?.('button')))) {
            event.preventDefault();
            return;
        }
        if (arrows.includes(event.key)) {
            if (!model.browseOptions().arrows) return;
            if (mode === 'tools' && ['ArrowUp','ArrowDown'].includes(event.key)) return;
            event.preventDefault();
            if (event.key === 'ArrowLeft') get('previous').click();
            else if (event.key === 'ArrowRight') get('next').click();
            else moveImage(event.key === 'ArrowUp' ? -1 : 1, Boolean(event.target.closest?.('.laosiji-card-stills')));
            return;
        }
        if (event.key === 'Escape') {
            event.preventDefault();
            if (get('tag-controls').open && (tagsFocusedViaKey || get('tag-controls').contains(event.target))
                && toggleTags(false)) return;
            if (mode === 'tools') { setMode(beforeTools); return; }
            close();
            return;
        }
        if (current && model.browseOptions().arrows && event.key.toLowerCase() === 't' && !event.repeat
            && toggleTags(true, true)) {
            event.preventDefault();
            return;
        }
        if (!current || !model.browseOptions().arrows || mode === 'tools'
            || event.target.closest?.('button,a,summary,[role="button"]')) return;
        const key = event.key.toLowerCase();
        const option = {' ':'save', enter:'like', x:'dismiss', z:'undo', j:'quick'}[key];
        if (event.repeat) {
            if (option || /^[1-5v]$/.test(key)) event.preventDefault();
            return;
        }
        const button = option ? get(option) : /^[1-5]$/.test(key) ? get('rating').querySelectorAll('button')[Number(key)-1] : null;
        if (key === 'v') {
            event.preventDefault();
            setMode(mode === 'card' ? 'preview' : 'card');
        } else if (button && !button.disabled && (!button.hidden || key === 'z' && noticeTicket)) {
            event.preventDefault();
            button.click();
        }
    });
    return {
        open(anchor) {
            if (!root.hidden) return;
            anchorSession = anchor?.order?.length ? anchor : null;
            const epoch = model.config().epoch;
            if (epoch !== progressEpoch) {
                trimWindow(true);
                progressEpoch = epoch;
                progressByWork.clear();
            }
            notify('');
            focusBefore = document.activeElement;
            if (!root.isConnected) document.body.append(root);
            root.hidden = false;
            get('tag-controls').open = true;
            delete get('tag-controls').dataset.work;
            generation++;
            const source = getContext();
            const personalized = !anchorSession?.native && !anchorSession?.library && !anchorSession?.pending;
            const nextContext = anchorSession
                ? { identity: personalized ? 'recommendation:' + source.identity : 'anchored', title: anchorSession.title, pageOnly: true }
                : source;
            feedEpoch++;
            autoAt = '';
            feedDry = false;
            wantNext = null;

            const retained = context?.identity === nextContext.identity ? history[cursor]?.code : null;
            if (context?.identity !== nextContext.identity) {
                history.length = 0;
                pastBatches.clear();
                continued.clear();
                consumedPages.clear();
                feedHref = personalized ? recommendationNext?.() || '' : '';
                feedHint = '';
                feedAutoPaused = false;
                warmResults.clear();
                cursor = -1;
            }
            context = nextContext;
            get('context').textContent = get('info-context').textContent = context.title;
            get('boards').hidden = context.pageOnly;
            get('boards').disabled = boardBusy;
            renderBoardLinks();
            lastWheel = lastSheetWheel = lastSheetTurn = -Infinity;
            sheetEdge = null;
            wheelTotal = 0;
            wheelHeld = false;
            if (anchorSession) {
                if (personalized) {
                    // A fresh action on a specific card starts a new sequence at that card.
                    pastBatches.clear();
                }
                history.splice(0, history.length, ...anchorSession.order);
                cursor = anchorSession.current;
                if (!anchorSession.resume) progressByWork.clear();
                mode = model.browseOptions().initialView;
                show(history[cursor]);
            } else {
                mode = model.browseOptions().initialView;
                if (!retained) progressByWork.clear();
                refreshBatch(retained);
            }
            const focus = model.browseOptions().arrows && current ? get('picture') : get('close');
            focus.focus({ preventScroll: true });
        },
        resetPreviewCache() {
            close();
            trimWindow(true);
            imageCache.clear();
            progressByWork.clear();
            pending.clear();
        },
        syncPreviewOptions() {
            if (root.hidden) return;
            cleanCardReads?.();
            trimWindow();
            prunePreview?.();
            void fillWindow();
        },
        onCategoryChanged() {
            if (root.hidden || !current || anchorSession?.native || anchorSession?.library || anchorSession?.pending) return;
            // An inline preference should not replace the queue already being viewed and warmed.
            // The next candidate batch reads the new preference when it is collected.
            feedDry = false;
            autoAt = '';
            updateNavigation();
            updateButtons(current);
            maybeRefill();
            void fillWindow();
        },
        syncFeedback() {
            if (current) {
                updateButtons(current);
                syncCardMeta(current);
                get('rating').querySelector('.laosiji-cover-rating')?.syncRating?.();
                if (!root.hidden) {
                    if (anchorSession?.pending && preloadPreview && pendingWindowSignature(visibleWindow()) !== pendingWindowKey) {
                        trimWindow();
                        prunePreview?.();
                        void fillWindow();
                    } else syncWarmCount();
                }
            }
        },
        isOpen: () => !root.hidden,
        notify,
        notifyTag: message => notify(message, null, true, true),
        close,
    };
}
