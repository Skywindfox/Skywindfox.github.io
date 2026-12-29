/* ==========================================================================
   Skywind Fox · 轻量桌面
   单窗口切换 / 外观 / 文档筛选 / 工具内嵌 / 独立搜索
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
       桌面窗口：同一时间只显示一个
       ---------------------------------------------------------------------- */
    var windows = {
        about: $('#aboutWindow'),
        docs: $('#docsWindow'),
        downloads: $('#downloadsWindow'),
        projects: $('#projectsWindow'),
        tools: $('#toolsWindow'),
        thoughts: $('#thoughtsWindow'),
        appearance: $('#appearanceWindow'),
        search: $('#searchWindow')
    };
    var appTitles = {
        about: '简介',
        docs: '文档',
        downloads: '下载',
        projects: '项目',
        tools: '工具',
        thoughts: '想说的话',
        appearance: '外观',
        search: '搜索'
    };
    var windowState = {};
    Object.keys(windows).forEach(function (app) {
        windowState[app] = { closed: true, positioned: false, maximized: false };
        if (windows[app]) windows[app].hidden = true;
    });

    var activeApp = null;

    function setHash(app) {
        try {
            history.replaceState(null, '', '#' + app);
        } catch (e) { /* 忽略 */ }
    }

    var desktopIconColumns = 1;

    function layoutDesktopIcons() {
        var container = $('.desktop-icons');
        if (!container) return;

        if (window.innerWidth <= 880) {
            container.style.gridTemplateRows = '';
            container.style.gridTemplateColumns = '';
            desktopIconColumns = 1;
            return;
        }

        var items = $$('.desktop-item', container);
        if (!items.length) return;

        var gap = parseFloat(getComputedStyle(container).rowGap) || 6;
        var top = container.getBoundingClientRect().top;
        var itemHeight = 0;
        items.forEach(function (item) {
            if (item.offsetHeight > itemHeight) itemHeight = item.offsetHeight;
        });

        var available = window.innerHeight - top - 12;
        var rows = Math.max(1, Math.floor((available + gap) / (itemHeight + gap)));
        rows = Math.min(rows, items.length);
        var columns = Math.ceil(items.length / rows);

        container.style.gridTemplateRows = 'repeat(' + rows + ', auto)';
        container.style.gridTemplateColumns = 'repeat(' + columns + ', 78px)';
        desktopIconColumns = columns;
    }

    function desktopReservedWidth() {
        if (desktopIconColumns <= 1) return 104;
        return 12 + desktopIconColumns * 78 + (desktopIconColumns - 1) * 4 + 6;
    }

    function positionWindow(app) {
        var win = windows[app];
        if (!win || win.dataset.positioned === 'true') return;

        win.hidden = false;
        var width = win.offsetWidth;
        var height = win.offsetHeight;
        var left = Math.max(desktopReservedWidth(), (window.innerWidth - width) / 2);
        left = Math.min(left, Math.max(8, window.innerWidth - width - 8));
        var top = Math.max(18, (window.innerHeight - height) / 2);
        win.style.left = left + 'px';
        win.style.top = top + 'px';
        win.dataset.positioned = 'true';
    }

    function repositionActiveWindow() {
        if (!activeApp) return;
        var win = windows[activeApp];
        if (!win || win.hidden || win.classList.contains('is-maximized')) return;

        var left = Math.max(desktopReservedWidth(), (window.innerWidth - win.offsetWidth) / 2);
        left = Math.min(left, Math.max(8, window.innerWidth - win.offsetWidth - 8));
        var top = Math.max(18, (window.innerHeight - win.offsetHeight) / 2);
        win.style.left = left + 'px';
        win.style.top = top + 'px';
    }

    function updateMaximizeButton(win, maximized) {
        var button = win.querySelector('.window-controls [data-action="maximize"]');
        if (!button) return;
        button.setAttribute('aria-label', maximized ? '还原' : '最大化');
        button.setAttribute('title', maximized ? '还原' : '最大化');
    }

    function hideWindow(app) {
        var win = windows[app];
        var state = windowState[app];
        if (!win || state.closed) return;

        if (win.classList.contains('is-maximized')) {
            win.classList.remove('is-maximized');
            state.maximized = false;
            updateMaximizeButton(win, false);
        }

        state.closed = true;
        win.classList.remove('is-minimized');
        win.hidden = true;
        win.setAttribute('aria-hidden', 'true');

        if (activeApp === app) {
            activeApp = null;
            document.title = 'Skywind Fox';
        }
    }

    function openApp(app) {
        var win = windows[app];
        var state = windowState[app];
        if (!win) return;

        Object.keys(windows).forEach(function (key) {
            if (key !== app && !windowState[key].closed) hideWindow(key);
        });

        if (state.closed || win.hidden) {
            win.hidden = false;
            win.classList.remove('is-closed');
            win.removeAttribute('aria-hidden');
            state.closed = false;
        }

        if (!state.positioned) positionWindow(app);
        activeApp = app;
        document.title = (appTitles[app] || '个人空间') + ' · Skywind Fox';
        setHash(app);

        if (app === 'search') {
            window.setTimeout(function () {
                var input = $('#globalSearchInput');
                if (input) input.focus();
            }, 50);
        }
    }

    function toggleMaximizeApp(app) {
        var win = windows[app];
        var state = windowState[app];
        if (!win || state.closed) return;

        var maximized = win.classList.toggle('is-maximized');
        state.maximized = maximized;
        updateMaximizeButton(win, maximized);
    }

    Object.keys(windows).forEach(function (app) {
        var win = windows[app];
        if (!win) return;

        win.querySelectorAll('[data-action]').forEach(function (button) {
            button.addEventListener('click', function (event) {
                event.stopPropagation();
                var action = button.dataset.action;
                if (action === 'minimize' || action === 'close') hideWindow(app);
                else if (action === 'maximize') toggleMaximizeApp(app);
            });
        });

        var bar = win.querySelector('.titlebar');
        if (!bar) return;

        bar.addEventListener('dblclick', function (event) {
            if (event.target.closest('button, input, select, .search')) return;
            toggleMaximizeApp(app);
        });
    });

    document.addEventListener('click', function (event) {
        var opener = event.target.closest('[data-open-app]');
        if (!opener) return;
        event.preventDefault();

        var app = opener.dataset.openApp;
        if (windows[app]) openApp(app);
    });

    /* ----------------------------------------------------------------------
       独立搜索
       ---------------------------------------------------------------------- */
    var globalSearchInput = $('#globalSearchInput');
    var globalSearchResults = $('#globalSearchResults');
    var globalSearchSummary = $('#globalSearchSummary');
    var globalSearchEmpty = $('#globalSearchEmpty');
    var searchIndex = [];
    var filteredResults = [];

    Object.keys(windows).forEach(function (app) {
        if (app === 'search') return;
        var win = windows[app];
        if (!win) return;

        win.querySelectorAll('.page').forEach(function (page) {
            var pageTitle = page.dataset.title || appTitles[app] || app;
            var pageIcon = page.dataset.icon || 'i-search';

            searchIndex.push({
                label: pageTitle,
                desc: '打开这个窗口',
                app: app,
                target: null,
                icon: pageIcon,
                trail: '窗口',
                kind: 'page',
                keywords: (pageTitle + ' ' + appTitles[app] + ' ' + app).toLowerCase()
            });

            page.querySelectorAll('.row').forEach(function (row, index) {
                var titleElement = row.querySelector('.row-title');
                if (!titleElement) return;

                var label = titleElement.textContent.trim();
                if (!label) return;

                if (!row.id) row.id = 'search-target-' + app + '-' + index;

                var iconUse = row.querySelector('.row-icon use');
                var icon = iconUse ? (iconUse.getAttribute('href') || '').replace('#', '') : 'i-paw';
                var descElement = row.querySelector('.row-desc');
                var desc = descElement ? descElement.textContent.trim() : '';

                searchIndex.push({
                    label: label,
                    desc: desc,
                    app: app,
                    target: row.id,
                    icon: icon,
                    trail: pageTitle,
                    kind: 'row',
                    keywords: (label + ' ' + desc + ' ' + pageTitle).toLowerCase()
                });
            });
        });
    });

    function makeResultRow(item, index) {
        var button = document.createElement('button');
        button.type = 'button';
        button.className = 'row search-result';
        button.dataset.index = String(index);

        var iconBox = document.createElement('span');
        iconBox.className = 'row-icon';
        if (item.kind === 'page') iconBox.classList.add('tile', 'tile-accent');

        var icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        icon.setAttribute('class', 'ico');
        icon.setAttribute('aria-hidden', 'true');
        var use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
        use.setAttribute('href', '#' + (item.icon || 'i-paw'));
        icon.appendChild(use);
        iconBox.appendChild(icon);

        var text = document.createElement('span');
        text.className = 'row-text';

        var title = document.createElement('span');
        title.className = 'row-title';
        title.textContent = item.label;

        var desc = document.createElement('span');
        desc.className = 'row-desc';
        desc.textContent = item.desc || '';

        text.appendChild(title);
        if (item.desc) text.appendChild(desc);

        var trail = document.createElement('span');
        trail.className = 'row-trail';
        trail.textContent = item.trail || '';

        var chevron = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        chevron.setAttribute('class', 'ico chevron');
        chevron.setAttribute('aria-hidden', 'true');
        var chevronUse = document.createElementNS('http://www.w3.org/2000/svg', 'use');
        chevronUse.setAttribute('href', '#i-chevron');
        chevron.appendChild(chevronUse);

        button.appendChild(iconBox);
        button.appendChild(text);
        button.appendChild(trail);
        button.appendChild(chevron);
        return button;
    }

    function renderGlobalSearch(query) {
        if (!globalSearchInput || !globalSearchResults) return;

        var normalized = query.trim().toLowerCase();

        if (!normalized) {
            filteredResults = searchIndex.filter(function (item) {
                return item.kind === 'page';
            });
            if (globalSearchSummary) globalSearchSummary.textContent = '输入关键词，或者直接点下面的入口';
        } else {
            filteredResults = searchIndex.filter(function (item) {
                return item.keywords.indexOf(normalized) !== -1;
            }).sort(function (a, b) {
                var aExact = a.label.toLowerCase() === normalized ? 0 : 1;
                var bExact = b.label.toLowerCase() === normalized ? 0 : 1;
                if (aExact !== bExact) return aExact - bExact;
                var aPage = a.kind === 'page' ? 0 : 1;
                var bPage = b.kind === 'page' ? 0 : 1;
                return aPage - bPage;
            }).slice(0, 40);
            if (globalSearchSummary) {
                globalSearchSummary.textContent = '找到 ' + filteredResults.length + ' 个结果';
            }
        }

        globalSearchResults.innerHTML = '';
        filteredResults.forEach(function (item, index) {
            globalSearchResults.appendChild(makeResultRow(item, index));
        });

        if (globalSearchEmpty) globalSearchEmpty.hidden = filteredResults.length !== 0;
    }

    function openSearchResult(item) {
        if (!item) return;
        openApp(item.app);

        if (!item.target) return;
        var target = document.getElementById(item.target);
        if (!target) return;

        var parentDetails = target.closest('details');
        if (parentDetails) parentDetails.open = true;

        window.setTimeout(function () {
            target.scrollIntoView({ block: 'center', behavior: 'smooth' });
            target.classList.remove('is-flash');
            void target.offsetWidth;
            target.classList.add('is-flash');
            window.setTimeout(function () {
                target.classList.remove('is-flash');
            }, 1800);
        }, 80);
    }

    if (globalSearchInput) {
        globalSearchInput.addEventListener('input', function () {
            renderGlobalSearch(globalSearchInput.value);
        });
    }

    if (globalSearchResults) {
        globalSearchResults.addEventListener('click', function (event) {
            var result = event.target.closest('.search-result');
            if (!result) return;
            openSearchResult(filteredResults[parseInt(result.dataset.index, 10)]);
        });
    }

    document.addEventListener('keydown', function (event) {
        if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
            event.preventDefault();
            openApp('search');
            if (globalSearchInput) {
                globalSearchInput.focus();
                globalSearchInput.select();
            }
        }
    });

    /* ----------------------------------------------------------------------
       初始化
       ---------------------------------------------------------------------- */
    applyTheme(prefs.theme, prefs.accent, false);
    applyToggleEffects();
    applyDocFilter();
    renderGlobalSearch('');

    window.addEventListener('resize', function () {
        layoutDesktopIcons();
        repositionActiveWindow();
    });

    layoutDesktopIcons();

    var hashMap = { resources: 'downloads' };
    var initialHash = location.hash.replace('#', '');
    var initialApp = hashMap[initialHash] || initialHash;
    if (!windows[initialApp]) initialApp = 'about';
    openApp(initialApp);
})();
