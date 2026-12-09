/* Evolve — Grow hub: habits, goals, tasks, focus timer, life wheel, reviews */
(function () {
  const E = window.E, esc = E.esc, ic = E.ic, S = E.S;
  const TABS = [{ v: 'habits', i: 'circle-check', l: 'Habits' }, { v: 'goals', i: 'target', l: 'Goals' }, { v: 'tasks', i: 'square-check-big', l: 'Tasks' }, { v: 'focus', i: 'timer', l: 'Focus' }, { v: 'wheel', i: 'ferris-wheel', l: 'Wheel' }, { v: 'review', i: 'search', l: 'Review' }];
  const dayLetters = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

  E.views.grow = {
    head() { return { t: 'Grow', s: 'Habits, goals, focus & reviews' }; },
    render() {
      const g = E.ui.gTab; let h = E.chips(TABS, g, 'gTab');
      h += (({ habits: habitsHtml, goals: goalsHtml, tasks: tasksHtml, focus: focusHtml, wheel: wheelHtml, review: reviewHtml })[g] || habitsHtml)();
      return h;
    },
    after() { if (E.ui.gTab === 'focus') E.timerPaint(); },
  };
  E.act.gTab = (el) => { E.ui.gTab = el.dataset.v; E.render(); };

  // =====================================================  HABITS
  function habitsHtml() {
    const hs = E.habits(), t = E.today(), days = []; for (let i = 6; i >= 0; i--) days.push(E.dAdd(t, -i));
    let h = '<div class="sec-h"><h3>' + E.plural(hs.length, 'habit') + '</h3><button class="btn sm" data-act="hNew">' + ic('plus', 16) + ' New habit</button></div>';
    if (!hs.length) return h + E.empty('sprout', 'Build your first habit', 'Small, specific and repeatable beats ambitious. Start with one.', '<button class="btn" data-act="hNew">Add a habit</button>');
    hs.forEach((x) => {
      const st = E.hStreak(x), done = E.hDone(x, t);
      h += '<section class="card hcard" style="--hc:' + (x.color || 'var(--accent)') + '"><div class="c-h" data-act="hOpen" data-id="' + x.id + '"><h3>' + E.ei(x.emoji || 'sparkles') + ' ' + esc(x.name) + '</h3><span class="chip st">' + (st ? E.ei('flame') + ' ' + st : '—') + '</span></div><div class="wk">' +
        days.map((d) => { const sch = E.hSched(x, d), dn = E.hDone(x, d), pr = E.hVal(x, d) > 0 && !dn; return '<button class="wd' + (dn ? ' on' : '') + (pr ? ' part' : '') + (!sch ? ' off' : '') + (d === t ? ' now' : '') + '" data-act="hTog" data-id="' + x.id + '" data-d="' + d + '" aria-label="' + esc(x.name) + ' ' + d + '"><small>' + dayLetters[E.dow(d)] + '</small><span>' + (dn ? ic('check', 14) : E.pd(d).getDate()) + '</span></button>'; }).join('') + '</div><div class="muted sm">30-day rate ' + E.hRate(x, 30) + '%' + ((x.target || 1) > 1 ? ' · today ' + E.hVal(x, t) + '/' + x.target + ' ' + esc(x.unit || '') : '') + (done ? ' · ' + E.ei('check') + ' done today' : '') + '</div></section>';
    });
    const arch = E.live('habits').filter((x) => x.archived).length;
    if (arch) h += '<button class="btn ghost block" data-act="hArchived">Archived habits (' + arch + ')</button>';
    return h;
  }
  E.act.hNew = () => E.editHabit(null);
  E.act.hOpen = (el) => E.habitDetail(el.dataset.id);
  E.act.hArchived = async () => {
    const as = E.live('habits').filter((x) => x.archived);
    const v = await E.choose('Archived habits (tap to restore)', as.map((x) => ({ v: x.id, e: x.emoji, l: x.name })));
    if (v) { const x = E.get('habits', v); x.archived = false; E.save('habits', x); E.toast('Restored'); }
  };
  E.habitDetail = (id) => {
    const h = E.get('habits', id); if (!h) return;
    const map = {}; S.logs.filter((l) => l.hid === id && l.v >= (h.target || 1)).forEach((l) => (map[l.d] = 1));
    E.sheet('<div class="hd"><div class="hd-t" style="--hc:' + (h.color || 'var(--accent)') + '"><span class="big">' + E.ei(h.emoji || 'sparkles', 30) + '</span><div><h3>' + esc(h.name) + '</h3><div class="muted sm">' + (h.days && h.days.length < 7 ? h.days.map((d) => dayLetters[d]).join(' ') : 'Every day') + ((h.target || 1) > 1 ? ' · ' + h.target + ' ' + esc(h.unit || 'times') : '') + '</div></div></div><div class="stats3"><div><b>' + E.hStreak(h) + '</b><span>Current streak</span></div><div><b>' + E.hBest(h) + '</b><span>Best streak</span></div><div><b>' + E.hRate(h, 30) + '%</b><span>Last 30 days</span></div></div>' +
      '<div class="card flat">' + E.chart.heat(map, 17, { label: 'Habit history', cap: 1 }) + '</div><div class="muted sm center">' + E.plural(E.hTotal(h), 'completion') + ' in total</div><div class="row end"><button class="btn ghost" data-act="hEdit" data-id="' + id + '">Edit</button></div></div>');
  };
  E.act.hEdit = (el) => { const id = el.dataset.id; E.closeLayer(); setTimeout(() => E.editHabit(id), 260); };
  E.editHabit = (id) => {
    const ex = id && E.get('habits', id);
    const h = ex ? Object.assign({}, ex) : { name: '', emoji: 'sparkles', color: E.COLORS[0], days: [0, 1, 2, 3, 4, 5, 6], target: 1, unit: '' };
    const emojis = E.ICON_PICKER;
    const ws = E.cfg.weekStart, order = [0, 1, 2, 3, 4, 5, 6].map((i) => (i + ws) % 7);
    const w = E.sheet('<h3 class="sh-t">' + (ex ? 'Edit habit' : 'New habit') + '</h3><div class="fld"><label>Name</label><input id="hName" class="inp" placeholder="e.g. Read 20 pages" value="' + esc(h.name) + '" autocomplete="off"></div><div class="fld"><label>Icon</label><div class="chips wrap" id="hEm">' + emojis.map((e) => '<button class="emo' + (e === h.emoji ? ' on' : '') + '" data-e="' + e + '" aria-label="' + e.replace(/-/g, ' ') + '">' + E.ei(e, 22) + '</button>').join('') + '</div></div><div class="fld"><label>Colour</label><div class="chips sws" id="hCol">' + E.COLORS.map((c) => '<button class="sw' + (c === h.color ? ' on' : '') + '" data-c="' + c + '" style="background:' + c + '" aria-label="' + c + '"></button>').join('') + '</div></div><div class="fld"><label>Repeat on</label><div class="seg" id="hDays">' + order.map((d) => '<button data-d="' + d + '" class="' + (h.days.includes(d) ? 'on' : '') + '">' + dayLetters[d] + '</button>').join('') + '</div></div><div class="two"><div class="fld"><label>Daily target</label><input id="hTg" class="inp" type="number" min="1" max="999" value="' + (h.target || 1) + '"></div><div class="fld"><label>Unit (optional)</label><input id="hUnit" class="inp" placeholder="pages, glasses…" value="' + esc(h.unit || '') + '"></div></div><div class="row end">' + (ex ? '<button class="btn ghost danger-t" data-x="del">Delete</button><button class="btn ghost" data-x="arch">Archive</button>' : '') + '<button class="btn" data-x="save">Save</button></div>');
    w.addEventListener('click', async (e) => {
      const em = e.target.closest('[data-e]'), co = e.target.closest('[data-c]'), dy = e.target.closest('#hDays [data-d]'), x = e.target.closest('[data-x]');
      if (em) { h.emoji = em.dataset.e; E.$$('#hEm .emo', w).forEach((b) => b.classList.toggle('on', b === em)); }
      else if (co) { h.color = co.dataset.c; E.$$('#hCol .sw', w).forEach((b) => b.classList.toggle('on', b === co)); }
      else if (dy) { const d = +dy.dataset.d, i = h.days.indexOf(d); if (i < 0) h.days.push(d); else if (h.days.length > 1) h.days.splice(i, 1); dy.classList.toggle('on', i < 0 || h.days.length === 1 && i >= 0 && false); E.$$('#hDays button', w).forEach((b) => b.classList.toggle('on', h.days.includes(+b.dataset.d))); }
      else if (x) {
        const k = x.dataset.x;
        if (k === 'save') {
          h.name = E.$('#hName', w).value.trim(); if (!h.name) return E.toast('Give it a name');
          h.target = E.clamp(parseInt(E.$('#hTg', w).value, 10) || 1, 1, 999); h.unit = E.$('#hUnit', w).value.trim();
          if (ex) E.save('habits', Object.assign(ex, h)); else { h.start = E.today(); h.order = E.habits().length; E.add('habits', h); }
          E.vibe(12); E.closeLayer();
        } else if (k === 'arch') { ex.archived = true; E.save('habits', ex); E.closeLayer(); E.toast('Archived'); }
        else if (k === 'del') { if (await E.confirm('Delete "' + ex.name + '" and its history?', { ok: 'Delete', danger: true })) { S.logs.filter((l) => l.hid === ex.id).forEach((l) => E.del('logs', l.id)); E.del('habits', ex.id); E.closeLayer(); } }
      }
    });
    setTimeout(() => { if (!ex) E.$('#hName', w).focus(); }, 350);
  };

  // =====================================================  GOALS
  function goalsHtml() {
    const gs = E.live('goals'), act = gs.filter((g) => !g.done), dn = gs.filter((g) => g.done);
    let h = '<div class="sec-h"><h3>' + E.plural(act.length, 'active goal') + '</h3><button class="btn sm" data-act="gNew">' + ic('plus', 16) + ' New goal</button></div>';
    if (!gs.length) return h + E.empty('target', 'What are you aiming for?', 'Turn a vague wish into a goal with milestones and a deadline.', '<button class="btn" data-act="gNew">Set a goal</button>');
    const card = (g) => {
      const p = E.goalPct(g), area = E.AREAS.find((a) => a.id === g.area), left = g.due ? E.dDiff(g.due, E.today()) : null, nx = (g.ms || []).find((m) => !m.done);
      return '<section class="card goal" data-act="gOpen" data-id="' + g.id + '"><div class="c-h"><h3>' + (area ? E.ei(area.e) + ' ' : '') + esc(g.title) + '</h3><span class="muted sm">' + p + '%</span></div><div class="prog"><i style="width:' + p + '%"></i></div><div class="muted sm">' + (left == null ? 'No deadline' : left < 0 && !g.done ? '<span class="late">' + Math.abs(left) + ' days overdue</span>' : left === 0 ? 'Due today' : left + ' days left') + (nx ? ' · Next: ' + esc(nx.t) : '') + '</div></section>';
    };
    h += act.map(card).join('');
    if (dn.length) h += '<div class="sec-h"><h3>Completed ' + E.ei('party-popper') + '</h3></div>' + dn.map(card).join('');
    return h;
  }
  E.act.gNew = () => E.editGoal(null);
  E.act.gOpen = (el) => E.goalPage(el.dataset.id);
  E.editGoal = (id, after) => {
    const ex = id && E.get('goals', id), g = ex ? Object.assign({}, ex) : { title: '', why: '', area: 'career', due: '', ms: [] };
    const w = E.sheet('<h3 class="sh-t">' + (ex ? 'Edit goal' : 'New goal') + '</h3><div class="fld"><label>Goal</label><input id="gTitle" class="inp" placeholder="e.g. Run a 10K" value="' + esc(g.title) + '" autocomplete="off"></div><div class="fld"><label>Why does it matter?</label><textarea id="gWhy" class="ta" rows="2" placeholder="Your reason keeps you going on hard days">' + esc(g.why || '') + '</textarea></div><div class="fld"><label>Life area</label><div class="chips wrap" id="gArea">' + E.AREAS.map((a) => '<button class="chip' + (a.id === g.area ? ' on' : '') + '" data-a="' + a.id + '">' + E.ei(a.e) + ' ' + a.n + '</button>').join('') + '</div></div><div class="fld"><label>Target date (optional)</label><input id="gDue" class="inp" type="date" value="' + (g.due || '') + '"></div><div class="row end">' + (ex ? '<button class="btn ghost danger-t" data-x="del">Delete</button>' : '') + '<button class="btn" data-x="save">Save</button></div>');
    w.addEventListener('click', async (e) => {
      const a = e.target.closest('[data-a]'), x = e.target.closest('[data-x]');
      if (a) { g.area = a.dataset.a; E.$$('#gArea .chip', w).forEach((b) => b.classList.toggle('on', b === a)); }
      else if (x && x.dataset.x === 'save') {
        g.title = E.$('#gTitle', w).value.trim(); if (!g.title) return E.toast('Name your goal');
        g.why = E.$('#gWhy', w).value.trim(); g.due = E.$('#gDue', w).value;
        let saved; if (ex) saved = E.save('goals', Object.assign(ex, g)); else saved = E.add('goals', g);
        E.closeLayer(); if (!ex) setTimeout(() => E.goalPage(saved.id), 280);
      } else if (x && x.dataset.x === 'del') { if (await E.confirm('Delete this goal?', { ok: 'Delete', danger: true })) { E.tasks().filter((t) => t.goalId === ex.id).forEach((t) => { t.goalId = ''; E.save('tasks', t); }); E.del('goals', ex.id); E.closeLayer(); const n = E.layers.length; if (n) E.closeLayer(); } }
    });
    setTimeout(() => { if (!ex) E.$('#gTitle', w).focus(); }, 350);
  };
  E.goalPage = (id) => {
    const g = E.get('goals', id); if (!g) return;
    const body = () => {
      const p = E.goalPct(g), area = E.AREAS.find((a) => a.id === g.area), tasks = E.tasks().filter((t) => t.goalId === id).sort((a, b) => a.done - b.done);
      let h = '<div class="goal-top">' + E.chart.ring(p, 96, 11) + '<div><h2>' + esc(g.title) + '</h2><div class="muted sm">' + (area ? E.ei(area.e) + ' ' + area.n : '') + (g.due ? ' · by ' + E.fmt(g.due, { month: 'short', day: 'numeric', year: 'numeric' }) : '') + '</div>' + (g.why ? '<p class="why">“' + esc(g.why) + '”</p>' : '') + '</div></div>';
      h += '<div class="sec-h"><h3>Milestones</h3></div>' + ((g.ms || []).length ? '<div class="card">' + g.ms.map((m) => '<div class="trow' + (m.done ? ' done' : '') + '"><button class="tchk' + (m.done ? ' on' : '') + '" data-gm="tog" data-id="' + m.id + '">' + (m.done ? ic('check', 16) : '') + '</button><div class="tmain"><div class="tt">' + esc(m.t) + '</div></div><button class="ib sm" data-gm="del" data-id="' + m.id + '" aria-label="Remove">' + ic('x', 16) + '</button></div>').join('') + '</div>' : '<p class="muted sm">Break the goal into steps you can tick off.</p>');
      h += '<div class="addrow"><input id="gmIn" class="inp" placeholder="Add a milestone…" autocomplete="off"><button class="ib fill" data-gm="add" aria-label="Add milestone">' + ic('plus', 20) + '</button></div>';
      if (!(g.ms || []).length && !g.done) h += '<div class="fld"><label>Progress: <b id="gpv">' + (g.manual || 0) + '%</b></label><input id="gManual" type="range" min="0" max="100" step="5" value="' + (g.manual || 0) + '" class="rng"></div>';
      h += '<div class="sec-h"><h3>Linked tasks</h3><button class="btn sm ghost" data-gm="task">' + ic('plus', 16) + ' Task</button></div>' + (tasks.length ? '<div class="card">' + tasks.map(E.taskRow).join('') + '</div>' : '<p class="muted sm">Tasks you link to this goal appear here.</p>');
      h += '<div class="row end"><button class="btn ' + (g.done ? 'ghost' : '') + '" data-gm="done">' + (g.done ? 'Reopen goal' : E.ei('party-popper') + ' Mark complete') + '</button></div>';
      return h;
    };
    const w = E.page('Goal', body(), {
      right: '<button class="ib" data-gm="edit" aria-label="Edit">' + ic('edit') + '</button>',
      onMount: (w) => {
        const paint = () => { const b = E.$('.pg-b', w); const k = b.scrollTop; b.innerHTML = body(); b.scrollTop = k; };
        const off = E.on('change', () => { if (E.layers.length && E.layers[E.layers.length - 1].w === w) paint(); });
        w._off = off;
        w.addEventListener('click', async (e) => {
          const b = e.target.closest('[data-gm]'); if (!b) return; const k = b.dataset.gm;
          if (k === 'add') { const i = E.$('#gmIn', w), v = i.value.trim(); if (!v) return; g.ms = g.ms || []; g.ms.push({ id: E.uid(), t: v, done: false }); E.save('goals', g); }
          else if (k === 'tog') { const m = g.ms.find((x) => x.id === b.dataset.id); m.done = !m.done; E.save('goals', g); E.vibe(12); if (E.goalPct(g) === 100 && !g.done) E.toast('All milestones done — mark the goal complete?', { ms: 3600 }); }
          else if (k === 'del') { g.ms = g.ms.filter((x) => x.id !== b.dataset.id); E.save('goals', g); }
          else if (k === 'done') { g.done = !g.done; g.doneAt = g.done ? Date.now() : null; E.save('goals', g); if (g.done) E.toast('Goal completed!'); }
          else if (k === 'edit') E.editGoal(id);
          else if (k === 'task') E.editTask(null, { goalId: id });
        });
        w.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.id === 'gmIn') E.$('[data-gm="add"]', w).click(); });
        w.addEventListener('input', (e) => { if (e.target.id === 'gManual') { g.manual = +e.target.value; E.$('#gpv', w).textContent = g.manual + '%'; E.save('goals', g, false); } });
      },
      onClose: () => {},
    });
    return w;
  };

  // =====================================================  TASKS
  function tasksHtml() {
    const f = E.ui.tFilter, t = E.today(), all = E.tasks();
    const sets = { today: all.filter((x) => !x.done && x.due && x.due <= t), upcoming: all.filter((x) => !x.done && x.due && x.due > t), anytime: all.filter((x) => !x.done && !x.due), done: all.filter((x) => x.done).sort((a, b) => (b.doneAt || 0) - (a.doneAt || 0)).slice(0, 40) };
    const sort = (a, b) => (a.due || 'z').localeCompare(b.due || 'z') || (b.pri || 0) - (a.pri || 0);
    let h = E.chips([{ v: 'today', l: 'Today <small>' + sets.today.length + '</small>' }, { v: 'upcoming', l: 'Upcoming <small>' + sets.upcoming.length + '</small>' }, { v: 'anytime', l: 'Anytime <small>' + sets.anytime.length + '</small>' }, { v: 'done', l: 'Done' }], f, 'tFilter');
    h += '<div class="addrow"><input id="qTask2" class="inp" placeholder="Add a task…" enterkeyhint="done" autocomplete="off"><button class="ib fill" data-act="tAddFull" aria-label="Add task">' + ic('plus', 20) + '</button></div>';
    const list = (sets[f] || []).sort(f === 'done' ? () => 0 : sort);
    h += list.length ? '<section class="card">' + list.map(E.taskRow).join('') + '</section>' : E.empty(f === 'done' ? 'circle-check' : 'party-popper', f === 'done' ? 'Nothing completed yet' : f === 'today' ? 'All clear for today' : 'Nothing here', f === 'today' ? 'Add a task above or plan your day in the journal.' : '');
    if (f === 'done' && list.length) h += '<button class="btn ghost block" data-act="tClear">Clear completed</button>';
    return h;
  }
  E.act.tFilter = (el) => { E.ui.tFilter = el.dataset.v; E.render(); };
  E.act.tAddFull = () => {
    const i = E.$('#qTask2'); const v = i && i.value.trim(); if (!v) return E.editTask(null);
    const f = E.ui.tFilter; E.add('tasks', { title: v, due: f === 'upcoming' ? E.dAdd(E.today(), 1) : f === 'anytime' ? '' : E.today(), pri: 0, done: false, repeat: 'none' }); E.vibe(10);
  };
  E.act.tClear = async () => { if (await E.confirm('Remove all completed tasks?', { ok: 'Clear', danger: true })) E.tasks().filter((t) => t.done).forEach((t) => E.del('tasks', t.id)); };
  E.act.tEdit = (el) => E.editTask(el.dataset.id);
  E.editTask = (id, pre) => {
    const ex = id && E.get('tasks', id), t = ex ? Object.assign({}, ex) : Object.assign({ title: '', notes: '', due: E.today(), pri: 0, repeat: 'none', goalId: '', done: false }, pre || {});
    const goals = E.live('goals').filter((g) => !g.done);
    const w = E.sheet('<h3 class="sh-t">' + (ex ? 'Edit task' : 'New task') + '</h3><div class="fld"><input id="tTitle" class="inp" placeholder="What needs doing?" value="' + esc(t.title) + '" autocomplete="off"></div><div class="fld"><textarea id="tNotes" class="ta" rows="2" placeholder="Notes (optional)">' + esc(t.notes || '') + '</textarea></div><div class="fld"><label>Due</label><div class="chips wrap"><button class="chip" data-d="0">Today</button><button class="chip" data-d="1">Tomorrow</button><button class="chip" data-d="7">Next week</button><button class="chip" data-d="">No date</button></div><input id="tDue" class="inp" type="date" value="' + (t.due || '') + '"></div><div class="fld"><label>Priority</label><div class="seg" id="tPri">' + ['None', 'Low', 'Medium', 'High'].map((p, i) => '<button data-p="' + i + '" class="' + ((t.pri || 0) === i ? 'on' : '') + '">' + p + '</button>').join('') + '</div></div><div class="fld"><label>Repeat</label><div class="seg" id="tRep">' + [['none', 'Never'], ['daily', 'Daily'], ['weekly', 'Weekly'], ['monthly', 'Monthly']].map((r) => '<button data-r="' + r[0] + '" class="' + ((t.repeat || 'none') === r[0] ? 'on' : '') + '">' + r[1] + '</button>').join('') + '</div></div>' + (goals.length ? '<div class="fld"><label>Goal</label><select id="tGoal" class="inp"><option value="">— none —</option>' + goals.map((g) => '<option value="' + g.id + '"' + (g.id === t.goalId ? ' selected' : '') + '>' + esc(g.title) + '</option>').join('') + '</select></div>' : '') + '<div class="row end">' + (ex ? '<button class="btn ghost danger-t" data-x="del">Delete</button>' : '') + '<button class="btn" data-x="save">Save</button></div>');
    w.addEventListener('click', async (e) => {
      const d = e.target.closest('[data-d]'), p = e.target.closest('[data-p]'), r = e.target.closest('[data-r]'), x = e.target.closest('[data-x]');
      if (d && d.closest('.chips')) { E.$('#tDue', w).value = d.dataset.d === '' ? '' : E.dAdd(E.today(), +d.dataset.d); }
      else if (p) { t.pri = +p.dataset.p; E.$$('#tPri button', w).forEach((b) => b.classList.toggle('on', b === p)); }
      else if (r) { t.repeat = r.dataset.r; E.$$('#tRep button', w).forEach((b) => b.classList.toggle('on', b === r)); }
      else if (x && x.dataset.x === 'save') {
        t.title = E.$('#tTitle', w).value.trim(); if (!t.title) return E.toast('Add a title');
        t.notes = E.$('#tNotes', w).value.trim(); t.due = E.$('#tDue', w).value; const g = E.$('#tGoal', w); if (g) t.goalId = g.value;
        if (ex) E.save('tasks', Object.assign(ex, t)); else E.add('tasks', t); E.closeLayer();
      } else if (x && x.dataset.x === 'del') { E.del('tasks', ex.id); E.closeLayer(); E.toast('Task deleted'); }
    });
    setTimeout(() => { if (!ex) E.$('#tTitle', w).focus(); }, 350);
  };

  // =====================================================  FOCUS TIMER
  const T = { mode: 'focus', total: 0, left: 0, running: false, endAt: 0, label: '', taskId: '', round: 0, started: 0 };
  const modeDur = (m) => (m === 'focus' ? E.cfg.pomo.focus : m === 'short' ? E.cfg.pomo.short : E.cfg.pomo.long) * 60;
  const persist = () => { try { localStorage.setItem('evolve:timer', JSON.stringify(T)); } catch (e) {} };
  E.timerState = () => T;
  E.timerInit = () => {
    try { Object.assign(T, JSON.parse(localStorage.getItem('evolve:timer') || '{}')); } catch (e) {}
    if (!T.total) { T.total = modeDur(T.mode); T.left = T.total; }
    if (T.running) { if (T.endAt <= Date.now()) finish(true); else loop(); }
  };
  let tick = null;
  const loop = () => { clearInterval(tick); tick = setInterval(() => { T.left = Math.max(0, Math.ceil((T.endAt - Date.now()) / 1000)); E.timerPaint(); if (T.left <= 0) finish(); }, 400); };
  const beep = () => {
    if (E.cfg.sound === false) return;
    try { const c = new (window.AudioContext || window.webkitAudioContext)(); [0, 0.25, 0.5].forEach((o) => { const os = c.createOscillator(), g = c.createGain(); os.frequency.value = 660 + o * 400; os.connect(g); g.connect(c.destination); g.gain.setValueAtTime(0.15, c.currentTime + o); g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + o + 0.22); os.start(c.currentTime + o); os.stop(c.currentTime + o + 0.24); }); } catch (e) {}
  };
  const finish = (late) => {
    clearInterval(tick); T.running = false;
    const wasFocus = T.mode === 'focus';
    if (wasFocus) { E.add('focus', { start: T.started || Date.now() - T.total * 1000, min: Math.round(T.total / 60), label: T.label, taskId: T.taskId, ok: true, date: E.today() }); T.round++; }
    if (!late) { beep(); try { navigator.vibrate && navigator.vibrate([200, 100, 200]); } catch (e) {} }
    E.toast(wasFocus ? 'Focus session complete — take a break' : 'Break over — ready for another round?', { ms: 4000 });
    const next = wasFocus ? (T.round % E.cfg.pomo.rounds === 0 ? 'long' : 'short') : 'focus';
    T.mode = next; T.total = modeDur(next); T.left = T.total; T.endAt = 0; persist(); E.timerPaint();
    if (E.ui.tab === 'grow' && E.ui.gTab === 'focus') E.render();
  };
  const cancelNative = () => { const p = E.plug('LocalNotifications'); if (p) p.cancel({ notifications: [{ id: 100 }] }).catch(() => {}); };
  const startNative = () => {
    const p = E.plug('LocalNotifications'); if (!p) return;
    p.requestPermissions().then((r) => { if (r && r.display === 'denied') return; return p.schedule({ notifications: [{ id: 100, title: T.mode === 'focus' ? 'Focus session complete' : 'Break is over', body: T.mode === 'focus' ? 'Nice work. Take a short break.' : 'Ready for another round?', schedule: { at: new Date(T.endAt), allowWhileIdle: true } }] }); }).catch(() => {});
  };
  E.timerPaint = () => {
    const c = E.$('#tmClock'); if (!c) return;
    const m = Math.floor(T.left / 60), s = T.left % 60; c.textContent = String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
    const ring = E.$('#tmRing'); if (ring) ring.style.strokeDasharray = ((1 - T.left / (T.total || 1)) * 622.04).toFixed(1) + ' 700';
    document.title = T.running ? c.textContent + ' · Evolve' : 'Evolve';
  };
  E.act.tmToggle = () => {
    if (T.running) { T.running = false; clearInterval(tick); T.left = Math.max(0, Math.ceil((T.endAt - Date.now()) / 1000)); cancelNative(); try { releaseWake(); } catch (e) {} }
    else { if (T.left <= 0) T.left = T.total; T.running = true; T.endAt = Date.now() + T.left * 1000; T.started = T.started && T.left < T.total ? T.started : Date.now(); T.label = (E.$('#tmLabel') || {}).value || T.label; const tk = E.$('#tmTask'); if (tk) T.taskId = tk.value; loop(); startNative(); getWake(); E.vibe(12); }
    persist(); E.render();
  };
  E.act.tmReset = () => { clearInterval(tick); T.running = false; T.total = modeDur(T.mode); T.left = T.total; T.started = 0; cancelNative(); persist(); E.render(); };
  E.act.tmSkip = () => { clearInterval(tick); T.running = false; cancelNative(); const wasFocus = T.mode === 'focus'; T.mode = wasFocus ? 'short' : 'focus'; T.total = modeDur(T.mode); T.left = T.total; persist(); E.render(); };
  E.act.tmMode = (el) => { if (T.running) return E.toast('Pause the timer first'); T.mode = el.dataset.v; T.total = modeDur(T.mode); T.left = T.total; persist(); E.render(); };
  E.act.tmCfg = () => {
    const p = E.cfg.pomo;
    const w = E.sheet('<h3 class="sh-t">Timer lengths</h3><div class="two"><div class="fld"><label>Focus (min)</label><input id="pf" class="inp" type="number" min="1" max="180" value="' + p.focus + '"></div><div class="fld"><label>Short break</label><input id="ps" class="inp" type="number" min="1" max="60" value="' + p.short + '"></div></div><div class="two"><div class="fld"><label>Long break</label><input id="pl" class="inp" type="number" min="1" max="90" value="' + p.long + '"></div><div class="fld"><label>Rounds before long</label><input id="pr" class="inp" type="number" min="2" max="10" value="' + p.rounds + '"></div></div><div class="row end"><button class="btn" data-x="save">Save</button></div>');
    w.addEventListener('click', (e) => { if (!e.target.closest('[data-x]')) return; const g = (i, a, b) => E.clamp(parseInt(E.$(i, w).value, 10) || a, 1, b); E.cfg.pomo = { focus: g('#pf', 25, 180), short: g('#ps', 5, 60), long: g('#pl', 15, 90), rounds: g('#pr', 4, 10) }; E.saveCfg(); if (!T.running) { T.total = modeDur(T.mode); T.left = T.total; persist(); } E.closeLayer(); });
  };
  let wake = null;
  const getWake = async () => { try { if ('wakeLock' in navigator) wake = await navigator.wakeLock.request('screen'); } catch (e) {} };
  const releaseWake = () => { if (wake) { wake.release(); wake = null; } };
  function focusHtml() {
    const t = E.today(), ss = S.focus.filter((f) => f.date === t), min = E.sum(ss.map((f) => f.min));
    const tasks = E.tasks().filter((x) => !x.done);
    let h = '<div class="seg modes">' + [['focus', 'Focus'], ['short', 'Short break'], ['long', 'Long break']].map((m) => '<button data-act="tmMode" data-v="' + m[0] + '" class="' + (T.mode === m[0] ? 'on' : '') + '">' + m[1] + '</button>').join('') + '</div>';
    h += '<div class="tm"><svg viewBox="0 0 220 220" class="tm-svg"><circle cx="110" cy="110" r="99" class="rtrack" fill="none" stroke-width="10"/><circle id="tmRing" cx="110" cy="110" r="99" class="rbar" fill="none" stroke-width="10" stroke-linecap="round" transform="rotate(-90 110 110)" style="stroke-dasharray:0 999"/></svg><div class="tm-in"><div id="tmClock" class="tm-clock">--:--</div><div class="muted sm">' + (T.mode === 'focus' ? 'Round ' + ((T.round % E.cfg.pomo.rounds) + 1) + ' of ' + E.cfg.pomo.rounds : 'Break time') + '</div></div></div>';
    h += '<div class="tm-ctl"><button class="ib big" data-act="tmReset" aria-label="Reset">' + ic('refresh', 24) + '</button><button class="btn xl" data-act="tmToggle">' + (T.running ? ic('pause', 22) + ' Pause' : ic('play', 22) + ' ' + (T.left < T.total ? 'Resume' : 'Start')) + '</button><button class="ib big" data-act="tmSkip" aria-label="Skip">' + ic('skip', 24) + '</button></div>';
    if (T.mode === 'focus') h += '<div class="card"><div class="fld"><label>Working on</label><input id="tmLabel" class="inp" placeholder="e.g. Chapter 4 revision" value="' + esc(T.label || '') + '" autocomplete="off"></div>' + (tasks.length ? '<div class="fld"><label>Link a task</label><select id="tmTask" class="inp"><option value="">— none —</option>' + tasks.map((x) => '<option value="' + x.id + '"' + (x.id === T.taskId ? ' selected' : '') + '>' + esc(x.title) + '</option>').join('') + '</select></div>' : '') + '</div>';
    h += '<div class="card"><div class="c-h"><h3>Today</h3><button class="lnk" data-act="tmCfg">Timer settings</button></div><div class="stats3"><div><b>' + ss.length + '</b><span>Sessions</span></div><div><b>' + min + '</b><span>Minutes</span></div><div><b>' + E.sum(S.focus.filter((f) => f.date >= E.dAdd(t, -6)).map((f) => f.min)) + '</b><span>Last 7 days</span></div></div>' + ss.slice(-4).reverse().map((f) => '<div class="nrow"><b>' + esc(f.label || 'Focus session') + '</b><span class="muted sm">' + f.min + ' min · ' + E.fmtTime(f.start) + '</span></div>').join('') + '</div>';
    return h;
  }

  // =====================================================  LIFE WHEEL
  const wheelDraft = () => { if (!E.ui.wDraft) { const l = S.wheel.slice().sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt)[0]; E.ui.wDraft = Object.assign({}, l ? l.s : {}); E.AREAS.forEach((a) => { if (E.ui.wDraft[a.id] == null) E.ui.wDraft[a.id] = 5; }); } return E.ui.wDraft; };
  function wheelHtml() {
    const d = wheelDraft(), hist = S.wheel.slice().sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt), prev = hist[0];
    let h = '<div class="card"><div class="c-h"><h3>Life wheel</h3><span class="muted sm">Rate each area 1–10</span></div>' + E.chart.radar(prev ? [E.AREAS.map((a) => prev.s[a.id] || 0), E.AREAS.map((a) => d[a.id])] : [E.AREAS.map((a) => d[a.id])], E.AREAS.map((a) => a.n)) + (prev ? '<div class="legend"><span><i class="lg0"></i>Last snapshot (' + E.fmt(prev.date, { month: 'short', day: 'numeric' }) + ')</span><span><i class="lg1"></i>Now</span></div>' : '') + '</div>';
    h += '<div class="card">' + E.AREAS.map((a) => '<div class="wrow"><label for="wr_' + a.id + '">' + E.ei(a.e) + ' ' + a.n + '</label><input class="rng" type="range" id="wr_' + a.id + '" data-inp="wheel" data-a="' + a.id + '" min="1" max="10" value="' + d[a.id] + '"><b id="wv_' + a.id + '">' + d[a.id] + '</b></div>').join('') + '<button class="btn block" data-act="wSave">Save snapshot</button></div>';
    const low = E.AREAS.slice().sort((a, b) => d[a.id] - d[b.id]).slice(0, 2);
    h += '<div class="card tip"><b>Focus idea:</b> ' + low.map((a) => E.ei(a.e) + ' ' + a.n).join(' and ') + ' scored lowest. Pick one small habit or goal for it this week. <button class="lnk" data-act="goGrow" data-v="goals">Set a goal</button></div>';
    if (hist.length) h += '<div class="sec-h"><h3>History</h3></div>' + hist.slice(0, 8).map((x) => '<div class="nrow"><b>' + E.fmt(x.date, { month: 'short', day: 'numeric', year: 'numeric' }) + '</b><span class="muted sm">avg ' + E.round1(E.avg(E.AREAS.map((a) => x.s[a.id] || 0))) + '/10</span><button class="ib sm" data-act="wDel" data-id="' + x.id + '" aria-label="Delete snapshot">' + ic('trash', 16) + '</button></div>').join('');
    return h;
  }
  E.inp.wheel = (el) => { const d = wheelDraft(); d[el.dataset.a] = +el.value; E.$('#wv_' + el.dataset.a).textContent = el.value; const svg = E.$('.radar'); if (svg) { const h = S.wheel.slice().sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt)[0]; svg.outerHTML = E.chart.radar(h ? [E.AREAS.map((a) => h.s[a.id] || 0), E.AREAS.map((a) => d[a.id])] : [E.AREAS.map((a) => d[a.id])], E.AREAS.map((a) => a.n)); } };
  E.act.wSave = () => { E.add('wheel', { date: E.today(), s: Object.assign({}, wheelDraft()) }); E.toast('Snapshot saved'); };
  E.act.wDel = async (el) => { if (await E.confirm('Delete this snapshot?', { ok: 'Delete', danger: true })) { E.del('wheel', el.dataset.id); E.ui.wDraft = null; } };

  // =====================================================  REVIEWS
  function reviewHtml() {
    const rs = S.reviews.slice().sort((a, b) => b.date.localeCompare(a.date)), ws = E.wkStart(E.today()), doneThis = rs.find((r) => r.wk === ws);
    let h = '<div class="card hero2"><div class="em">' + E.ei('search', 46) + '</div><h3>Weekly review</h3><p class="muted">Ten quiet minutes: look back, learn, then choose next week’s three priorities.</p>' + (doneThis ? '<div class="chip st">' + E.ei('check') + ' Done this week</div> <button class="lnk" data-act="rvOpen" data-id="' + doneThis.id + '">View</button>' : '<button class="btn" data-act="rvStart">Start this week’s review</button>') + '</div>';
    if (rs.length) h += '<div class="sec-h"><h3>Past reviews</h3></div>' + rs.map((r) => '<div class="card rv" data-act="rvOpen" data-id="' + r.id + '"><div class="c-h"><b>Week of ' + E.fmt(r.wk, { month: 'short', day: 'numeric' }) + '</b><span>' + E.starRow(r.rating || 0, 16) + '</span></div><p class="snip">' + esc((r.wins || r.lessons || '').slice(0, 130)) + '</p></div>').join('');
    return h;
  }
  E.act.rvOpen = (el) => {
    const r = E.get('reviews', el.dataset.id); if (!r) return;
    const sec = (l, v) => (v && v.trim() ? '<div class="sec-h"><h3>' + l + '</h3></div><div class="card"><p class="pre">' + esc(v) + '</p></div>' : '');
    E.page('Review · ' + E.fmt(r.wk, { month: 'short', day: 'numeric' }), '<div class="stats3"><div><b>' + (r.stats ? r.stats.journalDays : 0) + '</b><span>Journal days</span></div><div><b>' + (r.stats && r.stats.habitPct != null ? r.stats.habitPct + '%' : '–') + '</b><span>Habits</span></div><div><b>' + (r.stats ? r.stats.tasksDone : 0) + '</b><span>Tasks done</span></div></div><div class="center rate">' + E.starRow(r.rating || 0, 16) + '<span class="muted">' + E.starRow(5 - (r.rating || 0), 16) + '</span></div>' + sec('Wins', r.wins) + sec('Struggles', r.struggles) + sec('Lessons', r.lessons) + sec('Priorities for next week', (r.prios || []).join('\n')) + '<div class="row end"><button class="btn ghost danger-t" data-act="rvDel" data-id="' + r.id + '">Delete review</button></div>');
  };
  E.act.rvDel = async (el) => { if (await E.confirm('Delete this review?', { ok: 'Delete', danger: true })) { E.del('reviews', el.dataset.id); E.closeLayer(); } };
  E.act.rvStart = () => {
    const wk = E.wkStart(E.today()), from = E.dAdd(wk, -7) < E.dAdd(E.today(), -6) ? E.dAdd(E.today(), -6) : E.dAdd(wk, -7), to = E.today();
    const st = E.rangeStats(E.dAdd(E.today(), -6), to), pst = E.rangeStats(E.dAdd(E.today(), -13), E.dAdd(E.today(), -7));
    const d = { wins: '', struggles: '', lessons: '', rating: 0, prios: ['', '', ''], addTasks: true };
    let step = 0; const steps = ['Look back', 'Wins', 'Challenges & lessons', 'Rate your week', 'Next week'];
    const arrow = (a, b, unit) => { const dl = Math.round((a - b) * 10) / 10; return dl === 0 ? '' : '<small class="' + (dl > 0 ? 'up' : 'dn') + '">' + E.ei(dl > 0 ? 'arrow-up' : 'arrow-down', 11) + Math.abs(dl) + (unit || '') + '</small>'; };
    const body = () => {
      let h = '<div class="steps">' + steps.map((s, i) => '<i class="' + (i === step ? 'on' : i < step ? 'dn' : '') + '"></i>').join('') + '</div><h2>' + steps[step] + '</h2>';
      if (step === 0) h += '<p class="muted">The last 7 days, compared with the 7 before.</p><div class="grid2"><div class="stat"><b>' + st.journalDays + '/7 ' + arrow(st.journalDays, pst.journalDays) + '</b><span>Days journaled</span></div><div class="stat"><b>' + (st.avgMood ? E.ei(E.moodOf(st.avgMood).e) + ' ' + E.round1(st.avgMood) : '–') + '</b><span>Average mood</span></div><div class="stat"><b>' + (st.habitPct == null ? '–' : st.habitPct + '%') + ' ' + (st.habitPct != null && pst.habitPct != null ? arrow(st.habitPct, pst.habitPct, '%') : '') + '</b><span>Habits completed</span></div><div class="stat"><b>' + st.tasksDone + ' ' + arrow(st.tasksDone, pst.tasksDone) + '</b><span>Tasks done</span></div><div class="stat"><b>' + st.focusMin + ' ' + arrow(st.focusMin, pst.focusMin) + '</b><span>Focus minutes</span></div><div class="stat"><b>' + st.words + '</b><span>Words written</span></div></div>';
      if (step === 1) h += '<p class="muted">What went well? Include small wins.</p><textarea class="ta" id="rvA" rows="8" placeholder="• Finished…\n• Showed up for…">' + esc(d.wins) + '</textarea>';
      if (step === 2) h += '<p class="muted">What was hard, and what is it teaching you?</p><div class="fld"><label>Struggles</label><textarea class="ta" id="rvB" rows="4">' + esc(d.struggles) + '</textarea></div><div class="fld"><label>Lessons</label><textarea class="ta" id="rvC" rows="4">' + esc(d.lessons) + '</textarea></div>';
      if (step === 3) h += '<p class="muted">Overall, how was this week?</p><div class="stars" id="rvStars">' + [1, 2, 3, 4, 5].map((n) => '<button data-n="' + n + '" class="' + (d.rating >= n ? 'on' : '') + '" aria-label="' + n + ' stars">' + E.ic('star', 34) + '</button>').join('') + '</div>';
      if (step === 4) h += '<p class="muted">Pick up to three priorities. Everything else is a bonus.</p>' + [0, 1, 2].map((i) => '<div class="fld"><input class="inp rvp" data-i="' + i + '" placeholder="Priority ' + (i + 1) + '" value="' + esc(d.prios[i]) + '" autocomplete="off"></div>').join('') + '<label class="chk-l"><input type="checkbox" id="rvT" ' + (d.addTasks ? 'checked' : '') + '> Add these as tasks for next week</label>';
      return h;
    };
    const foot = () => '<div class="pg-f"><button class="btn ghost" data-r="back"' + (step === 0 ? ' disabled' : '') + '>Back</button><button class="btn" data-r="next">' + (step === steps.length - 1 ? 'Finish review' : 'Next') + '</button></div>';
    const w = E.page('Weekly review', body(), {
      foot: foot(), onMount: (w) => {
        const paint = () => { E.$('.pg-b', w).innerHTML = body(); E.$('.pg-f', w).outerHTML = foot(); E.$('.pg-b', w).scrollTop = 0; };
        w.addEventListener('input', (e) => { const t = e.target; if (t.id === 'rvA') d.wins = t.value; else if (t.id === 'rvB') d.struggles = t.value; else if (t.id === 'rvC') d.lessons = t.value; else if (t.classList.contains('rvp')) d.prios[+t.dataset.i] = t.value; else if (t.id === 'rvT') d.addTasks = t.checked; });
        w.addEventListener('click', (e) => {
          const s = e.target.closest('#rvStars [data-n]'); if (s) { d.rating = +s.dataset.n; E.$$('#rvStars button', w).forEach((b) => b.classList.toggle('on', +b.dataset.n <= d.rating)); return; }
          const b = e.target.closest('[data-r]'); if (!b) return;
          if (b.dataset.r === 'back' && step > 0) { step--; paint(); }
          else if (b.dataset.r === 'next') {
            if (step < steps.length - 1) { step++; paint(); return; }
            const prios = d.prios.map((x) => x.trim()).filter(Boolean);
            E.add('reviews', { date: E.today(), wk, wins: d.wins, struggles: d.struggles, lessons: d.lessons, rating: d.rating, prios, stats: st });
            if (d.addTasks) { const due = E.dAdd(wk, 7 + (E.cfg.weekStart === 1 ? 0 : 0)); prios.forEach((p) => E.add('tasks', { title: p, due: due < E.today() ? E.today() : due, pri: 3, done: false, repeat: 'none' })); }
            E.closeLayer(); E.toast('Review saved. +25 XP');
          }
        });
      },
    });
  };
})();
