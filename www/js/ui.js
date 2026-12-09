/* Evolve — layer stack (sheets / pages / dialogs), shared UI helpers */
(function () {
  const E = window.E;
  const esc = E.esc;
  E.layers = []; E.act = {}; E.chg = {}; E.inp = {}; E.views = {};
  E.ui = { tab: 'today', jSel: null, jMonth: null, jLimit: 25, nNb: 'all', nTag: '', nView: 'list', nSort: 'updated', gTab: 'habits', tFilter: 'today', iRange: 30, pOff: 0 };

  // A layer is pushed on the browser history so the Android back button closes the top one.
  E.openLayer = (html, o) => {
    o = o || {};
    const root = E.$('#layers'); const w = document.createElement('div');
    const kind = o.kind || 'sheet';
    w.className = 'layer k-' + kind + (o.cls ? ' ' + o.cls : '');
    w.innerHTML = kind === 'sheet' ? '<div class="scrim" data-act="closeLayer"></div><div class="sheet" role="dialog" aria-modal="true"><div class="grab"></div>' + html + '</div>'
      : kind === 'dialog' ? '<div class="scrim" data-act="closeLayer"></div><div class="dlg" role="dialog" aria-modal="true">' + html + '</div>'
        : '<div class="pg" role="dialog" aria-modal="true">' + html + '</div>';
    root.appendChild(w);
    requestAnimationFrame(() => requestAnimationFrame(() => w.classList.add('in')));
    history.pushState({ layer: E.layers.length + 1 }, '');
    E.layers.push({ w, onClose: o.onClose });
    if (o.onMount) o.onMount(w);
    return w;
  };
  E.closeLayer = () => { if (E.layers.length) history.back(); };
  const popTop = () => {
    const l = E.layers.pop(); if (!l) return;
    l.w.classList.remove('in'); setTimeout(() => l.w.remove(), 220);
    try { l.onClose && l.onClose(); } catch (e) { console.error(e); }
  };
  window.addEventListener('popstate', () => { const keep = (history.state && history.state.layer) || 0; while (E.layers.length > keep) popTop(); });

  E.page = (title, body, o) => {
    o = o || {};
    const html = '<div class="pg-h"><button class="ib" data-act="closeLayer" aria-label="Back">' + E.ic('back') + '</button><div class="pg-t">' + title + '</div><div class="pg-r">' + (o.right || '') + '</div></div><div class="pg-b' + (o.bodyCls ? ' ' + o.bodyCls : '') + '">' + body + '</div>' + (o.foot || '');
    return E.openLayer(html, Object.assign({ kind: 'page' }, o));
  };
  E.sheet = (html, o) => E.openLayer(html, Object.assign({ kind: 'sheet' }, o));

  E.confirm = (msg, o) => new Promise((res) => {
    o = o || {}; let val = false;
    const w = E.openLayer('<div class="dlg-b"><p>' + esc(msg) + '</p><div class="row end"><button class="btn ghost" data-r="0">Cancel</button><button class="btn' + (o.danger ? ' danger' : '') + '" data-r="1">' + esc(o.ok || 'OK') + '</button></div></div>', { kind: 'dialog', onClose: () => res(val) });
    w.addEventListener('click', (e) => { const b = e.target.closest('[data-r]'); if (b) { val = b.dataset.r === '1'; E.closeLayer(); } });
  });
  E.ask = (title, val, o) => new Promise((res) => {
    o = o || {}; let out = null;
    const w = E.openLayer('<div class="dlg-b"><h3>' + esc(title) + '</h3><input class="inp" id="askIn" type="' + (o.type || 'text') + '" value="' + esc(val || '') + '" placeholder="' + esc(o.ph || '') + '" autocomplete="off"><div class="row end"><button class="btn ghost" data-r="0">Cancel</button><button class="btn" data-r="1">' + esc(o.ok || 'Save') + '</button></div></div>', { kind: 'dialog', onClose: () => res(out) });
    const inp = w.querySelector('#askIn'); setTimeout(() => { inp.focus(); inp.select(); }, 80);
    const done = () => { out = inp.value.trim(); E.closeLayer(); };
    w.addEventListener('click', (e) => { const b = e.target.closest('[data-r]'); if (b) { if (b.dataset.r === '1') done(); else E.closeLayer(); } });
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') done(); });
  });
  E.choose = (title, opts, cur) => new Promise((res) => {
    let out;
    const w = E.sheet('<h3 class="sh-t">' + esc(title) + '</h3><div class="list">' + opts.map((o, i) => '<button class="li' + (o.v === cur ? ' sel' : '') + '" data-i="' + i + '"><span class="li-e">' + (o.e ? (String(o.e).charAt(0) === '<' ? o.e : E.ei(o.e)) : '') + '</span><span class="li-t">' + esc(o.l) + (o.d ? '<small>' + esc(o.d) + '</small>' : '') + '</span>' + (o.v === cur ? E.ic('check', 18) : '') + '</button>').join('') + '</div>', { onClose: () => res(out) });
    w.addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (b) { out = opts[+b.dataset.i].v; E.closeLayer(); } });
  });

  // icon picker (habits, notebooks)
  E.pickIcon = (cur) => new Promise((res) => {
    let out;
    const w = E.sheet('<h3 class="sh-t">Choose an icon</h3><div class="chips wrap">' + E.ICON_PICKER.map((k) => '<button class="emo' + (k === cur ? ' on' : '') + '" data-k="' + k + '" aria-label="' + k.replace(/-/g, ' ') + '">' + E.ei(k, 22) + '</button>').join('') + '</div>', { onClose: () => res(out) });
    w.addEventListener('click', (e) => { const b = e.target.closest('[data-k]'); if (b) { out = b.dataset.k; E.closeLayer(); } });
  });

  // chips helper
  E.chips = (items, cur, act, extra) => '<div class="chips scroll">' + items.map((i) => '<button class="chip' + (i.v === cur ? ' on' : '') + '" data-act="' + act + '" data-v="' + esc(i.v) + '"' + (extra || '') + '>' + (i.i ? E.ei(i.i) + ' ' : '') + (i.l) + '</button>').join('') + '</div>';
  E.empty = (emoji, title, text, btn) => '<div class="empty"><div class="em">' + E.ei(emoji, 46) + '</div><h3>' + esc(title) + '</h3><p>' + esc(text) + '</p>' + (btn || '') + '</div>';
  E.moodBtn = (m, cur, act) => '<button class="mood' + (cur === m.v ? ' on' : '') + '" data-act="' + act + '" data-v="' + m.v + '" aria-label="' + m.n + '"><span>' + E.ei(m.e, 28) + '</span><small>' + m.n + '</small></button>';
  E.undoToast = (msg, fn) => E.toast(msg, { action: 'Undo', onAction: fn, ms: 4200 });

  // ---------- speech to text (where the WebView supports it) ----------
  E.speech = { ok: !!(window.SpeechRecognition || window.webkitSpeechRecognition), rec: null };
  E.speech.toggle = (target, btn) => {
    if (E.speech.rec) { try { E.speech.rec.stop(); } catch (e) {} return; }
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition; if (!SR) return E.toast('Voice input is not available on this device');
    const r = new SR(); r.lang = navigator.language || 'en-US'; r.interimResults = false; r.continuous = false;
    r.onresult = (ev) => { const t = Array.from(ev.results).map((x) => x[0].transcript).join(' '); target.value += (target.value && !/\s$/.test(target.value) ? ' ' : '') + t; target.dispatchEvent(new Event('input', { bubbles: true })); };
    r.onend = () => { E.speech.rec = null; btn && btn.classList.remove('rec'); };
    r.onerror = (e) => { E.toast(e.error === 'not-allowed' ? 'Microphone permission denied' : 'Voice input stopped'); };
    E.speech.rec = r; btn && btn.classList.add('rec'); try { r.start(); } catch (e) { E.speech.rec = null; }
  };
})();
