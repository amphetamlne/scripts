// Legacy entrances share a single library bridge and the same browse settings.
let laosijiOpenBrowseSettings;
let laosijiOpenBrowseWorkbench;

function laosijiJavdbRecommendations({ resource, list, getCode, readScore, detailCode, applyCardLayout, attachCardTools, resolvePreview, warmPreview, preloadPreview, displayPreview, prunePreview, cachedPreview, readCachedPreview, clearPreviewCache, shortcutGroups, readStillsCdn, hideCoverPreview, openDetail, openTools, panelCode, actorInfoEnabled = () => true }) {
    const model = laosijiRecommendations;
    const detail = /^\/v\/[^/]+\/?$/.test(location.pathname);
    if (!model.javdb || window.top !== window) return;
    const home = !detail;
    let popup;
    const media = laosijiCardMedia({
        model, readDetail, readCdn: readStillsCdn,
        onWork(work, epoch) {
            if (!model.config().enabled || model.config().epoch !== epoch) return;
            model.rememberWorks([work], epoch);
            stable = true;
            scheduleRefresh();
        },
    });
    const cardMetadata = laosijiJavdbMetadata({ model, actorInfoEnabled, setCategoryPreference, setActorPreference, readMore: media.load });
    const tagStyles = `
        .laosiji-list-tag {font:inherit;max-width:100%;padding:2px 6px;border:1px solid #8886;border-radius:5px;
            background:transparent;color:inherit;cursor:pointer;white-space:normal;overflow-wrap:anywhere}
        .laosiji-list-tag[aria-expanded="true"] {outline:1px solid currentColor}
        .laosiji-list-tag[data-tag-direction="less"] {border-style:dashed;font-weight:700;color:#ef9898;border-color:currentColor}
        .laosiji-list-tag[data-tag-direction="more"] {color:#a8ebce;border-color:#438c6d}
        .laosiji-list-tag[data-tag-direction="less"]::before {content:"− "}
        .laosiji-list-tag[aria-pressed="true"]::before {content:"✓ "}
        .laosiji-tag-editor {display:flex;flex-wrap:wrap;gap:4px 6px;align-items:center;flex:1 0 100%;
            min-width:0;box-sizing:border-box;border:1px solid #8886;border-radius:5px;padding:4px 6px}
    `;
    const homepage = /^\/(?:[a-z]{2}(?:-[a-z]{2})?\/?)?$/i.test(location.pathname);
    const shelf = document.createElement(home ? 'details' : 'section');
    shelf.id = 'laosiji-recommendations';
    shelf.innerHTML = `
        <style>
            #laosiji-recommendations {margin:0 0 1rem;padding:.25rem 0 0}
            #laosiji-recommendations summary {cursor:pointer;font-weight:600}
            #laosiji-recommendations [data-rec="summary-saved"] {margin-inline-start:.55rem;vertical-align:middle}
            #laosiji-recommendations [data-rec="summary-saved"][hidden] {display:none!important}
            .laosiji-browse-settings {width:min(480px,calc(100% - 24px));max-height:84vh;overflow:auto;
                color:#eef3fa;background:#191f28;border:1px solid #687583;border-radius:8px;padding:14px}
            .laosiji-browse-settings::backdrop {background:#0009}
            .laosiji-browse-settings h2,.laosiji-browse-settings h3 {color:inherit;margin:0 0 6px}
            .laosiji-browse-settings fieldset {border:0;margin:12px 0;padding:5px 0;border-top:1px solid #8886}
            .laosiji-browse-settings legend {padding:0 6px 0 0;font-weight:650}
            .laosiji-browse-settings .laosiji-preset-actions {display:flex;flex-wrap:wrap;gap:6px}
            .laosiji-browse-settings label {display:flex;align-items:center;gap:8px;margin:7px 0}
            .laosiji-browse-settings input,.laosiji-browse-settings select {min-width:auto}
            .laosiji-browse-settings {
                --settings-line:#35414f;--settings-muted:#aab7c5;--settings-panel:#171e26;
                color-scheme:dark;background:#10151b;border-color:#465564;border-radius:14px;padding:16px;
                box-shadow:0 18px 65px #0008;font:14px/1.5 system-ui,-apple-system,"Microsoft YaHei",sans-serif
            }
            .laosiji-browse-settings h2 {font-size:1.18rem;letter-spacing:.015em}
            .laosiji-browse-settings fieldset {margin:10px 0;padding:8px 10px 10px;
                border:1px solid var(--settings-line);background:var(--settings-panel);border-radius:9px;min-inline-size:0}
            .laosiji-browse-settings fieldset p {margin:5px 0;color:var(--settings-muted)}
            .laosiji-browse-settings label {gap:8px;margin:4px 0;padding:3px 0}
            .laosiji-browse-settings button,.laosiji-browse-settings select {border:1px solid #495b6a;border-radius:6px;
                background:#1d2832;color:#edf5fb;padding:4px 8px;max-width:100%}
            .laosiji-browse-settings input[type="checkbox"] {accent-color:#9be6cd}
            .laosiji-browse-settings :focus-visible {outline:2px solid #b7f7e1;outline-offset:2px}
            .laosiji-browse-settings button:disabled {opacity:.45}
            .laosiji-browse-settings [data-scheme-apply]:not(:disabled) {background:#9be6cd;color:#122b24;border-color:#9be6cd;font-weight:700}
            .laosiji-browse-settings .laosiji-scheme-changes {margin:6px 0 8px;padding-inline-start:1.25rem;color:#d8e8f2}
            .laosiji-browse-settings .laosiji-settings-note {margin:0;color:var(--settings-muted)}
            .laosiji-browse-settings footer {display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;padding-top:8px;
                border-top:1px solid var(--settings-line);justify-content:flex-end}
            #laosiji-recommendations .laosiji-local-record-bar {gap:8px;padding:6px 8px;border:1px solid #77889a55;border-radius:8px;
                background:#6c859211}
            #laosiji-recommendations .laosiji-local-record-bar label {display:flex;align-items:center;gap:5px}
            #laosiji-recommendations .laosiji-local-record-bar input {border:1px solid #77889a88;border-radius:6px;
                color:inherit;background:transparent;padding:4px 7px}
            #laosiji-recommendations .laosiji-local-record-bar input::placeholder {color:inherit;opacity:.65}
            #laosiji-recommendations .laosiji-workbench-tabs {display:flex;align-items:center;gap:6px;
                flex-wrap:wrap;margin:.5rem 0;padding-bottom:5px;border-bottom:1px solid #8885}
            #laosiji-recommendations [data-rec="local-record-filters"][hidden] {display:none!important}
            #laosiji-recommendations [data-rec="record-search"] {box-sizing:border-box;max-width:100%;min-width:0;width:14rem}
            #laosiji-recommendations .laosiji-workbench-tabs [aria-pressed="true"] {font-weight:700;border-color:currentColor;background:#8882}
            #laosiji-recommendations .laosiji-workbench-tabs details {margin-left:auto}
            #laosiji-recommendations .laosiji-workbench-tabs details>[data-rec="settings-actions"] {display:flex;gap:5px;flex-wrap:wrap;margin-top:4px}
            #laosiji-recommendations > .laosiji-rec-actions {display:flex;align-items:center;flex-wrap:wrap;gap:6px;margin:.5rem 0}
            #laosiji-recommendations .laosiji-rec-action {background:transparent;color:inherit;border-color:#8887}
            #laosiji-recommendations .laosiji-rec-action:hover {background:#8882;border-color:currentColor}
            #laosiji-recommendations [data-rec="status"]:not(:empty) {font-size:.8rem}
            #laosiji-recommendations .laosiji-rec-secondary {display:flex;gap:4px 12px;align-items:center;flex-wrap:wrap;margin:3px 0}
            #laosiji-recommendations .laosiji-rec-secondary:has(> details[open]) {align-items:flex-start}
            #laosiji-recommendations .laosiji-rec-secondary > details {min-width:0;font-size:.8rem}
            #laosiji-recommendations .laosiji-rec-secondary > details[open] {flex-basis:100%}
            #laosiji-recommendations .laosiji-rec-secondary .laosiji-rec-actions {display:flex;flex-wrap:wrap;gap:4px;margin:4px 0}
            #laosiji-recommendations .laosiji-rec-secondary .laosiji-pref-group {display:flex;flex-wrap:wrap;align-items:center;gap:4px 5px;flex-basis:100%}
            #laosiji-recommendations .laosiji-pref-group[data-direction="less"] button {border-style:dashed}
            #laosiji-recommendations .laosiji-rec-card {display:flex!important;flex-direction:column}
            #laosiji-recommendations .laosiji-rec-card > .javdb-card-link {height:auto!important;flex:1 0 auto}
            .laosiji-list-preferences .laosiji-card-actions {display:flex;flex:1 0 100%;align-items:center;flex-wrap:wrap;
                justify-content:space-between;gap:4px 6px;min-width:0}
            .laosiji-card-actions .laosiji-start-slot {display:flex;align-items:center;flex:0 1 auto;min-width:0}
            .laosiji-list-preferences .laosiji-feedback-actions {display:flex;justify-content:flex-end;align-items:center;
                flex:1 1 auto;min-width:0;flex-wrap:wrap;gap:4px;margin:0}
            .laosiji-card-actions .button {box-sizing:border-box;min-height:28px;line-height:1.25;font-size:12px}
            .laosiji-feedback-actions .button {background:transparent;color:inherit;border-color:#8887;white-space:normal;height:auto}
            .laosiji-feedback-actions .button:hover:not(:disabled) {border-color:currentColor;background:#8882}
            #laosiji-recommendations .laosiji-rec-stars {margin-right:5px;letter-spacing:-1px;
                background:linear-gradient(90deg,#ffb300 var(--laosiji-rec-rating),#888 var(--laosiji-rec-rating));
                background-clip:text;color:transparent}
            #laosiji-recommendations [hidden] {display:none!important}
            .laosiji-discovery-info, .laosiji-discovery-info nav {display:flex;align-items:center;flex-wrap:wrap;gap:4px 10px;min-width:0}
            .laosiji-discovery-info [aria-current="page"] {font-weight:700;text-decoration:underline}
            .laosiji-discovery-info nav {font-size:.82rem}
            .laosiji-detail-tag-preferences, .laosiji-list-preferences, .laosiji-list-tags {
                display:flex;flex-wrap:wrap;align-items:center;gap:4px 6px;min-width:0;
            }
            .laosiji-detail-tag-preferences {flex:1 0 100%;margin-top:.35rem}
            .laosiji-detail-tag-preferences .button {max-width:100%;white-space:normal;height:auto;overflow-wrap:anywhere}
            .javdb-card-grid > .item:has(> .laosiji-list-preferences) {
                display:flex!important;flex-direction:column;height:auto!important;max-height:none!important;min-width:0
            }
            .javdb-card-grid > .item:has(> .laosiji-list-preferences) > a.box {
                flex:1 0 auto;height:auto!important;max-height:none!important
            }
            .laosiji-list-preferences {justify-content:space-between;flex:0 0 auto;padding:6px 8px;font-size:12px;line-height:1.5}
            .laosiji-list-tags {flex:1 0 100%;overflow-wrap:anywhere}
            .laosiji-list-preferences [hidden] {display:none!important}
            .laosiji-actor-preference {margin:2px 4px;white-space:normal}
            .laosiji-actor-preference[aria-pressed="true"] {border-style:dashed}
            .laosiji-list-preferences details {max-width:100%;min-width:0;overflow-wrap:anywhere}
            .laosiji-list-preferences .laosiji-card-metadata {flex:1 0 100%}
            /* Only list cards are compact. Cockpit and detail retain their existing controls. */
            .laosiji-list-dense {gap:3px 4px;padding:3px 6px 4px;align-items:center}
            .laosiji-list-dense .laosiji-list-tags {order:0;gap:3px;flex-wrap:nowrap}
            .laosiji-list-dense .laosiji-list-tags:not(:has(> button)) {display:none}
            .laosiji-list-dense > .laosiji-list-tags > button {
                min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis
            }
            .laosiji-list-dense > .laosiji-list-tags {position:relative}
            .laosiji-list-dense > .laosiji-list-tags .laosiji-tag-editor {
                position:absolute;top:100%;left:0;width:100%;z-index:2;background:#202733;color:#edf1f6
            }
            .javdb-card-grid > .item:has(.laosiji-list-dense) {position:relative}
            .javdb-card-grid > .item:has(.laosiji-list-dense details[open],.laosiji-list-dense .laosiji-tag-editor) {
                z-index:5;overflow:visible!important
            }
            .laosiji-list-dense .laosiji-card-extra-tags {flex-wrap:wrap;margin-bottom:4px}
            .laosiji-list-dense .laosiji-cover-rating {order:1;flex:1 1 auto;min-width:0}
            .laosiji-list-dense .laosiji-cover-rating > div {gap:2px}
            .laosiji-list-dense .laosiji-cover-rating button:not(.laosiji-rating-clear) {min-width:21px;padding:0 3px}
            .laosiji-list-dense .laosiji-cover-rating > span:first-child,
            .laosiji-list-dense .laosiji-cover-rating > span[role="status"]:not([data-error]) {
                position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap
            }
            .laosiji-list-dense > .laosiji-card-metadata {order:1;flex:0 0 auto}
            .laosiji-list-dense .laosiji-card-metadata-body {
                position:absolute;bottom:54px;left:0;right:0;z-index:4;box-sizing:border-box;
                max-height:min(42vh,320px);overflow:auto;overscroll-behavior:contain;padding:8px;
                border:1px solid #677283;border-radius:6px;color:#edf1f6;background:#202733;
            }
            .laosiji-list-dense .laosiji-card-metadata-body a {color:#9cd2ff}
            .laosiji-list-dense .laosiji-card-metadata-body .laosiji-card-stills > div {margin-top:4px}
            .laosiji-list-dense > .laosiji-card-metadata > summary {min-height:24px;line-height:24px;white-space:nowrap}
            .laosiji-list-dense .laosiji-card-actions {order:2;gap:2px 4px}
            .laosiji-list-dense .laosiji-feedback-actions {gap:2px}
            .laosiji-list-dense .laosiji-card-actions .button {min-height:26px;padding:2px 4px}
            .laosiji-list-dense .laosiji-card-evidence {margin:4px 0 0;padding-top:4px;border-top:1px solid #8885}
            .laosiji-list-dense .laosiji-card-evidence ul {padding-inline-start:1.4em;margin:.2em 0}
            .javdb-card-grid .item > .laosiji-compact-tools {display:flex;justify-content:flex-end;padding:0 6px;min-height:0}
            .javdb-card-grid .item > .laosiji-compact-tools:empty {display:none}
            .laosiji-result-filtered, .javdb-card-grid > .item.laosiji-result-filtered:has(> .laosiji-list-preferences) {display:none!important}
            .laosiji-cockpit-start {display:inline-flex;align-items:center;justify-content:center;gap:4px;
                background:transparent;color:inherit;border-color:#8887;max-width:100%;white-space:normal;height:auto}
            .laosiji-cockpit-start:not([hidden])::before {content:"";flex:0 0 auto;border-left:6px solid currentColor;
                border-block:4px solid transparent}
            .laosiji-cockpit-start:hover {border-color:currentColor;background:#8882}
            .laosiji-feedback-notice[hidden] {display:none!important}
            .laosiji-feedback-notice {position:fixed;bottom:max(12px,env(safe-area-inset-bottom));left:50%;transform:translateX(-50%);
                z-index:10000089;display:flex;align-items:center;gap:8px;padding:8px 12px;border:1px solid #737b87;border-radius:8px;
                background:#202733;color:#fff;box-shadow:0 2px 12px #0005;max-width:calc(100vw - 24px);box-sizing:border-box}
            [data-laosiji-result-filters] {display:flex;align-items:center;flex-wrap:wrap;gap:6px;padding:4px 0}
            [data-laosiji-result-filters][hidden] {display:none!important}
            [data-laosiji-result-filters] [aria-pressed="true"] {outline:2px solid currentColor;outline-offset:-2px}
            .laosiji-card-metadata summary,.laosiji-card-stills summary {cursor:pointer;font-size:12px!important;font-weight:500!important;line-height:1.6}
            .laosiji-card-stills[open] {flex:1 0 100%}
            .laosiji-card-stills > div {display:flex;gap:4px;flex-wrap:wrap}
            .laosiji-card-stills img {width:100%;height:auto;object-fit:contain;pointer-events:none}
            .laosiji-still-tools {display:flex;justify-content:space-between;gap:8px;width:100%}
            .laosiji-still-tools button {background:transparent;color:inherit;border:1px solid #8886;border-radius:4px}
            .laosiji-cast {margin:4px 0}
            .laosiji-cover-rating {flex:1 0 100%;font-size:12px;line-height:1.45}
            .laosiji-cover-rating > div {display:flex;flex-wrap:wrap;gap:4px;align-items:center}
            .laosiji-cover-rating button {background:transparent;color:inherit;border-color:#8887;min-height:24px;padding:2px 5px}
            .laosiji-cover-rating button[aria-pressed="true"] {color:#fbbf24;border-color:currentColor}
            .laosiji-cover-rating button[hidden], .laosiji-cover-rating[hidden] {display:none!important}
            .laosiji-list-tag,.laosiji-load-metadata {font:inherit;max-width:100%;padding:2px 6px;border:1px solid #8886;
                border-radius:5px;background:transparent;color:inherit;cursor:pointer;white-space:normal;overflow-wrap:anywhere}
            .laosiji-list-tag:hover,.laosiji-load-metadata:hover {background:#8882}
            .laosiji-list-preferences button:disabled {opacity:.65;cursor:default}
            .laosiji-detail-tag-preferences [aria-pressed="true"], .laosiji-list-preferences [aria-pressed="true"] {
                background:#157454;color:#fff;border-color:#157454;font-weight:700
            }
            ${tagStyles}
            #laosiji-recommendations {
                --laosiji-workspace-bg:#f7f9fc;--laosiji-workspace-raised:#fff;--laosiji-workspace-line:#d6dfe8;
                --laosiji-workspace-muted:#526375;--laosiji-workspace-accent:#146147;--laosiji-workspace-on:#e1f3eb;
                box-sizing:border-box;min-width:0;border:1px solid var(--laosiji-workspace-line);
                border-radius:12px;padding:10px 12px;background:var(--laosiji-workspace-bg)
            }
            html[data-theme="dark"] #laosiji-recommendations {
                --laosiji-workspace-bg:#131920;--laosiji-workspace-raised:#1a232c;--laosiji-workspace-line:#354351;
                --laosiji-workspace-muted:#aab9c7;--laosiji-workspace-accent:#a2ebd1;--laosiji-workspace-on:#19392f
            }
            #laosiji-recommendations > :is(summary,.laosiji-workbench-title) {
                color:inherit;font-size:.96rem;font-weight:720;line-height:1.55;min-height:30px;letter-spacing:.01em
            }
            #laosiji-recommendations > .laosiji-workbench-tabs:not(.laosiji-local-record-bar) {
                margin:6px 0 7px;padding:5px 0;border-color:var(--laosiji-workspace-line)
            }
            #laosiji-recommendations .laosiji-rec-action {
                background:var(--laosiji-workspace-raised);border-color:var(--laosiji-workspace-line);border-radius:7px;box-shadow:none
            }
            #laosiji-recommendations :is([data-rec="summary-saved"],[data-rec="resume"],[data-rec="cockpit"],
              [data-rec="recommended"][aria-pressed="true"],[data-rec="saved"][aria-pressed="true"]) {
                background:var(--laosiji-workspace-on);color:var(--laosiji-workspace-accent);font-weight:680
            }
            #laosiji-recommendations .laosiji-rec-secondary {color:var(--laosiji-workspace-muted)}
            #laosiji-recommendations .laosiji-local-record-bar {border-color:var(--laosiji-workspace-line);background:var(--laosiji-workspace-raised)}
            #laosiji-recommendations [data-rec="settings"] {position:relative;color:var(--laosiji-workspace-muted)}
            #laosiji-recommendations [data-rec="settings-actions"] {padding:4px;border-radius:8px}
            #laosiji-recommendations [data-rec="cards"] {min-width:0}
            #laosiji-recommendations .laosiji-actor-picker {display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:4px 0 8px}
            #laosiji-recommendations .laosiji-actor-picker select {max-width:100%;color:inherit;background:var(--laosiji-workspace-raised);
                padding:6px 8px;border:1px solid var(--laosiji-workspace-border);border-radius:6px}
            #laosiji-recommendations .laosiji-actor-picker [aria-pressed="true"] {font-weight:700;outline:1px solid currentColor}
            #laosiji-recommendations .laosiji-actor-results {display:grid;gap:6px}
            #laosiji-recommendations .laosiji-actor-result {display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px;
                justify-content:space-between;min-width:0;padding:8px;border:1px solid var(--laosiji-workspace-border);border-radius:8px}
            #laosiji-recommendations .laosiji-actor-result .actor-summary {flex:1 1 160px;min-width:0}
            #laosiji-recommendations .laosiji-actor-result .actor-actions {display:flex;flex-wrap:wrap;gap:6px}
            #laosiji-recommendations .laosiji-actor-result strong {display:block;overflow-wrap:anywhere}
            #laosiji-recommendations .laosiji-actor-result small {display:block;color:var(--laosiji-workspace-muted);line-height:1.4}


            [data-laosiji-result-filters] {box-sizing:border-box;border:1px solid #76879b55;border-radius:9px;
                padding:5px 7px;margin-bottom:8px;background:#7590a412;min-width:0}
            [data-laosiji-result-filters] > [role="status"] {font-size:12px;opacity:.8}
            [data-laosiji-result-filters] button {border-radius:6px}
            [data-laosiji-result-filters] button[aria-pressed="true"] {color:#146147;background:#e1f3eb;outline:0;border-color:#67a08b;font-weight:680}
            html[data-theme="dark"] [data-laosiji-result-filters] button[aria-pressed="true"] {color:#a2ebd1;background:#19392f}
            .laosiji-list-preferences:not(#laosiji-recommendation-cockpit *) .laosiji-cockpit-start {
                border-color:#7d9aab88;border-radius:6px
            }
            .laosiji-list-preferences:not(#laosiji-recommendation-cockpit *) .laosiji-feedback-actions button {border-radius:6px}
            html:not([data-theme="dark"]) .laosiji-list-preferences:not(#laosiji-recommendation-cockpit *) .laosiji-list-tag[data-tag-direction="less"] {color:#8b353a}
            html:not([data-theme="dark"]) .laosiji-list-preferences:not(#laosiji-recommendation-cockpit *) .laosiji-list-tag[data-tag-direction="more"] {color:#146147}
            #laosiji-recommendations :is(button,a,input,select,summary):focus-visible,
            [data-laosiji-result-filters] button:focus-visible {outline:2px solid #1b8d69;outline-offset:2px}
            @media(max-width:560px) {
                #laosiji-recommendations {padding:7px 8px;border-radius:9px}
                #laosiji-recommendations .laosiji-rec-actions {gap:4px}
                #laosiji-recommendations [data-rec="cards"] {display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))!important;
                    gap:7px;width:100%;align-items:stretch}
                #laosiji-recommendations [data-rec="cards"] > .laosiji-rec-card {min-width:0;max-width:none!important}
                [data-laosiji-result-filters] > [role="status"] {flex-basis:100%}
            }
        </style>
        ${home ? `<summary>${homepage ? '浏览工作台' : '本页推荐与待看'}<button type="button" class="button is-small laosiji-rec-action" data-rec="summary-saved" hidden>待看</button></summary>` : '<strong class="laosiji-workbench-title">相似作品与待看</strong>'}
        <div class="laosiji-workbench-tabs">
            <button type="button" class="button is-small laosiji-rec-action" data-rec="recommended" aria-pressed="true">推荐</button>
            <button type="button" class="button is-small laosiji-rec-action" data-rec="actor-discover" aria-pressed="false">演员推荐</button>
            <button type="button" class="button is-small laosiji-rec-action" data-rec="saved" aria-pressed="false">待看</button>
            <button type="button" class="button is-small laosiji-rec-action" data-rec="native-cockpit" hidden>驾驶舱浏览本页</button>
            <details data-rec="settings">
                <summary>偏好与设置</summary>
                <div data-rec="settings-actions">
                    <button type="button" class="button is-small laosiji-rec-action" data-rec="browse-settings">浏览与推荐设置</button>
                    <button type="button" class="button is-small laosiji-rec-action" data-rec="enable"></button>
                    <button type="button" class="button is-small laosiji-rec-action" data-rec="reset">清除浏览学习记录</button>
                </div>
            </details>
        </div>
        <div class="laosiji-rec-actions">
            <a class="button is-small laosiji-rec-action" data-rec="discover" href="#laosiji-recommendations">进入推荐页</a>
            <button type="button" class="button is-small laosiji-rec-action" data-rec="cockpit">推荐驾驶舱</button>
            <button type="button" class="button is-small laosiji-rec-action" data-rec="scope" aria-pressed="true">仅当前页</button>
            <button type="button" class="button is-small laosiji-rec-action" data-rec="list-preference" hidden>偏好此片单</button>
            <button type="button" class="button is-small laosiji-rec-action" data-rec="apply-tags" hidden>按新偏好重排</button>
            <button type="button" class="button is-small laosiji-rec-action" data-rec="refresh">换一批</button>
            <button type="button" class="button is-small laosiji-rec-action" data-rec="resume" hidden>继续待看</button>
            <button type="button" class="button is-small laosiji-rec-action" data-rec="library" hidden>资源管理</button>
            <button type="button" class="button is-small laosiji-rec-action" data-rec="empty-next" hidden></button>
            <button type="button" class="button is-small laosiji-rec-action" data-rec="undo" hidden>撤销</button>
        </div>
        <div class="laosiji-workbench-tabs laosiji-local-record-bar" data-rec="local-record-filters" hidden>
            <label>记录 <select data-rec="record-kind" aria-label="本机记录类型">
                <option value="pending">待看</option><option value="watched">已看</option><option value="rated">已评分</option>
            </select></label>
            <input type="search" data-rec="record-search" aria-label="搜索本机记录" placeholder="搜编号、标题、演员">
        </div>
        <div class="laosiji-rec-secondary">
            <details data-rec="preferences-drawer" hidden>
                <summary data-rec="preferences-summary">类别偏好</summary>
                <div data-rec="tag-preferences" class="laosiji-rec-actions" role="group" aria-label="已选推荐类别"></div>
            </details>
            <details data-rec="discover-drawer">
                <summary>发现入口</summary>
                <div class="laosiji-discovery-info">
                    <span data-rec="context"></span>
                    <button type="button" class="button is-small laosiji-rec-action" data-rec="search" hidden>站内搜索</button>
                    <nav data-rec="sources" aria-label="原生发现入口"></nav>
                    <button type="button" class="button is-small laosiji-rec-action" data-rec="favorite-cockpit" hidden>驾驶舱看收藏</button>
                    <small data-rec="favorite-source-status" hidden></small>
                    <div data-rec="actor-library" class="laosiji-discovery-info" hidden>
                        <select data-rec="actor-library-choice" aria-label="选择收藏演员"></select>
                        <button type="button" class="button is-small laosiji-rec-action" data-rec="actor-cockpit">驾驶舱看演员作品</button>
                        <small data-rec="actor-library-status" role="status"></small>
                    </div>
                </div>
                <div class="laosiji-rec-actions" data-rec="actors" aria-label="推荐演员" hidden></div>
            </details>
            <small data-rec="status" role="status"></small>
        </div>
        <div data-rec="detail-rating" hidden></div>
        <section data-rec="actor-discovery" hidden aria-label="演员推荐">
            <div class="laosiji-actor-picker" role="group" aria-label="演员推荐方式">
                <button type="button" class="button is-small laosiji-rec-action" data-rec="actor-for-you" aria-pressed="true">为你推荐</button>
                <button type="button" class="button is-small laosiji-rec-action" data-rec="actor-similar" aria-pressed="false">找类似</button>
                <label>范围 <select data-rec="actor-scope" aria-label="演员范围">
                    <option value="female">女演员</option><option value="all">不限</option>
                </select></label>
            </div>
            <div class="laosiji-actor-picker" data-rec="actor-reference" hidden>
                <label>参照演员 <select data-rec="actor-anchor" aria-label="参照演员"></select></label>
            </div>
            <h3 data-rec="actor-title"></h3>
            <div data-rec="actor-results"></div>
        </section>
        <div data-rec="cards" class="jav-card-grid javdb-card-grid"></div>`;
    const get = name => shelf.querySelector(`[data-rec="${name}"]`);
    const cards = get('cards');
    const filters = document.createElement('nav');
    filters.setAttribute('data-laosiji-result-filters', '');
    filters.setAttribute('aria-label', '本页结果筛选');
    filters.hidden = true;
    const filterStatus = document.createElement('span');
    filterStatus.setAttribute('role', 'status');
    const filterButtons = new Map(Object.entries({all:'全部已加载',saved:'只看待看',preview:'只看已有预览'}).map(([key, label]) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'button is-small';
        button.textContent = label;
        button.onclick = () => {
            if (resultFilter === key) return;
            if (key === 'preview') for (const [code, expires] of previewCacheIndex) {
                if (expires <= Date.now()) previewCacheIndex.delete(code);
            }
            resultFilter = key;
            render();
        };
        filters.append(button);
        return [key, button];
    }));
    filters.append(filterStatus);
    const networkSeen = new Set();
    let view = 'recommended', actorMode = 'picks', actorAnchor = '', actorScope = 'female';
    const boardIntentKey = 'laosijiCockpitBoardIntent.v1';
    let autoBoardEntry;
    const pendingResumeKey = 'laosijiRecommendations.pendingResume.v1';
    function pendingResume() {
        try {
            const code = model.workCode(GM_getValue(pendingResumeKey, ''));
            return /^[A-Z0-9][A-Z0-9-]{1,47}$/.test(code) ? code : '';
        } catch { return ''; }
    }
    let resumeCode = pendingResume();
    let resetMessage = '';
    let lastFeedback;
    let feedbackTimer;
    let resultFilter = 'all';
    let ordinarySequence = [];
    let filterable = false;
    const previewCacheIndex = new Map(), previewCacheQueue = new Set();
    let indexingPreview = false, previewIndexRevision = 0, lastPreviewRecheck = -Infinity;
    const feedbackNotice = document.createElement('aside');
    feedbackNotice.className = 'laosiji-feedback-notice';
    feedbackNotice.hidden = true;
    const feedbackText = document.createElement('span');
    feedbackText.setAttribute('role', 'status');
    const quickUndo = document.createElement('button');
    quickUndo.type = 'button';
    quickUndo.className = 'button is-small';
    quickUndo.textContent = '撤销';
    const quickViewSaved = document.createElement('button');
    quickViewSaved.type = 'button';
    quickViewSaved.className = 'button is-small';
    quickViewSaved.textContent = '查看待看';
    quickViewSaved.hidden = true;
    quickViewSaved.onclick = () => { clearFeedbackNotice(); laosijiOpenBrowseWorkbench?.(); };
    feedbackNotice.append(feedbackText, quickViewSaved, quickUndo);
    quickUndo.onclick = () => undoFeedback();
    let tagsChanged = false;
    let exposed = new Set();
    let refreshTimer;
    let pendingSources = 0;
    let currentCodes = new Set();
    let excludedBatch = new Set();
    let available = new Set();
    let discovery;
    let sourceIdentity;
    let dedicated = location.hash === '#laosiji-recommendations';
    let pageOnly = home && !homepage;
    let previousCards = '';
    let stable = false;
    let pageContext;
    let cockpit;
    const visibleCards = new Map();
    const exposureObserver = new IntersectionObserver(entries => {
        for (const entry of entries) {
            if (entry.intersectionRatio >= 0.5) visibleCards.set(entry.target, performance.now());
            else visibleCards.delete(entry.target);
        }
    }, { threshold: 0.5 });
    const coverIntents = home && warmPreview ? laosijiPreviewIntent({
        warm:warmPreview, prune:prunePreview, enabled:() => model.config().enabled && !cockpit?.isOpen(),
    }) : null;
    if (coverIntents) {
        function intentFor(event) {
            const cover = event.target.closest?.('.javdb-cover-frame, .jav-card-cover, .cover');
            const card = cover?.closest('.item');
            const ordinaryList = list();
            if (!card || card.classList.contains('laosiji-result-filtered')
                || card.parentElement !== cards && card.parentElement !== ordinaryList) return null;
            const work = card._laosijiRecommendation || readCard(card, location.href);
            return work && !isBlocked(work) ? {cover, card, code:work.code} : null;
        }
        function onCoverEvent(event) {
            if (cockpit?.isOpen() || (event.type !== 'click' && event.pointerType === 'touch')) return;
            const item = intentFor(event);
            if (!item || event.relatedTarget instanceof Node && item.cover.contains(event.relatedTarget)) return;
            const live = () => item.card.isConnected && !item.card.classList.contains('laosiji-result-filtered');
            if (event.type === 'pointerout') coverIntents.leave(item.code);
            else if (event.type === 'pointerover' && model.browseOptions().coverHoverWarm) coverIntents.enter(item.code, live);
            else if (event.type === 'click' && !event.button && model.browseOptions().coverClickWarm) coverIntents.click(item.code, live);
        }
        for (const type of ['pointerover','pointerout','click']) document.addEventListener(type, onCoverEvent, true);
        document.addEventListener('visibilitychange', () => { if (document.hidden) coverIntents.suspend(); });
    }
    const library = () => resource.getState('javdb');
    const isBlocked = work => Boolean(work && resource.isWorkBlacklisted(work, library()));

    function isPendingCode(code, epoch) {
        const read = type => GM_getValue(model.dataKey(epoch, type, code), null);
        const saved = read('saved'), watch = read('watch'), feedback = read('feedback');
        return model.pendingSaved({saved: saved ? [saved] : [], watch: watch ? [watch] : [],
            feedback: feedback ? [feedback] : []}).some(item => item.code === code);
    }

    function filterPending(order, limit = order.length) {
        const {enabled, epoch} = model.config();
        if (!enabled || limit <= 0) return [];
        const state = library();
        const eligible = [];
        for (const work of order) {
            if (!work.url || resource.isWorkBlacklisted(work, state) || !isPendingCode(work.code, epoch)) continue;
            eligible.push(work);
            if (eligible.length >= limit) break;
        }
        return eligible;
    }

    function readPendingOrder() {
        const {enabled, epoch} = model.config();
        if (!enabled) return [];
        const state = library();
        const prefix = model.dataKey(epoch, 'saved', '');
        const oldPrefix = model.dataKey(epoch, 'feedback', '');
        const codes = new Set();
        for (const key of GM_listValues()) {
            if (key.startsWith(prefix)) codes.add(key.slice(prefix.length));
            // Older installs may still have saves in the feedback group.
            else if (key.startsWith(oldPrefix) && GM_getValue(key, null)?.action === 'save') codes.add(key.slice(oldPrefix.length));
        }
        const order = [];
        for (const code of codes) {
            if (!isPendingCode(code, epoch)) continue;
            const work = GM_getValue(model.dataKey(epoch, 'work', code), null);
            if (work?.url && !resource.isWorkBlacklisted(work, state)) {
                const saved = GM_getValue(model.dataKey(epoch, 'saved', code), null)
                    || GM_getValue(model.dataKey(epoch, 'feedback', code), null);
                order.push({work, at: saved?.updatedAt || 0});
            }
        }
        return order.sort((a,b) => b.at - a.at).map(item => item.work);
    }

    function workUrl(value, base) {
        const href = model.absoluteUrl(value, base);
        if (!href) return '';
        const url = new URL(href);
        return /^(?:www\.)?javdb\d*\.com$/i.test(url.hostname) && /^\/v\/[^/]+\/?$/.test(url.pathname)
            ? new URL(url.pathname, location.origin).href : '';
    }

    function readCard(card, base, metadata = {}) {
        const url = workUrl(card.querySelector('a[href*="/v/"]')?.getAttribute('href'), base);
        const code = model.workCode(getCode(card));
        if (!url || !code) return null;
        const titleNode = card.querySelector('.javdb-card-headline, .video-title, .javdb-card-title');
        const title = model.clean(titleNode?.querySelector('.javdb-card-title-text')?.textContent || titleNode?.textContent);
        const image = card.querySelector('.cover img, img:not(.laosiji-list-preferences img)');
        const genders = {};
        const actors = cardMetadata.readActors(card, genders);
        const actorLabels = { ...metadata.actorLabels, ...actors };
        return {
            ...metadata, actorLabels, actorGenders: model.mergeActorGenders(metadata.actorGenders, genders),
            actorNames: model.names([...(metadata.actorNames || []), ...Object.values(actors)]),
            actorIds: model.names([...(metadata.actorIds || []), ...Object.keys(actors)]),
            tags: model.categoryNames([...(metadata.tags || []), ...model.categories(card).map(anchor => anchor.textContent)]),
            code, url, title: title.toUpperCase().startsWith(code) ? title.slice(code.length).trim() : title,
            cover: model.absoluteUrl(image?.dataset.src || image?.getAttribute('src'), base),
            ...readQuality(card),
        };
    }

    function readListContext() {
        const [, group, id] = location.pathname.split('/');
        const current = { code: '' };
        const name = model.clean(document.querySelector('.actor-section-name, .actor-name, h1, .title.is-4')?.textContent);
        if (group === 'lists' && /^[A-Za-z0-9_-]+$/.test(id || '') && name) {
            current.list = { id, title: name };
        }
        if (group === 'actors' && /^[a-z0-9_-]{1,40}$/i.test(id || '')) {
            current.actorIds = [id];
            const profile = model.actorMetadata(document.querySelector('.actor-section-name, .actor-name'));
            if (profile.name) {
                current.actorNames = [profile.name];
                current.actorLabels = { [id]: profile.name };
            }
            if (profile.gender) current.actorGenders = { [id]: profile.gender };
        }
        if (group === 'series' && id && name) current.series = name;
        if (group === 'makers' && id && name) current.maker = name;
        if (group === 'tags') {
            const filters = new URLSearchParams(location.search);
            current.tags = model.names([...document.querySelectorAll('a[href*="/tags?"]')]
                .filter(anchor => {
                    const params = new URL(anchor.href).searchParams;
                    return anchor.matches('.is-active, .active, .is-selected, .selected, .tag.is-info, [aria-current="true"], [aria-pressed="true"], .is-active > a')
                        && [...params].some(([key, value]) => /^c\d+$/.test(key) && value && filters.get(key) === value);
                }).map(anchor => anchor.textContent).filter(value => !/^全[部选選]$/.test(value.trim())));
        }
        return current;
    }

    function syncListPreference(current, epoch) {
        const button = get('list-preference');
        const list = current?.list;
        button.hidden = !list;
        if (!list) return;
        const key = model.dataKey(epoch, 'list', list.id);
        const previous = GM_getValue(key, null);
        const siteFavorite = [...document.querySelectorAll('button, a.button, input[type="submit"]')]
            .some(node => !shelf.contains(node) && node.getClientRects().length
                && /^(?:取消收[藏蔵]|取消珍[藏蔵]|unfavou?rite|remove from favou?rites)$/i
                    .test(model.clean(node.textContent || node.value || node.getAttribute('aria-label'))));
        const preferred = previous?.manual ? previous.preferred : siteFavorite;
        if (!previous?.manual && (preferred || previous?.preferred) && (previous?.preferred !== preferred || previous?.title !== list.title)) {
            GM_setValue(key, { code: list.id, title: list.title, preferred, updatedAt: Date.now() });
        }
        button.setAttribute('aria-pressed', String(preferred));
        button.textContent = preferred ? '已偏好此片单' : '偏好此片单';
        button.onclick = () => {
            if (model.config().epoch !== epoch || !model.config().enabled) return;
            GM_setValue(key, { code: list.id, title: list.title, preferred: !preferred, manual: true, updatedAt: Date.now() });
            stable = true;
            render();
        };
    }

    function readQuality(element) {
        const score = readScore(element);
        const text = element.querySelector('.javdb-card-score, .score, .review-count, .comment-count')?.textContent || '';
        const count = (value) => Number((value || '').replace(/[,，]/g, '')) || undefined;
        const votes = score.votes || count(text.match(/([\d,，]+)\s*(?:人\s*(?:评价|評價|評分|评分)|ratings?)/i)?.[1]);
        const reviewText = element.querySelector('.review-count, .comment-count')?.textContent || text;
        const reviews = count(reviewText.match(/([\d,，]+)\s*(?:(?:条|則|则|條)\s*)?(?:评论|評論|短评|短評|reviews?|comments?)/i)?.[1]);
        return { rating: score.rating >= 0 && score.rating <= 5 ? score.rating : null, votes, reviews };
    }

    function readDetailFacts(panel) {
        const labels = [
            [/^(?:日[期]|發行日|发行日|上映日期)$/, '日期'],
            [/^(?:時長|时长|播放時長|播放时长|片長|片长)$/, '时长'],
            [/^(?:導演|导演)$/, '导演', 'directors'],
            [/^(?:片商|製作商|制作商)$/, '片商', 'makers'],
            [/^(?:發行|发行|發行商|发行商)$/, '发行', 'publishers'],
            [/^(?:系列)$/, '系列', 'series'],
            [/^(?:評分|评分)$/, '站点评分'],
        ];
        const result = new Map();
        for (const row of panel.querySelectorAll('.panel-block, .field')) {
            const heading = row.querySelector('strong, .label');
            const field = model.clean(heading?.textContent).replace(/[：:]$/, '');
            const spec = labels.find(([pattern]) => pattern.test(field));
            if (!spec || result.has(spec[1])) continue;
            const node = row.querySelector('.value') || heading?.nextElementSibling;
            const text = model.clean(node?.textContent);
            if (!text) continue;
            const rawHref = node?.querySelector('a[href]')?.getAttribute('href') || node?.getAttribute('href');
            const href = spec[2] ? model.absoluteUrl(rawHref) : '';
            const url = href ? new URL(href) : null;
            result.set(spec[1], { label:spec[1], text, href:url?.origin === location.origin
                && url.pathname.startsWith('/' + spec[2] + '/') ? url.href : '' });
        }
        return [...result.values()];
    }

    function readDetail(doc, url, fallbackCode) {
        const panel = doc.querySelector('.movie-panel-info, .video-panel');
        if (!panel) return null;
        const code = model.workCode(doc === document ? detailCode() : panelCode?.(panel) || fallbackCode || getCode(panel));
        if (!code) return null;
        const actorGenders = {};
        const actorLabels = cardMetadata.readActors(panel, actorGenders);
        const genreLinks = model.categories(panel);
        const title = doc.querySelector('meta[property="og:title"]')?.content || doc.querySelector('.title.is-4, h1, h2.title')?.textContent;
        return {
            code, url, title: model.clean(title),
            cover: model.absoluteUrl(doc.querySelector('meta[property="og:image"]')?.content, url),
            actorNames: model.names(Object.values(actorLabels)),
            actorIds: Object.keys(actorLabels),
            actorLabels, actorGenders,
            tags: model.categoryNames(genreLinks.map(anchor => anchor.textContent)),
            tagsAuthoritative: genreLinks.length > 0,
            detailFacts: readDetailFacts(panel),
            series: model.clean(panel.querySelector('a[href*="/series/"]')?.textContent),
            maker: model.clean(panel.querySelector('a[href*="/makers/"]')?.textContent),
            ...readQuality(panel),
            genreUrl: model.absoluteUrl(genreLinks[0]?.getAttribute('href'), url),
        };
    }

    function favoritesFrom(state, works) {
        const flags = new Map();
        for (const item of Object.values(state.works || {})) {
            const code = model.workCode(item.code);
            if (!code) continue;
            const old = works.get(code);
            const actorNames = model.names([...(item.actorNames || []), ...(item.actorIds || []).map(id => state.actors?.[id]?.name)]);
            works.set(code, model.mergeWork(old, {
                code, url: old?.url || workUrl(item.url),
                title: item.title, cover: model.absoluteUrl(item.cover),
                actorNames, actorIds: item.actorIds, tags: item.tags, series: item.series, maker: item.maker,
                actorLabels: Object.fromEntries((item.actorIds || []).filter(id => state.actors?.[id]?.name)
                    .map(id => [id, state.actors[id].name])),
            }));
            flags.set(code, resource.getWorkFlags(item));
        }
        return flags;
    }

    function libraryFavorites(state, works, flags) {
        const eligible = new Map();
        let missing = 0;
        const time = value => Number(value) || Date.parse(value || '') || 0;
        for (const item of Object.values(state.works || {})) {
            const code = model.workCode(item?.code);
            if (!code || eligible.has(code) || !flags.get(code)?.favorite) continue;
            const work = works.get(code);
            if (!work || isBlocked(work) || flags.get(code)?.blocked) continue;
            // Only open a verified local detail route. Never turn a code or a search URL into a guessed detail link.
            const url = [work.url, item.url].find(value => {
                try { return new URL(value).origin === location.origin && !!workUrl(value); } catch { return false; }
            });
            if (!url) { missing++; continue; }
            eligible.set(code, {work:{...work,url:workUrl(url)},at:time(item.createdAt || item.lastSeenAt)});
        }
        return {
            order: [...eligible.values()].sort((a,b) => b.at - a.at || a.work.code.localeCompare(b.work.code)).map(item => item.work),
            missing,
        };
    }

    function showLibrarySource(snapshot) {
        const entry = get('favorite-cockpit');
        const notice = get('favorite-source-status');
        if (!home || !get('discover-drawer').open || !model.config().enabled) {
            entry.hidden = notice.hidden = true;
            return;
        }
        function read(fromRender) {
            const state = fromRender?.state || library();
            const works = fromRender?.works || new Map(model.collectData(model.config().epoch).work.map(work => [work.code, work]));
            return libraryFavorites(state, works, fromRender?.flags || favoritesFrom(state, works));
        }
        const collection = read(snapshot);
        entry.hidden = !collection.order.length;
        entry.textContent = '驾驶舱看收藏' + (collection.order.length ? ` · ${collection.order.length}` : '');
        notice.hidden = !collection.missing;
        notice.textContent = collection.missing ? `${collection.missing} 部收藏尚无站内详情链接` : '';
        entry.onclick = () => {
            if (!model.config().enabled) return;
            const now = read();
            if (!now.order.length) { render(); return; }
            launchCockpit({order:now.order, current:0, library:true, title:'资源库收藏 · 最近入库在前',
                restore:() => (entry.hidden ? get('discover-drawer').querySelector('summary') : entry)?.focus({preventScroll:true})});
        };
    }

    function syncActorLibrary(snapshot) {
        const panel = get('actor-library');
        const choice = get('actor-library-choice');
        const trigger = get('actor-cockpit');
        const status = get('actor-library-status');
        if (!home || !get('discover-drawer').open || !model.config().enabled) { panel.hidden = true; return; }
        function read(fromRender) {
            const state = fromRender?.state || library();
            const cached = fromRender?.works || new Map(model.collectData(model.config().epoch).work.map(work => [work.code, work]));
            const flags = fromRender?.flags || favoritesFrom(state, cached);
            const actors = new Map();
            for (const actor of actorSources(state, [], null).actors) {
                const id = String(actor?.starId || '');
                const label = model.clean(actor?.name);
                if (/^[a-z0-9_-]{1,40}$/i.test(id) && label && !actors.has(id)) actors.set(id, {label,order:[],missing:0});
            }
            if (!actors.size) return actors;
            const byDate = [...cached.values()].sort((a,b) =>
                (Number(b.updatedAt) || 0) - (Number(a.updatedAt) || 0) || a.code.localeCompare(b.code));
            for (const work of byDate) {
                const ids = new Set([...(work.actorIds || []), ...Object.keys(work.actorLabels || {})]);
                if (![...ids].some(id => actors.has(id)) || flags.get(work.code)?.blocked || isBlocked(work)) continue;
                const url = workUrl(work.url);
                for (const id of ids) {
                    const row = actors.get(id);
                    if (!row) continue;
                    if (url) row.order.push({...work,url});
                    else row.missing++;
                }
            }
            return actors;
        }
        const actors = read(snapshot);
        panel.hidden = !actors.size;
        if (!actors.size) return;
        const signature = JSON.stringify([...actors].map(([id,row]) => [id,row.label,row.order.length]));
        if (choice.dataset.signature !== signature) {
            const previous = choice.value;
            choice.replaceChildren(...[...actors].map(([id, row]) => {
                const option = document.createElement('option');
                option.value = id;
                option.textContent = row.label + (row.order.length ? ` · ${row.order.length} 部` : ' · 暂无本机作品');
                return option;
            }));
            choice.value = actors.has(previous) ? previous : actors.keys().next().value;
            choice.dataset.signature = signature;
        }
        function describe() {
            const row = actors.get(choice.value);
            trigger.disabled = !row?.order.length;
            status.textContent = row?.order.length
                ? `只浏览本机已关联的作品${row.missing ? `，另有 ${row.missing} 部缺详情链接` : ''}`
                : '本机暂无可打开的关联作品；可从原站演员页浏览，不会自动补抓。';
        }
        choice.onchange = describe;
        describe();
        trigger.onclick = () => {
            if (!model.config().enabled) return;
            const row = read().get(choice.value);
            if (!row?.order.length) { syncActorLibrary(); return; }
            launchCockpit({order:row.order, current:0, library:true, title:`资源库演员 · ${row.label}`,
                restore:() => (trigger.disabled || panel.hidden ? get('discover-drawer').querySelector('summary') : trigger)?.focus({preventScroll:true})});
        };
    }
    function syncLibrarySources(snapshot) {
        if (!snapshot && home && get('discover-drawer').open) {
            const config = model.config();
            if (config.enabled) {
                const state = library();
                const works = new Map(model.collectData(config.epoch).work.map(work => [work.code, work]));
                snapshot = {state,works,flags:favoritesFrom(state, works)};
            }
        }
        showLibrarySource(snapshot);
        syncActorLibrary(snapshot);
    }
    get('discover-drawer').ontoggle = () => syncLibrarySources();

    function actorSources(state, favoriteWorks, current) {
        const actors = Object.values(state.actors || {}).filter(actor => actor.collectionOrder > 0 || actor.isFavorite
            || actor.flags?.favorite || actor.favorite).sort((a, b) => (a.collectionOrder || Infinity) - (b.collectionOrder || Infinity));
        const profiles = new Map();
        for (const work of [current, ...favoriteWorks]) {
            for (const [index, id] of (work?.actorIds || []).entries()) {
                if (!profiles.has(id)) profiles.set(id, { starId: id, name: work.actorNames?.[index] || '' });
            }
        }
        for (const actor of actors) if (actor.starId) profiles.set(actor.starId, actor);
        return { actors, sources: [...profiles.values()].slice(0, 2) };
    }

    async function loadSource(href, epoch, consume) {
        href = model.absoluteUrl(href);
        if (!href || new URL(href).origin !== location.origin || networkSeen.has(href) || networkSeen.size >= 9) return;
        networkSeen.add(href);
        pendingSources++;
        try {
            const response = await fetch(href, { credentials: 'same-origin', signal: AbortSignal.timeout(7000) });
            if (!response.ok || new URL(response.url).origin !== location.origin) return;
            if (!/^(?:text\/html|application\/xhtml\+xml)/i.test(response.headers.get('Content-Type') || '')) return;
            const doc = new DOMParser().parseFromString(await response.text(), 'text/html');
            if (model.config().epoch !== epoch || !model.config().enabled) return;
            const works = consume(doc);
            model.rememberWorks(works, epoch);
        } catch {
            // The visible listing and local library remain available when enrichment fails.
        } finally {
            pendingSources--;
            scheduleRefresh();
        }
    }

    function clearFeedbackNotice() {
        clearTimeout(feedbackTimer);
        feedbackNotice.hidden = true;
    }

    function offerUndo(message, showWatchlist = false) {
        quickViewSaved.hidden = !showWatchlist;
        if (!feedbackNotice.isConnected) document.body.append(feedbackNotice);
        feedbackText.textContent = message;
        quickUndo.hidden = false;
        feedbackNotice.hidden = false;
        clearTimeout(feedbackTimer);
        feedbackTimer = setTimeout(() => {
            if (!feedbackNotice.contains(document.activeElement)) clearFeedbackNotice();
        }, 10000);
    }

    function undoFeedback(ticket = lastFeedback) {
        const { enabled, epoch } = model.config();
        if (!enabled || ticket !== lastFeedback || lastFeedback?.epoch !== epoch) return false;
        const { key, previous, next, tag } = lastFeedback;
        try {
            if (JSON.stringify(GM_getValue(key, null)) !== JSON.stringify(next)) return false;
            if (previous) GM_setValue(key, previous);
            else GM_deleteValue(key);
        } catch { return false; }
        if (tag) { tagsChanged = true; stable = true; }
        model.publishRecordChange();
        lastFeedback = undefined;
        clearFeedbackNotice();
        render();
        if (tag) cockpit?.onCategoryChanged();
        return true;
    }

    function writeFeedback(work, action, { inCockpit = false } = {}) {
        const { enabled, epoch } = model.config();
        if (!enabled) return false;
        const saving = action === 'save' || action === null;
        const key = model.dataKey(epoch, saving ? 'saved' : action === 'watched' ? 'watch' : 'feedback', work.code);
        let previous, next;
        try {
            previous = GM_getValue(key, null);
            if (action === 'more' && previous?.action === 'more') return true;
            const latestWatch = [GM_getValue(model.dataKey(epoch, 'watch', work.code), null),
                GM_getValue(model.dataKey(epoch, 'feedback', work.code), null)]
                .filter(item => item?.action === 'watched').reduce((last, item) => Math.max(last, item.updatedAt || 0), 0);
            const savedAt = (GM_getValue(model.dataKey(epoch, 'saved', work.code), null)?.updatedAt || 0);
            const updatedAt = action === 'save' ? Math.max(Date.now(), latestWatch + 1)
                : action === 'watched' ? Math.max(Date.now(), savedAt) : Date.now();
            next = saving ? { code: work.code, saved: action === 'save', updatedAt } : { code: work.code, action, updatedAt };
            if (action === 'save') model.rememberWorks([work], epoch);
            GM_setValue(key, next);
        } catch (error) {
            if (action === 'more' || inCockpit) return false;
            throw error;
        }
        lastFeedback = { key, epoch, previous, next };
        model.publishRecordChange();
        if (view === 'recommended') stable = true;
        render();
        if (!inCockpit) offerUndo(action === 'save' ? '已加入待看' : action === null ? '已移出待看'
            : action === 'more' ? '已记录多推类似' : action === 'dismiss' ? '已标记这部不感兴趣' : '已标记已看', action === 'save');
        return true;
    }

    function renderCard(work, position) {
        const article = document.createElement('article');
        article.className = 'item jav-card javdb-grid-card laosiji-rec-card';
        const link = document.createElement('a');
        link.className = 'box jav-card-link javdb-card-link';
        link.href = work.url;
        const cover = document.createElement('div');
        cover.className = 'cover jav-card-cover javdb-cover-frame';
        if (work.cover) {
            const image = document.createElement('img');
            image.className = 'jav-card-image javdb-card-image';
            image.src = work.cover;
            image.dataset.laosijiLandscapeSrc = work.cover.replace(/\/thumbs\//i, '/covers/');
            image.alt = '';
            image.loading = 'lazy';
            cover.append(image);
        }
        const title = document.createElement('div');
        title.className = 'video-title jav-card-title javdb-card-title';
        const headline = document.createElement('span');
        headline.className = 'javdb-card-headline';
        const code = document.createElement('strong');
        code.textContent = work.code;
        headline.append(code, work.title ? ` ${work.title}` : '');
        title.append(headline);
        link.append(cover, title);
        function recordClick() {
            if (view !== 'recommended') return;
            stable = true;
            model.record(work.code, entry => {
                entry.click = true;
                entry.rank = position;
                entry.exploration = Boolean(work.exploration);
            });
            const state = model.config();
            if (state.enabled) GM_setValue(model.dataKey(state.epoch, 'attribution', work.code), {
                code: work.code, position, updatedAt: Date.now(),
            });
        }
        link.addEventListener('click', recordClick);
        link.addEventListener('auxclick', event => { if (event.button === 1) recordClick(); });
        model.cardNavigation.set(link, recordClick);
        const score = document.createElement('div');
        score.className = 'javdb-card-score';
        if (Number.isFinite(work.rating)) {
            const stars = document.createElement('span');
            stars.className = 'laosiji-rec-stars';
            stars.setAttribute('aria-hidden', 'true');
            stars.style.setProperty('--laosiji-rec-rating', `${work.rating * 20}%`);
            stars.textContent = '★★★★★';
            score.append(stars, `${work.rating.toFixed(2)} 分，由${work.votes || 0}人评价`);
        }
        if (work.reviews > 0) score.append(`${score.textContent ? ' · ' : ''}${work.reviews} 条评论`);
        if (score.textContent) link.append(score);
        const footer = cardMetadata.createFooter({ dense:true });
        const reasons = [...new Set([work.reason, ...(work.reasons || [])].filter(Boolean))].slice(0, 6);
        if (reasons.length) {
            const section = document.createElement('section');
            section.className = 'laosiji-card-evidence';
            const heading = document.createElement('strong');
            heading.textContent = '为什么推荐';
            const evidence = document.createElement('ul');
            for (const explanation of reasons) {
                const item = document.createElement('li');
                item.textContent = explanation;
                evidence.append(item);
            }
            section.append(heading, evidence);
            footer.querySelector('.laosiji-card-metadata-body').append(section);
        }
        article.append(link, footer);
        ensureCardTools(article, work);
        article.dataset.code = work.code;
        if (view === 'recommended') {
            article.dataset.rank = String(position);
            article.dataset.exploration = String(Boolean(work.exploration));
            exposureObserver.observe(article);
        }
        return article;
    }

    function showActors(displayed, current, state) {
        const row = get('actors');
        const options = new Map();
        for (const work of displayed) {
            for (const [id, label] of Object.entries(work.actorLabels || {})) {
                if (current?.actorIds?.includes(id) || state.blacklist?.actors?.[id] || !label) continue;
                const found = options.get(id) || { id, label, count: 0, shared: 0 };
                found.count++;
                if (current?.actorIds?.some(actor => work.actorIds?.includes(actor))) found.shared++;
                options.set(id, found);
            }
        }
        const actors = [...options.values()].sort((a, b) => b.shared - a.shared || b.count - a.count).slice(0, 5);
        row.hidden = view !== 'recommended' || !actors.length;
        row.replaceChildren();
        if (row.hidden) return;
        row.append('相关演员');
        for (const actor of actors) {
            const link = document.createElement('a');
            link.className = 'button is-small laosiji-rec-action';
            link.href = new URL(`/actors/${encodeURIComponent(actor.id)}#laosiji-recommendations`, location.origin).href;
            link.textContent = `${actor.label} · ${actor.shared ? `共同出演 ${actor.shared} 部` : `推荐中有 ${actor.count} 部`}`;
            row.append(link);
        }
    }

    function setCategoryPreference(label, direction) {
        const { enabled, epoch } = model.config();
        const code = model.categoryKey(label);
        if (!enabled || !code || !['more', 'less', 'neutral'].includes(direction)) return false;
        const key = model.dataKey(epoch, 'tag', code);
        try {
            const previous = GM_getValue(key, null);
            const current = model.tagPreferences(previous ? [previous] : []).get(code)?.direction || 'neutral';
            if (direction === current) return true;
            // Older versions treat any tag record with a code as positive. Keep less records invisible to them.
            const next = direction === 'neutral' ? null
                : { ...(direction === 'less' ? { category: code } : { code }), label, direction, updatedAt: Date.now() };
            if (next) GM_setValue(key, next);
            else GM_deleteValue(key);
            lastFeedback = { key, epoch, previous, next, tag: true };
        } catch {
            return false;
        }
        tagsChanged = true;
        stable = true;
        model.publishRecordChange();
        render();
        if (!cockpit?.isOpen()) offerUndo(direction === 'neutral' ? '已取消标签偏好' : direction === 'less' ? '已记录少推标签' : '已记录多推标签');
        else {
            cockpit?.onCategoryChanged();
            cockpit?.notifyTag(direction === 'neutral' ? `已取消「${label}」的偏好`
                : `「${label}」已设为${direction === 'less' ? '不感兴趣（少推）' : '感兴趣（多推）'}`);
        }
        return true;
    }

    function setActorPreference(id, label, less) {
        const {enabled, epoch} = model.config();
        if (!enabled || !/^[a-z0-9_-]{1,40}$/i.test(id) || !model.actorName(label)) return false;
        const key = model.dataKey(epoch, 'actorPreference', id);
        try {
            const previous = GM_getValue(key, null);
            const next = less ? {code:id, label, direction:'less', updatedAt:Date.now()} : null;
            if (next) GM_setValue(key, next);
            else GM_deleteValue(key);
            lastFeedback = {key, epoch, previous, next, tag:true};
        } catch { return false; }
        stable = tagsChanged = true;
        model.publishRecordChange();
        render();
        const message = (less ? '下一批少推演员 ' : '已取消少推演员 ') + label;
        if (cockpit?.isOpen()) cockpit.notifyTag(message);
        else offerUndo(message);
        return true;
    }

    function syncCategoryControls(preferences, enabled, availableLabels = [], mutedActors = new Map()) {
        const selected = get('tag-preferences');
        if (selected) {
            const wanted = [...preferences.values()];
            get('preferences-drawer').hidden = selected.hidden = !enabled;
            const positive = wanted.filter(item => item.direction === 'more').length;
            const negative = wanted.length - positive;
            get('preferences-summary').textContent = `类别偏好 · 多推 ${positive} / 少推 ${negative}`;
            if (enabled) {
                const neutral = availableLabels.filter(label => !preferences.has(model.categoryKey(label))).slice(0, 24);
                const signature = JSON.stringify([wanted, neutral, [...mutedActors]]);
                if (selected.dataset.signature !== signature) {
                    const buttons = wanted.map(({ label, direction }) => {
                        const button = document.createElement('button');
                        button.type = 'button';
                        button.className = 'button is-small laosiji-rec-action';
                        button.textContent = (direction === 'less' ? '少推：' : '多推：') + label + ' ×';
                        button.setAttribute('aria-label', '取消' + button.textContent.slice(0, -2));
                        button.onclick = () => {
                            if (setCategoryPreference(label, 'neutral')) {
                                (selected.querySelector('button') || get('undo')).focus();
                            }
                        };
                        return button;
                    });
                    const rows = ['more','less'].map((direction, index) => {
                        const row = document.createElement('div');
                        row.className = 'laosiji-pref-group';
                        row.dataset.direction = direction;
                        const heading = document.createElement('strong');
                        const members = buttons.filter((_, i) => wanted[i].direction === direction);
                        heading.textContent = index ? '不感兴趣的类别' : '感兴趣的类别';
                        row.append(heading, ...(members.length ? members : ['未标记']));
                        return row;
                    });
                    const pending = document.createElement('div');
                    pending.className = 'laosiji-pref-group';
                    const pendingChips = document.createElement('div');
                    pendingChips.className = 'laosiji-list-tags';
                    if (neutral.length) {
                        cardMetadata.syncTags(pendingChips, neutral, preferences, enabled, document, '本页待标注');
                        pending.append(pendingChips);
                    }
                    const actors = document.createElement('div');
                    actors.className = 'laosiji-pref-group';
                    actors.dataset.direction = 'less';
                    const heading = document.createElement('strong');
                    heading.textContent = '少推的演员';
                    actors.append(heading, ...[...mutedActors].map(([id,label]) => {
                        const cancel = document.createElement('button');
                        cancel.type = 'button';
                        cancel.className = 'button is-small laosiji-rec-action';
                        cancel.textContent = label + ' ×';
                        cancel.setAttribute('aria-label', '取消少推演员：' + label);
                        cancel.onclick = () => {
                            if (setActorPreference(id, label, false)) (selected.querySelector('button') || get('undo')).focus();
                        };
                        return cancel;
                    }));
                    selected.replaceChildren(...rows, ...(neutral.length ? [pending] : []), ...(mutedActors.size ? [actors] : []));
                    selected.dataset.signature = signature;
                }
            }
        }
        if (detail) syncDetailCategories(document, preferences, enabled);
        if (popup) syncDetailCategories(popup.page, preferences, enabled);
    }

    function syncDetailCategories(doc, preferences, enabled) {
        const panel = doc.querySelector('.movie-panel-info, .video-panel');
        const anchors = model.categories(panel);
        const row = anchors[0]?.closest('.panel-block, .field, dd') || anchors[0]?.parentElement;
        if (!row) {
            panel?.querySelector('.laosiji-detail-tag-preferences')?.remove();
            return;
        }
        const labels = model.categoryNames(anchors.filter(anchor => row.contains(anchor)).map(anchor => anchor.textContent));
        const host = row.querySelector('.value') || anchors[0].parentElement || row;
        let group = host.querySelector('.laosiji-detail-tag-preferences');
        if (!group) {
            group = doc.createElement('span');
            group.className = 'laosiji-detail-tag-preferences';
            group.setAttribute('role', 'group');
            group.setAttribute('aria-label', '推荐类别偏好');
            host.append(group);
        }
        cardMetadata.syncTags(group, labels, preferences, enabled, doc, '推荐偏好');
    }

    function syncSave(button, work, savedCodes, enabled) {
        const saved = savedCodes.has(work.code);
        button.disabled = !enabled;
        button.setAttribute('aria-pressed', String(saved));
        button.textContent = !enabled ? '待看已暂停' : saved ? '已加入待看' : '加入待看';
        button.title = !enabled ? '请先启用个性化推荐' : saved ? '移出待看' : '加入推荐区的待看列表';
        button.onclick = event => {
            event?.preventDefault();
            event?.stopPropagation();
            if (!model.config().enabled) return;
            try {
                if (!saved) model.rememberWorks([work], model.config().epoch);
                writeFeedback(work, saved ? null : 'save');
            } catch {
                button.textContent = '待看未保存';
            }
        };
    }

    function cardActions(footer) {
        let bar = footer.querySelector('.laosiji-card-actions');
        if (!bar) {
            bar = document.createElement('div');
            bar.className = 'laosiji-card-actions';
            const slot = document.createElement('span');
            slot.className = 'laosiji-start-slot';
            bar.append(slot);
            footer.append(bar);
        }
        return bar;
    }

    function syncFeedbackActions(footer, work, savedCodes, feedback, enabled, savedView = false, recordedView = false) {
        const actions = cardActions(footer);
        let row = actions.querySelector('.laosiji-feedback-actions');
        if (!row) {
            row = document.createElement('div');
            row.className = 'laosiji-feedback-actions laosiji-rec-footer';
            row.setAttribute('aria-label', '作品反馈');
            row.setAttribute('role', 'group');
            actions.append(row);
        }
        row.hidden = recordedView;
        if (recordedView) return;
        if (row.children.length !== (savedView ? 2 : 3)) {
            row.replaceChildren(...Array.from({ length: savedView ? 2 : 3 }, () => {
                const button = document.createElement('button');
                button.type = 'button';
                button.className = 'button is-small laosiji-rec-action';
                return button;
            }));
        }
        const [save, second, third] = row.children;
        syncSave(save, work, savedCodes, enabled);
        if (savedView && enabled) save.textContent = '移出待看';
        const bind = (button, action, active, label, selected) => {
            button.disabled = !enabled;
            button.textContent = active ? selected : label;
            button.setAttribute('aria-pressed', String(active));
            button.title = !enabled ? '请先启用个性化推荐' : action === 'more'
                ? '后续推荐会参考此偏好，不会主动刷新当前卡片。' : action === 'dismiss'
                    ? '只跳过这部作品。少推类别请点标签，少推演员请打开资料。' : '';
            button.onclick = event => {
                event?.preventDefault();
                event?.stopPropagation();
                const config = model.config();
                if (!config.enabled || active) return;
                if (action === 'more' && !model.features(work).length) {
                    button.textContent = '缺少推荐特征';
                    return;
                }
                try {
                    if (!savedView) model.rememberWorks([work], config.epoch);
                    if (writeFeedback(work, action)) return;
                } catch {}
                button.textContent = '偏好未保存';
                button.title = '无法保存推荐偏好，可点击重试。';
            };
        };
        if (savedView) bind(second, 'watched', feedback === 'watched', '已看', '已看');
        else {
            bind(second, 'more', feedback === 'more', '多推类似', '已记录偏好');
            bind(third, 'dismiss', feedback === 'dismiss', '这部不感兴趣', '已标记这部不感兴趣');
        }
    }

    function syncRating(host, code, enabled, { compact = false, owner = document } = {}) {
        let rating = host?.querySelector('.laosiji-cover-rating');
        if (rating && (rating.dataset.ratingCode !== code || rating.dataset.ratingEpoch !== model.config().epoch)) {
            rating.remove();
            rating = null;
        }
        if (!rating && enabled && code && host) {
            rating = model.renderCoverRating(code, { compact, owner });
            host.append(rating);
        }
        if (rating) {
            rating.hidden = !enabled;
            if (enabled) rating.syncRating?.();
        }
    }

    function syncCardInfo(footer, work, state, preferences, enabled, spotlightMissing = false, tagTarget, mutedActors) {
        cardMetadata.syncFooter(footer, work, state, preferences, enabled, spotlightMissing, tagTarget, mutedActors);
        media.bind(footer, work, enabled, { nested:footer.classList.contains('laosiji-list-dense') });
        if (!spotlightMissing) syncRating(footer, work.code, enabled, {compact:true});
    }

    function freshRecommendationOrder(order, anchor) {
        const {epoch} = model.config();
        const knownFlags = favoritesFrom(library(), new Map());
        return order.filter(work => {
            if (work.code === anchor) return true;
            if (knownFlags.get(work.code)?.watched) return false;
            const read = type => GM_getValue(model.dataKey(epoch, type, work.code), null);
            const saved = read('saved'), feedback = read('feedback'), watch = read('watch');
            return !(saved ? saved.saved : feedback?.action === 'save')
                && watch?.action !== 'watched' && !['more','dismiss','watched'].includes(feedback?.action);
        });
    }

    function syncStartButton(footer, card, work, enabled, kind) {
        const slot = cardActions(footer).querySelector('.laosiji-start-slot');
        let button = slot.querySelector('.laosiji-cockpit-start');
        if (!button) {
            button = document.createElement('button');
            button.type = 'button';
            button.className = 'button is-small laosiji-cockpit-start';
            button.textContent = '从这张开始';
            slot.append(button);
        }
        slot.hidden = button.hidden = !enabled || !work.url || isBlocked(work)
            || (kind === 'native' && !model.browseOptions().nativeEntry);
        button.onclick = event => {
            event?.preventDefault();
            event?.stopPropagation();
            if (!model.config().enabled || button.hidden) return;
            const pool = kind === 'native' ? ordinarySequence : [...cards.children].map(node =>
                [node, node._laosijiRecommendation]).filter(([, item]) => item);
            const candidates = [...new Map(pool.filter(([, item]) => !isBlocked(item)).map(([, item]) => [item.code, item])).values()];
            const query = get('record-search').value || '';
            const kindNow = get('record-kind').value;
            const allowedCodes = kind === 'records' ? new Set(model.localRecords(kindNow, model.collectData(model.config().epoch)).map(item => item.code)) : null;
            const order = kind === 'saved' ? readPendingOrder().filter(item => matchesLocalRecord(item, query))
                : kind === 'records' ? candidates.filter(item => allowedCodes.has(item.code) && matchesLocalRecord(item, query))
                : kind === 'recommended' ? freshRecommendationOrder(candidates, work.code) : candidates;
            const current = order.findIndex(item => item.code === work.code);
            if (current < 0) {
                if (kind === 'saved' || kind === 'records') {
                    render();
                    get('status').textContent = kind === 'saved' ? '这部作品已不在待看中。' : '这部作品已不在当前本机记录中。';
                    get('saved').focus({preventScroll:true});
                }
                return;
            }
            const top = card.getBoundingClientRect?.().top;
            const y = window.scrollY;
            const identity = location.pathname + location.search;
            launchCockpit({
                order, current, pending: kind === 'saved', native: kind === 'native', library: kind === 'records',
                title: discovery.title + (kind === 'native' ? ' · 原列表顺序' : kind === 'records' ? ' · 本机记录' : kind === 'saved' ? ' · 待看' : ' · 当前推荐'),
                restore() {
                    if (identity !== location.pathname + location.search) return;
                    const next = card.isConnected ? card : (kind === 'native'
                        ? ordinarySequence.find(([, item]) => item.code === work.code)?.[0]
                        : [...cards.children].find(node => node._laosijiRecommendation?.code === work.code));
                    const restoreFocus = next?.querySelector('.laosiji-cockpit-start');
                    if (next?.isConnected && next.getClientRects().length && Number.isFinite(top)) {
                        restoreFocus?.focus({preventScroll:true});
                        const gap = next.getBoundingClientRect().top - top;
                        if (Math.abs(gap) > 1) window.scrollBy?.({top:gap, behavior:'instant'});
                    } else if (Number.isFinite(y)) window.scrollTo?.({top:y, behavior:'instant'});
                },
            });
        };
    }

    function hasLocalPreview(code) {
        return Boolean(cachedPreview?.(code) || previewCacheIndex.get(code) > Date.now());
    }

    function refreshPreviewIndexOnReturn() {
        if (!filterable || resultFilter !== 'preview') { scheduleRefresh(); return; }
        const now = Date.now();
        if (now - lastPreviewRecheck >= 1500) {
            lastPreviewRecheck = now;
            previewIndexRevision++;
            for (const [code, expires] of previewCacheIndex) if (expires <= now) previewCacheIndex.delete(code);
        }
        scheduleRefresh();
    }

    function indexLoadedPreviews(entries) {
        if (!readCachedPreview || !filterable || resultFilter !== 'preview') return;
        for (const [, work] of entries) {
            if (!work?.url || cachedPreview?.(work.code) || previewCacheIndex.has(work.code)) continue;
            previewCacheQueue.add(work.code);
        }
        if (indexingPreview || !previewCacheQueue.size) return;
        indexingPreview = true;
        const revision = previewIndexRevision;
        (async () => {
            while (previewCacheQueue.size && filterable && resultFilter === 'preview' && revision === previewIndexRevision) {
                const batch = [...previewCacheQueue].slice(0, 8);
                await Promise.all(batch.map(async code => {
                    let expires = 0;
                    try { expires = (await readCachedPreview(code)) || 0; } catch {}
                    if (revision === previewIndexRevision) previewCacheIndex.set(code, expires);
                    previewCacheQueue.delete(code);
                }));
            }
        })().finally(() => {
            previewCacheQueue.clear();
            indexingPreview = false;
            if (filterable && resultFilter === 'preview') scheduleRefresh();
        });
    }

    function syncLoadedResults(entries, savedCodes, enabled, works = new Map()) {
        filterable = enabled && discovery.search && entries.some(([, work]) => work?.url);
        filters.hidden = !filterable;
        indexLoadedPreviews(entries);
        let total = 0, visible = 0;
        ordinarySequence = [];
        for (const [card, work] of entries) {
            if (work?.url) total++;
            const show = !filterable || resultFilter === 'all' || (work && (resultFilter === 'saved'
                ? savedCodes.has(work.code) : hasLocalPreview(work.code)));
            card.classList.toggle('laosiji-result-filtered', !show && Boolean(work?.url));
            if (show && work?.url && card.getClientRects().length) {
                visible++;
                ordinarySequence.push([card, model.mergeWork(work, works.get(work.code) || {})]);
            }
        }
        for (const [key, button] of filterButtons) button.setAttribute('aria-pressed', String(key === resultFilter));
        // This count covers loaded cards only. No fetching or filtering of remote results.
        const note = resultFilter === 'preview' ? (indexingPreview ? ' · 正在检查本机预览缓存' : ' · 仅统计本机已缓存预览') : '';
        filterStatus.textContent = (visible || indexingPreview ? '显示 ' + visible + ' / ' + total + ' 张已加载卡片'
            : '已加载卡片暂无匹配；未加载结果未检查') + note;
    }

    function ensureCardTools(card, work) {
        if (!attachCardTools || !work?.code || isBlocked(work) || card.querySelector('.jav-card-quick-actions')) return;
        if (!card.querySelector('.javdb-card-tags, .tags.has-addons, .tags, .javdb-card-tools')) {
            const tools = document.createElement('div');
            tools.className = 'javdb-card-tools laosiji-compact-tools';
            const footer = card.querySelector('.laosiji-list-preferences');
            if (footer?.before) footer.before(tools);
            else card.append(tools);
        }
        attachCardTools(card);
    }

    function syncOrdinaryCards({ listed, works, savedCodes, preferences, enabled, state = {}, feedbackByCode = new Map(), mutedActors }) {
        if (popup?.button) {
            syncSave(popup.button, popup.work, savedCodes, enabled);
            syncRating(popup.rating, popup.work.code, enabled, {owner:popup.page});
        }
        cockpit?.syncFeedback();
        for (const [card, work] of listed) {
            let footer = card.querySelector('.laosiji-list-preferences');
            if (!work) {
                footer?.remove();
                continue;
            }
            if (!footer) {
                footer = cardMetadata.createFooter({ dense:true });
                card.append(footer);
            }
            const combined = model.mergeWork(work, works.get(work.code) || {});
            ensureCardTools(card, combined);
            syncCardInfo(footer, combined, state, preferences, enabled, false, undefined, mutedActors);
            syncFeedbackActions(footer, combined, savedCodes, feedbackByCode.get(work.code), enabled);
            syncStartButton(footer, card, combined, enabled, 'native');
        }
    }

    // The iframe never starts its own shelf. The parent decorates only the active dialog document.
    laosijiMountPopupPreferences = (frame, initialCode) => {
        const page = frame.contentDocument;
        const url = workUrl(page?.URL);
        if (!url || new URL(page.URL).origin !== location.origin) return;
        const active = popup = { page };
        const style = page.createElement('style');
        style.textContent = [
            '.laosiji-detail-tag-preferences {display:flex;flex:1 0 100%;flex-wrap:wrap;align-items:center;gap:5px;margin-top:5px}',
            '.laosiji-detail-tag-preferences button {white-space:normal;height:auto;max-width:100%;overflow-wrap:anywhere}',
            '.laosiji-popup-save {margin:6px 8px}',
            '.laosiji-cover-rating {padding:4px 8px;font-size:12px}',
            '.laosiji-cover-rating>div {display:flex;flex-wrap:wrap;gap:4px;align-items:center}',
            '.laosiji-cover-rating [hidden],.laosiji-cover-rating[hidden]{display:none!important}',
            '.laosiji-detail-tag-preferences [aria-pressed=true],.laosiji-popup-save[aria-pressed=true] {background:#157454;color:white;border-color:#157454}',
            '.laosiji-detail-tag-preferences [aria-pressed=true]::before {content:"✓ "}',
            tagStyles,
        ].join('');
        (page.head || page.documentElement).append(style);
        const update = () => {
            if (popup !== active || !frame.isConnected || frame.contentDocument !== page || workUrl(page.URL) !== url) return;
            const panel = page.querySelector('.movie-panel-info, .video-panel');
            if (!panel) return;
            const work = readDetail(page, url, initialCode);
            if (work) {
                active.work = work;
                if (!active.button || !panel.contains(active.button)) {
                    active.button = page.createElement('button');
                    active.button.type = 'button';
                    active.button.className = 'button is-small laosiji-popup-save';
                    panel.prepend(active.button);
                    active.rating = page.createElement('div');
                    active.button.after(active.rating);
                }
                const { enabled, epoch } = model.config();
                if (enabled) {
                    cardMetadata.observeProfiles(panel, work);
                    media.remember(work, page);
                    model.rememberWorks([work], epoch);
                }
            }
            stable = true;
            render();
        };
        const observer = new MutationObserver(records => {
            const relevant = '.movie-panel-info,.video-panel,.panel-block,.jav-actor-entry,.jav-actor-facts,a[href*="/tags?"],a[href*="/actors/"],.preview-images img,#sample-waterfall img';
            if (records.some(record => [...record.addedNodes, ...record.removedNodes].some(node =>
                node.nodeType === 1 && (node.matches(relevant) || node.querySelector(relevant)))
                || record.target.matches?.('.jav-actor-facts,a[href*="/tags?"]'))) update();
        });
        observer.observe(page.body, { childList: true, subtree: true });
        update();
        return () => {
            observer.disconnect();
            if (popup === active) popup = null;
        };
    };

    function syncDiscovery(descriptor, hasCards) {
        const status = get('context');
        status.textContent = descriptor.title + (home && !hasCards ? ' · 原生浏览，未识别到作品卡片' : '');
        const nav = get('sources');
        const signature = JSON.stringify([descriptor.section, descriptor.links]);
        if (nav.dataset.signature !== signature) {
            const links = descriptor.links.map(({key, label, href}) => {
                const link = document.createElement('a');
                link.href = href;
                link.textContent = label;
                if (key === descriptor.section) link.setAttribute('aria-current', 'page');
                return link;
            });
            nav.replaceChildren(...links);
            nav.dataset.signature = signature;
        }
        const search = get('search');
        search.hidden = !descriptor.searchInput?.getClientRects().length;
        search.onclick = () => {
            const input = laosijiJavdbContext(document, location).searchInput;
            if (!input) return;
            input.focus();
            input.select?.();
        };
    }

    function renderActorDiscovery(works, data, state) {
        const metadata = new Map();
        function add(id, profile) {
            if (!id || !profile.name && !profile.gender) return;
            const previous = metadata.get(id);
            metadata.set(id, {name:profile.name || previous?.name, gender:profile.gender | (previous?.gender || 0)});
        }
        for (const node of document.querySelectorAll('a[href*="/actors/"]')) {
            if (shelf.contains(node) || node.closest('.laosiji-list-preferences')) continue;
            if (!URL.canParse(node.href, location.href)) continue;
            const url = new URL(node.href, location.href);
            const id = url.origin === location.origin && /^\/actors\/([a-z0-9_-]{1,40})\/?$/i.exec(url.pathname)?.[1];
            if (id) add(id, model.actorMetadata(node));
        }
        const current = readListContext();
        const currentId = current.actorIds?.[0];
        add(currentId, {name:current.actorLabels?.[currentId], gender:current.actorGenders?.[currentId] || 0});
        const eligible = new Map([...works].filter(([, work]) => !resource.isWorkBlacklisted(work, state)));
        const options = {blockedActors:state.blacklist?.actors, metadata, scope:actorScope};
        const result = model.actorDiscovery(eligible, data, options);
        const similarMode = actorMode === 'similar';
        const choices = new Map(result.anchors.map(({id,name}) => [id,name]));
        if (!choices.has(actorAnchor)) actorAnchor = '';
        const select = get('actor-anchor');
        const signature = JSON.stringify([...choices]);
        if (select.dataset.signature !== signature) {
            select.replaceChildren(...[['','选择参照演员'], ...choices].map(([id,name]) => {
                const option = document.createElement('option');
                option.value = id;
                option.textContent = name;
                return option;
            }));
            select.dataset.signature = signature;
        }
        select.value = actorAnchor;
        select.disabled = choices.size === 0;
        get('actor-reference').hidden = !similarMode;
        get('actor-for-you').setAttribute('aria-pressed', String(!similarMode));
        get('actor-similar').setAttribute('aria-pressed', String(similarMode));
        get('actor-scope').value = actorScope;
        get('actor-title').textContent = similarMode ? (actorAnchor ? '类似于 ' + choices.get(actorAnchor) : '找类似演员') : '为你推荐';
        const results = similarMode
            ? (actorAnchor ? model.actorDiscovery(eligible, data, {...options,anchor:actorAnchor}).similar : [])
            : result.picks;
        const host = get('actor-results');
        host.className = 'laosiji-actor-results';
        const resultKey = JSON.stringify([similarMode, results]);
        if (host.dataset.signature !== resultKey) {
            host.dataset.signature = resultKey;
            host.replaceChildren(...results.map(item => {
                const card = document.createElement('article');
                card.className = 'laosiji-actor-result';
                const summary = document.createElement('div');
                summary.className = 'actor-summary';
                const name = document.createElement('strong');
                name.textContent = item.name;
                const reason = document.createElement('small');
                reason.textContent = similarMode
                    ? `相似类别：${item.tags.join('、')} · 独立样本 ${item.anchorSample}/${item.sample} 部`
                    : [item.liked ? `${item.liked} 部作品有你的主动反馈` : '',
                        item.tags.length ? `匹配偏好：${item.tags.join('、')}` : ''].filter(Boolean).join(' · ');
                summary.append(name,reason);
                const actions = document.createElement('div');
                actions.className = 'actor-actions';
                const link = document.createElement('a');
                link.className = 'button is-small is-primary';
                link.href = new URL('/actors/' + encodeURIComponent(item.id), location.origin).href;
                link.textContent = '看作品';
                link.setAttribute('aria-label', '看作品：' + item.name);
                const similar = document.createElement('button');
                similar.type = 'button';
                similar.className = 'button is-small laosiji-rec-action';
                similar.textContent = '找类似';
                similar.setAttribute('aria-label', '找类似：' + item.name);
                similar.onclick = () => {
                    actorAnchor = item.id;
                    actorMode = 'similar';
                    render();
                    select.focus({preventScroll:true});
                };
                actions.append(link,similar);
                card.append(summary,actions);
                return card;
            }));
        }
        get('status').textContent = results.length ? '' : similarMode
            ? actorAnchor ? '类似演员样本不足。双方各需要至少两部独立且类别已确认的作品。'
                : choices.size ? '先选一位参照演员。' : '当前范围没有可选的参照演员。可手动选「不限」。'
            : actorScope === 'female' ? '暂无性别已确认且匹配偏好的女演员。资料不明时可手动选「不限」。'
                : '本机还没有足够的偏好记录。加入待看、给作品评分或选择感兴趣的类别后再来看看。';
    }

    function matchesLocalRecord(work, input) {
        const normalize = value => String(value ?? '').normalize('NFKC').toLowerCase().replace(/[\s_-]+/g, '');
        const fields = [work.code, work.title, ...(work.actorNames || []), ...Object.values(work.actorLabels || {})].map(normalize);
        return input.normalize('NFKC').trim().split(/\s+/).map(normalize).filter(Boolean)
            .every(term => fields.some(field => field.includes(term)));
    }

    function render() {
        media.cleanup();
        if (!shelf.isConnected) return;
        const { enabled, epoch } = model.config();
        get('enable').textContent = enabled ? '暂停推荐与反馈' : '启用个性化推荐';
        const browse = model.browseOptions();
        get('detail-rating').hidden = !detail || !enabled;
        if (detail) syncRating(get('detail-rating'), model.workCode(detailCode()), enabled);
        get('library').hidden = !resource.open;
        get('recommended').hidden = get('saved').hidden = get('actor-discover').hidden = !enabled;
        get('actor-discover').setAttribute('aria-pressed', String(view === 'actors'));
        get('actor-discovery').hidden = !enabled || view !== 'actors';
        get('local-record-filters').hidden = !enabled || view !== 'saved';
        get('recommended').setAttribute('aria-pressed', String(view === 'recommended'));
        get('saved').setAttribute('aria-pressed', String(view === 'saved'));
        get('refresh').hidden = get('discover').hidden = get('scope').hidden = get('cockpit').hidden = !enabled || view !== 'recommended';
        get('resume').hidden = get('empty-next').hidden = get('native-cockpit').hidden = true;
        get('discover').textContent = dedicated ? '收起扩展推荐' : '展开更多推荐';
        get('discover').href = dedicated ? '#' : '#laosiji-recommendations';
        get('saved').textContent = '待看';
        if (home) get('summary-saved').hidden = !enabled;
        get('reset').hidden = !enabled && !GM_listValues().some(key => key.startsWith(model.dataPrefix));
        get('undo').hidden = !enabled || lastFeedback?.epoch !== epoch;
        get('apply-tags').hidden = !enabled || !tagsChanged || view !== 'recommended';
        exposureObserver.disconnect();
        visibleCards.clear();
        discovery = laosijiJavdbContext(document, location);
        const ordinary = home ? [...(list()?.querySelectorAll(':scope > .item') || [])].filter(card => {
            if (card.classList.contains('laosiji-rec-card') || card.matches('a')) return false;
            return discovery.section !== 'other' || card.matches('.jav-card') ||
                !!card.querySelector('a.box[href*="/v/"], a.javdb-card-link[href*="/v/"]');
        }) : [];
        if (home && (discovery.section || discovery.search) && discovery.identity !== sourceIdentity) {
            pageOnly = true;
        }
        if (sourceIdentity !== discovery.identity) resultFilter = 'all';
        sourceIdentity = discovery.identity;
        if (home && discovery.search && list()?.before && filters.nextElementSibling !== list()) list().before(filters);
        get('scope').textContent = pageOnly ? '范围：当前页' : '范围：全部候选';
        get('scope').setAttribute('aria-pressed', String(pageOnly));
        if (!enabled) {
            coverIntents?.suspend();
            syncDiscovery(discovery, ordinary.some(card => readCard(card, location.href)));
            syncCategoryControls(new Map(), false);
            syncLibrarySources();
            clearFeedbackNotice();
            const disabledEntries = ordinary.map(card => [card, readCard(card, location.href)]);
            syncLoadedResults(disabledEntries, new Set(), false);
            syncOrdinaryCards({ listed: disabledEntries,
                works: new Map(), savedCodes: new Set(), preferences: new Map(), enabled: false });
            cards.replaceChildren();
            get('actors').hidden = true;
            get('list-preference').hidden = true;
            previousCards = '';
            get('settings').open = true;
            get('status').textContent = '推荐与反馈已暂停。待看保留；启用后可继续使用，反馈仅保存在本机。';
            return;
        }
        const state = library();
        const current = home ? readListContext() : readDetail(document, location.href);
        if (detail && current) {
            cardMetadata.observeProfiles(document.querySelector('.movie-panel-info, .video-panel'), current);
            media.remember(current, document);
        }
        syncListPreference(current, epoch);
        const entries = (home ? ordinary : [...document.querySelectorAll('#recommend-container .item')])
            .map(card => [card, readCard(card, location.href, current && home ? {
                actorIds: current.actorIds, actorNames: current.actorNames, actorLabels: current.actorLabels, actorGenders: current.actorGenders,
                tags: current.tags, series: current.series, maker: current.maker,
                lists: current.list ? { [current.list.id]: current.list.title } : undefined,
            } : {})]);
        const listed = entries.filter(([card]) => !home || card.classList.contains('laosiji-result-filtered') || card.getClientRects().length > 0)
            .slice(0, 150).map(([, work]) => work).filter(Boolean);
        available = new Set(listed.map(work => work.code));
        syncDiscovery(discovery, available.size > 0);
        const otherWithoutCards = discovery.section === 'other' && !available.size;
        const nativeOnly = home && (otherWithoutCards || (!available.size && pageOnly && !!(discovery.section || discovery.search)));
        get('scope').hidden = otherWithoutCards || view !== 'recommended';
        if (nativeOnly) get('apply-tags').hidden = true;
        get('cockpit').hidden = get('refresh').hidden = nativeOnly || view !== 'recommended';
        if (!home || shelf.open) model.rememberWorks(current?.code ? [...listed, current] : listed, epoch);
        const data = model.collectData(epoch);
        data.saved = model.activeSaved(data);
        data.feedback = data.feedback.filter(item => item.action !== 'save');
        const works = new Map(data.work.map(work => [work.code, work]));
        const flags = favoritesFrom(state, works);
        if (home && get('discover-drawer').open) syncLibrarySources({state,works,flags});
        const pendingSaved = model.pendingSaved(data);
        const savedCodes = new Set(pendingSaved.map(item => item.code));
        get('saved').textContent = '待看' + (savedCodes.size ? ' (' + savedCodes.size + ')' : '');
        if (home) get('summary-saved').textContent = savedCodes.size ? '待看 ' + savedCodes.size : '待看';
        const feedbackByCode = new Map(data.feedback.map(item => [item.code, item.action]));
        const preferences = model.tagPreferences(data.tag);
        const mutedActors = model.actorPreferences(data.actorPreference);
        syncLoadedResults(home ? entries : [], savedCodes, true, works);
        get('native-cockpit').hidden = !browse.nativeEntry || !home || !ordinarySequence.length || view === 'saved';
        get('native-cockpit').textContent = discovery.section === 'rankings' ? '驾驶舱看本榜'
            : discovery.search ? '驾驶舱看搜索结果' : '驾驶舱浏览本页';
        if (ordinarySequence.length && browse.nativeEntry) {
            if (!consumeBoardIntent() && browse.autoBoards && discovery.section === 'rankings'
                && !document.querySelector('#laosiji-browse-settings[open]') && autoBoardEntry !== discovery.identity) openNativeCockpit();
        }
        if (filterable && resultFilter !== 'all') available = new Set(ordinarySequence.map(([, item]) => item.code));
        syncCategoryControls(preferences, true, model.categoryNames(listed.flatMap(work => (works.get(work.code) || work).tags || [])), mutedActors);
        syncOrdinaryCards({ listed: home ? entries : [], works, savedCodes, preferences, enabled: true, state, feedbackByCode, mutedActors });
        if (home && !shelf.open) return;
        if (view === 'actors') {
            cards.replaceChildren();
            previousCards = '';
            currentCodes = new Set();
            get('actors').hidden = true;
            renderActorDiscovery(works, data, state);
            return;
        }
        if (nativeOnly && view === 'recommended') {
            cards.replaceChildren();
            get('actors').hidden = true;
            get('status').textContent = '此页没有已识别的作品卡，仍可原生浏览，或打开本机待看。';
            if (savedCodes.size) emptyAction('查看待看', () => switchView('saved'));
            previousCards = '';
            currentCodes = new Set();
            return;
        }
        const liked = browse.libraryTaste ? [...flags].filter(([, flags]) => flags.favorite && !flags.blocked).map(([code]) => works.get(code)) : [];
        const { actors, sources } = actorSources(browse.libraryTaste ? state : { ...state, actors: {} }, liked, current);
        const favoriteFeatures = actors.flatMap(actor => model.names([actor.name, actor.starId])).map(name => `actor:${name.toLowerCase()}`);
        // Detail pages and stills are fetched only from an explicit card action.
        if (view !== 'saved') {
            for (const actor of sources) {
                const href = resource.getSourceAdapter('javdb')?.getActorUrl?.(actor.starId);
                loadSource(href, epoch, doc => [...(list(doc)?.querySelectorAll(':scope > .item') || [])].slice(0, 36)
                    .map(card => readCard(card, href, { actorNames: model.names([actor.name]), actorIds: [actor.starId],
                        actorLabels: actor.name ? { [actor.starId]: actor.name } : {} })).filter(Boolean));
            }
            const genreSeed = [current, ...liked].find(item => item?.genreUrl);
            if (genreSeed) loadSource(genreSeed.genreUrl, epoch, doc => [...(list(doc)?.querySelectorAll(':scope > .item') || [])]
                .slice(0, 36).map(card => readCard(card, genreSeed.genreUrl, { tags: genreSeed.tags.slice(0, 1) })).filter(Boolean));
        }
        let displayed, recordTotal = 0, recordVisible = 0;
        const recordKind = get('record-kind').value || 'pending';
        const recordQuery = get('record-search').value || '';
        if (view === 'saved') {
            const records = model.localRecords(recordKind, data);
            recordTotal = records.length;
            const eligible = records.sort((a, b) => b.updatedAt - a.updatedAt)
                .map(item => works.get(item.code)).filter(work => work?.url && !isBlocked(work));
            recordVisible = eligible.length;
            displayed = eligible.filter(work => matchesLocalRecord(work, recordQuery));
            resumeCode = pendingResume() || resumeCode;
            get('resume').hidden = recordKind !== 'pending' || !displayed.length;
            get('resume').textContent = displayed.some(work => work.code === resumeCode) ? '继续待看' : '开始看待看';
        } else {
            if (current?.code) flags.set(current.code, { ...flags.get(current.code), watched: true });
            const limit = dedicated ? 24 : home ? 5 : 10;
            const candidates = pageOnly ? new Map([...works].map(([code, work]) =>
                [code, available.has(code) ? work : { ...work, url: '' }])) : works;
            displayed = model.rank(candidates, flags, favoriteFeatures, { ...data, libraryTaste: browse.libraryTaste, excluded: excludedBatch, current, limit }, isBlocked);
            if (stable) {
                const prior = [...cards.children].map(card => card._laosijiRecommendation).filter(Boolean);
                const blocked = new Set([...model.watchedMarks(data).keys(),
                    ...data.feedback.filter(item => item.action === 'dismiss').map(item => item.code)]);
                const retained = prior.filter(work => candidates.get(work.code)?.url && !isBlocked(works.get(work.code))
                    && !excludedBatch.has(work.code) && !blocked.has(work.code) && !flags.get(work.code)?.watched);
                const codes = new Set(retained.map(work => work.code));
                displayed = [...retained, ...displayed.filter(work => !codes.has(work.code))].slice(0, limit);
            }
            currentCodes = new Set(displayed.map(work => work.code));
        }
        const identity = JSON.stringify([view, displayed, displayed.filter(work => model.hasCoverOpening(work.code)).map(work => work.code)]);
        if (previousCards !== identity) {
            cards.replaceChildren(...displayed.map((work, index) => {
                const card = renderCard(work, index + 1);
                card._laosijiRecommendation = work;
                return card;
            }));
            previousCards = identity;
            showActors(displayed, current, state);
        } else if (view === 'recommended') {
            for (const card of cards.children) exposureObserver.observe(card);
        }
        for (const card of cards.children) {
            const work = card._laosijiRecommendation;
            if (!work) continue;
            const footer = card.querySelector('.laosiji-list-preferences');
            const combined = model.mergeWork(work, works.get(work.code) || {});
            ensureCardTools(card, combined);
            syncCardInfo(footer, combined, state, preferences, true, false, undefined, mutedActors);
            syncFeedbackActions(footer, combined, savedCodes, feedbackByCode.get(work.code), true, view === 'saved', view === 'saved' && recordKind !== 'pending');
            syncStartButton(footer, card, combined, true, view === 'saved' && recordKind !== 'pending' ? 'records' : view);
        }
        if (view === 'saved') {
            const label = recordKind === 'watched' ? '已看' : recordKind === 'rated' ? '已评分' : '待看';
            const unavailable = recordTotal - recordVisible;
            get('status').textContent = displayed.length ? `${label} ${displayed.length} 部`
                + (unavailable ? ` · 另有 ${unavailable} 部缺少资料或被黑名单拦截` : '')
                : recordQuery.trim() ? '没有匹配的本机记录。'
                : unavailable ? `${label}有记录，但目前没有可打开的作品。` : `还没有${label}的作品。`;
            if (!displayed.length && recordQuery.trim()) emptyAction('清除搜索', () => {
                get('record-search').value = ''; render(); get('record-search').focus();
            });
            else if (!displayed.length) emptyAction('去看推荐', () => switchView('recommended'));
        } else {
            get('status').textContent = displayed.length ? `本批 ${displayed.length} 部 · ${pageOnly ? '只在当前页挑选' : '使用本机已知候选'}`
                : pendingSources ? '正在读取候选…' : excludedBatch.size ? '已到本轮末尾，没有新的作品。' : '当前范围暂无未处理的推荐。';
            if (!displayed.length && !pendingSources) {
                if (excludedBatch.size) emptyAction('重看本轮', () => { excludedBatch.clear(); refreshSelection(); });
                else if (pageOnly) emptyAction('改看全部候选', () => get('scope').click());
                else if (savedCodes.size) emptyAction('去待看', () => switchView('saved'));
                else if (home && list()) emptyAction('返回原生列表', () => list()?.scrollIntoView?.({block:'start'}));
            }
            if (!displayed.length) get('refresh').hidden = true;
        }
        if (resetMessage) {
            get('status').textContent += ' · ' + resetMessage;
            resetMessage = '';
        }
    }

    function emptyAction(label, run) {
        const button = get('empty-next');
        button.textContent = label;
        button.onclick = run;
        button.hidden = false;
    }

    function scheduleRefresh() {
        clearTimeout(refreshTimer);
        refreshTimer = setTimeout(render, 180);
    }

    function sampleInteraction() {
        const { enabled, epoch } = model.config();
        const now = performance.now();
        const foreground = !document.hidden && document.hasFocus();
        if (pageContext?.epoch !== epoch || !enabled) pageContext = undefined;
        if (enabled && !home && !pageContext) {
            const code = model.workCode(detailCode());
            if (code) {
                pageContext = { code, epoch, last: now, active: now, pending: 0 };
                model.record(code, entry => { entry.detail ??= 0; });
            }
        }
        if (pageContext) {
            const elapsed = (now - pageContext.last) / 1000;
            if (foreground && now - pageContext.active < 45000 && elapsed < 2.5) pageContext.pending += elapsed;
            pageContext.last = now;
            if (pageContext.pending >= 5) flushDetail();
        }
        if (!enabled || !foreground || view !== 'recommended') return;
        for (const [card, since] of visibleCards) {
            const code = card.dataset.code;
            if (now - since < 1000 || exposed.has(code)) continue;
            stable = true;
            exposed.add(code);
            model.record(code, entry => {
                entry.exposure = true;
                entry.rank = Number(card.dataset.rank);
                entry.exploration = card.dataset.exploration === 'true';
            });
        }
    }

    function flushDetail() {
        if (!pageContext?.pending || pageContext.epoch !== model.config().epoch) return;
        model.record(pageContext.code, entry => { entry.detail = (entry.detail || 0) + pageContext.pending; });
        pageContext.pending = 0;
    }

    function attach() {
        const anchor = home ? list() : document.querySelector('#recommend-container, .movie-panel-info, .video-panel');
        if (!anchor && home && !shelf.isConnected) {
            const descriptor = laosijiJavdbContext(document, location);
            const nativeBody = (descriptor.section || descriptor.search) && document.querySelector('main, .section');
            if (nativeBody) {
                nativeBody.prepend(shelf);
                shelf.open = true;
                render();
            }
            return;
        }
        if (anchor && !shelf.isConnected) {
            if (home || anchor.id === 'recommend-container') anchor.before(shelf);
            else anchor.after(shelf);
            applyCardLayout();
            if (home && model.config().enabled) shelf.open = true;
            render();
            return;
        }
        if (anchor) scheduleRefresh();
    }

    get('enable').onclick = () => {
        const state = model.config();
        GM_setValue(model.settingsKey, { ...state, enabled: !state.enabled });
        if (home) shelf.open = true;
        get('settings').open = state.enabled;
        render();
    };
    const refreshSelection = () => { hideCoverPreview(); stable = false; render(); };
    function setBoardIntent(href) {
        let link;
        try { link = new URL(href, location.href); } catch { return; }
        if (!model.browseOptions().nativeEntry || link.origin !== location.origin || (discovery?.boardNext !== link.href
            && !discovery?.boardLinks?.some(item => item.href === link.href && !item.current))) return;
        try {
            sessionStorage.setItem(boardIntentKey, JSON.stringify({ identity: link.pathname + link.search, until: Date.now() + 90000 }));
        } catch {}
        // The actual navigation is a user-clicked same-site anchor.
    }

    function openNativeCockpit() {
        const order = [...new Map(ordinarySequence.filter(([, item]) => !isBlocked(item))
            .map(([, item]) => [item.code, item])).values()];
        if (!order.length || !model.config().enabled || !model.browseOptions().nativeEntry) return false;
        autoBoardEntry = discovery.identity;
        const trigger = get('native-cockpit');
        const y = window.scrollY;
        const identity = discovery.identity;
        launchCockpit({ order, current: 0, native: true, title: discovery.title + ' · 原列表顺序',
            restore() {
                if (identity !== location.pathname + location.search) return;
                trigger.focus({ preventScroll:true });
                if (Number.isFinite(y)) window.scrollTo?.({top:y, behavior:'instant'});
            },
        });
        return true;
    }

    function consumeBoardIntent() {
        try {
            const intent = JSON.parse(sessionStorage.getItem(boardIntentKey) || 'null');
            if (intent?.until <= Date.now()) sessionStorage.removeItem(boardIntentKey);
            if (!intent || intent.until <= Date.now() || intent.identity !== discovery.identity || discovery.section !== 'rankings'
                || !ordinarySequence.some(([, work]) => !isBlocked(work))) return;
            sessionStorage.removeItem(boardIntentKey);
            return openNativeCockpit();
        } catch {}
    }

    function launchCockpit(anchor) {
        stable = true;
        hideCoverPreview();
        clearFeedbackNotice();
        cockpit ||= laosijiRecommendationCockpit({
            model, list, readCard, resolvePreview, warmPreview, preloadPreview, displayPreview, prunePreview, cachedPreview, openDetail, writeFeedback,
            onClose: scheduleRefresh,
            boardLinks: () => model.browseOptions().nativeEntry ? discovery?.boardLinks || [] : [],
            boardNext: () => model.browseOptions().nativeEntry ? discovery?.boardNext || '' : '',
            recommendationNext: () => home && resultFilter === 'all' && list()
                ? laosijiJavdbNextPage(document, location.href) : '',
            onBoardLink: setBoardIntent,
            filterPending,
            onPendingPosition(code) {
                const {enabled, epoch} = model.config();
                if (!enabled || code && !isPendingCode(code, epoch)) return;
                resumeCode = code;
                try {
                    if (pendingResume() !== code) {
                        if (code) GM_setValue(pendingResumeKey, code);
                        else GM_deleteValue(pendingResumeKey);
                    }
                } catch { /* Navigation remains usable when storage is unavailable. */ }
                if (!get('resume').hidden && code) get('resume').textContent = '继续待看';
            },
            undoFeedback,
            feedbackTicket: () => lastFeedback,
            openTools, shortcutGroups,
            readCardTags: media.load,
            getCardStills: async (work, valid) => (await media.detailFor(work, model.config().epoch, valid)).images,
            cleanCardReads: media.cleanup,
            cachedCardStills: media.cachedStills,
            decorateCard(host, work, tagTarget, quickTags) {
                let footer = host.querySelector('.laosiji-list-preferences');
                if (!footer) {
                    footer = cardMetadata.createFooter();
                    host.append(footer);
                }
                const { enabled, epoch } = model.config();
                const cached = GM_getValue(model.dataKey(epoch, 'work', work.code), null);
                const combined = model.mergeWork(work, cached || {});
                const data = model.collectData(epoch);
                const preferences = model.tagPreferences(data.tag);
                syncCardInfo(footer, combined, library(), preferences, enabled, true, tagTarget, model.actorPreferences(data.actorPreference));
                if (quickTags) {
                    const labels = model.categoryNames(combined.tags || []);
                    const signature = JSON.stringify([work.code, labels]);
                    if (quickTags.dataset.selection !== signature) {
                        quickTags._selection = cardMetadata.priorityLabels(labels, preferences, 3);
                        quickTags.dataset.selection = signature;
                    }
                    cardMetadata.syncTags(quickTags, quickTags._selection, preferences, enabled);
                }
                return combined;
            },
            getContext() {
                const origin = discovery || laosijiJavdbContext(document, location);
                const epoch = model.config().epoch;
                return { identity: origin.identity + ':' + pageOnly + ':' + resultFilter + ':' + epoch,
                    title: origin.title + (pageOnly ? ' · 当前页' : ' · 全部候选'), pageOnly };
            },
            onVisible(work) {
                model.record(work.code, entry => { entry.exposure = true; entry.cockpit = true; });
            },
            candidates(excluded, continued = new Set(), limit = 24) {
                const data = model.collectData(model.config().epoch);
                const works = new Map(data.work.map(work => [work.code, work]));
                const state = library();
                const flags = favoritesFrom(state, works);
                const current = home ? readListContext() : readDetail(document, location.href);
                if (current?.code) flags.set(current.code, { ...flags.get(current.code), watched: true });
                const libraryTaste = model.browseOptions().libraryTaste;
                const favorites = actorSources(libraryTaste ? state : { ...state, actors: {} }, [], current).actors.flatMap(actor =>
                    model.names([actor.name, actor.starId]).map(name => `actor:${name.toLowerCase()}`));
                const inputs = { ...data, libraryTaste, current, excluded, limit };
                if (pageOnly) {
                    const scoped = new Map([...works].filter(([code]) => available.has(code) || continued.has(code)));
                    return model.rank(scoped, flags, favorites, inputs, isBlocked);
                }
                if (data.actorPreference.length || data.tag.some(item => item.direction === undefined || item.direction === 'more')) return model.rank(works, flags, favorites, inputs, isBlocked);
                const isOfficial = work => Object.values(work.charts || {}).some(chart => chart.at > Date.now() - 172800000);
                const boardWorks = new Map([...works].map(([code, work]) => [code, isOfficial(work) ? work : { ...work, url: '' }]));
                const official = model.rank(boardWorks, flags, favorites, inputs, isBlocked).filter(work => !work.lessTags.length && !work.mutedActors.length);
                if (official.length >= limit) return official;
                const unused = new Set([...excluded, ...official.map(work => work.code)]);
                return [...official, ...model.rank(works, flags, favorites,
                    { ...inputs, excluded:unused, limit:limit-official.length }, isBlocked)];
            },
        });
        cockpit.open(anchor);
        if (cockpit.isOpen()) coverIntents?.suspend();
    }
    get('cockpit').onclick = () => launchCockpit();
    get('native-cockpit').onclick = openNativeCockpit;
    const settingsGroups = [
        ['浏览与按键', [
            ['nativeEntry', '显示原生列表的驾驶舱入口'],
            ['autoBoards', '打开原生榜单后自动进驾驶舱'],
            ['initialView', '驾驶舱默认画面'],
            ['arrows', '驾驶舱键盘快捷键'],
            ['wheel', '滚轮可翻独立剧照（长图始终正常滚动）'],
            ['wheelTurn', '长图边缘重新滚动时切换作品'],
        ]],
        ['预热与流量', [
            ['coverHoverWarm', '列表：停留在封面上时预热'],
            ['coverClickWarm', '列表：点击封面时预热'],
            ['autoCategories', '驾驶舱：停留时自动读取缺失类别'],
            ['preheat', '驾驶舱：预热后续大图'],
            ['adaptivePreheat', '驾驶舱：快翻少预热，停留后补满'],
            ['previewWindow', '驾驶舱：预热窗口（含当前）'],
            ['continuous', '推荐驾驶舱接近末尾时自动续看'],
        ]],
        ['数据与隐私', [
            ['libraryTaste', '资源库收藏和已看参与推荐排序'],
        ]],
    ];
    const schemeLabels = {balanced:'均衡浏览',saveData:'省流浏览',cockpit:'驾驶舱优先'};
    const schemeDetails = {
        balanced:'默认看预览；封面交互可预热，驾驶舱动态预热最多 8 张，并自动读取缺失类别。',
        saveData:'默认看卡片；关闭列表和后续大图预热、关闭自动读取类别。仍可手动打开预览和读取类别。',
        cockpit:'默认看预览；不预热列表，驾驶舱动态预热最多 8 张，并自动读取缺失类别。',
    };
    let schemeReceipt, syncSettingsPanel;
    function applyBrowseEffects(keys) {
        if (keys.some(name => ['coverHoverWarm','coverClickWarm'].includes(name))) coverIntents?.suspend();
        if (keys.some(name => ['preheat','adaptivePreheat','previewWindow','autoCategories'].includes(name))) cockpit?.syncPreviewOptions();
        if (keys.includes('libraryTaste')) { stable = false; excludedBatch.clear(); }
        if (keys.includes('autoBoards')) autoBoardEntry = discovery?.identity;
        render();
    }
    laosijiOpenBrowseSettings = () => {
        let panel = document.querySelector('#laosiji-browse-settings');
        if (panel) { if (!panel.open) panel.showModal(); return; }
        panel = document.createElement('dialog');
        panel.id = 'laosiji-browse-settings';
        panel.className = 'laosiji-browse-settings';
        panel.setAttribute('aria-label', '浏览与推荐设置');
        const title = document.createElement('h2');
        title.textContent = '浏览与推荐设置';
        const note = document.createElement('p');
        note.textContent = '收藏、已看和黑名单仍由资源管理维护。即使关闭收藏信号，黑名单及已看仍不会进推荐；待看只保存本机，不等同站点收藏。';
        note.className = 'laosiji-settings-note';
        const governance = document.createElement('fieldset');
        const governanceTitle = document.createElement('legend');
        governanceTitle.textContent = '清除本机数据';
        governance.append(governanceTitle, note);
        const groups = document.createDocumentFragment();
        const presets = document.createElement('fieldset');
        const presetsTitle = document.createElement('legend');
        presetsTitle.textContent = '浏览方案';
        const profileLine = document.createElement('p');
        const selectLabel = document.createElement('label');
        selectLabel.textContent = '选择方案';
        const scheme = document.createElement('select');
        for (const [value,text] of [['','选择方案…'], ...Object.entries(schemeLabels)]) {
            const option = document.createElement('option'); option.value = value; option.textContent = text; scheme.append(option);
        }
        selectLabel.append(scheme);
        const explanation = document.createElement('p');
        explanation.id = 'laosiji-scheme-effect';
        const changesList = document.createElement('ul');
        changesList.className = 'laosiji-scheme-changes';
        changesList.setAttribute('aria-label', '方案将修改的选项');
        const optionLabels = new Map(settingsGroups.flatMap(([, fields]) => fields));
        const pretty = (key, value) => key === 'initialView' ? (value === 'preview' ? '三源预览' : '卡片')
            : key === 'previewWindow' ? value + ' 张' : value ? '开' : '关';
        scheme.setAttribute('aria-describedby', explanation.id);
        const presetButtons = document.createElement('div');
        presetButtons.className = 'laosiji-preset-actions';
        const status = document.createElement('p');
        status.setAttribute('role','status');
        const rows = new Map();
        const footer = document.createElement('footer');
        function action(label, handler, container = footer) {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'button is-small';
            button.textContent = label;
            button.onclick = handler;
            container.append(button);
            return button;
        }
        function update() {
            const options = model.browseOptions();
            for (const [name, input] of rows) {
                if (name === 'initialView' || name === 'previewWindow') input.value = String(options[name]);
                else input.checked = options[name];
                if (name === 'autoBoards') input.disabled = !options.nativeEntry;
                if (name === 'wheelTurn') input.disabled = !options.wheel;
                if (name === 'previewWindow' || name === 'adaptivePreheat') input.disabled = !options.preheat;
            }
            enable.textContent = model.config().enabled ? '暂停推荐与反馈' : '启用推荐与反馈';
            const active = model.previewProfile(options);
            profileLine.textContent = '当前预览方案：' + (schemeLabels[active] || '自定义');
            const picked = scheme.value;
            explanation.textContent = picked ? schemeDetails[picked] : '先看方案会改变什么，再应用。不影响键位、推荐、待看或资源库。';
            const changes = Object.entries(model.previewProfiles[picked] || {}).filter(([key,value]) => options[key] !== value);
            changesList.hidden = !changes.length;
            changesList.replaceChildren(...changes.map(([key,value]) => {
                const line = document.createElement('li');
                line.textContent = (optionLabels.get(key) || key) + '：' + pretty(key, options[key]) + ' → ' + pretty(key, value);
                return line;
            }));
            apply.disabled = !changes.length;
            undo.hidden = !schemeReceipt || schemeReceipt.epoch !== model.config().epoch;
        }
        scheme.onchange = update;
        const apply = action('应用方案', () => {
            try {
                const desired = model.previewProfiles[scheme.value];
                if (!desired) return;
                const before = model.browseOptions();
                const changes = Object.entries(desired).filter(([key, value]) => before[key] !== value);
                if (!changes.length) return;
                const epoch = model.config().epoch;
                if (!model.setBrowseOptions(Object.fromEntries(changes))) throw new Error('invalid scheme');
                schemeReceipt = {epoch, changes: changes.map(([key, applied]) => ({key, previous:before[key], applied}))};
                applyBrowseEffects(changes.map(([key]) => key));
                status.textContent = '已应用「' + schemeLabels[scheme.value] + '」';
            } catch { status.textContent = '未能应用方案'; }
            update();
        }, presetButtons);
        const undo = action('撤销方案', () => {
            if (!schemeReceipt || schemeReceipt.epoch !== model.config().epoch) return;
            try {
                const current = model.browseOptions();
                const restore = schemeReceipt.changes.filter(({key, applied}) => current[key] === applied);
                const preserved = schemeReceipt.changes.length - restore.length;
                if (restore.length && !model.setBrowseOptions(Object.fromEntries(restore.map(({key, previous}) => [key, previous]))))
                    throw new Error('invalid scheme');
                schemeReceipt = undefined;
                if (restore.length) applyBrowseEffects(restore.map(({key}) => key));
                status.textContent = preserved ? '已保留后来修改的设置，其余已撤销' : '已恢复应用前的预览设置';
            } catch { status.textContent = '未能恢复方案'; }
            update();
        }, presetButtons);
        apply.setAttribute('data-scheme-apply', '');
        presets.append(presetsTitle,profileLine,selectLabel,explanation,changesList,presetButtons);
        for (const [section, fields] of settingsGroups) {
            const group = document.createElement('fieldset');
            const legend = document.createElement('legend');
            legend.textContent = section;
            group.append(legend);
            groups.append(group);
            for (const [name, label] of fields) {
                const row = document.createElement('label');
                const select = name === 'initialView' || name === 'previewWindow';
                const input = document.createElement(select ? 'select' : 'input');
                input.name = name;
                if (select) {
                    const choices = name === 'initialView' ? [['preview','三源预览'], ['card','卡片']] : [4,6,8].map(size => [size, size + ' 张']);
                    for (const [value, text] of choices) {
                        const item = document.createElement('option'); item.value = value; item.textContent = text; input.append(item);
                    }
                } else input.type = 'checkbox';
                input.onchange = () => {
                    try {
                        if (!model.setBrowseOption(name, name === 'previewWindow' ? Number(input.value) : select ? input.value : input.checked))
                            throw new Error('invalid setting');
                        // A later explicit edit of this field takes priority even if it changes back.
                        if (schemeReceipt) schemeReceipt.changes = schemeReceipt.changes.filter(change => change.key !== name);
                        if (!schemeReceipt?.changes.length) schemeReceipt = undefined;
                        applyBrowseEffects([name]);
                        status.textContent = '本机设置已保存';
                    } catch { status.textContent = '未能保存设置'; }
                    update();
                };
                row.append(input, label);
                group.append(row);
                rows.set(name, input);
            }
        }
        const explain = (text, label, handler) => {
            const row = document.createElement('div');
            const copy = document.createElement('p');
            copy.className = 'laosiji-settings-note';
            copy.textContent = text;
            row.append(copy);
            const button = action(label, handler, row);
            governance.append(row);
            return button;
        };
        if (clearPreviewCache) {
            const clearCache = explain('移除本标签页驾驶舱图缓存和本机三源缓存。待看、评分和推荐记录保留。',
                '清除预览缓存', async () => {
                    if (!window.confirm('清除本机预览缓存？以后打开预览时可能需要重新读取。')) return;
                    clearCache.disabled = true;
                    try {
                        coverIntents?.suspend();
                        cockpit?.resetPreviewCache();
                        prunePreview?.();
                        const {epoch} = model.config();
                        for (const key of ['frames','sheets']) GM_deleteValue(model.dataKey(epoch, 'cockpit', key));
                        const removed = await clearPreviewCache();
                        previewIndexRevision++;
                        previewCacheIndex.clear();
                        previewCacheQueue.clear();
                        render();
                        status.textContent = `已清空驾驶舱图缓存，另移除 ${removed} 条三源缓存`;
                    } catch { status.textContent = '缓存清理未完成，可稍后重试'; }
                    finally { clearCache.disabled = false; }
                });
        }
        explain('清除浏览、观看等自动学习记录。主动反馈、本机记录、续看位置和预览缓存保留。',
            '清除浏览学习记录', () => {
                const result = get('reset').onclick();
                if (result) status.textContent = result;
            });
        explain('清除作品推荐反馈、类别偏好、少推演员和手动片单偏好。待看、已看、评分、缓存和站内收藏保留。',
            '清除显式偏好', () => {
                if (!window.confirm('清除本机显式推荐偏好？此操作不能撤销，待看、已看、评分与浏览学习保留。')) return;
                const result = model.clearExplicitPreferences(model.config().epoch);
                if (result.failed) {
                    status.textContent = result.partial ? '未能完成清理，部分偏好未恢复' : '显式偏好未清除';
                    return;
                }
                lastFeedback = undefined;
                clearFeedbackNotice();
                stable = tagsChanged = true;
                model.publishRecordChange();
                render();
                status.textContent = `已清除 ${result.count} 条显式偏好`;
            });
        const enable = action('', () => { get('enable').click(); update(); });
        if (resource.open) action('管理收藏与黑名单', () => { panel.close(); resource.open('works'); });
        action('关闭', () => panel.close());
        syncSettingsPanel = update;
        panel.addEventListener('close', () => { syncSettingsPanel = undefined; panel.remove(); }, {once:true});
        panel.append(title, presets, groups, governance, status, footer);
        document.body.append(panel);
        update();
        panel.showModal();
    };
    laosijiOpenBrowseWorkbench = () => {
        if (!shelf.isConnected) return false;
        if (home) shelf.open = true;
        get('record-kind').value = 'pending';
        get('record-search').value = '';
        if (model.config().enabled && view !== 'saved') switchView('saved'); else render();
        shelf.scrollIntoView?.({block:'start'});
        (model.config().enabled ? get('saved') : get('browse-settings')).focus({preventScroll:true});
        return true;
    };
    if (home) get('summary-saved').onclick = event => {
        event.preventDefault();
        event.stopPropagation();
        laosijiOpenBrowseWorkbench();
    };
    get('browse-settings').onclick = () => laosijiOpenBrowseSettings();
    get('library').onclick = () => resource.open?.('works');
    get('apply-tags').onclick = () => {
        tagsChanged = false;
        excludedBatch.clear();
        refreshSelection();
        get('refresh').focus();
    };
    get('refresh').onclick = () => {
        tagsChanged = false;
        if (view === 'recommended') for (const code of currentCodes) excludedBatch.add(code);
        refreshSelection();
    };
    function switchView(next) {
        if (view === next) return;
        view = next;
        if (home) shelf.open = true;
        refreshSelection();
    }
    get('recommended').onclick = () => switchView('recommended');
    get('actor-discover').onclick = () => switchView('actors');
    get('actor-for-you').onclick = () => { actorMode = 'picks'; actorAnchor = ''; render(); };
    get('actor-similar').onclick = () => { actorMode = 'similar'; render(); };
    get('actor-scope').onchange = () => { actorScope = get('actor-scope').value === 'all' ? 'all' : 'female'; render(); };
    get('actor-anchor').onchange = () => { actorAnchor = get('actor-anchor').value; render(); };
    get('saved').onclick = () => switchView('saved');
    get('record-kind').onchange = render;
    get('record-search').oninput = scheduleRefresh;
    get('resume').onclick = () => {
        const order = readPendingOrder().filter(item => matchesLocalRecord(item, get('record-search').value || ''));
        if (!order.length) { render(); get('saved').focus({preventScroll:true}); return; }
        const trigger = get('resume');
        const index = order.findIndex(work => work.code === (pendingResume() || resumeCode));
        const current = Math.max(0, index);
        launchCockpit({ order, current, pending: true, resume: index >= 0, title: '我的待看',
            restore() { (trigger.hidden ? get('saved') : trigger).focus({ preventScroll: true }); } });
    };
    get('scope').onclick = () => { pageOnly = !pageOnly; excludedBatch.clear(); refreshSelection(); };
    window.addEventListener('hashchange', () => {
        const next = location.hash === '#laosiji-recommendations';
        if (next === dedicated) return;
        dedicated = next;
        if (home) shelf.open = true;
        excludedBatch.clear();
        refreshSelection();
    });
    get('undo').onclick = () => undoFeedback();
    get('reset').onclick = () => {
        if (!window.confirm('只清除自动记录的浏览学习数据？主动添加的待看、已看、评分和偏好，以及资源库、续看位置和预览缓存都会保留。')) return;
        const state = model.config();
        const nextEpoch = `${Date.now()}-${crypto.randomUUID?.() || Math.random().toString(36).slice(2)}`;
        const created = [];
        const data = model.collectData(state.epoch);
        const marks = [...model.watchedMarks(data).values()];
        const keep = new Set([...model.activeSaved(data), ...marks, ...data.review, ...data.feedback].map(item => item.code));
        function keepEntry(type, {key, ...entry}) {
            const recordId = entry.code || key?.slice(model.dataKey(state.epoch, type, '').length);
            if (!recordId) return;
            const newKey = model.dataKey(nextEpoch, type, recordId);
            GM_setValue(newKey, entry);
            created.push(newKey);
        }
        try {
            for (const type of ['saved', 'feedback', 'review', 'tag', 'list', 'actorPreference']) {
                for (const entry of data[type]) keepEntry(type, entry);
            }
            for (const entry of data.work) if (keep.has(entry.code)) keepEntry('work', entry);
            for (const entry of marks) keepEntry('watch', entry);
            for (const name of ['frames','sheets']) {
                const cache = GM_getValue(model.dataKey(state.epoch, 'cockpit', name), null);
                if (!cache) continue;
                const key = model.dataKey(nextEpoch, 'cockpit', name);
                GM_setValue(key, cache);
                created.push(key);
            }
            GM_setValue(model.settingsKey, { ...state, epoch: nextEpoch });
        } catch {
            for (const key of created) { try { GM_deleteValue(key); } catch {} }
            resetMessage = '重置未完成，原记录保留';
            render();
            return '浏览学习记录未清除';
        }
        for (const key of GM_listValues()) {
            if (key.startsWith(`${model.dataPrefix}${state.epoch}.`)) {
                try { GM_deleteValue(key); } catch {}
            }
        }
        networkSeen.clear();
        tagsChanged = false;
        exposed = new Set();
        excludedBatch.clear();
        stable = false;
        lastFeedback = undefined;
        clearFeedbackNotice();
        resetMessage = '已清除浏览学习记录，主动标记与资源库保留';
        render();
        return '已清除浏览学习记录，主动标记与资源库保留';
    };
    shelf.addEventListener('toggle', render);
    GM_addValueChangeListener(model.settingsKey, (_, previous, next, remote) => {
        if (!model.config().enabled) cockpit?.close();
        exposed = new Set();
        if (remote) {
            const before = model.browseOptions(previous || {}), after = model.browseOptions(next || {});
            const changed = Object.keys(after).filter(key => before[key] !== after[key]);
            if (schemeReceipt?.epoch !== model.config().epoch) schemeReceipt = undefined;
            else if (schemeReceipt) {
                schemeReceipt.changes = schemeReceipt.changes.filter(({key}) => !changed.includes(key));
                if (!schemeReceipt.changes.length) schemeReceipt = undefined;
            }
            if (changed.length) applyBrowseEffects(changed);
            else scheduleRefresh();
            syncSettingsPanel?.();
        } else scheduleRefresh();
    });
    GM_addValueChangeListener(model.recordsKey, (_, previous, next, remote) => {
        if (remote && next?.epoch === model.config().epoch) scheduleRefresh();
    });
    resource.whenReady().then(scheduleRefresh, scheduleRefresh);
    for (const event of ['laosiji-resource-state-changed', 'laosiji-resource-state-ready', 'laosiji-preview-rating-change']) {
        window.addEventListener(event, scheduleRefresh);
    }
    window.addEventListener('focus', refreshPreviewIndexOnReturn);
    for (const event of ['pointerdown', 'keydown', 'scroll']) {
        window.addEventListener(event, () => { if (pageContext) pageContext.active = performance.now(); }, { passive: true });
    }
    document.addEventListener('visibilitychange', () => {
        flushDetail();
        if (pageContext) pageContext.last = performance.now();
        visibleCards.clear();
        if (!document.hidden) refreshPreviewIndexOnReturn();
    });
    window.addEventListener('pagehide', flushDetail);
    if (home) {
        const recordListClick = event => {
            if (event.type === 'auxclick' && event.button !== 1 || !model.config().enabled) return;
            const anchor = event.target.closest?.('a[href*="/v/"]');
            const card = anchor?.closest('.item');
            if (!card || !card.parentElement?.matches('.movie-list, .movies, .grid, [data-laosiji-main-list]')) return;
            const code = model.workCode(getCode(card));
            model.record(code, entry => { entry.click = true; });
        };
        document.addEventListener('click', recordListClick, true);
        document.addEventListener('auxclick', recordListClick, true);
    }
    setInterval(sampleInteraction, 500);
    new MutationObserver(records => {
        const relevant = 'div.movie-list, .movies, .grid, #recommend-container, .movie-panel-info, .item';
        if (records.some(record => !shelf.contains(record.target)
            && (record.type === 'attributes' ? record.target.matches(relevant)
                : [...record.addedNodes, ...record.removedNodes].some(node => node.nodeType === 1
                    && node !== shelf && (node.matches(relevant) || node.querySelector(relevant)))))) attach();
    }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'style'] });
    attach();
}
