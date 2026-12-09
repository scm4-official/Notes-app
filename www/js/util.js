/* Evolve — utilities */
(function () {
  const E = (window.E = window.E || {});
  E.$ = (s, r) => (r || document).querySelector(s);
  E.$$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  E.esc = (s) =>
    String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  E.uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

  // ---- dates (local, YYYY-MM-DD strings) ----
  const p2 = (n) => String(n).padStart(2, '0');
  E.ymd = (d) => { d = d || new Date(); return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); };
  E.pd = (s) => { const a = s.split('-').map(Number); return new Date(a[0], a[1] - 1, a[2]); };
  E.today = () => E.ymd(new Date());
  E.dAdd = (s, n) => { const d = E.pd(s); d.setDate(d.getDate() + n); return E.ymd(d); };
  E.dow = (s) => E.pd(s).getDay();
  E.dDiff = (a, b) => Math.round((E.pd(a) - E.pd(b)) / 86400000);
  E.wkStart = (s, ws) => { ws = ws == null ? (E.cfg ? E.cfg.weekStart : 1) : ws; return E.dAdd(s, -((E.dow(s) - ws + 7) % 7)); };
  E.fmt = (s, o) => E.pd(s).toLocaleDateString(undefined, o || { weekday: 'short', month: 'short', day: 'numeric' });
  E.fmtLong = (s) => E.pd(s).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
  E.fmtTime = (ts) => new Date(ts).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  E.rel = (s) => {
    const d = E.dDiff(s, E.today());
    if (d === 0) return 'Today';
    if (d === 1) return 'Tomorrow';
    if (d === -1) return 'Yesterday';
    const o = { month: 'short', day: 'numeric' };
    if (E.pd(s).getFullYear() !== new Date().getFullYear()) o.year = 'numeric';
    return E.fmt(s, o);
  };
  E.ago = (ts) => {
    const m = Math.floor((Date.now() - ts) / 60000);
    if (m < 1) return 'just now';
    if (m < 60) return m + 'm ago';
    const h = Math.floor(m / 60);
    if (h < 24) return h + 'h ago';
    const d = Math.floor(h / 24);
    return d < 30 ? d + 'd ago' : E.fmt(E.ymd(new Date(ts)), { month: 'short', day: 'numeric', year: 'numeric' });
  };
  E.greet = () => { const h = new Date().getHours(); return h < 5 ? 'Still up' : h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : h < 22 ? 'Good evening' : 'Good night'; };

  // ---- misc ----
  E.words = (t) => ((t || '').trim().match(/\S+/g) || []).length;
  E.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  E.sum = (a) => a.reduce((x, y) => x + y, 0);
  E.avg = (a) => (a.length ? E.sum(a) / a.length : 0);
  E.round1 = (n) => Math.round(n * 10) / 10;
  E.pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
  E.plural = (n, w, p) => n + ' ' + (n === 1 ? w : p || w + 's');
  E.debounce = (fn, ms) => { let t; const f = (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; f.flush = () => { clearTimeout(t); fn(); }; return f; };
  E.vibe = (ms) => { try { if (E.cfg && E.cfg.haptics !== false && navigator.vibrate) navigator.vibrate(ms || 10); } catch (e) {} };
  E.grow = (ta) => { ta.style.height = 'auto'; ta.style.height = Math.max(ta.scrollHeight, 44) + 'px'; };
  E.hex2rgb = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  E.seeded = (str) => { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return Math.abs(h); };

  // ---- tiny event bus ----
  const subs = {};
  E.on = (ev, fn) => { (subs[ev] = subs[ev] || []).push(fn); return () => { subs[ev] = (subs[ev] || []).filter((f) => f !== fn); }; };
  E.emit = (ev, a) => (subs[ev] || []).slice().forEach((f) => { try { f(a); } catch (e) { console.error(e); } });

  // ---- toast ----
  E.toast = (msg, o) => {
    o = o || {};
    const host = E.$('#toast'); if (!host) return;
    const d = document.createElement('div');
    d.className = 'toast';
    d.innerHTML = '<span>' + E.esc(msg) + '</span>' + (o.action ? '<button type="button">' + E.esc(o.action) + '</button>' : '');
    if (o.action) d.querySelector('button').onclick = () => { o.onAction && o.onAction(); d.remove(); };
    host.appendChild(d);
    const ms = o.ms || 2600;
    setTimeout(() => d.classList.add('out'), ms);
    setTimeout(() => d.remove(), ms + 300);
  };

  // ---- icons (Lucide, bundled in icons.js) ----
  const norm = (v) => String(v == null ? '' : v).replace(/\uFE0F/g, '');
  const svg = (inner, s, cls) => '<svg class="ic' + (cls ? ' ' + cls : '') + '" width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + inner + '</svg>';
  E.ic = (n, s) => svg((E.LUCIDE && E.LUCIDE[(E.ICON_ALIAS && E.ICON_ALIAS[n]) || n]) || '', s || 22);
  // Icon for an icon key (or an old emoji / app icon name). Anything unknown, such as an emoji typed by hand, is shown as text.
  E.ei = (v, s) => {
    const k0 = norm(v), k = (E.EMOJI_ICON && E.EMOJI_ICON[k0]) || (E.ICON_ALIAS && E.ICON_ALIAS[k0]) || k0, inner = E.LUCIDE && E.LUCIDE[k];
    return inner ? svg(inner, s || '1.15em', 'ei') : E.esc(v);
  };
  E.starRow = (n, s) => Array(Math.max(0, n | 0)).fill(E.star(true, s || '1em')).join('');
  E.star = (on, s) => svg(E.LUCIDE.star, s || '1.1em', 'ei').replace('fill="none"', on ? 'fill="currentColor"' : 'fill="none"');

  // ---- file helpers (web + Capacitor) ----
  E.isNative = () => !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
  E.plug = (n) => (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins[n]) || null;
  E.saveFile = async (name, text, mime) => {
    mime = mime || 'text/plain';
    try {
      if (E.isNative() && E.plug('Filesystem') && E.plug('Share')) {
        const r = await E.plug('Filesystem').writeFile({ path: name, data: text, directory: 'CACHE', encoding: 'utf8' });
        await E.plug('Share').share({ title: name, url: r.uri, dialogTitle: 'Save or share ' + name });
        return true;
      }
    } catch (e) { if (e && /cancel/i.test(String(e.message || e))) return false; console.warn('native save failed, falling back', e); }
    const blob = new Blob([text], { type: mime + ';charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click();
    setTimeout(() => { a.remove(); URL.revokeObjectURL(url); }, 1500);
    return true;
  };
  E.shareText = async (title, text) => {
    try {
      if (E.isNative() && E.plug('Share')) { await E.plug('Share').share({ title, text, dialogTitle: 'Share' }); return; }
      if (navigator.share) { await navigator.share({ title, text }); return; }
    } catch (e) { if (e && e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(text); E.toast('Copied to clipboard'); } catch (e) { E.toast('Sharing not available here'); }
  };
  E.pickFile = (accept) => new Promise((res) => {
    const i = document.createElement('input'); i.type = 'file'; i.accept = accept || '*/*'; i.style.display = 'none';
    i.onchange = () => { const f = i.files && i.files[0]; if (!f) { res(null); i.remove(); return; } const r = new FileReader(); r.onload = () => { res({ name: f.name, text: String(r.result) }); i.remove(); }; r.onerror = () => { res(null); i.remove(); }; r.readAsText(f); };
    document.body.appendChild(i); i.click();
  });
})();
