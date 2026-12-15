/* =========================================================
   SWH International: shared site script
   Change contact details here (and in the HTML pages).
   ========================================================= */
const CONTACT = { email: 'info@shinternational.pk', whatsapp: '923163035423' };

(() => {
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const desktop = matchMedia('(min-width: 900px)');
  const page = document.body.dataset.page || '';
  $$('[data-year]').forEach(e => e.textContent = new Date().getFullYear());

  /* Shared state read by the 3D hide every frame (pages may preset it) */
  const S = window.SH3D = Object.assign({ xf: .37, y: 0, scale: .9, rx: -.5, ry: -.5, rz: -.12, morph: 0, intro: 0, mobile: !desktop.matches }, window.SH3D || {});
  if (RM) S.intro = 1;

  const hasGsap = typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined';
  if (hasGsap) gsap.registerPlugin(ScrollTrigger);

  /* ---------- Loader (home only) ---------- */
  const loader = $('#loader');
  let started = false;
  const start = () => { if (started) return; started = true; if (loader) loader.classList.add('is-done'); intro(); };
  if (loader && RM) loader.style.display = 'none';
  if (loader) { addEventListener('load', () => setTimeout(start, RM ? 0 : 650)); setTimeout(start, 3000); }
  else if (document.readyState === 'complete') requestAnimationFrame(start); else addEventListener('DOMContentLoaded', () => requestAnimationFrame(start));

  /* ---------- Smooth scroll ---------- */
  let lenis = null;
  if (!RM && typeof Lenis !== 'undefined' && hasGsap) {
    lenis = new Lenis({ duration: 1.15, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  const header = $('#header');
  const scrollToEl = (el, instant) => {
    if (!el) return;
    const off = el.id === 'home' ? 0 : -header.offsetHeight + 1;
    if (lenis) lenis.scrollTo(el, { offset: off, duration: instant ? 0 : 1.4, immediate: !!instant });
    else { const y = el.getBoundingClientRect().top + scrollY + off; scrollTo({ top: y, behavior: RM || instant ? 'auto' : 'smooth' }); }
  };

  /* ---------- Mobile menu ---------- */
  const menuBtn = $('#menuBtn'), sheet = $('#sheet'), menuLabel = $('#menuLabel');
  const setMenu = (open) => {
    document.body.classList.toggle('menu-open', open);
    menuBtn.setAttribute('aria-expanded', open);
    menuLabel.textContent = open ? 'Close' : 'Menu';
    sheet.toggleAttribute('inert', !open);
    if (lenis) open ? lenis.stop() : lenis.start();
    document.documentElement.style.overflow = open ? 'hidden' : '';
    if (open) { header.classList.remove('is-hidden'); setTimeout(() => $('a', sheet).focus({ preventScroll: true }), 300); }
  };
  if (menuBtn) {
    sheet.setAttribute('inert', '');
    menuBtn.addEventListener('click', () => setMenu(!document.body.classList.contains('menu-open')));
    desktop.addEventListener('change', () => setMenu(false));
  }

  /* ---------- Desktop dropdown ---------- */
  $$('.dd').forEach(dd => {
    const btn = $('button', dd);
    let timer;
    const set = (o) => { dd.classList.toggle('is-open', o); btn.setAttribute('aria-expanded', o); };
    btn.addEventListener('click', () => set(!dd.classList.contains('is-open')));
    dd.addEventListener('mouseenter', () => { clearTimeout(timer); set(true); });
    dd.addEventListener('mouseleave', () => { timer = setTimeout(() => set(false), 180); });
    dd.addEventListener('focusout', e => { if (!dd.contains(e.relatedTarget)) set(false); });
    document.addEventListener('click', e => { if (!dd.contains(e.target)) set(false); });
  });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    $$('.dd.is-open').forEach(dd => { dd.classList.remove('is-open'); $('button', dd).focus(); });
    if (document.body.classList.contains('menu-open')) { setMenu(false); menuBtn.focus(); }
  });

  /* ---------- Current page in nav ---------- */
  $$('[data-nav]').forEach(a => { if (a.dataset.nav.split(' ').includes(page)) a.classList.add('is-current'); });

  /* ---------- Same-page anchor links ---------- */
  $$('a[href*="#"]').forEach(a => a.addEventListener('click', e => {
    const url = new URL(a.href, location.href);
    if (url.pathname !== location.pathname || !url.hash || url.hash.length < 2) return;
    const el = document.getElementById(decodeURIComponent(url.hash.slice(1)));
    if (!el) return;
    e.preventDefault();
    const wasOpen = document.body.classList.contains('menu-open');
    if (wasOpen) setMenu(false);
    setTimeout(() => scrollToEl(el), wasOpen ? 250 : 0);
    history.replaceState(null, '', url.hash);
  }));
  // Arriving with a #hash from another page
  if (location.hash.length > 1) {
    const el = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (el) addEventListener('load', () => setTimeout(() => { hasGsap && ScrollTrigger.refresh(); scrollToEl(el, true); }, 120));
  }

  /* ---------- Header state + progress ---------- */
  let lastY = 0;
  const progress = $('#progress');
  const onScroll = () => {
    const y = scrollY;
    header.classList.toggle('is-solid', y > 30);
    if (!document.body.classList.contains('menu-open') && !$('.dd.is-open')) header.classList.toggle('is-hidden', y > lastY && y > 400);
    lastY = y;
    const max = document.documentElement.scrollHeight - innerHeight;
    progress.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
  };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* ---------- Leather tabs (home) ---------- */
  const tabs = $$('.ltabs button'), pill = $('#pill');
  let current = -1, pinST = null;
  const setLeather = (i) => {
    if (!tabs.length || i === current) return; current = i;
    tabs.forEach((t, k) => { t.setAttribute('aria-selected', k === i); t.tabIndex = k === i ? 0 : -1; });
    $('#panel-cow').hidden = i !== 0; $('#panel-sheep').hidden = i !== 1;
    const t = tabs[i]; pill.style.width = t.offsetWidth + 'px'; pill.style.transform = `translateX(${t.offsetLeft - 4.8}px)`;
  };
  tabs.forEach((t, k) => {
    t.addEventListener('click', () => {
      if (pinST && desktop.matches) {
        const target = pinST.start + (pinST.end - pinST.start) * (k ? .82 : .02);
        lenis ? lenis.scrollTo(target, { duration: 1.2 }) : scrollTo({ top: target, behavior: RM ? 'auto' : 'smooth' });
      } else if (!hasGsap || RM) S.morph = k;
      setLeather(k);
    });
    t.addEventListener('keydown', e => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { const n = (k + 1) % 2; tabs[n].focus(); tabs[n].click(); } });
  });
  if (tabs.length) {
    requestAnimationFrame(() => setLeather(0));
    document.fonts && document.fonts.ready.then(() => { const c = current; current = -1; setLeather(c < 0 ? 0 : c); });
  }

  /* ---------- Forms: validate, then compose an email ---------- */
  const labelOf = (el) => {
    const group = el.closest('[data-label]');
    if (group) return group.dataset.label;
    const l = el.id && $(`label[for="${el.id}"]`);
    return l ? l.childNodes[0].textContent.trim() : el.name;
  };
  const checkField = (input) => {
    let msg = '';
    const v = input.value.trim();
    if (input.required && !v) msg = input.dataset.err || 'Fill in this field.';
    else if (input.type === 'email' && v && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) msg = 'Check the email address, for example name@company.com.';
    else if (input.dataset.min && v.length < +input.dataset.min) msg = input.dataset.err;
    const field = input.closest('.field'), err = field && $('.err', field);
    if (field) field.classList.toggle('is-invalid', !!msg);
    input.setAttribute('aria-invalid', !!msg);
    if (err) err.textContent = msg;
    return !msg;
  };
  $$('form[data-mailto]').forEach(form => {
    const status = $('.status', form);
    const inputs = $$('input[required], textarea[required], input[type=email], [data-min]', form);
    inputs.forEach(i => {
      i.addEventListener('blur', () => i.value && checkField(i));
      i.addEventListener('input', () => i.closest('.field')?.classList.contains('is-invalid') && checkField(i));
    });
    form.addEventListener('submit', e => {
      e.preventDefault();
      const bad = inputs.filter(i => !checkField(i));
      if (bad.length) { bad[0].focus(); return; }
      const lines = [], seen = new Set(), fd = new FormData(form), vals = {};
      for (const el of form.elements) {
        if (!el.name || seen.has(el.name) || el.type === 'submit') continue;
        seen.add(el.name);
        const v = fd.getAll(el.name).map(x => String(x).trim()).filter(Boolean).join(', ');
        vals[el.name] = v;
        if (v) lines.push(el.tagName === 'TEXTAREA' ? `\n${labelOf(el)}:\n${v}` : `${labelOf(el)}: ${v}`);
      }
      const body = lines.join('\n');
      const subject = form.dataset.subject.replace(/\{(\w+)\}/g, (_, k) => vals[k] || '').replace(/\s+–\s*$/, '');
      location.href = `mailto:${CONTACT.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      status.innerHTML = `If your email app opened with your ${form.dataset.what || 'message'} filled in, press send there to reach us. If it didn't open, email <a href="mailto:${CONTACT.email}">${CONTACT.email}</a> or <a href="https://wa.me/${CONTACT.whatsapp}?text=${encodeURIComponent(subject + '\n\n' + body)}" target="_blank" rel="noopener">send it on WhatsApp</a>.`;
      status.classList.add('is-shown');
      status.focus?.();
    });
  });

  /* ---------- Preselect leather from ?leather=cow|sheep ---------- */
  const want = new URLSearchParams(location.search).get('leather');
  if (want) { const r = $(`input[name=leather][value="${want === 'sheep' ? 'Sheep leather' : want === 'cow' ? 'Cow leather' : 'Both'}"]`); if (r) r.checked = true; }

  /* ---------- FAQ: accordion animation, search, section nav ---------- */
  const qas = $$('.qa');
  qas.forEach(d => {
    const sum = $('summary', d), ans = $('.ans', d);
    sum.addEventListener('click', e => {
      if (RM || !ans.animate) return;
      e.preventDefault();
      if (d.open) {
        const a = ans.animate({ height: [ans.offsetHeight + 'px', '0px'], opacity: [1, 0] }, { duration: 320, easing: 'cubic-bezier(.22,.8,.24,1)' });
        a.onfinish = () => { d.open = false; hasGsap && ScrollTrigger.refresh(); };
      } else {
        d.open = true;
        ans.animate({ height: ['0px', ans.offsetHeight + 'px'], opacity: [0, 1] }, { duration: 380, easing: 'cubic-bezier(.22,.8,.24,1)' }).onfinish = () => hasGsap && ScrollTrigger.refresh();
      }
    });
  });
  const search = $('#faqSearch');
  if (search) {
    const empty = $('#faqEmpty');
    const parts = d => [$('summary .q', d), $('.ans > div', d)];
    const orig = new Map(qas.map(d => [d, parts(d).map(p => p.innerHTML)]));
    const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    search.addEventListener('input', () => {
      const q = search.value.trim(); let shown = 0;
      qas.forEach(d => {
        parts(d).forEach((p, k) => p.innerHTML = orig.get(d)[k]);
        const hit = !q || d.textContent.toLowerCase().includes(q.toLowerCase());
        d.hidden = !hit; if (hit) shown++;
        if (q && hit) {
          d.open = true;
          const re = new RegExp(`(${esc(q)})`, 'gi');
          const walk = n => { if (n.nodeType === 3) { if (re.test(n.data)) { const s = document.createElement('span'); s.innerHTML = n.data.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c])).replace(re, '<mark>$1</mark>'); n.replaceWith(s); } re.lastIndex = 0; } else [...n.childNodes].forEach(walk); };
          parts(d).forEach(walk);
        } else if (!q) d.open = false;
      });
      $$('.faq-group').forEach(g => g.hidden = !$$('.qa:not([hidden])', g).length);
      empty.classList.toggle('is-shown', !shown);
      $('#faqQuery') && ($('#faqQuery').textContent = q);
      hasGsap && ScrollTrigger.refresh();
    });
  }
  const sideLinks = $$('.faq-side a');
  if (sideLinks.length) {
    const io = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) sideLinks.forEach(a => a.classList.toggle('is-current', a.hash === '#' + en.target.id)); }), { rootMargin: '-30% 0px -60% 0px' });
    $$('.faq-group').forEach(g => io.observe(g));
  }

  /* ---------- Gallery lightbox ---------- */
  const lb = $('#lightbox');
  if (lb) {
    document.body.appendChild(lb); // escape main's stacking context so it covers the header
    const items = $$('.gallery button'), img = $('img', lb), cap = $('figcaption', lb);
    let idx = 0, opener = null;
    const show = i => { idx = (i + items.length) % items.length; const src = $('img', items[idx]); img.src = src.src; img.alt = src.alt; cap.textContent = src.alt; };
    const open = (i, btn) => { opener = btn; show(i); lb.classList.add('is-open'); lb.removeAttribute('inert'); lenis && lenis.stop(); $('[data-lb=close]', lb).focus(); };
    const close = () => { lb.classList.remove('is-open'); lb.setAttribute('inert', ''); lenis && lenis.start(); opener && opener.focus(); };
    items.forEach((b, i) => b.addEventListener('click', () => open(i, b)));
    $('[data-lb=prev]', lb).addEventListener('click', () => show(idx - 1));
    $('[data-lb=next]', lb).addEventListener('click', () => show(idx + 1));
    $('[data-lb=close]', lb).addEventListener('click', close);
    lb.addEventListener('click', e => { if (e.target === lb || e.target.tagName === 'FIGURE') close(); });
    document.addEventListener('keydown', e => {
      if (!lb.classList.contains('is-open')) return;
      if (e.key === 'Escape') close(); if (e.key === 'ArrowRight') show(idx + 1); if (e.key === 'ArrowLeft') show(idx - 1);
    });
  }

  /* ---------- Markets list → globe ---------- */
  $$('[data-market]').forEach(b => b.addEventListener('click', () => {
    $$('[data-market]').forEach(x => x.classList.toggle('is-active', x === b));
    dispatchEvent(new CustomEvent('market:focus', { detail: b.dataset.market }));
    const g = $('#globe'); if (g && g.getBoundingClientRect().top < 0) scrollToEl(g.closest('section'));
  }));

  /* =========================================================
     Motion
     ========================================================= */
  function intro() {
    if (!hasGsap || RM) { S.intro = 1; return; }
    const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
    tl.to(S, { intro: 1, duration: 2.6, ease: 'power3.out' }, 0)
      .from('.hero h1 .line > span, .page-hero h1 .line > span', { yPercent: 110, duration: 1.4, stagger: .12 }, .15)
      .from('.hero [data-intro], .page-hero [data-intro]', { y: 24, opacity: 0, duration: 1.2, stagger: .07 }, .45);
    if (loader) tl.from('.header .wrap > *', { y: -20, opacity: 0, duration: 1, stagger: .06 }, .3);
  }

  if (!hasGsap || RM) {
    document.documentElement.classList.add('static-motion');
    $$('.step').forEach(st => st.classList.add('is-on'));
    return;
  }

  $$('[data-split]').forEach(h => {
    h.innerHTML = `<span class="split-line"><span>${h.innerHTML}</span></span>`;
    gsap.from(h.querySelector('.split-line > span'), { yPercent: 105, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: h, start: 'top 88%' } });
  });
  $$('[data-fade]').forEach(el => gsap.from(el, { y: 18, opacity: 0, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 90%' } }));
  $$('[data-stagger]').forEach(g => gsap.from(g.children, { y: 34, opacity: 0, duration: 1, stagger: .08, ease: 'power3.out', scrollTrigger: { trigger: g, start: 'top 85%' } }));
  $$('[data-reveal]').forEach(el => gsap.fromTo(el, { clipPath: 'inset(100% 0 0 0 round 14px)' }, { clipPath: 'inset(0% 0 0 0 round 14px)', duration: 1.5, ease: 'expo.inOut', scrollTrigger: { trigger: el, start: 'top 85%' } }));
  $$('[data-parallax]').forEach(img => gsap.fromTo(img, { yPercent: -+img.dataset.parallax / 2 }, { yPercent: +img.dataset.parallax / 2, ease: 'none', scrollTrigger: { trigger: img.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } }));
  if ($('[data-tag]')) gsap.from('[data-tag]', { rotate: 14, y: 40, opacity: 0, duration: 1.4, ease: 'elastic.out(1,.6)', scrollTrigger: { trigger: '.collage', start: 'top 60%' } });

  // Stitched threads that draw as you read
  const thread = $('#thread');
  if (thread) {
    thread.style.setProperty('--p', 0);
    ScrollTrigger.create({ trigger: '#steps', start: 'top 65%', end: 'bottom 65%', scrub: true, onUpdate: s => thread.style.setProperty('--p', s.progress) });
    $$('.step').forEach(st => ScrollTrigger.create({ trigger: st, start: 'top 66%', onEnter: () => st.classList.add('is-on'), onLeaveBack: () => st.classList.remove('is-on') }));
  }
  const rail = $('.timeline-wrap .rail-fill');
  if (rail) {
    rail.style.setProperty('--p', 0);
    ScrollTrigger.create({ trigger: '.timeline', start: 'top 60%', end: 'bottom 70%', scrub: true, onUpdate: s => rail.style.setProperty('--p', s.progress) });
    $$('.timeline li').forEach(li => gsap.from($('.t-body', li), { x: li.matches(':nth-child(odd)') && desktop.matches ? -40 : 40, opacity: 0, duration: 1.1, ease: 'power3.out', scrollTrigger: { trigger: li, start: 'top 80%' } }));
  }

  // Hero copy drifts as you leave
  const heroSel = $('#home') ? '#home' : ($('.page-hero--3d') ? '.page-hero--3d' : null);
  if (heroSel) {
    gsap.to(S, { y: 1.6, ry: S.ry - .45, rz: .1, ease: 'none', scrollTrigger: { trigger: heroSel, start: 'top top', end: 'bottom top', scrub: true } });
    gsap.to(heroSel + ' .hero-copy', { yPercent: -18, opacity: .2, ease: 'none', scrollTrigger: { trigger: heroSel, start: 'top top', end: 'bottom top', scrub: true } });
  }

  const mm = gsap.matchMedia();
  mm.add('(min-width: 900px)', () => {
    S.mobile = false;
    if ($('#leathersPin')) {
      S.xf = .37; S.scale = .9;
      gsap.fromTo(S, { y: -2.2, xf: .45, ry: -1.3, rz: .25 }, { y: 0, xf: .42, ry: -.3, rz: -.08, ease: 'none', immediateRender: false,
        scrollTrigger: { trigger: '#leathers', start: 'top bottom', end: 'top top', scrub: true } });
      const pin = gsap.timeline({ scrollTrigger: { trigger: '#leathersPin', start: 'top top+=40', end: '+=140%', pin: true, scrub: .6, onUpdate: s => setLeather(s.progress > .5 ? 1 : 0) } });
      pin.fromTo(S, { morph: 0, rx: -.5, rz: -.08 }, { morph: 1, rx: -.3, rz: .12, ease: 'power1.inOut', immediateRender: false }, 0).to(S, { ry: .15, ease: 'sine.inOut' }, 0);
      pinST = pin.scrollTrigger;
      gsap.fromTo(S, { y: 0 }, { y: 2.6, ease: 'none', immediateRender: false, scrollTrigger: { trigger: '#applications', start: 'top bottom', end: 'top top', scrub: true } });
    }
    const track = $('#appsTrack');
    if (track) {
      const dist = () => Math.max(0, track.scrollWidth - innerWidth);
      const h = gsap.to(track, { x: () => -dist(), ease: 'none', scrollTrigger: { trigger: '#appsInner', start: 'top top', end: () => '+=' + dist(), pin: true, scrub: .8, invalidateOnRefresh: true } });
      $$('.app').forEach(card => {
        gsap.fromTo(card.querySelector('img'), { xPercent: -2.5 }, { xPercent: 2.5, ease: 'none', scrollTrigger: { trigger: card, containerAnimation: h, start: 'left right', end: 'right left', scrub: true } });
        gsap.from(card, { rotate: 3, y: 50, ease: 'none', scrollTrigger: { trigger: card, containerAnimation: h, start: 'left 100%', end: 'left 60%', scrub: true } });
      });
    }
    return () => { pinST = null; };
  });
  mm.add('(max-width: 899px)', () => {
    S.mobile = true;
    if ($('#home')) { S.xf = 0; S.scale = .78; }
    else if ($('.page-hero--3d')) { S.xf = 0; S.scale = .58; }
    $$('.lpanel').forEach(p => gsap.from(p, { y: 30, opacity: 0, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: p, start: 'top 88%' } }));
  });
  addEventListener('load', () => ScrollTrigger.refresh());
})();
