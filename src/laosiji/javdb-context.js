function laosijiJavdbContext(doc, locationLike) {
    const page = new URL(locationLike.href);
    const groups = [
        ['tags', '类别'], ['rankings', '排行榜'], ['actors', '演员'],
        ['series', '系列'], ['makers', '片商'], ['other', '其他'],
    ];
    const cleanLabel = text => String(text || '').replace(/\s+/g, ' ').trim().slice(0, 60);
    const sameSite = href => {
        if (!href) return null;
        try {
            const url = new URL(href, page.href);
            return url.origin === page.origin && /^https?:$/.test(url.protocol) ? url : null;
        } catch { return null; }
    };
    const groupOf = url => groups.slice(0, -1).find(([key]) => url.pathname.split('/')[1] === key)?.[0];
    const nav = [...doc.querySelectorAll('#navbar-menu-hero a[href], nav .navbar-menu a[href], .javdb-content-nav-link[href]')];
    const native = [];
    for (const link of nav) {
        const url = sameSite(link.getAttribute('href'));
        if (!url) continue;
        const label = cleanLabel(link.textContent);
        const other = link.closest('[data-laosiji-other-nav="1"]') || /^(?:看)?短[评評]$/.test(label);
        const key = groupOf(url) || (other && 'other');
        if (key) native.push({key, label, url});
    }
    const links = groups.flatMap(([key, label]) => {
        const matches = native.filter(link => link.key === key);
        const first = matches.find(link => key === 'other' && /^(?:看)?短[评評]$/.test(link.label))
            || matches.find(link => link.url.pathname === '/' + key && !link.url.search) || matches[0];
        return first ? [{key, label, href: first.url.href}] : [];
    });
    const currentOther = native.find(item => item.key === 'other' && item.url.pathname === page.pathname);
    const section = groupOf(page) || (currentOther && 'other');
    let searchInput;
    for (const form of doc.querySelectorAll('form[action]')) {
        const url = sameSite(form.getAttribute('action'));
        const input = form.querySelector('input[type="search"][name], input[name="q"], input[name="keyword"]');
        if (url?.pathname === '/search' && input && (form.getAttribute('method') || 'get').toLowerCase() === 'get') {
            searchInput ||= input;
            if (input.getClientRects().length) { searchInput = input; break; }
        }
    }
    const search = /^\/search\/?$/.test(page.pathname);
    const query = search ? cleanLabel(page.searchParams.get(searchInput?.name || 'q') || page.searchParams.get('keyword')) : '';
    const sectionName = groups.find(([key]) => key === section)?.[1];
    const heading = section && section !== 'other'
        ? cleanLabel(doc.querySelector('.actor-section-name, .actor-name, h1, .title.is-4')?.textContent) : '';
    const activeFilters = section ? [...doc.querySelectorAll('a.is-active[href], a[aria-current="page"][href], .is-active > a[href]')]
        .filter(link => {
            const url = sameSite(link.getAttribute('href'));
            return url?.pathname === page.pathname && url.search && url.search === page.search;
        }).map(link => cleanLabel(link.textContent))
        .filter(label => label && !/translation missing/i.test(label)).slice(0, 2) : [];
    const suffix = [...new Set([heading, ...activeFilters].filter(label => label && label !== sectionName))].slice(0, 2);
    const title = search ? (query ? '搜索：' + query : '搜索结果')
        : section ? [sectionName, currentOther?.label, ...suffix].filter(Boolean).join(' · ')
        : /^\/v\/[^/]+\/?$/.test(page.pathname) ? '作品详情' : '当前列表';
    const boardLinks = new Map();
    const boardNav = [...nav, ...doc.querySelectorAll('.tabs a[href], .dropdown a[href], .filters a[href], .filter a[href]')];
    for (const link of boardNav) {
        const url = sameSite(link.getAttribute('href'));
        if (!url || !/^\/rankings(?:\/movies)?\/?$/.test(url.pathname) || url.hash || url.username || url.password) continue;
        const label = cleanLabel(link.textContent);
        if (!label || /演员|演員|actresses/i.test(label)
            || !(/top\s*\d+|[日週周月]榜|[日週周月]排行|热门|熱門|热播|熱播|排行榜|ranking|charts/i.test(label))) continue;
        const id = url.pathname + url.search;
        if (!boardLinks.has(id)) boardLinks.set(id, { label, href: url.href, current: id === page.pathname + page.search });
    }
    const boardNext = section === 'rankings' ? laosijiJavdbNextPage(doc, page.href) : '';
    return { section, search, title, links, searchInput, boardLinks: [...boardLinks.values()].slice(0, 12), boardNext,
        identity: page.pathname + page.search };
}

// Trust only the actual next link for this origin, path, and filter set.
function laosijiJavdbNextPage(doc, href) {
    const current = new URL(href);
    const page = url => {
        const values = url.searchParams.getAll('page');
        if (!values.length) return 1;
        return values.length === 1 && /^\d{1,6}$/.test(values[0]) ? Number(values[0]) : 0;
    };
    const filters = url => JSON.stringify([...url.searchParams].filter(([key]) => key !== 'page').sort());
    if (!page(current)) return '';
    for (const anchor of doc.querySelectorAll('a.pagination-next[href], a[rel="next"][href]')) {
        if (anchor.getAttribute('aria-disabled') === 'true' || anchor.getAttribute('disabled') !== null) continue;
        try {
            const url = new URL(anchor.getAttribute('href'), current);
            if (url.origin === current.origin && !url.hash && !url.username && !url.password
                && url.pathname === current.pathname && filters(url) === filters(current)
                && page(url) === page(current) + 1) return url.href;
        } catch {}
    }
    return '';
}
