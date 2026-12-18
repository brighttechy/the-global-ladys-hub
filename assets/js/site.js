/* The Global Lady's Hub — front-end interactions (no dependencies) */
(() => {
    const d = document, root = d.documentElement;
    root.classList.add('js');
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const $ = (s, c = d) => c.querySelector(s), $$ = (s, c = d) => [...c.querySelectorAll(s)];

    /* sticky header + back-to-top */
    const header = $('.site-header'), toTop = $('.to-top');
    const onScroll = () => {
        const y = scrollY;
        header && header.classList.toggle('is-stuck', y > 30);
        toTop && toTop.classList.toggle('is-on', y > 900);
    };
    addEventListener('scroll', onScroll, { passive: true }); onScroll();

    /* mobile menu */
    const burger = $('.burger');
    burger && burger.addEventListener('click', () => {
        const open = !d.body.classList.contains('nav-open');
        d.body.classList.toggle('nav-open', open);
        burger.setAttribute('aria-expanded', open);
        burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    });
    $$('.nav a').forEach(a => a.addEventListener('click', () => d.body.classList.remove('nav-open')));
    d.addEventListener('keydown', e => { if (e.key === 'Escape') d.body.classList.remove('nav-open'); });

    /* reveal on scroll, staggered by siblings */
    const reveals = $$('.reveal');
    reveals.forEach(el => {
        const sibs = [...el.parentElement.children].filter(c => c.classList.contains('reveal'));
        const i = sibs.indexOf(el);
        if (i > 0) el.style.setProperty('--d', Math.min(i * 0.08, 0.5) + 's');
    });
    if ('IntersectionObserver' in window && !reduce) {
        const io = new IntersectionObserver(es => es.forEach(e => {
            if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
        }), { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
        reveals.forEach(el => io.observe(el));
    } else reveals.forEach(el => el.classList.add('is-in'));

    /* counting stats */
    const counters = $$('[data-count]');
    const countIO = 'IntersectionObserver' in window && new IntersectionObserver(es => es.forEach(e => {
        if (!e.isIntersecting) return;
        countIO.unobserve(e.target);
        const el = e.target, raw = el.dataset.count, m = raw.match(/^(\D*)(\d+)(.*)$/);
        if (!m || reduce) return;
        const end = +m[2], t0 = performance.now(), dur = 1600;
        const tick = t => {
            const p = Math.min(1, (t - t0) / dur), v = Math.round(end * (1 - Math.pow(1 - p, 3)));
            el.textContent = m[1] + v + m[3];
            if (p < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
    }), { threshold: 0.6 });
    countIO && counters.forEach(c => countIO.observe(c));

    /* gold constellation — echoes the network motif in the logo */
    $$('canvas.constellation').forEach(cv => {
        if (reduce) return;
        const ctx = cv.getContext('2d');
        let w, h, pts = [], raf, visible = true;
        const dpr = Math.min(devicePixelRatio || 1, 2);
        const size = () => {
            w = cv.offsetWidth; h = cv.offsetHeight;
            cv.width = w * dpr; cv.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            const n = Math.round(Math.min(70, (w * h) / 18000));
            pts = Array.from({ length: n }, () => ({ x: Math.random() * w, y: Math.random() * h, vx: (Math.random() - .5) * .25, vy: (Math.random() - .5) * .25, r: Math.random() * 1.6 + .6 }));
        };
        const draw = () => {
            ctx.clearRect(0, 0, w, h);
            for (const p of pts) {
                p.x += p.vx; p.y += p.vy;
                if (p.x < 0 || p.x > w) p.vx *= -1;
                if (p.y < 0 || p.y > h) p.vy *= -1;
            }
            for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
                const a = pts[i], b = pts[j], dx = a.x - b.x, dy = a.y - b.y, dist = dx * dx + dy * dy;
                if (dist < 15000) {
                    ctx.strokeStyle = `rgba(212,164,55,${(1 - dist / 15000) * .35})`;
                    ctx.lineWidth = .7; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
                }
            }
            for (const p of pts) {
                ctx.fillStyle = 'rgba(243,210,122,.85)';
                ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill();
            }
            if (visible) raf = requestAnimationFrame(draw);
        };
        size(); draw();
        addEventListener('resize', () => { cancelAnimationFrame(raf); size(); draw(); });
        new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) { cancelAnimationFrame(raf); draw(); } }).observe(cv);
    });

    /* portfolio filters */
    const grid = $('[data-filterable]');
    $$('.filters button').forEach(btn => btn.addEventListener('click', () => {
        $$('.filters button').forEach(b => b.classList.toggle('is-on', b === btn));
        const f = btn.dataset.filter;
        $$('.work', grid).forEach(w => {
            const show = f === '*' || w.dataset.cat === f;
            w.classList.toggle('is-hidden', !show);
            if (show) { w.classList.remove('is-in'); requestAnimationFrame(() => w.classList.add('is-in')); }
        });
    }));

    /* lightbox */
    const lb = $('#lightbox');
    if (lb) {
        const stage = $('.lightbox__stage', lb), capT = $('.lightbox__cap strong', lb), capD = $('.lightbox__cap span', lb);
        let list = [], idx = 0, lastFocus;
        const show = i => {
            idx = (i + list.length) % list.length;
            const b = list[idx], src = b.dataset.lightbox, kind = b.dataset.kind;
            stage.innerHTML = '';
            let el;
            if (kind === 'video') { el = d.createElement('iframe'); el.src = src; el.allow = 'autoplay; fullscreen; encrypted-media'; el.allowFullscreen = true; el.title = b.dataset.title; }
            else if (kind === 'mp4') { el = d.createElement('video'); el.src = src; el.controls = true; el.autoplay = true; el.playsInline = true; }
            else { el = d.createElement('img'); el.src = src; el.alt = b.dataset.title; el.referrerPolicy = 'no-referrer'; }
            // match the player to the cover's shape so vertical (reel) videos aren't letterboxed
            const cover = b.querySelector('img');
            if (kind !== 'image' && cover && cover.naturalWidth) {
                const ratio = cover.naturalWidth / cover.naturalHeight;
                el.style.aspectRatio = ratio;
                if (ratio < 1) { el.style.height = '100%'; el.style.width = 'auto'; }
            }
            stage.appendChild(el);
            capT.textContent = b.dataset.title || ''; capD.textContent = b.dataset.desc || '';
        };
        const open = btn => {
            list = $$('[data-lightbox]').filter(b => !b.closest('.is-hidden'));
            lastFocus = btn; lb.hidden = false; requestAnimationFrame(() => lb.classList.add('is-open'));
            d.body.style.overflow = 'hidden';
            show(list.indexOf(btn)); $('.lightbox__close', lb).focus();
        };
        const close = () => { lb.classList.remove('is-open'); d.body.style.overflow = ''; setTimeout(() => { lb.hidden = true; stage.innerHTML = ''; }, 300); lastFocus && lastFocus.focus(); };
        d.addEventListener('click', e => { const b = e.target.closest('[data-lightbox]'); if (b) { e.preventDefault(); open(b); } });
        $('.lightbox__close', lb).addEventListener('click', close);
        $('.lightbox__prev', lb).addEventListener('click', () => show(idx - 1));
        $('.lightbox__next', lb).addEventListener('click', () => show(idx + 1));
        lb.addEventListener('click', e => { if (e.target === lb || e.target === stage) close(); });
        d.addEventListener('keydown', e => {
            if (lb.hidden) return;
            if (e.key === 'Escape') close();
            if (e.key === 'ArrowLeft') show(idx - 1);
            if (e.key === 'ArrowRight') show(idx + 1);
        });
        let sx = 0;
        lb.addEventListener('touchstart', e => sx = e.touches[0].clientX, { passive: true });
        lb.addEventListener('touchend', e => { const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 50) show(idx + (dx < 0 ? 1 : -1)); });
    }

    /* testimonial slider */
    $$('[data-slider]').forEach(sl => {
        const track = $('.slider__track', sl), slides = [...track.children], dots = $('.slider__dots', sl);
        if (slides.length < 2) return;
        let i = 0, timer;
        const go = n => {
            i = (n + slides.length) % slides.length;
            track.style.transform = `translateX(${-100 * i}%)`;
            [...dots.children].forEach((b, k) => b.classList.toggle('is-on', k === i));
        };
        slides.forEach((_, k) => { const b = d.createElement('button'); b.type = 'button'; b.ariaLabel = 'Show testimonial ' + (k + 1); b.onclick = () => { go(k); restart(); }; dots.appendChild(b); });
        const restart = () => { clearInterval(timer); if (!reduce) timer = setInterval(() => go(i + 1), 7000); };
        go(0); restart();
        sl.addEventListener('mouseenter', () => clearInterval(timer));
        sl.addEventListener('mouseleave', restart);
    });

    /* services sub-nav highlight */
    const sub = $$('.subnav a');
    if (sub.length && 'IntersectionObserver' in window) {
        const map = new Map(sub.map(a => [a.getAttribute('href').slice(1), a]));
        const sio = new IntersectionObserver(es => es.forEach(e => {
            if (e.isIntersecting) { sub.forEach(a => a.classList.remove('is-on')); const a = map.get(e.target.id); a && a.classList.add('is-on'); }
        }), { rootMargin: '-45% 0px -50% 0px' });
        map.forEach((_, id) => { const s = d.getElementById(id); s && sio.observe(s); });
    }

    /* land on the form (or any #anchor) after load, once layout has settled */
    if (location.hash.length > 1) {
        const target = d.getElementById(decodeURIComponent(location.hash.slice(1)));
        if (target) addEventListener('load', () => setTimeout(() => target.scrollIntoView({ behavior: 'instant', block: 'start' }), 60));
    }

    /* subtle parallax on hero arches */
    const art = $('.hero__art');
    if (art && !reduce && matchMedia('(pointer:fine)').matches) {
        const arches = $$('.arch', art);
        $('.hero').addEventListener('mousemove', e => {
            const x = e.clientX / innerWidth - .5, y = e.clientY / innerHeight - .5;
            arches.forEach((a, k) => { const f = (k + 1) * 8; a.style.translate = `${x * f}px ${y * f}px`; });
        });
    }
})();

