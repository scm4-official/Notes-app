/* Evolve — Insights & analytics */
(function () {
  const E = window.E, esc = E.esc, ic = E.ic, S = E.S;
  const dayList = (from, to) => { const a = []; for (let d = from, i = 0; d <= to && i < 800; d = E.dAdd(d, 1), i++) a.push(d); return a; };

  E.rangeStats = (from, to) => {
    const days = dayList(from, to), by = E.entriesByDate();
    const es = []; days.forEach((d) => (by[d] || []).forEach((j) => es.push(j)));
    const moods = es.filter((j) => j.mood).map((j) => j.mood);
    let sched = 0, done = 0;
    E.habits().forEach((h) => days.forEach((d) => { if (E.hSched(h, d)) { sched++; if (E.hDone(h, d)) done++; } }));
    const inR = (ts) => { if (!ts) return false; const d = E.ymd(new Date(ts)); return d >= from && d <= to; };
    return {
      journalDays: days.filter((d) => (by[d] || []).length).length, entries: es.length, words: E.sum(es.map((j) => E.words(E.entryText(j)))),
      avgMood: moods.length ? E.avg(moods) : 0, habitPct: sched ? Math.round((done / sched) * 100) : null,
      tasksDone: E.tasks().filter((t) => t.done && inR(t.doneAt)).length,
      focusMin: E.sum(S.focus.filter((f) => f.date >= from && f.date <= to).map((f) => f.min)),
      notes: E.live('notes').filter((n) => inR(n.createdAt)).length, days: days.length,
    };
  };

  const hm = (m) => { const h = Math.floor(m / 60), mm = m % 60; return h ? h + 'h ' + (mm ? mm + 'm' : '') : mm + 'm'; };

  E.views.insights = {
    head() { return { t: 'Insights', s: 'Patterns in your journey' }; },
    render() {
      const n = E.ui.iRange, to = E.today(), from = E.dAdd(to, -(n - 1)), pTo = E.dAdd(from, -1), pFrom = E.dAdd(pTo, -(n - 1));
      const st = E.rangeStats(from, to), pv = E.rangeStats(pFrom, pTo), sm = E.summary();
      const delta = (a, b, unit) => { if (a == null || b == null) return ''; const d = Math.round((a - b) * 10) / 10; return d === 0 ? '' : '<small class="' + (d > 0 ? 'up' : 'dn') + '">' + E.ei(d > 0 ? 'arrow-up' : 'arrow-down', 11) + Math.abs(d) + (unit || '') + '</small>'; };
      let h = E.chips([{ v: 7, l: '7 days' }, { v: 30, l: '30 days' }, { v: 90, l: '90 days' }], n, 'iRange');
      if (!sm.entries && !sm.habitChecks && !sm.tasksDone && !sm.focusMin) h += '<div class="card tip">Insights fill in as you use the app. Log a mood, check off a habit or write an entry to see your first charts.</div>';

      h += '<div class="grid3"><div class="stat"><b>' + st.entries + ' ' + delta(st.entries, pv.entries) + '</b><span>Entries</span></div><div class="stat"><b>' + (st.avgMood ? E.ei(E.moodOf(st.avgMood).e) + ' ' + E.round1(st.avgMood) : '–') + '</b><span>Avg mood</span></div><div class="stat"><b>' + (st.habitPct == null ? '–' : st.habitPct + '%') + ' ' + delta(st.habitPct, pv.habitPct, '%') + '</b><span>Habits</span></div><div class="stat"><b>' + st.tasksDone + ' ' + delta(st.tasksDone, pv.tasksDone) + '</b><span>Tasks done</span></div><div class="stat"><b>' + hm(st.focusMin) + '</b><span>Focus</span></div><div class="stat"><b>' + st.words.toLocaleString() + '</b><span>Words</span></div></div>';

      // mood trend
      const days = dayList(from, to), vals = days.map((d) => { const m = E.dayMood(d); return m == null ? null : E.round1(m); });
      const lbl = [{ i: 0, t: E.fmt(days[0], { month: 'short', day: 'numeric' }) }, { i: Math.floor((days.length - 1) / 2), t: E.fmt(days[Math.floor((days.length - 1) / 2)], { month: 'short', day: 'numeric' }) }, { i: days.length - 1, t: 'Today' }];
      h += '<section class="card"><div class="c-h"><h3>Mood trend</h3></div>' + (vals.some((v) => v != null) ? E.chart.line(vals, { labels: lbl, label: 'Mood over time' }) : '<p class="muted">Log your mood on the Today tab to see the trend.</p>') + '</section>';

      // highlights
      const hl = [];
      const dowM = [0, 1, 2, 3, 4, 5, 6].map((d) => { const a = []; E.live('journal').forEach((j) => { if (j.mood && E.dow(j.date) === d) a.push(j.mood); }); return a; });
      const names = ['Sundays', 'Mondays', 'Tuesdays', 'Wednesdays', 'Thursdays', 'Fridays', 'Saturdays'];
      const ranked = dowM.map((a, d) => ({ d, a, v: a.length >= 2 ? E.avg(a) : null })).filter((x) => x.v != null).sort((a, b) => b.v - a.v);
      if (ranked.length >= 3) { hl.push(E.ei('sun') + ' Your best days tend to be <b>' + names[ranked[0].d] + '</b> (avg ' + E.round1(ranked[0].v) + '). <b>' + names[ranked[ranked.length - 1].d] + '</b> are the toughest (' + E.round1(ranked[ranked.length - 1].v) + ').'); }
      const fi = E.factorImpact(0);
      if (fi.length) { const top = fi[0]; if (top.diff > 0.2) hl.push(E.ei('award') + ' On days you log <b>' + E.ei(top.f.e) + ' ' + top.f.n + '</b>, mood averages <b>' + E.round1(top.diff) + '</b> points higher.'); const bot = fi[fi.length - 1]; if (bot.diff < -0.2) hl.push(E.ei('triangle-alert') + ' Days tagged <b>' + E.ei(bot.f.e) + ' ' + bot.f.n + '</b> run <b>' + E.round1(Math.abs(bot.diff)) + '</b> points lower.'); }
      const hs = E.habits().map((x) => ({ x, s: E.hStreak(x) })).sort((a, b) => b.s - a.s);
      if (hs.length && hs[0].s >= 2) hl.push(E.ei('flame') + ' Longest live streak: <b>' + esc(hs[0].x.name) + '</b> at ' + hs[0].s + ' days.');
      const weak = E.habits().map((x) => ({ x, r: E.hRate(x, n) })).filter((o) => E.hSched(o.x, E.today()) || true).sort((a, b) => a.r - b.r)[0];
      if (weak && E.habits().length > 1 && weak.r < 60) hl.push(E.ei('sprout') + ' <b>' + esc(weak.x.name) + '</b> is your toughest habit lately (' + weak.r + '%). Try shrinking it to a 2-minute version.');
      hl.push(E.ei('pen-line') + ' You wrote on <b>' + st.journalDays + ' of ' + st.days + '</b> days in this period.');
      if (st.focusMin) hl.push(E.ei('timer') + ' ' + hm(st.focusMin) + ' of deep focus' + (pv.focusMin ? ' (' + (st.focusMin >= pv.focusMin ? 'up' : 'down') + ' from ' + hm(pv.focusMin) + ')' : '') + '.');
      h += '<section class="card"><div class="c-h"><h3>Highlights</h3></div><ul class="hl">' + hl.map((x) => '<li>' + x + '</li>').join('') + '</ul></section>';

      // factors
      if (fi.length) h += '<section class="card"><div class="c-h"><h3>What moves your mood</h3></div>' + fi.slice(0, 4).concat(fi.length > 6 ? fi.slice(-2) : []).filter((v, i, a) => a.indexOf(v) === i).map((o) => '<div class="fx"><span>' + E.ei(o.f.e) + ' ' + o.f.n + '</span><div class="fxb"><i class="' + (o.diff >= 0 ? 'pos' : 'neg') + '" style="width:' + Math.min(100, Math.abs(o.diff) * 45) + '%"></i></div><b class="' + (o.diff >= 0 ? 'up' : 'dn') + '">' + (o.diff >= 0 ? '+' : '') + E.round1(o.diff) + '</b></div>').join('') + '<p class="muted xs">Average mood with vs. without each factor (needs 3+ entries each).</p></section>';

      // weekday mood
      if (ranked.length >= 2) h += '<section class="card"><div class="c-h"><h3>Mood by weekday</h3></div>' + E.chart.bars(dowM.map((a) => (a.length ? E.round1(E.avg(a)) : 0)), ['S', 'M', 'T', 'W', 'T', 'F', 'S'], { max: 5, label: 'Average mood by weekday' }) + '</section>';

      // heatmap
      const heat = {}; E.live('journal').forEach((j) => (heat[j.date] = (heat[j.date] || 0) + 1)); S.logs.forEach((l) => { const x = E.get('habits', l.hid); if (x && l.v >= (x.target || 1)) heat[l.d] = (heat[l.d] || 0) + 0.34; });
      Object.keys(heat).forEach((k) => (heat[k] = Math.ceil(heat[k])));
      h += '<section class="card"><div class="c-h"><h3>Activity</h3><span class="muted sm">journal + habits · 26 weeks</span></div>' + E.chart.heat(heat, 26, { label: 'Activity heatmap' }) + '<div class="stats3"><div><b>' + sm.streak + '</b><span>Current streak</span></div><div><b>' + sm.bestStreak + '</b><span>Best streak</span></div><div><b>' + E.journalDays().size + '</b><span>Days journaled</span></div></div></section>';

      // habits
      const hb = E.habits();
      if (hb.length) h += '<section class="card"><div class="c-h"><h3>Habit consistency</h3><span class="muted sm">last ' + n + ' days</span></div>' + hb.map((x) => { const r = E.hRate(x, n); return '<div class="hbar" style="--hc:' + (x.color || 'var(--accent)') + '"><span>' + E.ei(x.emoji || 'sparkles') + ' ' + esc(x.name) + '</span><div class="prog"><i style="width:' + r + '%"></i></div><b>' + r + '%</b></div>'; }).join('') + '</section>';

      // focus
      const fd = dayList(E.dAdd(to, -13), to), fv = fd.map((d) => E.sum(S.focus.filter((f) => f.date === d).map((f) => f.min)));
      if (fv.some((v) => v)) h += '<section class="card"><div class="c-h"><h3>Focus minutes</h3><span class="muted sm">last 14 days</span></div>' + E.chart.bars(fv, fd.map((d) => E.pd(d).getDate()), { label: 'Focus minutes per day' }) + '</section>';

      // tags
      const tc = {}; E.live('notes').forEach((x) => E.noteTags(x).forEach((t) => (tc[t] = (tc[t] || 0) + 1))); E.live('journal').forEach((j) => (j.tags || []).forEach((t) => (tc[t] = (tc[t] || 0) + 1)));
      const tt = Object.keys(tc).sort((a, b) => tc[b] - tc[a]).slice(0, 14);
      if (tt.length) h += '<section class="card"><div class="c-h"><h3>Themes you write about</h3></div><div class="chips wrap">' + tt.map((t) => '<button class="chip tg" data-act="tagsearch" data-t="' + esc(t) + '" style="font-size:' + (0.8 + Math.min(0.5, tc[t] / 20)) + 'rem">#' + esc(t) + ' <small>' + tc[t] + '</small></button>').join('') + '</div></section>';

      // wheel
      const wl = S.wheel.slice().sort((a, b) => b.date.localeCompare(a.date))[0];
      if (wl) h += '<section class="card"><div class="c-h"><h3>Life wheel</h3><button class="lnk" data-act="goGrow" data-v="wheel">Update</button></div>' + E.chart.radar([E.AREAS.map((a) => wl.s[a.id] || 0)], E.AREAS.map((a) => a.n)) + '</section>';

      // level & badges
      const bs = E.badges();
      h += '<section class="card"><div class="c-h"><h3>Level ' + sm.level + ' · ' + sm.lvlName + '</h3><span class="muted sm">' + bs.filter((b) => b.got).length + '/' + bs.length + ' badges</span></div><div class="badges">' + bs.map((b) => '<div class="bdg' + (b.got ? ' got' : '') + '" title="' + esc(b.d) + '"><span>' + E.ei(b.got ? b.e : 'lock', 22) + '</span><b>' + esc(b.n) + '</b><small>' + esc(b.d) + '</small></div>').join('') + '</div></section>';
      return h;
    },
  };
  E.act.iRange = (el) => { E.ui.iRange = +el.dataset.v; E.render(); };
})();
