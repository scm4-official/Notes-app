/* Evolve — motion (GSAP, bundled offline). Everything here is optional polish:
   if GSAP is missing or the user prefers reduced motion, the app works the same without it. */
(function () {
  const E = window.E, g = window.gsap;
  const reduce = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const on = !!g && !reduce;
  const EASE = 'power3.out';
  E.fx = { on };

  // ---- scrolling rows: fade the edge that still has content ----
  const edge = (el) => {
    const l = el.scrollLeft > 4, r = el.scrollLeft + el.clientWidth < el.scrollWidth - 4;
    el.classList.toggle('fl', l); el.classList.toggle('fr', r);
  };
  const edges = (root) => (root || document).querySelectorAll('.chips.scroll,.tbar').forEach((el) => {
    edge(el); if (!el._edge) { el._edge = 1; el.addEventListener('scroll', () => edge(el), { passive: true }); }
  });
  E.fx.edges = edges;

  // ---- entrance: stagger the direct blocks of a container ----
  const enter = (els, o) => {
    if (!on || !els || !els.length) return;
    els = [].slice.call(els, 0, 14);
    g.fromTo(els, { y: (o && o.y) || 14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.42, ease: EASE, stagger: 0.045, delay: (o && o.delay) || 0, clearProps: 'transform,opacity', overwrite: true });
  };

  // progress bars grow in from zero
  const bars = (root) => {
    if (!on) return;
    root.querySelectorAll('.prog i,.xpbar i').forEach((b) => {
      const w = b.style.width; if (!w) return;
      g.fromTo(b, { width: 0 }, { width: w, duration: 0.7, ease: 'power2.out', delay: 0.15 });
    });
  };

  // whole numbers in stat tiles count up
  const counts = (root) => {
    if (!on) return;
    root.querySelectorAll('.stat b,.stats3 b').forEach((b) => {
      const n = b.firstChild; if (!n || n.nodeType !== 3) return;
      const m = /^(\d{1,5})(%?)$/.exec(n.nodeValue.trim()); if (!m) return;
      const end = +m[1], suf = m[2], o = { v: 0 };
      g.to(o, { v: end, duration: 0.8, ease: 'power2.out', delay: 0.1, onUpdate: () => { n.nodeValue = Math.round(o.v) + suf; } });
    });
  };

  // ---- tab render: animate only when the view itself changes, not on every tick ----
  let lastKey = '';
  const baseRender = E.render;
  E.render = function () {
    const r = baseRender.apply(this, arguments);
    document.body.dataset.tab = E.ui.tab;
    const m = E.$('#main');
    edges(m);
    const key = E.ui.tab + '|' + (E.ui.tab === 'grow' ? E.ui.gTab : '') + '|' + (E.ui.tab === 'insights' ? E.ui.iRange : '');
    if (key !== lastKey) {
      const tabChanged = lastKey.split('|')[0] !== E.ui.tab; lastKey = key;
      if (on) {
        if (tabChanged && document.querySelector('#hdr h1')) g.fromTo('#hdr h1,#hdr p', { y: 6, opacity: 0 }, { y: 0, opacity: 1, duration: 0.35, ease: EASE, stagger: 0.04, clearProps: 'transform,opacity' });
        const blocks = [].filter.call(m.children, (c) => !c.matches('.chips.scroll') || tabChanged);
        enter(blocks);
        bars(m); counts(m);
      }
    }
    return r;
  };

  // ---- layers: stagger the contents in after the sheet or page slides up ----
  const baseOpen = E.openLayer;
  E.openLayer = function (html, o) {
    const w = baseOpen.apply(this, arguments);
    edges(w);
    const body = w.querySelector('.pg-b');
    if (body) {
      const hd = w.querySelector('.pg-h');
      body.addEventListener('scroll', () => hd && hd.classList.toggle('scrolled', body.scrollTop > 4), { passive: true });
      if (!body.classList.contains('ed')) enter(body.children, { delay: 0.06, y: 10 });
      bars(body);
    } else {
      const sh = w.querySelector('.sheet');
      if (sh) enter([].filter.call(sh.children, (c) => !c.classList.contains('grab')), { delay: 0.08, y: 10 });
    }
    return w;
  };

  // ---- small confirmations ----
  const pop = (sel) => {
    if (!on) return;
    requestAnimationFrame(() => {
      const el = document.querySelector(sel); if (!el) return;
      g.fromTo(el, { scale: 0.78 }, { scale: 1, duration: 0.45, ease: 'back.out(2.6)', clearProps: 'transform' });
    });
  };
  const wrapAct = (name, selOf) => {
    const f = E.act[name]; if (!f) return;
    E.act[name] = function (el) { const sel = selOf(el); const r = f.apply(this, arguments); pop(sel); return r; };
  };
  const esc = (v) => (window.CSS && CSS.escape ? CSS.escape(v) : String(v).replace(/["\\]/g, '\\$&'));
  wrapAct('hTog', (el) => '[data-act=hTog][data-id="' + esc(el.dataset.id) + '"][data-d="' + esc(el.dataset.d) + '"]');
  wrapAct('tTog', (el) => '[data-act=tTog][data-id="' + esc(el.dataset.id) + '"]');
  wrapAct('tMood', (el) => '[data-act=tMood][data-v="' + esc(el.dataset.v) + '"]');

  // nav icon gives a small nudge when tapped
  document.addEventListener('click', (e) => {
    const b = e.target.closest('#nav button[data-tab]'); const icon = b && b.querySelector('.ic'); if (!icon || !on) return;
    g.fromTo(icon, { y: 0 }, { y: -3, duration: 0.14, ease: 'power2.out', yoyo: true, repeat: 1, clearProps: 'transform' });
  });

  // boot logo eases out instead of blinking away
  E.fx.bootOut = (el) => {
    if (!on || !el) { if (el) el.remove(); return; }
    g.to(el, { opacity: 0, duration: 0.35, ease: 'power1.out', onComplete: () => el.remove() });
  };
})();
