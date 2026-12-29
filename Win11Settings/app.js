/* ==========================================================================
   Skywind Fox · 个人空间
   页面导航 / 搜索 / 深浅色 / 个人强调色 / 文档筛选 / 窗口控制
   ========================================================================== */
(function () {
    'use strict';

    var STORAGE_KEY = 'skywind-space-ui-v2';
    var ACCENTS = ['lavender', 'iris', 'blue', 'teal', 'rose', 'graphite'];
    var ACCENT_NAMES = {
        lavender: '淡紫',
        iris: '紫罗兰',
        blue: '雾蓝',
        teal: '青瓷',
        rose: '玫瑰',
        graphite: '石墨'
    };
    var root = document.documentElement;

    function $(selector, context) {
        return (context || document).querySelector(selector);
    }

    function $$(selector, context) {
        return Array.prototype.slice.call((context || document).querySelectorAll(selector));
    }

    /* ----------------------------------------------------------------------
       偏好
       ---------------------------------------------------------------------- */
    var prefs = { theme: 'light', accent: 'lavender', toggles: {} };

    try {
        var stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
        if (stored && typeof stored === 'object') {
            if (stored.theme === 'light' || stored.theme === 'dark') prefs.theme = stored.theme;
            if (ACCENTS.indexOf(stored.accent) !== -1) prefs.accent = stored.accent;
            if (stored.toggles && typeof stored.toggles === 'object') prefs.toggles = stored.toggles;
        }
    } catch (e) { /* 使用默认值 */ }

    function savePrefs() {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
        } catch (e) { /* 忽略 */ }
    }

    /* ----------------------------------------------------------------------
       外观
       ---------------------------------------------------------------------- */
    var metaThemeColor = $('meta[name="theme-color"]');

    function syncThemeControls() {
        $$('.mode-card').forEach(function (card) {
            card.setAttribute('aria-pressed', String(card.dataset.setTheme === prefs.theme));
        });

        $$('.swatch').forEach(function (swatch) {
            var selected = swatch.dataset.accent === prefs.accent;
            swatch.setAttribute('aria-checked', String(selected));
            swatch.tabIndex = selected ? 0 : -1;
        });

        var hint = $('.preview-hint');
        if (hint) {
            hint.textContent = (prefs.theme === 'dark' ? '深色' : '浅色') +
                ' · ' + (ACCENT_NAMES[prefs.accent] || '淡紫');
        }

        if (metaThemeColor) {
            var accent = getComputedStyle(root).getPropertyValue('--accent').trim();
            metaThemeColor.setAttribute('content', accent || '#7c6edb');
        }
    }

    function applyTheme(theme, accent, persist) {
        prefs.theme = theme === 'dark' ? 'dark' : 'light';
        prefs.accent = ACCENTS.indexOf(accent) !== -1 ? accent : 'lavender';
        root.dataset.theme = prefs.theme;
        root.dataset.accent = prefs.accent;

        if (persist !== false) savePrefs();
        syncThemeControls();
    }

    $$('[data-set-theme]').forEach(function (button) {
        button.addEventListener('click', function () {
            applyTheme(button.dataset.setTheme, prefs.accent);
        });
    });

    $$('.swatch').forEach(function (swatch, index, all) {
        swatch.addEventListener('click', function () {
            applyTheme(prefs.theme, swatch.dataset.accent);
        });

        swatch.addEventListener('keydown', function (event) {
            if (['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown'].indexOf(event.key) === -1) return;
            event.preventDefault();

            var step = (event.key === 'ArrowRight' || event.key === 'ArrowDown') ? 1 : -1;
            var next = all[(index + step + all.length) % all.length];
            applyTheme(prefs.theme, next.dataset.accent);
            next.focus();
        });
    });

    /* ----------------------------------------------------------------------
       开关
       ---------------------------------------------------------------------- */
    function getSwitch(key) {
        return $('.switch[data-setting="' + key + '"]');
    }

    function isSwitchOn(key) {
        var element = getSwitch(key);
        return !!element && element.getAttribute('aria-checked') === 'true';
    }

    function applyToggleEffects() {
        if (getSwitch('transparency')) {
            root.dataset.transparency = isSwitchOn('transparency') ? 'on' : 'off';
        }
        if (getSwitch('animations')) {
            if (isSwitchOn('animations')) {
                delete root.dataset.motion;
            } else {
                root.dataset.motion = 'off';
            }
        }
    }

    $$('.switch').forEach(function (button) {
        var key = button.dataset.setting;
        if (key && typeof prefs.toggles[key] === 'boolean') {
            button.setAttribute('aria-checked', String(prefs.toggles[key]));
        }

        button.addEventListener('click', function () {
            var next = button.getAttribute('aria-checked') !== 'true';
            button.setAttribute('aria-checked', String(next));

            if (key) {
                prefs.toggles[key] = next;
                savePrefs();
            }
            applyToggleEffects();
        });
    });

    /* ----------------------------------------------------------------------
       文档筛选
       ---------------------------------------------------------------------- */
    var docFilter = $('#docFilter');
    var docRows = $$('#docRows [data-doc-kind]');
    var docEmpty = $('#docEmpty');

    function applyDocFilter() {
        if (!docFilter) return;

        var filter = docFilter.value;
        var visible = 0;

        docRows.forEach(function (row) {
            var match = filter === 'all' || row.dataset.docKind === filter;
            row.hidden = !match;
            if (match) visible += 1;
        });

        if (docEmpty) docEmpty.hidden = visible !== 0;
    }

    if (docFilter) {
        docFilter.addEventListener('change', applyDocFilter);
        applyDocFilter();
    }

    /* ----------------------------------------------------------------------
       页面导航
       ---------------------------------------------------------------------- */
    var windowElement = $('#settingsWindow');
    var contentScroll = $('#contentScroll');
    var backBtn = $('#backBtn');
    var navItems = $$('.nav-item');
    var pages = $$('.page');
    var navHistory = [];
    var currentPage = null;

    function getPage(pageId) {
        return document.getElementById('page-' + pageId);
    }

    function setHash(pageId) {
        try {
            history.replaceState(null, '', '#' + pageId);
        } catch (e) { /* 忽略 file:// 下的异常 */ }
    }

    function navigate(pageId, options) {
        options = options || {};
        var page = getPage(pageId);
        if (!page) return;

        if (currentPage && currentPage !== pageId && options.record !== false) {
            navHistory.push(currentPage);
        }

        currentPage = pageId;
        pages.forEach(function (item) {
            item.classList.toggle('is-active', item === page);
        });

        navItems.forEach(function (item) {
            var active = item.dataset.page === pageId;
            item.classList.toggle('is-active', active);
            if (active) {
                item.setAttribute('aria-current', 'page');
            } else {
                item.removeAttribute('aria-current');
            }
        });

        backBtn.disabled = navHistory.length === 0;
        document.title = (page.dataset.title || '个人空间') + ' · Skywind Fox';
        setHash(pageId);
        closeSearch();
        closeDrawer();

        if (options.target) {
            if (pageId === 'docs' && docFilter) {
                docFilter.value = 'all';
                applyDocFilter();
            }

            var target = document.getElementById(options.target);
            if (target) {
                var parentDetails = target.closest('details');
                if (parentDetails) parentDetails.open = true;

                requestAnimationFrame(function () {
                    target.scrollIntoView({ block: 'center', behavior: 'smooth' });
                    target.classList.remove('is-flash');
                    void target.offsetWidth;
                    target.classList.add('is-flash');
                    window.setTimeout(function () {
                        target.classList.remove('is-flash');
                    }, 1800);
                });
                return;
            }
        }

        contentScroll.scrollTo({ top: 0, behavior: options.instant ? 'auto' : 'smooth' });
    }

    navItems.forEach(function (item) {
        item.addEventListener('click', function () {
            navigate(item.dataset.page);
        });
    });

    var accountCard = $('.account-card');
    if (accountCard) {
        accountCard.addEventListener('click', function () {
            navigate('about');
        });
    }

    backBtn.addEventListener('click', function () {
        var previous = navHistory.pop();
        if (previous) navigate(previous, { record: false });
    });

    window.addEventListener('hashchange', function () {
        var pageId = location.hash.replace('#', '');
        if (pageId && pageId !== currentPage && getPage(pageId)) {
            navigate(pageId, { record: false });
        }
    });

    /* ----------------------------------------------------------------------
       搜索
       ---------------------------------------------------------------------- */
    var searchWrap = $('#searchWrap');
    var searchInput = $('#searchInput');
    var searchResults = $('#searchResults');
    var searchClear = $('#searchClear');
    var searchItems = [];
    var filteredResults = [];
    var activeResult = -1;

    pages.forEach(function (page) {
        var title = page.dataset.title || '个人空间';

        searchItems.push({
            label: title,
            path: '个人空间',
            icon: page.dataset.icon || 'i-paw',
            page: page.dataset.page,
            target: null,
            keywords: title.toLowerCase(),
            kind: 'page'
        });

        page.querySelectorAll('.row').forEach(function (row, index) {
            var titleElement = row.querySelector('.row-title');
            if (!titleElement) return;

            var label = titleElement.textContent.trim();
            if (!label) return;

            if (!row.id) row.id = 'search-' + page.dataset.page + '-' + index;

            var iconUse = row.querySelector('.row-icon use');
            var icon = iconUse ? (iconUse.getAttribute('href') || '').replace('#', '') : 'i-paw';
            var description = row.querySelector('.row-desc');
            var descriptionText = description ? description.textContent.trim() : '';

            searchItems.push({
                label: label,
                path: title,
                icon: icon || 'i-paw',
                page: page.dataset.page,
                target: row.id,
                keywords: (label + ' ' + descriptionText).toLowerCase(),
                kind: 'row'
            });
        });
    });

    function makeSearchHit(item, index) {
        var button = document.createElement('button');
        button.type = 'button';
        button.className = 'search-hit' + (index === activeResult ? ' is-active' : '');
        button.dataset.index = String(index);
        button.setAttribute('role', 'option');
        button.setAttribute('aria-selected', index === activeResult ? 'true' : 'false');

        var icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        icon.setAttribute('class', 'ico');
        icon.setAttribute('aria-hidden', 'true');
        var use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
        use.setAttribute('href', '#' + (item.icon || 'i-paw'));
        icon.appendChild(use);

        var copy = document.createElement('span');
        copy.className = 'search-hit-copy';

        var title = document.createElement('span');
        title.className = 'search-hit-title';
        title.textContent = item.label;

        var path = document.createElement('span');
        path.className = 'search-hit-path';
        path.textContent = item.path;

        copy.appendChild(title);
        copy.appendChild(path);

        var chevron = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        chevron.setAttribute('class', 'ico search-hit-chevron');
        chevron.setAttribute('aria-hidden', 'true');
        var chevronUse = document.createElementNS('http://www.w3.org/2000/svg', 'use');
        chevronUse.setAttribute('href', '#i-chevron');
        chevron.appendChild(chevronUse);

        button.appendChild(icon);
        button.appendChild(copy);
        button.appendChild(chevron);
        return button;
    }

    function renderSearch(query) {
        var normalized = query.trim().toLowerCase();
        activeResult = 0;

        if (!normalized) {
            filteredResults = searchItems.filter(function (item) {
                return item.kind === 'page';
            }).slice(0, 8);
        } else {
            filteredResults = searchItems.filter(function (item) {
                return item.keywords.indexOf(normalized) !== -1;
            }).slice(0, 10);
        }

        searchResults.innerHTML = '';

        if (!filteredResults.length) {
            activeResult = -1;
            var empty = document.createElement('div');
            empty.className = 'search-empty';
            empty.textContent = '没有找到与“' + query.trim() + '”相关的内容';
            searchResults.appendChild(empty);
        } else {
            filteredResults.forEach(function (item, index) {
                searchResults.appendChild(makeSearchHit(item, index));
            });
        }

        searchResults.hidden = false;
        searchInput.setAttribute('aria-expanded', 'true');
        searchClear.hidden = !searchInput.value;
    }

    function openSearch() {
        renderSearch(searchInput.value);
    }

    function closeSearch(clear) {
        searchResults.hidden = true;
        searchInput.setAttribute('aria-expanded', 'false');
        filteredResults = [];
        activeResult = -1;

        if (clear) {
            searchInput.value = '';
            searchClear.hidden = true;
        }
    }

    function updateActiveResult(nextIndex) {
        if (!filteredResults.length) return;
        activeResult = (nextIndex + filteredResults.length) % filteredResults.length;

        $$('.search-hit', searchResults).forEach(function (hit, index) {
            var active = index === activeResult;
            hit.classList.toggle('is-active', active);
            hit.setAttribute('aria-selected', active ? 'true' : 'false');
        });

        var activeHit = $('.search-hit.is-active', searchResults);
        if (activeHit) activeHit.scrollIntoView({ block: 'nearest' });
    }

    function chooseSearchResult(index) {
        var item = filteredResults[index];
        if (!item) return;
        closeSearch(true);
        searchInput.blur();
        navigate(item.page, { target: item.target });
    }

    searchInput.addEventListener('focus', openSearch);

    searchInput.addEventListener('input', function () {
        searchClear.hidden = !searchInput.value;
        renderSearch(searchInput.value);
    });

    searchInput.addEventListener('keydown', function (event) {
        if (event.key === 'ArrowDown') {
            event.preventDefault();
            updateActiveResult(activeResult + 1);
        } else if (event.key === 'ArrowUp') {
            event.preventDefault();
            updateActiveResult(activeResult - 1);
        } else if (event.key === 'Enter') {
            event.preventDefault();
            chooseSearchResult(activeResult);
        } else if (event.key === 'Escape') {
            event.preventDefault();
            closeSearch(true);
            searchInput.blur();
        }
    });

    searchClear.addEventListener('mousedown', function (event) {
        event.preventDefault();
    });

    searchClear.addEventListener('click', function () {
        searchInput.value = '';
        searchClear.hidden = true;
        renderSearch('');
        searchInput.focus();
    });

    searchResults.addEventListener('click', function (event) {
        var hit = event.target.closest('.search-hit');
        if (!hit) return;
        chooseSearchResult(parseInt(hit.dataset.index, 10));
    });

    document.addEventListener('pointerdown', function (event) {
        if (searchResults.hidden) return;
        if (!searchWrap.contains(event.target)) closeSearch(true);
    });

    document.addEventListener('keydown', function (event) {
        var active = document.activeElement;
        var typing = active && (
            active.tagName === 'INPUT' ||
            active.tagName === 'TEXTAREA' ||
            active.tagName === 'SELECT' ||
            active.isContentEditable
        );

        if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
            event.preventDefault();
            searchInput.focus();
            searchInput.select();
        } else if (event.key === '/' && !typing) {
            event.preventDefault();
            searchInput.focus();
        } else if (event.key === 'Escape') {
            if (!searchResults.hidden) {
                closeSearch(true);
                searchInput.blur();
            }
            closeDrawer();
        }
    });

    /* ----------------------------------------------------------------------
       工具页
       ---------------------------------------------------------------------- */
    var calcVersion = $('#calcVersion');
    var calcFrame = $('#calcFrame');
    var calcOpen = $('#calcOpen');
    var calcReload = $('#calcReload');

    if (calcVersion && calcFrame) {
        var calculators = {
            fixed: '../OuterLink/Calculator_fixed.html',
            original: '../OuterLink/Calculator.html'
        };

        calcVersion.addEventListener('change', function () {
            var url = calculators[calcVersion.value] || calculators.fixed;
            calcFrame.src = url;
            if (calcOpen) calcOpen.href = url;
        });

        if (calcReload) {
            calcReload.addEventListener('click', function () {
                calcFrame.src = calcFrame.src;
            });
        }
    }

    /* ----------------------------------------------------------------------
       移动端抽屉
       ---------------------------------------------------------------------- */
    var sidebar = $('#sidebar');
    var sidebarScrim = $('#sidebarScrim');
    var menuBtn = $('#menuBtn');

    function openDrawer() {
        sidebar.classList.add('is-open');
        sidebarScrim.hidden = false;
        menuBtn.setAttribute('aria-expanded', 'true');
    }

    function closeDrawer() {
        if (!sidebar.classList.contains('is-open')) return;
        sidebar.classList.remove('is-open');
        sidebarScrim.hidden = true;
        menuBtn.setAttribute('aria-expanded', 'false');
    }

    menuBtn.addEventListener('click', function () {
        if (sidebar.classList.contains('is-open')) {
            closeDrawer();
        } else {
            openDrawer();
        }
    });

    sidebarScrim.addEventListener('click', closeDrawer);

    window.addEventListener('resize', function () {
        if (window.innerWidth > 880) closeDrawer();
    });

    /* ----------------------------------------------------------------------
       窗口控制
       ---------------------------------------------------------------------- */
    var maxBtn = $('#maxBtn');
    var minBtn = $('#minBtn');
    var closeBtn = $('#closeBtn');
    var restoreDock = $('#restoreDock');
    var desktopReopen = $('#desktopReopen');
    var reopenBtn = $('#reopenBtn');
    var titlebar = $('#titlebar');

    function toggleMaximize() {
        var maximized = windowElement.classList.toggle('is-maximized');
        maxBtn.setAttribute('aria-label', maximized ? '还原' : '最大化');
        maxBtn.setAttribute('title', maximized ? '还原' : '最大化');
    }

    maxBtn.addEventListener('click', toggleMaximize);

    titlebar.addEventListener('dblclick', function (event) {
        if (event.target.closest('button, input, select, .search')) return;
        toggleMaximize();
    });

    minBtn.addEventListener('click', function () {
        windowElement.classList.add('is-minimized');
        restoreDock.hidden = false;
    });

    restoreDock.addEventListener('click', function () {
        windowElement.classList.remove('is-minimized');
        restoreDock.hidden = true;
        maxBtn.focus();
    });

    var closeDialog = $('#closeDialog');
    var closeCancel = $('#closeCancel');
    var closeConfirm = $('#closeConfirm');

    function closeWindow() {
        windowElement.classList.add('is-closed');
        windowElement.setAttribute('aria-hidden', 'true');
        window.setTimeout(function () {
            desktopReopen.hidden = false;
            reopenBtn.focus();
        }, 200);
    }

    closeBtn.addEventListener('click', function () {
        closeSearch(true);
        if (typeof closeDialog.showModal === 'function') {
            closeDialog.showModal();
        } else if (window.confirm('要关闭“设置”吗？')) {
            closeWindow();
        }
    });

    closeCancel.addEventListener('click', function () {
        closeDialog.close();
    });

    closeConfirm.addEventListener('click', function () {
        closeDialog.close();
        closeWindow();
    });

    reopenBtn.addEventListener('click', function () {
        desktopReopen.hidden = true;
        windowElement.removeAttribute('aria-hidden');
        windowElement.classList.remove('is-closed');
        window.setTimeout(function () {
            closeBtn.focus();
        }, 220);
    });

    /* ----------------------------------------------------------------------
       初始化
       ---------------------------------------------------------------------- */
    applyTheme(prefs.theme, prefs.accent, false);
    applyToggleEffects();

    var initialPage = location.hash.replace('#', '');
    navigate(getPage(initialPage) ? initialPage : 'about', { record: false, instant: true });
})();
