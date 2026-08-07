/* 装饰增强脚本：滚动渐入 / 滚动进度条 / 回到顶部（2026-08-07 枫白狐添加） */
(function () {
    'use strict';

    /* 1) 滚动渐入：给主要模块加 .reveal，进入视口后播放 fadeInUp；超长区块跳过渐入直接显示 */
    var targets = document.querySelectorAll('.section, .doc-card, .card, .card-external, .resource-card');
    var revealEls = [];
    var vh = window.innerHeight || document.documentElement.clientHeight || 0;
    targets.forEach(function (el, idx) {
        var tall = el.getBoundingClientRect().height > vh * 1.5;
        if (tall) {
            el.classList.add('visible'); /* 超长区块（如整页文档）直接可见，避免渐入导致内容隐身 */
        } else {
            el.classList.add('reveal');
            el.setAttribute('data-reveal-index', String(idx % 6));
            revealEls.push(el);
        }
    });

    function reveal(el) {
        if (el.classList.contains('visible')) return;
        var delay = (parseInt(el.getAttribute('data-reveal-index') || '0', 10) * 0.06).toFixed(2);
        el.style.animationDelay = delay + 's';
        el.classList.add('visible');
    }

    if ('IntersectionObserver' in window) {
        var io = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) {
                    reveal(entry.target);
                    io.unobserve(entry.target);
                }
            });
        }, { threshold: 0.01 });
        targets.forEach(function (el) { io.observe(el); });

        /* 兜底：1.5s 后强制显示视口内仍未显示的元素（防止超长区块/IO 异常导致内容隐身） */
        setTimeout(function () {
            var vh = window.innerHeight || document.documentElement.clientHeight || 0;
            revealEls.forEach(function (el) {
                if (el.classList.contains('visible')) return;
                var r = el.getBoundingClientRect();
                if (r.top < vh && r.bottom > 0) reveal(el);
            });
        }, 1500);
    } else {
        targets.forEach(function (el) { el.classList.add('visible'); });
    }

    /* 2) 滚动进度条 */
    var bar = document.getElementById('scroll-progress');
    if (bar) {
        var updateBar = function () {
            var doc = document.documentElement;
            var max = doc.scrollHeight - doc.clientHeight;
            var top = doc.scrollTop || window.pageYOffset || 0;
            bar.style.width = (max > 0 ? (top / max) * 100 : 0).toFixed(2) + '%';
        };
        window.addEventListener('scroll', updateBar, { passive: true });
        updateBar();
    }

    /* 3) 回到顶部 */
    var topBtn = document.getElementById('back-to-top');
    if (topBtn) {
        var toggleBtn = function () {
            var top = window.scrollY || document.documentElement.scrollTop || 0;
            topBtn.classList.toggle('show', top > 400);
        };
        window.addEventListener('scroll', toggleBtn, { passive: true });
        topBtn.addEventListener('click', function () {
            window.scrollTo({ top: 0, behavior: 'smooth' });
        });
        toggleBtn();
    }
})();

