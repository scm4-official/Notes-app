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

  // ---- icons ----
  const P = {
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    settings: '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
    plus: '<path d="M12 5v14M5 12h14"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', back: '<path d="M15 5l-7 7 7 7"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', right: '<path d="M9 5l7 7-7 7"/>', left: '<path d="M15 5l-7 7 7 7"/>',
    today: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    journal: '<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h11"/>',
    notes: '<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 13h6M10 17h6"/>',
    grow: '<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
    insights: '<path d="M5 20V10M12 20V4M19 20v-7"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
    pin: '<path d="M9 3h6l-1 6 3 3H7l3-3zM12 12v9"/>',
    more: '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>', timer: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6"/>',
    flame: '<path d="M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 1-9z"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    share: '<circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="M8.2 11l7.6-4M8.2 13l7.6 4"/>',
    download: '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>', upload: '<path d="M12 16V5M7 9l5-5 5 5M5 20h14"/>',
    calendar: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>',
    tag: '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1"/>', folder: '<path d="M3 6h6l2 2h10v11H3z"/>',
    archive: '<rect x="3" y="4" width="18" height="4" rx="1"/><path d="M5 8v12h14V8M10 12h4"/>',
    bold: '<path d="M7 5h6a3.5 3.5 0 0 1 0 7H7zM7 12h7a3.5 3.5 0 0 1 0 7H7z"/>', italic: '<path d="M10 5h8M6 19h8M14 5l-4 14"/>',
    heading: '<path d="M6 5v14M18 5v14M6 12h12"/>',
    list: '<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="18" r="1"/>',
    checklist: '<rect x="4" y="4" width="5" height="5" rx="1"/><path d="M12 6.5h8M12 17.5h8"/><rect x="4" y="15" width="5" height="5" rx="1"/>',
    quote: '<path d="M5 8h5v5H7c0 2 1 3 3 3M14 8h5v5h-3c0 2 1 3 3 3"/>', code: '<path d="M8 8l-4 4 4 4M16 8l4 4-4 4M14 5l-4 14"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
    eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
    play: '<path d="M7 4l13 8-13 8z"/>', pause: '<path d="M8 5v14M16 5v14"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
    star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
    moon: '<path d="M20 14A8 8 0 0 1 10 4a8 8 0 1 0 10 10z"/>', target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
    refresh: '<path d="M20 11A8 8 0 0 0 5.5 7M4 4v4h4M4 13a8 8 0 0 0 14.5 4M20 20v-4h-4"/>',
    bell: '<path d="M6 17V11a6 6 0 0 1 12 0v6l2 2H4zM10 21h4"/>', skip: '<path d="M5 5l10 7-10 7zM19 5v14"/>',
    undo: '<path d="M9 7L4 12l5 5M4 12h10a6 6 0 0 1 0 12"/>', sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2"/>',
  };
  E.ic = (n, s) => '<svg class="ic" width="' + (s || 22) + '" height="' + (s || 22) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (P[n] || '') + '</svg>';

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
