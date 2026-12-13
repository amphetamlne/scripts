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
    return { section, search, title, links, searchInput, identity: page.pathname + page.search };
}