/* Enquiry forms: preselect "?interest=" and, on the static copy, send through WhatsApp. */
(function () {
    var form = document.getElementById('enquiry');
    if (!form) return;
    var want = new URLSearchParams(location.search).get('interest');
    var sel = form.querySelector('select[name="interest"]');
    if (want && sel) for (var i = 0; i < sel.options.length; i++) if (sel.options[i].text === want) sel.selectedIndex = i;
    if (!form.dataset.wa) return;
    form.addEventListener('submit', function (ev) {
        ev.preventDefault();
        var v = function (n) { var el = form.elements[n]; return el ? el.value.trim() : ''; };
        if (!v('name')) { form.elements.name.focus(); return; }
        var lines = ['Hello The Global Lady\'s Hub, I\'d like to make an enquiry.', '', 'Name: ' + v('name')];
        if (v('email')) lines.push('Email: ' + v('email'));
        if (v('phone')) lines.push('Phone: ' + v('phone'));
        if (v('interest')) lines.push('Interested in: ' + v('interest'));
        if (v('budget')) lines.push('Budget: ' + v('budget'));
        if (v('message')) lines.push('', v('message'));
        window.open('https://wa.me/' + form.dataset.wa + '?text=' + encodeURIComponent(lines.join('\n')), '_blank', 'noopener');
    });
})();
