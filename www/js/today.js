/* Evolve — Today dashboard */
(function () {
  const E = window.E, esc = E.esc, ic = E.ic;

  E.habitRow = (h, d) => {
    const v = E.hVal(h, d), tg = h.target || 1, done = v >= tg, cnt = tg > 1, st = E.hStreak(h);
    return '<div class="hrow' + (done ? ' done' : '') + '" style="--hc:' + (h.color || 'var(--accent)') + '">' +
      '<button class="hchk' + (done ? ' on' : '') + '" data-act="hTog" data-id="' + h.id + '" data-d="' + d + '" aria-label="' + (done ? 'Mark not done' : 'Mark done') + ': ' + esc(h.name) + '">' + (done ? ic('check', 20) : cnt ? '<span class="hv">' + v + '</span>' : '') + '</button>' +
      '<div class="hmain" data-act="hOpen" data-id="' + h.id + '"><div class="hn">' + E.ei(h.emoji || 'sparkles') + ' ' + esc(h.name) + '</div><div class="muted sm">' + (st ? E.ei('flame') + ' ' + st + ' · ' : '') + (cnt ? v + ' / ' + tg + ' ' + esc(h.unit || '') : done ? 'Done' : 'Not yet') + '</div></div>' +
      (cnt ? '<div class="stepper"><button data-act="hStep" data-id="' + h.id + '" data-d="' + d + '" data-n="-1" aria-label="Less">−</button><button data-act="hStep" data-id="' + h.id + '" data-d="' + d + '" data-n="1" aria-label="More">+</button></div>' : '') + '</div>';
  };
  E.taskRow = (t) => {
    const late = t.due && !t.done && t.due < E.today(), g = t.goalId && E.get('goals', t.goalId);
    return '<div class="trow' + (t.done ? ' done' : '') + '"><button class="tchk p' + (t.pri || 0) + (t.done ? ' on' : '') + '" data-act="tTog" data-id="' + t.id + '" aria-label="Toggle task">' + (t.done ? ic('check', 16) : '') + '</button>' +
      '<div class="tmain" data-act="tEdit" data-id="' + t.id + '"><div class="tt">' + esc(t.title) + '</div><div class="muted sm">' + (t.due ? '<span class="' + (late ? 'late' : '') + '">' + E.rel(t.due) + '</span>' : 'No date') + (t.repeat && t.repeat !== 'none' ? ' · ' + E.ei('repeat') : '') + (g ? ' · ' + E.ei('target') + ' ' + esc(g.title) : '') + '</div></div></div>';
  };

  E.views.today = {
    head() { const n = E.cfg.name; return { t: E.greet() + (n ? ', ' + esc(n) : ''), s: E.fmtLong(E.today()) }; },
    render() {
      const t = E.today(), sm = E.summary(), dp = E.dayProgress(), st = E.st();
      const todays = E.entriesByDate()[t] || [], mood = E.dayMood(t);
      const xpPct = Math.round(((sm.xp - sm.lvlBase) / (sm.lvlNext - sm.lvlBase)) * 100);
      let h = '';
      const total = sm.entries + sm.notes;
      if (total >= 5 && (!st.lastExport || Date.now() - st.lastExport > 14 * 864e5)) h += '<div class="banner" data-act="backupNow">' + ic('download', 20) + '<div><b>Back up your journal</b><div class="sm">' + (st.lastExport ? 'Last backup ' + E.ago(st.lastExport) : 'You have never exported a backup') + '. Tap to save one.</div></div></div>';

      h += '<section class="card hero"><div>' + E.chart.ring(dp.pct, 92, 10) + '</div><div class="hero-r"><div class="lv">Level ' + sm.level + ' · ' + sm.lvlName + '</div><div class="xpbar"><i style="width:' + E.clamp(xpPct, 2, 100) + '%"></i></div><div class="muted sm">' + sm.xp + ' / ' + sm.lvlNext + ' XP</div><div class="chips"><span class="chip st">' + E.ei('flame') + ' ' + E.plural(sm.streak, 'day') + '</span><span class="chip st">' + E.ei('circle-check') + ' ' + dp.done + '/' + dp.have + ' today</span></div></div></section>';

      h += '<section class="card"><div class="c-h"><h3>How are you feeling?</h3>' + (mood ? '<span class="muted sm">Logged ' + E.ei(E.moodOf(mood).e) + '</span>' : '') + '</div><div class="moods">' + E.MOODS.map((m) => E.moodBtn(m, mood ? Math.round(mood) : 0, 'tMood')).join('') + '</div></section>';

      const p = E.promptOfDay(E.ui.pOff);
      h += '<section class="card prompt"><div class="c-h"><span class="chip sm">' + esc(p[0]) + '</span><button class="ib sm" data-act="promptNew" aria-label="Another prompt">' + ic('refresh', 18) + '</button></div><p class="pq">' + esc(p[1]) + '</p><div class="row"><button class="btn" data-act="promptWrite">' + ic('edit', 18) + ' Write about it</button>' + (todays.length ? '<span class="muted sm">' + E.plural(todays.length, 'entry', 'entries') + ' today</span>' : '') + '</div></section>';

      const hs = E.habits().filter((x) => E.hSched(x, t));
      h += '<section class="card"><div class="c-h"><h3>Habits</h3><button class="lnk" data-act="goGrow" data-v="habits">Manage</button></div>' + (hs.length ? hs.map((x) => E.habitRow(x, t)).join('') : '<p class="muted">No habits scheduled today. <button class="lnk" data-act="hNew">Add one</button></p>') + '</section>';

      const tl = E.tasks().filter((x) => (x.due && x.due <= t && !x.done) || (x.done && x.doneAt && E.ymd(new Date(x.doneAt)) === t) || (!x.due && !x.done)).sort((a, b) => (a.done - b.done) || ((b.pri || 0) - (a.pri || 0)) || (a.due || 'z').localeCompare(b.due || 'z')).slice(0, 7);
      h += '<section class="card"><div class="c-h"><h3>Tasks</h3><button class="lnk" data-act="goGrow" data-v="tasks">All tasks</button></div>' + tl.map(E.taskRow).join('') + '<div class="addrow"><input id="qTask" class="inp" placeholder="Add a task for today…" enterkeyhint="done" autocomplete="off"><button class="ib fill" data-act="tAddQuick" aria-label="Add task">' + ic('plus', 20) + '</button></div></section>';

      const tm = E.timerState && E.timerState();
      h += '<section class="card focus-c" data-act="goGrow" data-v="focus"><div class="fc-i">' + ic('timer', 26) + '</div><div><h3>' + (tm && tm.running ? 'Focus in progress' : 'Start a focus session') + '</h3><div class="muted sm">' + (tm && tm.running ? 'Tap to open the timer' : E.cfg.pomo.focus + ' minutes of undistracted work') + '</div></div>' + ic('right', 20) + '</section>';

      const md = t.slice(5), ds = [30, 90, 180].map((n) => E.dAdd(t, -n));
      const past = E.live('journal').filter((j) => j.date < t && (j.date.slice(5) === md || ds.includes(j.date))).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3);
      if (past.length) h += '<section class="card"><div class="c-h"><h3>On this day</h3></div>' + past.map((j) => { const yrs = Math.round(E.dDiff(t, j.date) / 365); return '<div class="otd" data-act="openEntry" data-id="' + j.id + '"><span class="chip sm">' + (E.dDiff(t, j.date) >= 365 ? E.plural(yrs, 'year') + ' ago' : E.dDiff(t, j.date) + ' days ago') + '</span><p>' + esc(E.mdPlain(E.entryText(j)).slice(0, 140) || '(mood only)') + '</p></div>'; }).join('') + '</section>';

      const rn = E.live('notes').filter((n) => !n.archived).sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 3);
      if (rn.length) h += '<section class="card"><div class="c-h"><h3>Recent notes</h3><button class="lnk" data-act="goTab" data-v="notes">All notes</button></div>' + rn.map((n) => '<div class="nrow" data-act="openNote" data-id="' + n.id + '"><b>' + esc(n.title || 'Untitled') + '</b><span class="muted sm">' + esc(E.mdPlain(n.body).slice(0, 80)) + '</span></div>').join('') + '</section>';

      h += '<section class="quote">“' + esc(E.quoteOfDay()) + '”</section>';
      return h;
    },
  };

  E.act.tMood = (el) => {
    const v = +el.dataset.v, t = E.today();
    let j = E.live('journal').find((x) => x.date === t && x.tpl === 'checkin');
    if (j) { j.mood = v; E.save('journal', j); } else j = E.add('journal', { date: t, tpl: 'checkin', mood: v, f: {}, factors: [], tags: [] });
    E.vibe(12); E.toast('Mood logged ' + E.moodOf(v).e, { action: 'Add details', onAction: () => E.openEntry(j.id) });
  };
  const milestone = (n) => [3, 7, 14, 21, 30, 50, 66, 100, 200, 365].includes(n);
  E.act.hTog = (el) => {
    const h = E.get('habits', el.dataset.id), d = el.dataset.d; if (!h) return;
    const tg = h.target || 1, v = E.hVal(h, d), nv = v >= tg ? 0 : tg;
    E.hSet(h, d, nv); E.vibe(14);
    if (nv) { const s = E.hStreak(h); if (milestone(s)) E.toast(s + '-day streak on ' + h.name + '!'); }
  };
  E.act.hStep = (el) => { const h = E.get('habits', el.dataset.id); if (!h) return; const nv = E.hVal(h, el.dataset.d) + +el.dataset.n; E.hSet(h, el.dataset.d, nv); E.vibe(8); };
  E.act.tTog = (el) => { const t = E.get('tasks', el.dataset.id); if (!t) return; E.completeTask(t, !t.done); E.vibe(14); if (!t.done === false && t.done) { /* completed */ } };
  E.act.tAddQuick = () => {
    const i = E.$('#qTask'); const v = i && i.value.trim(); if (!v) return;
    E.add('tasks', { title: v, due: E.today(), pri: 0, done: false, repeat: 'none' }); E.vibe(10);
  };
  E.act.promptNew = () => { E.ui.pOff++; E.render(); };
  E.act.promptWrite = () => { const p = E.promptOfDay(E.ui.pOff); E.openEntry(null, { tpl: 'free', prompt: p[1] }); };
  E.act.goGrow = (el) => { E.ui.gTab = el.dataset.v; E.go('grow'); };
  E.act.goTab = (el) => E.go(el.dataset.v);
})();