/* ===== 第二轮：鼠标跟随 + 点击特效（v3 防泄漏加固版） ===== */
(function () {
    'use strict';

    var glow = document.getElementById('cursor-glow');
    var dot = document.getElementById('cursor-dot');
    if (!glow && !dot) return;

    var tx = -200, ty = -200, gx = -200, gy = -200;
    var lastTrail = 0;
    var glowOn = false;
    var idleTimer = null;

    /* 光晕平滑跟随：只在鼠标活动时运行，空闲 3 秒自动停止（省电 + 避免常驻动画循环） */
    function glowStep() {
        if (!glow) return;
        gx += (tx - gx) * 0.10;
        gy += (ty - gy) * 0.10;
        glow.style.transform = 'translate(' + gx + 'px,' + gy + 'px)';
        if (glowOn) {
            if (window.requestAnimationFrame) requestAnimationFrame(glowStep);
            else setTimeout(glowStep, 33);
        }
    }
    function wakeGlow() {
        if (!glowOn) {
            glowOn = true;
            if (window.requestAnimationFrame) requestAnimationFrame(glowStep);
            else setTimeout(glowStep, 33);
        }
        clearTimeout(idleTimer);
        idleTimer = setTimeout(function () { glowOn = false; }, 3000);
    }
    function sleepGlow() {
        glowOn = false;
        clearTimeout(idleTimer);
    }

    document.addEventListener('mousemove', function (e) {
        tx = e.clientX;
        ty = e.clientY;
        if (!document.body.classList.contains('cursor-on')) document.body.classList.add('cursor-on');
        /* 爪印立即跟随（不依赖 rAF） */
        if (dot) dot.style.transform = 'translate(' + tx + 'px,' + ty + 'px)';
        wakeGlow();

        /* 拖尾爪印（节流） */
        var now = Date.now();
        if (now - lastTrail > 90) {
            lastTrail = now;
            spawnTrail(tx, ty);
        }
    }, { passive: true });

    document.addEventListener('mouseleave', function () {
        document.body.classList.remove('cursor-on');
        sleepGlow();
    });

    function spawnTrail(x, y) {
        if (document.querySelectorAll('.cursor-trail').length > 24) return;
        var el = document.createElement('i');
        el.className = 'fas fa-paw cursor-trail';
        el.setAttribute('data-born', String(Date.now()));
        el.style.left = (x + (Math.random() * 20 - 10)) + 'px';
        el.style.top = (y + (Math.random() * 20 - 10)) + 'px';
        el.style.fontSize = (20 + Math.random() * 14) + 'px';
        el.style.color = Math.random() > 0.45 ? '#7c6edb' : '#64c4c1';
        document.body.appendChild(el);
        setTimeout(function (node) { node.remove(); }, 2400, el);
    }

    /* 点击冒泡特效（所有位置都触发，包括链接/按钮） */
    var burstIcons = ['fa-paw', 'fa-star', 'fa-heart', 'fa-sparkles', 'fa-music'];
    var burstColors = ['#7c6edb', '#64c4c1', '#ff9e9e', '#a59eff'];
    var activeBursts = 0;
    document.addEventListener('pointerdown', function (e) {
        if (e.button !== 0) return;
        if (activeBursts > 24) return;
        var count = 3 + Math.floor(Math.random() * 2);
        for (var i = 0; i < count; i++) {
            var el = document.createElement('i');
            el.className = 'fas ' + burstIcons[Math.floor(Math.random() * burstIcons.length)] + ' click-burst';
            el.setAttribute('data-born', String(Date.now()));
            el.style.left = (e.clientX + (Math.random() * 44 - 22)) + 'px';
            el.style.top = (e.clientY + (Math.random() * 44 - 22)) + 'px';
            el.style.fontSize = (15 + Math.random() * 12) + 'px';
            el.style.color = burstColors[Math.floor(Math.random() * burstColors.length)];
            el.style.animationDelay = (Math.random() * 0.08).toFixed(3) + 's';
            document.body.appendChild(el);
            activeBursts++;
            setTimeout(function (node) {
                if (node.parentNode) node.parentNode.removeChild(node);
                activeBursts--;
            }, 1000, el);
        }
    });

    /* 防泄漏兜底：标签页从后台切回前台时，清掉后台节流期间滞留的过期特效节点 */
    document.addEventListener('visibilitychange', function () {
        if (document.visibilityState !== 'visible') return;
        var now = Date.now();
        document.querySelectorAll('.click-burst').forEach(function (n) {
            if (now - (parseInt(n.getAttribute('data-born'), 10) || 0) > 1050) n.remove();
        });
        document.querySelectorAll('.cursor-trail').forEach(function (n) {
            if (now - (parseInt(n.getAttribute('data-born'), 10) || 0) > 2450) n.remove();
        });
        activeBursts = document.querySelectorAll('.click-burst').length; /* 重新同步计数 */
    });
})();