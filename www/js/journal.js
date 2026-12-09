/* Evolve — Journal: calendar, list, entry editor */
(function () {
  const E = window.E, esc = E.esc, ic = E.ic;

  const snippet = (j) => { const t = E.mdPlain(E.entryText(j)); return t ? esc(t.slice(0, 170)) + (t.length > 170 ? '…' : '') : '<span class="muted">Mood check-in</span>'; };
  const entryCard = (j) => {
    const t = E.JT[j.tpl] || E.JT.free, m = j.mood && E.moodOf(j.mood);
    return '<article class="card ent" data-act="openEntry" data-id="' + j.id + '"><div class="ent-h"><span class="ent-ic">' + E.ei(t.icon) + '</span><b>' + esc(t.name) + '</b><span class="muted sm">' + E.fmtTime(j.createdAt) + '</span><span class="sp"></span>' + (j.star ? '<span class="star">' + E.star(true) + '</span>' : '') + (m ? '<span class="ent-m">' + E.ei(m.e, 22) + '</span>' : '') + '</div><p class="snip">' + snippet(j) + '</p>' + ((j.tags || []).length ? '<div class="tags">' + j.tags.map((x) => '<span class="tag">#' + esc(x) + '</span>').join('') + '</div>' : '') + '</article>';
  };

  E.views.journal = {
    head() { return { t: 'Journal', s: E.plural(E.live('journal').length, 'entry', 'entries') + ' · ' + E.plural(E.summary().streak, 'day') + ' streak' }; },
    render() {
      const now = new Date(), ui = E.ui;
      if (!ui.jMonth) ui.jMonth = { y: now.getFullYear(), m: now.getMonth() };
      if (!ui.jSel) ui.jSel = E.today();
      const { y, m } = ui.jMonth, ws = E.cfg.weekStart, first = new Date(y, m, 1), dim = new Date(y, m + 1, 0).getDate();
      const lead = (first.getDay() - ws + 7) % 7, by = E.entriesByDate();
      const names = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
      let cal = '<div class="cal-h"><button class="ib" data-act="jMonth" data-n="-1" aria-label="Previous month">' + ic('left') + '</button><b>' + first.toLocaleDateString(undefined, { month: 'long', year: 'numeric' }) + '</b><button class="ib" data-act="jMonth" data-n="1" aria-label="Next month">' + ic('right') + '</button></div><div class="cal">';
      for (let i = 0; i < 7; i++) cal += '<div class="cal-w">' + names[(ws + i) % 7] + '</div>';
      for (let i = 0; i < lead; i++) cal += '<div></div>';
      for (let d = 1; d <= dim; d++) {
        const ds = E.ymd(new Date(y, m, d)), mo = E.dayMood(ds), has = (by[ds] || []).length;
        cal += '<button class="cal-d' + (ds === ui.jSel ? ' sel' : '') + (ds === E.today() ? ' now' : '') + '" data-act="jDay" data-d="' + ds + '" aria-label="' + ds + (has ? ', ' + has + ' entries' : '') + '"><span>' + d + '</span>' + (has ? '<i class="mdot m' + (mo ? Math.round(mo) : 0) + '"></i>' : '') + '</button>';
      }
      cal += '</div>';
      let h = '<section class="card">' + cal + '</section>';
      const day = by[ui.jSel] || [];
      const rl = E.rel(ui.jSel), lab = ['Today', 'Yesterday', 'Tomorrow'].includes(rl) ? rl + ' · ' + E.fmt(ui.jSel, { month: 'short', day: 'numeric' }) : E.fmt(ui.jSel, { weekday: 'long', month: 'short', day: 'numeric' });
      h += '<div class="sec-h"><h3>' + lab + '</h3><button class="btn sm" data-act="entryNew" data-d="' + ui.jSel + '">' + ic('plus', 16) + ' Write</button></div>';
      h += day.length ? day.sort((a, b) => b.createdAt - a.createdAt).map(entryCard).join('') : '<div class="card muted center">Nothing written for this day.</div>';
      const all = E.entries().filter((j) => j.date !== ui.jSel), shown = all.slice(0, ui.jLimit);
      if (shown.length) {
        h += '<div class="sec-h"><h3>Earlier entries</h3></div>'; let last = '';
        shown.forEach((j) => { if (j.date !== last) { h += '<div class="dsep">' + E.fmt(j.date, { weekday: 'long', month: 'short', day: 'numeric', year: j.date.slice(0, 4) !== E.today().slice(0, 4) ? 'numeric' : undefined }) + '</div>'; last = j.date; } h += entryCard(j); });
        if (all.length > shown.length) h += '<button class="btn ghost block" data-act="jMore">Show more</button>';
      }
      if (!E.live('journal').length) h += E.empty('notebook-pen', 'Your story starts here', 'Write a few lines, log your mood, or try a guided template.', '<button class="btn" data-act="entryNew">Write the first entry</button>');
      return h;
    },
  };

  E.act.jMonth = (el) => { const u = E.ui.jMonth, d = new Date(u.y, u.m + +el.dataset.n, 1); E.ui.jMonth = { y: d.getFullYear(), m: d.getMonth() }; E.render(); };
  E.act.jDay = (el) => { E.ui.jSel = el.dataset.d; E.render(); };
  E.act.jMore = () => { E.ui.jLimit += 25; E.render(); };
  E.act.entryNew = (el) => E.openEntry(null, { date: el && el.dataset && el.dataset.d });
  E.act.openEntry = (el) => E.openEntry(el.dataset.id);

  // ---------- entry editor ----------
  E.openEntry = (id, o) => {
    o = o || {};
    const existing = id && E.get('journal', id);
    const j = existing ? existing : { id: E.uid(), date: o.date || E.today(), tpl: o.tpl || 'free', mood: o.mood || 0, energy: 0, factors: [], f: {}, tags: [], prompt: o.prompt || '' };
    let stored = !!existing, dead = false;
    const has = () => !!(j.mood || j.energy || (j.factors || []).length || E.words(E.entryText(j)) > 0);
    const commit = E.debounce(() => {
      if (dead) return;
      j.tags = Array.from(new Set((j.tags || []).concat(E.tagsOf(E.entryText(j)))));
      if (!stored) { if (!has()) return; stored = true; E.add('journal', j); } else E.save('journal', j);
      const s = E.$('#eSaved', w); if (s) s.textContent = 'Saved';
    }, 500);

    const body = () => {
      const t = E.JT[j.tpl] || E.JT.free;
      let h = '<div class="e-top"><input type="date" class="inp slim" id="eDate" value="' + j.date + '" max="' + E.today() + '" aria-label="Date"><button class="chip on" data-act="eTpl">' + E.ei(t.icon) + ' ' + esc(t.name) + ' ' + E.ei('chevron-down') + '</button></div>';
      if (j.prompt) h += '<blockquote class="eprompt">' + esc(j.prompt) + '</blockquote>';
      h += '<div class="lab">Mood</div><div class="moods sm">' + E.MOODS.map((m) => E.moodBtn(m, j.mood, 'eMood')).join('') + '</div>';
      h += '<div class="lab">Energy</div><div class="seg" id="eEn">' + [1, 2, 3, 4, 5].map((v) => '<button data-act="eEnergy" data-v="' + v + '" class="' + (j.energy === v ? 'on' : '') + '">' + E.ei('zap') + v + '</button>').join('') + '</div>';
      h += '<div class="lab">What shaped today?</div><div class="chips wrap">' + E.FACTORS.map((f) => '<button class="chip' + ((j.factors || []).includes(f.id) ? ' on' : '') + '" data-act="eFactor" data-v="' + f.id + '">' + E.ei(f.e) + ' ' + f.n + '</button>').join('') + '</div>';
      t.fields.forEach((f) => { h += '<div class="fld">' + (f.l ? '<label>' + esc(f.l) + '</label>' : '<div class="lab">Your entry</div>') + '<textarea class="ta" data-k="' + f.k + '" rows="' + f.r + '" placeholder="' + esc(f.p) + '">' + esc((j.f && j.f[f.k]) || '') + '</textarea></div>'; });
      h += '<div class="fld"><label>Tags</label><input class="inp" id="eTags" placeholder="work, family, idea (comma separated)" value="' + esc((j.tags || []).join(', ')) + '"></div>';
      return h;
    };
    const right = (E.speech.ok ? '<button class="ib" data-act="eMic" aria-label="Dictate">' + E.ic('mic') + '</button>' : '') + '<button class="ib" data-act="eMore" aria-label="More">' + E.ic('more') + '</button>';
    const w = E.page('Journal entry', body(), {
      right, bodyCls: 'ed', foot: '<div class="pg-f"><span id="eSaved" class="muted sm">' + (stored ? 'Saved' : 'Not saved yet') + '</span><span id="eWords" class="muted sm"></span></div>',
      onClose: () => { commit.flush(); dead = true; if (E.speech.rec) try { E.speech.rec.stop(); } catch (e) {} },
      onMount: (w) => {
        const upd = () => { E.$('#eWords', w).textContent = E.plural(E.words(E.entryText(j)), 'word'); E.$('#eSaved', w).textContent = 'Editing…'; };
        const rebuild = () => { E.$('.pg-b', w).innerHTML = body(); E.$$('.ta', w).forEach(E.grow); upd(); };
        E.$$('.ta', w).forEach(E.grow); upd();
        w.addEventListener('input', (e) => {
          const t = e.target;
          if (t.classList.contains('ta')) { j.f = j.f || {}; j.f[t.dataset.k] = t.value; E.grow(t); upd(); commit(); }
          else if (t.id === 'eTags') { j.tags = t.value.split(',').map((x) => x.trim().replace(/^#/, '').toLowerCase()).filter(Boolean); commit(); }
          else if (t.id === 'eDate') { if (t.value) { j.date = t.value; commit(); } }
        });
        w.addEventListener('click', async (e) => {
          const b = e.target.closest('[data-act]'); if (!b) return; const a = b.dataset.act;
          if (a === 'eMood') { const v = +b.dataset.v; j.mood = j.mood === v ? 0 : v; E.vibe(8); const keep = E.$('.pg-b', w).scrollTop; rebuild(); E.$('.pg-b', w).scrollTop = keep; commit(); }
          else if (a === 'eEnergy') { const v = +b.dataset.v; j.energy = j.energy === v ? 0 : v; E.$$('#eEn button', w).forEach((x) => x.classList.toggle('on', +x.dataset.v === j.energy)); commit(); }
          else if (a === 'eFactor') { const f = b.dataset.v; j.factors = j.factors || []; const i = j.factors.indexOf(f); if (i < 0) j.factors.push(f); else j.factors.splice(i, 1); b.classList.toggle('on', i < 0); commit(); }
          else if (a === 'eTpl') { const v = await E.choose('Template', E.JT_ORDER.map((k) => ({ v: k, e: E.JT[k].icon, l: E.JT[k].name, d: E.JT[k].fields.map((f) => f.l).filter(Boolean).slice(0, 3).join(' · ') })), j.tpl); if (v && v !== j.tpl) { j.tpl = v; rebuild(); commit(); } }
          else if (a === 'eMic') { const ta = E.$('.ta:focus', w) || E.$('.ta', w); E.speech.toggle(ta, b); }
          else if (a === 'eMore') {
            const v = await E.choose('Entry', [{ v: 'star', e: 'star', l: j.star ? 'Remove star' : 'Star this entry' }, { v: 'share', e: 'share', l: 'Share as text' }, { v: 'export', e: 'download', l: 'Export as Markdown' }, { v: 'del', e: 'trash-2', l: 'Delete entry' }]);
            if (v === 'star') { j.star = !j.star; commit(); E.toast(j.star ? 'Starred' : 'Unstarred'); }
            else if (v === 'share') E.shareText('Journal ' + j.date, E.entryMd(j));
            else if (v === 'export') E.saveFile('journal-' + j.date + '.md', E.entryMd(j), 'text/markdown');
            else if (v === 'del') { commit.flush(); if (stored) { E.trash('journal', j); dead = true; E.closeLayer(); E.undoToast('Entry deleted', () => E.restore('journal', j)); } else { dead = true; E.closeLayer(); } }
          }
        });
      },
    });
    return w;
  };
})();
