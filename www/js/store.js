/* Evolve — storage, state, derived stats, backup */
(function () {
  const E = window.E;
  const STORES = ['notes', 'journal', 'habits', 'logs', 'goals', 'tasks', 'focus', 'reviews', 'wheel', 'notebooks', 'meta'];
  const S = (E.S = {});
  STORES.forEach((s) => (S[s] = []));
  E.STORES = STORES;

  // ---------- persistence: IndexedDB -> localStorage -> memory ----------
  const DB = (E.DB = { mode: 'idb', db: null, mem: {} });
  DB.open = () => new Promise((res) => {
    let done = false;
    const fallback = () => {
      if (done) return; done = true;
      DB.mode = 'ls';
      try { localStorage.setItem('__t', '1'); localStorage.removeItem('__t'); } catch (e) { DB.mode = 'mem'; }
      res();
    };
    try {
      if (!window.indexedDB) return fallback();
      const rq = indexedDB.open('evolve', 1);
      rq.onupgradeneeded = () => { STORES.forEach((s) => { if (!rq.result.objectStoreNames.contains(s)) rq.result.createObjectStore(s, { keyPath: 'id' }); }); };
      rq.onsuccess = () => { if (done) { try { rq.result.close(); } catch (e) {} return; } done = true; DB.db = rq.result; res(); };
      rq.onerror = fallback; rq.onblocked = fallback;
      setTimeout(fallback, 4000);
    } catch (e) { fallback(); }
  });
  DB.getAll = (s) => new Promise((res) => {
    if (DB.mode === 'idb') {
      try { const r = DB.db.transaction(s).objectStore(s).getAll(); r.onsuccess = () => res(r.result || []); r.onerror = () => res([]); } catch (e) { res([]); }
    } else if (DB.mode === 'ls') {
      try { res(JSON.parse(localStorage.getItem('evolve:' + s) || '[]')); } catch (e) { res([]); }
    } else res(DB.mem[s] || []);
  });
  DB.flush = (s) => {
    if (DB.mode === 'ls') { try { localStorage.setItem('evolve:' + s, JSON.stringify(S[s])); } catch (e) { E.toast('Storage is full — export a backup'); } }
    else DB.mem[s] = S[s].slice();
  };
  DB.put = (s, o) => { if (DB.mode === 'idb') { try { DB.db.transaction(s, 'readwrite').objectStore(s).put(o); } catch (e) { console.warn(e); } } else DB.flush(s); };
  DB.rm = (s, id) => { if (DB.mode === 'idb') { try { DB.db.transaction(s, 'readwrite').objectStore(s).delete(id); } catch (e) { console.warn(e); } } else DB.flush(s); };
  DB.wipe = async () => {
    if (DB.mode === 'idb') { await Promise.all(STORES.map((s) => new Promise((r) => { try { const q = DB.db.transaction(s, 'readwrite').objectStore(s).clear(); q.onsuccess = q.onerror = () => r(); } catch (e) { r(); } }))); }
    else if (DB.mode === 'ls') STORES.forEach((s) => localStorage.removeItem('evolve:' + s));
    else DB.mem = {};
  };

  // ---------- change tracking ----------
  E.ver = 0;
  const memo = {};
  E.memo = (k, fn) => { if (memo[k] && memo[k].v === E.ver) return memo[k].r; const r = fn(); memo[k] = { v: E.ver, r }; return r; };
  let changeT = null;
  const changed = (store) => {
    E.ver++;
    clearTimeout(changeT);
    changeT = setTimeout(() => { E.emit('change', store); if (store !== 'meta') E.checkBadges(); }, 40);
  };

  // ---------- CRUD ----------
  E.live = (s) => S[s].filter((x) => !x.deletedAt);
  E.get = (s, id) => S[s].find((x) => x.id === id);
  E.save = (s, o, keepStamp) => {
    if (!keepStamp) o.updatedAt = Date.now();
    const i = S[s].findIndex((x) => x.id === o.id);
    if (i < 0) S[s].push(o); else S[s][i] = o;
    DB.put(s, o); changed(s); return o;
  };
  E.add = (s, o) => { o.id = o.id || E.uid(); o.createdAt = o.createdAt || Date.now(); return E.save(s, o); };
  E.del = (s, id) => { const i = S[s].findIndex((x) => x.id === id); if (i >= 0) S[s].splice(i, 1); DB.rm(s, id); changed(s); };
  E.trash = (s, o) => { o.deletedAt = Date.now(); return E.save(s, o); };
  E.restore = (s, o) => { delete o.deletedAt; return E.save(s, o); };

  // ---------- settings & state ----------
  E.DEFAULTS = {
    name: '', theme: 'auto', accent: '#f4b04f', font: 1, weekStart: 1, haptics: true, sound: true, lockAfter: 30, autoUpdate: true,
    pomo: { focus: 25, short: 5, long: 15, rounds: 4 },
    rem: { journal: { on: false, t: '21:00' }, morning: { on: false, t: '08:00' }, review: { on: false, t: '18:00' } },
  };
  const merge = (a, b) => { Object.keys(b || {}).forEach((k) => { if (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a[k] && typeof a[k] === 'object') merge(a[k], b[k]); else a[k] = b[k]; }); return a; };
  E.cfg = JSON.parse(JSON.stringify(E.DEFAULTS));
  E.loadCfg = () => { const d = S.meta.find((m) => m.id === 'settings'); E.cfg = merge(JSON.parse(JSON.stringify(E.DEFAULTS)), d || {}); E.cfg.id = 'settings'; if (E.cfg.accent === '#6c5ce7' || E.cfg.accent === '#46b236') E.cfg.accent = E.DEFAULTS.accent; };
  E.saveCfg = () => { E.cfg.id = 'settings'; E.save('meta', E.cfg); };
  E.st = () => S.meta.find((m) => m.id === 'state') || { id: 'state' };
  E.setSt = (patch) => E.save('meta', Object.assign({}, E.st(), patch, { id: 'state' }));

  E.load = async () => {
    await DB.open();
    for (const s of STORES) S[s] = await DB.getAll(s);
    E.loadCfg();
    if (!S.notebooks.length) E.NOTEBOOKS_DEFAULT.forEach((n) => { S.notebooks.push(Object.assign({ createdAt: Date.now() }, n)); DB.put('notebooks', S.notebooks[S.notebooks.length - 1]); });
    E.ver++;
  };

  // ---------- text helpers ----------
  E.tagsOf = (t) => { const s = new Set(); String(t || '').replace(/(^|\s)#([\p{L}\p{N}_-]+)/gu, (m, a, b) => { s.add(b.toLowerCase()); return m; }); return Array.from(s); };
  E.entryText = (j) => { const t = E.JT[j.tpl] || E.JT.free; return t.fields.map((f) => (j.f && j.f[f.k]) || '').join('\n'); };
  E.entryMd = (j) => {
    const t = E.JT[j.tpl] || E.JT.free;
    let md = '# ' + E.fmtLong(j.date) + '\n';
    md += '_' + t.name + (j.mood ? ' · mood ' + (E.moodOf(j.mood).n) + ' ' + j.mood + '/5' : '') + (j.energy ? ' · energy ' + j.energy + '/5' : '') + '_\n\n';
    t.fields.forEach((f) => { const v = (j.f && j.f[f.k]) || ''; if (v.trim()) md += (f.l ? '## ' + f.l + '\n' : '') + v.trim() + '\n\n'; });
    if (j.tags && j.tags.length) md += j.tags.map((x) => '#' + x).join(' ') + '\n';
    return md;
  };

  // ---------- habits ----------
  const logIdx = () => E.memo('logIdx', () => { const m = new Map(); S.logs.forEach((l) => m.set(l.id, l.v)); return m; });
  E.hSched = (h, d) => (h.days || [0, 1, 2, 3, 4, 5, 6]).includes(E.dow(d)) && d >= (h.start || '0000-00-00');
  E.hVal = (h, d) => logIdx().get(h.id + '_' + d) || 0;
  E.hDone = (h, d) => E.hVal(h, d) >= (h.target || 1);
  E.hSet = (h, d, v) => {
    const id = h.id + '_' + d; v = Math.max(0, v);
    if (v === 0) { if (E.get('logs', id)) E.del('logs', id); return; }
    E.save('logs', { id, hid: h.id, d, v });
  };
  E.hStreak = (h) => {
    let d = E.today(), n = 0;
    if (E.hSched(h, d) && !E.hDone(h, d)) d = E.dAdd(d, -1);
    for (let i = 0; i < 4000; i++) {
      if (d < (h.start || '0000-00-00')) break;
      if (E.hSched(h, d)) { if (E.hDone(h, d)) n++; else break; }
      d = E.dAdd(d, -1);
    }
    return n;
  };
  E.hBest = (h) => {
    let best = 0, cur = 0, d = h.start || E.today(); const end = E.today();
    for (let i = 0; i < 4000 && d <= end; i++) {
      if (E.hSched(h, d)) { if (E.hDone(h, d)) { cur++; best = Math.max(best, cur); } else if (d !== end) cur = 0; }
      d = E.dAdd(d, 1);
    }
    return best;
  };
  E.hRate = (h, days) => {
    let sched = 0, done = 0; const end = E.today();
    for (let i = 0; i < days; i++) { const d = E.dAdd(end, -i); if (d < (h.start || '')) break; if (E.hSched(h, d)) { sched++; if (E.hDone(h, d)) done++; } }
    return sched ? Math.round((done / sched) * 100) : 0;
  };
  E.hTotal = (h) => S.logs.filter((l) => l.hid === h.id && l.v >= (h.target || 1)).length;
  E.habits = () => E.live('habits').filter((h) => !h.archived).sort((a, b) => (a.order || 0) - (b.order || 0) || a.createdAt - b.createdAt);

  // ---------- journal / mood ----------
  E.entries = () => E.live('journal').sort((a, b) => (b.date > a.date ? 1 : b.date < a.date ? -1 : b.createdAt - a.createdAt));
  E.entriesByDate = () => E.memo('byDate', () => { const m = {}; E.live('journal').forEach((j) => (m[j.date] = m[j.date] || []).push(j)); return m; });
  E.dayMood = (d) => { const a = (E.entriesByDate()[d] || []).filter((j) => j.mood).map((j) => j.mood); return a.length ? E.avg(a) : null; };
  E.streakOf = (set) => { let d = E.today(), n = 0; if (!set.has(d)) d = E.dAdd(d, -1); while (set.has(d)) { n++; d = E.dAdd(d, -1); } return n; };
  E.bestStreakOf = (set) => { const a = Array.from(set).sort(); let best = 0, cur = 0, prev = null; a.forEach((d) => { cur = prev && E.dDiff(d, prev) === 1 ? cur + 1 : 1; best = Math.max(best, cur); prev = d; }); return best; };
  E.journalDays = () => E.memo('jdays', () => new Set(E.live('journal').filter((j) => E.words(E.entryText(j)) > 0 || j.mood).map((j) => j.date)));
  E.factorImpact = (days) => {
    const since = days ? E.dAdd(E.today(), -days) : '0000';
    const es = E.live('journal').filter((j) => j.mood && j.date >= since);
    const out = [];
    E.FACTORS.forEach((f) => {
      const w = es.filter((j) => (j.factors || []).includes(f.id)).map((j) => j.mood), wo = es.filter((j) => !(j.factors || []).includes(f.id)).map((j) => j.mood);
      if (w.length >= 3 && wo.length >= 3) out.push({ f, diff: E.avg(w) - E.avg(wo), n: w.length });
    });
    return out.sort((a, b) => b.diff - a.diff);
  };

  // ---------- tasks ----------
  E.tasks = () => E.live('tasks');
  E.completeTask = (t, done) => {
    t.done = done; t.doneAt = done ? Date.now() : null; E.save('tasks', t);
    if (done && t.repeat && t.repeat !== 'none') {
      const base = t.due || E.today(); const next = t.repeat === 'daily' ? E.dAdd(base, 1) : t.repeat === 'weekly' ? E.dAdd(base, 7) : E.dAdd(base, 30);
      const nd = next < E.today() ? E.today() : next;
      E.add('tasks', { title: t.title, notes: t.notes, due: nd, pri: t.pri, repeat: t.repeat, goalId: t.goalId, done: false });
    }
  };

  // ---------- goals ----------
  E.goalPct = (g) => {
    if (g.done) return 100;
    const m = g.ms || [];
    if (m.length) return Math.round((m.filter((x) => x.done).length / m.length) * 100);
    return g.manual || 0;
  };

  // ---------- summary / XP / badges ----------
  E.summary = () => E.memo('summary', () => {
    const j = E.live('journal'), words = E.sum(j.map((x) => E.words(E.entryText(x)))) + E.sum(E.live('notes').map((n) => E.words(n.body)));
    const days = E.journalDays();
    const habits = E.live('habits');
    const s = {
      entries: j.length, notes: E.live('notes').length, words,
      streak: E.streakOf(days), bestStreak: E.bestStreakOf(days),
      habitChecks: S.logs.filter((l) => { const h = E.get('habits', l.hid); return h && l.v >= (h.target || 1); }).length,
      bestHabitStreak: habits.reduce((m, h) => Math.max(m, E.hBest(h)), 0),
      tasksDone: E.tasks().filter((t) => t.done).length,
      focusMin: E.sum(S.focus.filter((f) => f.ok).map((f) => f.min)),
      goalsDone: E.live('goals').filter((g) => g.done).length,
      reviews: S.reviews.length, wheels: S.wheel.length,
    };
    s.xp = s.entries * 10 + s.habitChecks * 2 + s.tasksDone * 3 + Math.floor(s.focusMin / 5) + s.reviews * 25 + s.notes * 2 + s.goalsDone * 40 + s.wheels * 10;
    s.level = Math.floor((1 + Math.sqrt(1 + s.xp / 12.5)) / 2);
    s.lvlBase = 50 * s.level * (s.level - 1); s.lvlNext = 50 * (s.level + 1) * s.level;
    s.lvlName = E.LEVELS[Math.min(s.level - 1, E.LEVELS.length - 1)];
    return s;
  });
  E.badges = () => { const s = E.summary(); return E.BADGES.map((b) => Object.assign({}, b, { got: !!b.test(s) })); };
  E.checkBadges = () => {
    const st = E.st(); const seen = st.badges || []; const got = E.badges().filter((b) => b.got).map((b) => b.id);
    const fresh = got.filter((id) => !seen.includes(id));
    if (!fresh.length) return;
    if (st.onboarded && seen.length + fresh.length > 0 && !E._silent) fresh.forEach((id, i) => { const b = E.BADGES.find((x) => x.id === id); setTimeout(() => E.toast('Badge unlocked: ' + b.n, { ms: 3200 }), 400 + i * 600); });
    E.setSt({ badges: got });
  };

  // ---------- day progress (for the Today ring) ----------
  E.dayProgress = () => {
    const t = E.today(); let have = 0, done = 0;
    E.habits().forEach((h) => { if (E.hSched(h, t)) { have++; if (E.hDone(h, t)) done++; } });
    const dueTasks = E.tasks().filter((x) => x.due && x.due <= t && (!x.done || (x.doneAt && E.ymd(new Date(x.doneAt)) === t)));
    dueTasks.forEach((x) => { have++; if (x.done) done++; });
    have++; if ((E.entriesByDate()[t] || []).length) done++;
    return { have, done, pct: E.pct(done, have) };
  };

  // ---------- backup / restore ----------
  E.exportData = () => {
    const data = {}; STORES.forEach((s) => (data[s] = S[s]));
    return { app: 'evolve', v: 1, at: new Date().toISOString(), data };
  };
  E.importData = async (obj, mode) => {
    if (!obj || obj.app !== 'evolve' || !obj.data || typeof obj.data !== 'object') throw new Error('This file is not an Evolve backup.');
    // A backup file is untrusted input. Structured fields (ids, dates, colours, emoji, enums) are written
    // into HTML by the views, so strip markup characters from them. Free text is escaped at render time.
    const STRUCT = /^(id|hid|d|date|due|nb|tpl|color|emoji|e|area|repeat)$|Id$/, BAD = /[<>"'&`\\]/g;
    const clean = (v, k) => (typeof v === 'string' ? (STRUCT.test(k) ? v.replace(BAD, '') : v)
      : Array.isArray(v) ? v.map((x) => clean(x, k))
      : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([kk, vv]) => [kk, clean(vv, kk)])) : v);
    E._silent = true;
    if (mode === 'replace') { await DB.wipe(); STORES.forEach((s) => (S[s] = [])); }
    STORES.forEach((s) => {
      (Array.isArray(obj.data[s]) ? obj.data[s] : []).forEach((o) => {
        if (!o || typeof o !== 'object' || typeof o.id !== 'string' || !o.id.replace(BAD, '')) return;
        o = clean(o, '');
        if (s === 'meta' && o.id === 'state') { const cur = E.st(); o = Object.assign({}, o, { lastExport: cur.lastExport || o.lastExport, pin: cur.pin || o.pin }); }
        const ex = E.get(s, o.id);
        if (!ex || mode === 'replace' || (o.updatedAt || 0) > (ex.updatedAt || 0)) E.save(s, o, true);
      });
    });
    if (!S.notebooks.length) E.NOTEBOOKS_DEFAULT.forEach((n) => E.save('notebooks', Object.assign({ createdAt: Date.now() }, n)));
    E.loadCfg(); E.setSt({ badges: E.badges().filter((b) => b.got).map((b) => b.id) });
    E._silent = false;
  };

  const b64 = (u8) => { let s = ''; for (let i = 0; i < u8.length; i += 8192) s += String.fromCharCode.apply(null, u8.subarray(i, i + 8192)); return btoa(s); };
  const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  const key = async (pass, salt) => {
    const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 150000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  };
  E.encrypt = async (text, pass) => {
    if (!window.crypto || !crypto.subtle) throw new Error('Encryption is not available in this context.');
    const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await key(pass, salt), new TextEncoder().encode(text)));
    return JSON.stringify({ app: 'evolve', enc: 1, salt: b64(salt), iv: b64(iv), ct: b64(ct) });
  };
  E.decrypt = async (obj, pass) => {
    try {
      const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(obj.iv) }, await key(pass, unb64(obj.salt)), unb64(obj.ct));
      return new TextDecoder().decode(pt);
    } catch (e) { throw new Error('Wrong passphrase, or the file is damaged.'); }
  };

  // ---------- PIN ----------
  const hash = async (pin, salt) => {
    const s = salt + ':' + pin;
    if (window.crypto && crypto.subtle) { const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)); return Array.from(new Uint8Array(d)).map((b) => b.toString(16).padStart(2, '0')).join(''); }
    let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return 'x' + h;
  };
  E.setPin = async (pin) => { const salt = E.uid(); E.setSt({ pin: { salt, h: await hash(pin, salt) } }); };
  E.checkPin = async (pin) => { const p = E.st().pin; return !!p && (await hash(pin, p.salt)) === p.h; };
  E.clearPin = () => E.setSt({ pin: null });
  E.hasPin = () => !!E.st().pin;
})();
