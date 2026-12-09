/* Evolve — settings, security, backup, search, onboarding, reminders, sample data */
(function () {
  const E = window.E, esc = E.esc, ic = E.ic, S = E.S;

  // ---------- theme ----------
  E.applyTheme = () => {
    const c = E.cfg, r = document.documentElement;
    const dark = c.theme === 'dark' || (c.theme === 'auto' && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
    r.dataset.theme = dark ? 'dark' : 'light'; r.style.setProperty('--accent', c.accent); r.style.setProperty('--accent-2', c.accent === '#f4b04f' ? '#ffd98e' : 'color-mix(in srgb,' + c.accent + ' 62%,#fff)');
    const rgb = E.hex2rgb(c.accent); r.style.setProperty('--accent-rgb', rgb.join(','));
    // Light accents (amber, butter) get dark text on top; saturated ones keep white.
    const lum = (0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2]) / 255; r.style.setProperty('--on-accent', lum > 0.6 ? '#3d2606' : '#ffffff');
    r.style.setProperty('--accent-ink', c.accent === '#f4b04f' ? (dark ? '#ffcf85' : '#9c5f0c') : 'color-mix(in srgb,' + c.accent + (dark ? ' 72%,#fff)' : ' 62%,#000)')); r.style.fontSize = 16 * (c.font || 1) + 'px';
    const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = dark ? '#14110d' : '#fbf7f0'; try { const sb = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.SystemBars; if (sb && sb.setStyle) sb.setStyle({ style: dark ? 'DARK' : 'LIGHT' }); } catch (e) {}
  };
  if (window.matchMedia) try { matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => E.cfg && E.cfg.theme === 'auto' && E.applyTheme()); } catch (e) {}

  // ---------- reminders (native only) ----------
  E.notify = {
    async sync() {
      const p = E.plug('LocalNotifications'); if (!p) return;
      try {
        await p.cancel({ notifications: [{ id: 1 }, { id: 2 }, { id: 3 }] });
        const r = E.cfg.rem, hm = (t) => ({ hour: +t.split(':')[0], minute: +t.split(':')[1] || 0 }), items = [];
        if (r.journal.on) items.push({ id: 1, title: 'Time to reflect', body: 'A few lines about today keep your streak alive.', schedule: { on: hm(r.journal.t), allowWhileIdle: true } });
        if (r.morning.on) items.push({ id: 2, title: 'Plan your day', body: 'Pick your top 3 and tick off your habits.', schedule: { on: hm(r.morning.t), allowWhileIdle: true } });
        if (r.review.on) items.push({ id: 3, title: 'Weekly review', body: 'Ten quiet minutes to look back and plan ahead.', schedule: { on: Object.assign({ weekday: 1 }, hm(r.review.t)), allowWhileIdle: true } });
        if (!items.length) return;
        const perm = await p.requestPermissions(); if (perm && perm.display === 'denied') return E.toast('Notifications are blocked in Android settings');
        await p.schedule({ notifications: items });
      } catch (e) { console.warn('notify', e); }
    },
  };

  // ---------- PIN pad ----------
  const pad = (box, o) => {
    let val = '';
    box.innerHTML = '<div class="pin"><div class="pin-ic">' + ic('lock', 28) + '</div><h3 class="pt">' + esc(o.title) + '</h3><p class="ps muted">' + esc(o.sub || '') + '</p><div class="dots"><i></i><i></i><i></i><i></i></div><div class="keys">' + [1, 2, 3, 4, 5, 6, 7, 8, 9, '', 0, '⌫'].map((k) => k === '' ? '<span></span>' : '<button type="button" data-k="' + k + '" aria-label="' + (k === '⌫' ? 'Delete' : k) + '">' + (k === '⌫' ? E.ic('backspace', 22) : k) + '</button>').join('') + '</div>' + (o.extra || '') + '</div>';
    const dots = E.$$('.dots i', box), paint = () => dots.forEach((d, i) => d.classList.toggle('on', i < val.length));
    const api = {
      set(t, s) { E.$('.pt', box).textContent = t; E.$('.ps', box).textContent = s || ''; },
      reset() { val = ''; paint(); },
      shake() { const d = E.$('.dots', box); d.classList.remove('shake'); void d.offsetWidth; d.classList.add('shake'); E.vibe([40, 40, 40]); val = ''; setTimeout(paint, 250); },
    };
    box.onclick = async (e) => {
      const b = e.target.closest('[data-k]'); if (!b) return; E.vibe(6);
      if (b.dataset.k === '⌫') val = val.slice(0, -1); else if (val.length < 4) val += b.dataset.k;
      paint();
      if (val.length === 4) { const v = val; setTimeout(() => o.onPin(v, api), 120); }
    };
    return api;
  };
  E.pinFlow = (title) => new Promise((res) => {
    let first = null, out = null, api;
    const w = E.sheet('<div id="pinBox"></div>', { onClose: () => res(out) });
    api = pad(E.$('#pinBox', w), { title: title || 'Choose a 4-digit PIN', sub: 'You will use it to open the app.', onPin: (v) => { if (!first) { first = v; api.reset(); api.set('Confirm your PIN', 'Enter it once more.'); } else if (first === v) { out = v; E.closeLayer(); } else { first = null; api.shake(); api.set('PINs did not match', 'Choose a new PIN.'); } } });
  });
  let locked = false, hiddenAt = 0;
  E.lock = () => {
    if (!E.hasPin() || locked) return; locked = true;
    const el = E.$('#lock'); el.hidden = false;
    const api = pad(el, { title: 'Evolve is locked', sub: 'Enter your PIN', extra: '<button class="lnk" data-act="pinForgot">Forgot PIN?</button>', onPin: async (v, a) => { if (await E.checkPin(v)) { locked = false; el.hidden = true; el.innerHTML = ''; E.vibe(10); } else { a.shake(); a.set('Wrong PIN', 'Try again'); } } });
    E.$('#app').setAttribute('aria-hidden', 'true');
    const off = () => E.$('#app').removeAttribute('aria-hidden');
    const iv = setInterval(() => { if (!locked) { clearInterval(iv); off(); } }, 300);
  };
  E.act.pinForgot = async () => {
    if (await E.confirm('There is no PIN recovery. You can erase all data on this device and start fresh — or restore from a backup afterwards. Erase everything?', { ok: 'Erase everything', danger: true })) { await eraseAll(); }
  };
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) hiddenAt = Date.now();
    else if (E.hasPin() && !locked && hiddenAt && Date.now() - hiddenAt >= (E.cfg.lockAfter || 0) * 1000) E.lock();
  });
  const eraseAll = async () => { await E.DB.wipe(); try { localStorage.removeItem('evolve:timer'); } catch (e) {} location.reload(); };

  // ---------- backups ----------
  E.doExport = async () => {
    const ok = await E.saveFile('evolve-backup-' + E.today() + '.json', JSON.stringify(E.exportData(), null, 1), 'application/json');
    if (ok !== false) { E.setSt({ lastExport: Date.now() }); E.toast('Backup exported'); }
  };
  E.act.backupNow = () => E.doExport();
  const allMarkdown = () => {
    let md = '# Evolve export — ' + E.today() + '\n\n## Journal\n\n';
    E.entries().slice().reverse().forEach((j) => (md += E.entryMd(j).replace(/^# /, '### ') + '\n---\n\n'));
    md += '## Notes\n\n'; E.live('notes').forEach((n) => (md += '### ' + (n.title || 'Untitled') + '\n\n' + n.body + '\n\n---\n\n'));
    return md;
  };
  const doImport = async () => {
    const f = await E.pickFile('.json,application/json,text/plain'); if (!f) return;
    let obj; try { obj = JSON.parse(f.text); } catch (e) { return E.toast('That file is not valid JSON'); }
    try {
      if (obj.enc) { const p = await E.ask('Passphrase', '', { type: 'password', ph: 'Backup passphrase', ok: 'Unlock' }); if (!p) return; obj = JSON.parse(await E.decrypt(obj, p)); }
      if (obj.app !== 'evolve') return E.toast('This is not an Evolve backup');
      const n = Object.keys(obj.data || {}).reduce((a, k) => a + (obj.data[k] || []).length, 0);
      const mode = await E.choose('Restore ' + n + ' records', [{ v: 'merge', e: 'shuffle', l: 'Merge with current data', d: 'Keeps both; newer edits win' }, { v: 'replace', e: 'recycle', l: 'Replace everything', d: 'Current data is erased first' }]);
      if (!mode) return;
      if (mode === 'replace' && !(await E.confirm('Replace all current data with the backup?', { ok: 'Replace', danger: true }))) return;
      await E.importData(obj, mode); E.applyTheme(); E.notify.sync(); E.render(); E.toast('Backup restored');
    } catch (e) { E.toast(e.message || 'Could not restore'); }
  };
  const trashManager = () => {
    const items = () => E.S.notes.filter((n) => n.deletedAt).map((n) => ({ s: 'notes', o: n, t: n.title || 'Untitled', k: 'sticky-note' })).concat(E.S.journal.filter((j) => j.deletedAt).map((j) => ({ s: 'journal', o: j, t: E.fmt(j.date) + ' — ' + E.mdPlain(E.entryText(j)).slice(0, 40), k: 'notebook-pen' })));
    const body = () => { const it = items(); return it.length ? '<div class="card">' + it.map((x, i) => '<div class="nrow"><span>' + E.ei(x.k) + ' <b>' + esc(x.t) + '</b></span><span><button class="btn sm ghost" data-i="' + i + '" data-a="r">Restore</button> <button class="btn sm ghost danger-t" data-i="' + i + '" data-a="d">Delete</button></span></div>').join('') + '</div><button class="btn ghost block danger-t" data-a="all">Empty trash</button>' : E.empty('trash-2', 'Trash is empty', 'Deleted notes and entries are kept for 30 days.'); };
    const w = E.page('Trash', body(), { onMount: (w) => { w.addEventListener('click', async (e) => { const b = e.target.closest('[data-a]'); if (!b) return; const it = items(); if (b.dataset.a === 'all') { if (await E.confirm('Permanently delete everything in trash?', { ok: 'Empty', danger: true })) it.forEach((x) => E.del(x.s, x.o.id)); } else { const x = it[+b.dataset.i]; if (b.dataset.a === 'r') E.restore(x.s, x.o); else E.del(x.s, x.o.id); } E.$('.pg-b', w).innerHTML = body(); }); } });
  };

  // ---------- settings page ----------
  const toggle = (id, on) => '<label class="tg-sw"><input type="checkbox" data-chg="' + id + '"' + (on ? ' checked' : '') + '><i></i></label>';
  const row = (icn, t, sub, act, right) => '<div class="srow"' + (act ? ' data-act="' + act + '"' : '') + '><span class="si">' + E.ei(icn, 20) + '</span><div class="sm-t"><b>' + t + '</b>' + (sub ? '<small>' + sub + '</small>' : '') + '</div>' + (right || (act ? ic('right', 18) : '')) + '</div>';
  E.openSettings = () => {
    const body = () => {
      const c = E.cfg, r = c.rem, sm = E.summary(), pin = E.hasPin();
      let h = '<div class="card flat"><div class="fld"><label>Your name</label><input id="sName" class="inp" data-inp="sName" value="' + esc(c.name) + '" placeholder="What should we call you?" autocomplete="off"></div></div>';
      h += '<div class="sec-h"><h3>Appearance</h3></div><div class="card"><div class="fld"><label>Theme</label><div class="seg">' + [['auto', 'Auto'], ['light', 'Light'], ['dark', 'Dark']].map((t) => '<button data-act="sTheme" data-v="' + t[0] + '" class="' + (c.theme === t[0] ? 'on' : '') + '">' + t[1] + '</button>').join('') + '</div></div><div class="fld"><label>Accent colour</label><div class="chips sws">' + E.COLORS.map((x) => '<button class="sw' + (x === c.accent ? ' on' : '') + '" data-act="sAccent" data-v="' + x + '" style="background:' + x + '" aria-label="' + x + '"></button>').join('') + '</div></div><div class="fld"><label>Text size</label><div class="seg">' + [[0.9, 'S'], [1, 'M'], [1.12, 'L'], [1.25, 'XL']].map((t) => '<button data-act="sFont" data-v="' + t[0] + '" class="' + (c.font === t[0] ? 'on' : '') + '">' + t[1] + '</button>').join('') + '</div></div><div class="fld"><label>Week starts on</label><div class="seg">' + [[1, 'Mon'], [0, 'Sun'], [6, 'Sat']].map((t) => '<button data-act="sWeek" data-v="' + t[0] + '" class="' + (c.weekStart === t[0] ? 'on' : '') + '">' + t[1] + '</button>').join('') + '</div></div>' + row('vibrate', 'Haptic feedback', '', '', toggle('haptics', c.haptics)) + row('bell', 'Timer sound', '', '', toggle('sound', c.sound !== false)) + '</div>';
      h += '<div class="sec-h"><h3>Privacy & security</h3></div><div class="card">' + row('lock', 'App lock (PIN)', pin ? 'On — 4-digit PIN' : 'Off', '', toggle('pin', pin)) + (pin ? row('timer', 'Lock after leaving app', ({ 0: 'Immediately', 30: 'After 30 seconds', 60: 'After 1 minute', 300: 'After 5 minutes' })[c.lockAfter] || c.lockAfter + 's', 'sLockAfter') + row('key-round', 'Change PIN', '', 'sPinChange') : '') + '<p class="muted xs pad">Your data stays on this device. The PIN hides the app; use an encrypted backup to protect exported files.</p></div>';
      h += '<div class="sec-h"><h3>Reminders</h3></div><div class="card">' + [['journal', 'pen-line', 'Daily journal reminder'], ['morning', 'sunrise', 'Morning planning'], ['review', 'search', 'Weekly review (Sundays)']].map((k) => '<div class="srow"><span class="si">' + E.ei(k[1], 20) + '</span><div class="sm-t"><b>' + k[2] + '</b></div><input type="time" class="inp time" data-chg="remT" data-k="' + k[0] + '" value="' + r[k[0]].t + '">' + toggle('rem_' + k[0], r[k[0]].on) + '</div>').join('') + (E.isNative() ? '' : '<p class="muted xs pad">Scheduled reminders are delivered by the Android app.</p>') + '</div>';
      h += '<div class="sec-h"><h3>Your data</h3></div><div class="card">' + row('download', 'Export backup (JSON)', 'Last: ' + (E.st().lastExport ? E.ago(E.st().lastExport) : 'never'), 'sExport') + row('shield-check', 'Encrypted backup', 'Protected with a passphrase', 'sExportEnc') + row('file-text', 'Export all as Markdown', 'Journal + notes in one file', 'sExportMd') + row('upload', 'Restore from backup', 'Merge or replace', 'sImport') + row('trash-2', 'Trash', 'Deleted notes & entries (30 days)', 'sTrash') + '</div>';
      h += '<div class="sec-h"><h3>More</h3></div><div class="card">' + (S.notes.some((x) => x.sample) || S.journal.some((x) => x.sample) ? row('brush-cleaning', 'Remove sample data', '', 'sSampleOff') : row('flask-conical', 'Load sample data', 'Explore with example entries', 'sSample')) + row('flame', 'Erase all data', 'Cannot be undone', 'sErase') + '</div>';
      if (E.isNative()) h += '<div class="sec-h"><h3>App updates</h3></div><div class="card">' + row('refresh-cw', 'Check for updates', 'Installed: ' + esc(E.build.name), 'sUpdate') + row('radio-tower', 'Check automatically', 'Once a day, one request to GitHub', '', toggle('autoUpd', c.autoUpdate !== false)) + '</div>';
      h += '<p class="muted xs center">Evolve ' + esc(E.build.name === 'dev' ? '1.0' : E.build.name) + ' · ' + sm.entries + ' entries · ' + sm.notes + ' notes · storage: ' + ({ idb: 'IndexedDB', ls: 'local storage', mem: 'memory only' })[E.DB.mode] + '</p>';
      return h;
    };
    E.page('Settings', body(), {
      onMount: (w) => {
        const paint = () => { const b = E.$('.pg-b', w), k = b.scrollTop; b.innerHTML = body(); b.scrollTop = k; };
        w._paint = paint; E.settingsPaint = paint;
        w.addEventListener('change', async (e) => {
          const t = e.target, k = t.dataset.chg; if (!k) return; const r = E.cfg.rem;
          if (k === 'haptics') { E.cfg.haptics = t.checked; E.saveCfg(); }
          else if (k === 'sound') { E.cfg.sound = t.checked; E.saveCfg(); }
          else if (k === 'autoUpd') { E.cfg.autoUpdate = t.checked; E.saveCfg(); }
          else if (k === 'pin') { if (t.checked) { const p = await E.pinFlow(); if (p) { await E.setPin(p); E.toast('PIN enabled'); } } else { if (await E.confirm('Turn off the app lock?', { ok: 'Turn off' })) { E.clearPin(); E.toast('PIN removed'); } } paint(); }
          else if (k.startsWith('rem_')) { r[k.slice(4)].on = t.checked; E.saveCfg(); E.notify.sync(); if (t.checked && !E.isNative()) E.toast('Reminders work in the Android app'); }
          else if (k === 'remT') { r[t.dataset.k].t = t.value || '20:00'; E.saveCfg(); E.notify.sync(); }
        });
      },
    });
  };
  E.inp.sName = (el) => { E.cfg.name = el.value.trim(); E.debouncedCfg(); };
  E.debouncedCfg = E.debounce(() => E.saveCfg(), 400);
  E.act.sTheme = (el) => { E.cfg.theme = el.dataset.v; E.saveCfg(); E.applyTheme(); E.settingsPaint(); };
  E.act.sAccent = (el) => { E.cfg.accent = el.dataset.v; E.saveCfg(); E.applyTheme(); E.settingsPaint(); };
  E.act.sFont = (el) => { E.cfg.font = +el.dataset.v; E.saveCfg(); E.applyTheme(); E.settingsPaint(); };
  E.act.sWeek = (el) => { E.cfg.weekStart = +el.dataset.v; E.saveCfg(); E.settingsPaint(); };
  E.act.sLockAfter = async () => { const v = await E.choose('Lock the app', [{ v: 0, l: 'Immediately' }, { v: 30, l: 'After 30 seconds' }, { v: 60, l: 'After 1 minute' }, { v: 300, l: 'After 5 minutes' }], E.cfg.lockAfter); if (v != null) { E.cfg.lockAfter = v; E.saveCfg(); E.settingsPaint(); } };
  E.act.sPinChange = async () => { const p = await E.pinFlow('Choose a new 4-digit PIN'); if (p) { await E.setPin(p); E.toast('PIN changed'); } };
  E.act.sExport = () => E.doExport();
  E.act.sExportMd = () => E.saveFile('evolve-' + E.today() + '.md', allMarkdown(), 'text/markdown');
  E.act.sExportEnc = async () => {
    const p1 = await E.ask('Choose a passphrase', '', { type: 'password', ph: 'At least 6 characters', ok: 'Next' }); if (!p1) return; if (p1.length < 6) return E.toast('Use at least 6 characters');
    const p2 = await E.ask('Confirm passphrase', '', { type: 'password', ok: 'Encrypt' }); if (p2 !== p1) return E.toast('Passphrases did not match');
    try { const ok = await E.saveFile('evolve-encrypted-' + E.today() + '.json', await E.encrypt(JSON.stringify(E.exportData()), p1), 'application/json'); if (ok !== false) { E.setSt({ lastExport: Date.now() }); E.toast('Encrypted backup saved. Keep the passphrase safe.', { ms: 4000 }); } } catch (e) { E.toast(e.message); }
  };
  E.act.sImport = doImport;
  E.act.sTrash = trashManager;
  E.act.sErase = async () => { if (await E.confirm('Erase ALL journal entries, notes, habits and settings on this device? This cannot be undone.', { ok: 'Erase everything', danger: true })) { if (await E.confirm('Really erase everything? Export a backup first if unsure.', { ok: 'Yes, erase', danger: true })) eraseAll(); } };
  E.act.sSample = async () => { E.loadSample(); E.toast('Sample data loaded'); E.settingsPaint && E.settingsPaint(); };
  E.act.sSampleOff = async () => { E.removeSample(); E.toast('Sample data removed'); E.settingsPaint && E.settingsPaint(); };

  // ---------- sample data ----------
  E.loadSample = () => {
    E._silent = true; const t = E.today(); const rnd = (k) => (E.seeded('s' + k) % 1000) / 1000; const mk = (s, o) => E.add(s, Object.assign({ sample: true }, o));
    const hs = [mk('habits', { name: 'Meditate', emoji: 'flower-2', color: '#f4b04f', days: [0, 1, 2, 3, 4, 5, 6], target: 10, unit: 'min', start: E.dAdd(t, -45), order: 0 }), mk('habits', { name: 'Read', emoji: 'book-open', color: '#0984e3', days: [0, 1, 2, 3, 4, 5, 6], target: 20, unit: 'pages', start: E.dAdd(t, -45), order: 1 }), mk('habits', { name: 'Exercise', emoji: 'footprints', color: '#e17055', days: [1, 2, 3, 4, 5], target: 1, unit: '', start: E.dAdd(t, -45), order: 2 }), mk('habits', { name: 'Drink water', emoji: 'droplet', color: '#00b894', days: [0, 1, 2, 3, 4, 5, 6], target: 8, unit: 'glasses', start: E.dAdd(t, -45), order: 3 })];
    for (let i = 44; i >= 0; i--) {
      const d = E.dAdd(t, -i);
      hs.forEach((h, k) => { const p = rnd(d + h.id); const chance = [0.78, 0.6, 0.7, 0.55][k] + (44 - i) * 0.003; if (p < chance && E.hSched(h, d)) E.save('logs', { id: h.id + '_' + d, hid: h.id, d, v: h.target || 1, sample: true }); });
      if (i < 35 && rnd('j' + d) < 0.8) {
        const mood = E.clamp(Math.round(3 + (rnd('m' + d) - 0.35) * 3 + (35 - i) * 0.02), 1, 5), fs = E.FACTORS.filter((f, n) => rnd('f' + d + n) < 0.18).map((f) => f.id);
        if (mood >= 4 && !fs.includes('exercise') && rnd('x' + d) < 0.5) fs.push('exercise'); if (mood <= 2 && !fs.includes('stress')) fs.push('stress');
        const tpl = ['free', 'evening', 'gratitude', 'morning'][Math.floor(rnd('t' + d) * 4)], texts = ['Pushed through a tough afternoon and still made time for a walk. Feeling steadier.', 'Focused on one thing at a time today and it worked. #focus', 'Noticed I was scrolling when I was avoiding a hard email. Wrote it in 10 minutes after.', 'Long day, but a good chat with a friend turned it around. #people', 'Slow morning, productive evening. Need to protect mornings more.', 'Tried a new approach to planning my day. Early signs are promising. #planning'];
        const f = {}; E.JT[tpl].fields.forEach((fl, n) => (f[fl.k] = texts[(Math.floor(rnd('x' + d) * 6) + n) % 6]));
        const e = mk('journal', { date: d, tpl, mood, energy: E.clamp(mood + (rnd('e' + d) > 0.5 ? 0 : -1), 1, 5), factors: fs, f, tags: E.tagsOf(Object.values(f).join(' ')), createdAt: E.pd(d).getTime() + 20 * 3600e3 }); e.createdAt = E.pd(d).getTime() + 20 * 3600e3;
      }
    }
    [['Welcome to Evolve', '## How this works\n\n- **Notes** hold ideas, plans and lessons. Use #tags and [[links]] between notes.\n- **Journal** is for daily reflection. Pick a template or free-write.\n- **Grow** tracks habits, goals, tasks and focus sessions.\n\n### Try it\n- [x] Open the journal\n- [ ] Tick a habit on Today\n- [ ] Start a focus session\n\n> Small steps, repeated daily, outrun big plans made once.', 'nb_inbox', true],
      ['Morning routine experiment', '#idea #habits\n\nTest a 30-day routine:\n1. Water + 10 min meditation\n2. No phone for the first hour\n3. Write the top 3 priorities\n\nMeasure: mood and energy in the journal.', 'nb_ideas', false],
      ['Lesson: late shipping', '#lesson\n\n## What happened\nI left the final 20% until the deadline.\n\n## Do differently\n- [ ] Ship a rough version on day 3\n- [ ] Book review time before the deadline', 'nb_life', false],
      ['Reading list', '#learning\n\n- [ ] Deep work notes\n- [ ] A book on negotiation\n- [x] Stoic basics\n\nLinked: [[Welcome to Evolve]]', 'nb_learn', false]].forEach((n, i) => mk('notes', { title: n[0], body: n[1], nb: n[2], tags: [], color: i === 1 ? '#ffeaa7' : '', pinned: n[3], archived: false, updatedAt: Date.now() - i * 3600e3 }));
    mk('goals', { title: 'Run a 10K', why: 'I want to feel strong and show myself I can finish things.', area: 'health', due: E.dAdd(t, 60), ms: [{ id: E.uid(), t: 'Run 3K without stopping', done: true }, { id: E.uid(), t: 'Run 5K', done: true }, { id: E.uid(), t: 'Run 8K', done: false }, { id: E.uid(), t: 'Race day', done: false }] });
    mk('goals', { title: 'Read 12 books this year', why: '', area: 'learning', due: '', ms: [], manual: 25 });
    mk('tasks', { title: 'Plan next week', due: t, pri: 2, done: false, repeat: 'weekly' }); mk('tasks', { title: 'Book a dentist appointment', due: t, pri: 1, done: false, repeat: 'none' }); mk('tasks', { title: 'Reply to pending emails', due: E.dAdd(t, -1), pri: 3, done: false, repeat: 'none' }); mk('tasks', { title: 'Buy a notebook', due: '', pri: 0, done: false, repeat: 'none' }); mk('tasks', { title: 'Call family', due: E.dAdd(t, 2), pri: 2, done: false, repeat: 'none' });
    for (let i = 0; i < 6; i++) mk('focus', { start: Date.now() - i * 864e5 - 3600e3, min: 25, label: 'Deep work', ok: true, date: E.dAdd(t, -i) });
    mk('wheel', { date: E.dAdd(t, -30), s: { health: 5, career: 6, finance: 4, learning: 6, relationships: 7, fun: 4, environment: 6, purpose: 5 } }); mk('wheel', { date: t, s: { health: 7, career: 7, finance: 5, learning: 7, relationships: 7, fun: 5, environment: 6, purpose: 6 } });
    E._silent = false; E.setSt({ badges: E.badges().filter((b) => b.got).map((b) => b.id) }); E.render();
  };
  E.removeSample = () => { ['notes', 'journal', 'habits', 'logs', 'goals', 'tasks', 'focus', 'wheel', 'reviews'].forEach((s) => E.S[s].filter((x) => x.sample).forEach((x) => E.del(s, x.id))); E.render(); };

  // ---------- global search ----------
  E.openSearch = () => {
    let f = 'all';
    const body = '<div class="searchbar big">' + ic('search', 20) + '<input id="sq" placeholder="Search notes, journal, tasks, goals" autocomplete="off" enterkeyhint="search"></div><div class="chips scroll" id="sf">' + [['all', 'All'], ['notes', 'Notes'], ['journal', 'Journal'], ['tasks', 'Tasks'], ['goals', 'Goals']].map((c) => '<button class="chip' + (c[0] === 'all' ? ' on' : '') + '" data-f="' + c[0] + '">' + c[1] + '</button>').join('') + '</div><div id="sres"></div>';
    const hl = (txt, q) => { const i = txt.toLowerCase().indexOf(q); if (i < 0) return esc(txt.slice(0, 120)); const a = Math.max(0, i - 40), b = Math.min(txt.length, i + q.length + 80); return (a ? '…' : '') + esc(txt.slice(a, i)) + '<mark>' + esc(txt.slice(i, i + q.length)) + '</mark>' + esc(txt.slice(i + q.length, b)) + (b < txt.length ? '…' : ''); };
    E.page('Search', body, {
      bodyCls: 'srch', onMount: (w) => {
        const inp = E.$('#sq', w), res = E.$('#sres', w); setTimeout(() => inp.focus(), 350);
        const run = () => {
          const q = inp.value.trim().toLowerCase(); if (q.length < 2) { res.innerHTML = '<p class="muted center pad">Type at least 2 characters.</p>'; return; }
          const groups = []; const has = (s) => s.toLowerCase().includes(q);
          if (f === 'all' || f === 'notes') { const r = E.live('notes').filter((n) => has(n.title + ' ' + n.body + ' ' + E.noteTags(n).join(' '))).slice(0, 15); if (r.length) groups.push([E.ei('sticky-note') + ' Notes', r.map((n) => '<div class="nrow col" data-o="note" data-id="' + n.id + '"><b>' + hl(n.title || 'Untitled', q) + '</b><span class="muted sm">' + hl(E.mdPlain(n.body), q) + '</span></div>')]); }
          if (f === 'all' || f === 'journal') { const r = E.entries().filter((j) => has(E.entryText(j) + ' ' + (j.tags || []).join(' ') + ' ' + j.date)).slice(0, 15); if (r.length) groups.push([E.ei('notebook-pen') + ' Journal', r.map((j) => '<div class="nrow col" data-o="entry" data-id="' + j.id + '"><b>' + E.fmt(j.date, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }) + '</b><span class="muted sm">' + hl(E.mdPlain(E.entryText(j)), q) + '</span></div>')]); }
          if (f === 'all' || f === 'tasks') { const r = E.tasks().filter((x) => has(x.title + ' ' + (x.notes || ''))).slice(0, 12); if (r.length) groups.push([E.ei('square-check-big') + ' Tasks', r.map((x) => '<div class="nrow col" data-o="task" data-id="' + x.id + '"><b>' + hl(x.title, q) + '</b><span class="muted sm">' + (x.done ? 'Done' : x.due ? E.rel(x.due) : 'No date') + '</span></div>')]); }
          if (f === 'all' || f === 'goals') { const r = E.live('goals').filter((g) => has(g.title + ' ' + (g.why || '') + ' ' + (g.ms || []).map((m) => m.t).join(' '))).slice(0, 8); if (r.length) groups.push([E.ei('target') + ' Goals', r.map((g) => '<div class="nrow col" data-o="goal" data-id="' + g.id + '"><b>' + hl(g.title, q) + '</b><span class="muted sm">' + E.goalPct(g) + '% complete</span></div>')]); }
          res.innerHTML = groups.length ? groups.map((g) => '<div class="sec-h"><h3>' + g[0] + '</h3></div><div class="card">' + g[1].join('') + '</div>').join('') : E.empty('search', 'Nothing found', 'Try a different word or filter.');
        };
        inp.addEventListener('input', E.debounce(run, 160)); run();
        w.addEventListener('click', (e) => {
          const c = e.target.closest('[data-f]'); if (c) { f = c.dataset.f; E.$$('#sf .chip', w).forEach((b) => b.classList.toggle('on', b === c)); run(); return; }
          const o = e.target.closest('[data-o]'); if (!o) return; const id = o.dataset.id;
          ({ note: () => E.openNote(id), entry: () => E.openEntry(id), task: () => E.editTask(id), goal: () => E.goalPage(id) })[o.dataset.o]();
        });
      },
    });
  };
  E.act.search = () => E.openSearch();
  E.act.settings = () => E.openSettings();

  // ---------- onboarding ----------
  E.onboard = () => {
    let step = 0; const d = { name: '', areas: ['health', 'mind'], remind: true };
    const body = () => {
      if (step === 0) return '<div class="ob"><div class="ob-logo">' + E.ei('sprout', 44) + '</div><h1>Welcome to Evolve</h1><p class="muted">One calm place for your notes, journal, habits and goals — private on your device.</p><div class="fld"><label>What should we call you?</label><input id="obName" class="inp" placeholder="Your name" value="' + esc(d.name) + '" autocomplete="off"></div><button class="btn xl block" data-o="next">Get started</button><button class="lnk center" data-o="sample">Explore with sample data first</button></div>';
      if (step === 1) return '<div class="ob"><h2>What do you want to improve?</h2><p class="muted">Pick a few. We will suggest starter habits you can change later.</p><div class="chips wrap">' + E.FOCUS_AREAS.map((a) => '<button class="chip lg' + (d.areas.includes(a[0]) ? ' on' : '') + '" data-a="' + a[0] + '">' + E.ei(a[1]) + ' ' + a[2] + '</button>').join('') + '</div><div class="row end"><button class="btn ghost" data-o="back">Back</button><button class="btn" data-o="next">Next</button></div></div>';
      return '<div class="ob"><h2>Stay consistent</h2><p class="muted">A gentle nightly nudge to write a few lines is the easiest way to build a journaling habit.</p><label class="chk-l"><input type="checkbox" id="obRem" ' + (d.remind ? 'checked' : '') + '> Remind me every evening at 9 pm</label><p class="muted xs">You can change times and add more reminders in Settings.</p><div class="row end"><button class="btn ghost" data-o="back">Back</button><button class="btn" data-o="done">Start journaling</button></div></div>';
    };
    const fin = () => {
      E.cfg.name = d.name.trim(); if (d.remind) E.cfg.rem.journal.on = true; E.saveCfg();
      let n = 0; d.areas.forEach((a) => (E.STARTERS[a] || []).forEach((h) => { if (n < 7) { E.add('habits', { name: h.n, emoji: h.e, color: E.COLORS[n % E.COLORS.length], days: [0, 1, 2, 3, 4, 5, 6], target: h.target || 1, unit: h.unit || '', start: E.today(), order: n }); n++; } }));
      E.setSt({ onboarded: true, badges: [] }); E.notify.sync(); E.render();
    };
    let finished = false;
    const w = E.page('', '<div id="obBox"></div>', {
      cls: 'onb', onClose: () => { if (!finished) E.setSt({ onboarded: true }); },
      onMount: (w) => {
        const paint = () => { E.$('#obBox', w).innerHTML = body(); }; paint();
        w.addEventListener('input', (e) => { if (e.target.id === 'obName') d.name = e.target.value; if (e.target.id === 'obRem') d.remind = e.target.checked; });
        w.addEventListener('click', (e) => {
          const a = e.target.closest('[data-a]'); if (a) { const k = a.dataset.a, i = d.areas.indexOf(k); if (i < 0) d.areas.push(k); else d.areas.splice(i, 1); a.classList.toggle('on', i < 0); return; }
          const b = e.target.closest('[data-o]'); if (!b) return; const k = b.dataset.o;
          if (k === 'next') { step++; paint(); } else if (k === 'back') { step--; paint(); }
          else if (k === 'sample') { E.setSt({ onboarded: true }); finished = true; E.loadSample(); E.closeLayer(); }
          else if (k === 'done') { finished = true; fin(); E.closeLayer(); }
        });
      },
    });
  };
})();
