/* Evolve — app shell, routing, boot */
(function () {
  const E = window.E, esc = E.esc;
  const TABS = ['today', 'journal', 'notes', 'grow', 'insights'];

  E.render = () => {
    const v = E.views[E.ui.tab]; if (!v) return;
    const m = E.$('#main'), top = m.scrollTop, hd = v.head();
    E.$('#hT').innerHTML = hd.t; E.$('#hS').textContent = hd.s.replace(/&amp;/g, '&');
    const act = document.activeElement, keep = act && act.id && m.contains(act) && (act.tagName === 'INPUT' || act.tagName === 'TEXTAREA') ? { id: act.id, s: act.selectionStart, e: act.selectionEnd, v: act.value } : null;
    m.innerHTML = v.render();
    if (keep) { const n = E.$('#' + keep.id); if (n) { n.value = keep.v; n.focus(); try { n.setSelectionRange(keep.s, keep.e); } catch (e) {} } }
    m.scrollTop = top;
    E.$$('#nav button').forEach((b) => { const on = b.dataset.tab === E.ui.tab; b.classList.toggle('on', on); b.setAttribute('aria-current', on ? 'page' : 'false'); });
    if (v.after) v.after();
  };
  E.go = (tab) => {
    if (E.layers.length) { const n = E.layers.length; history.go(-n); setTimeout(() => E.go(tab), 80); return; }
    E.ui.tab = tab; try { history.replaceState(history.state, '', '#/' + tab); } catch (e) {}
    E.render(); E.$('#main').scrollTop = 0;
  };

  // ---------- global delegated events ----------
  E.act.closeLayer = () => E.closeLayer();
  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-act]'); if (!t) return;
    const f = E.act[t.dataset.act]; if (f) { if (t.tagName === 'A') e.preventDefault(); f(t, e); }
  });
  document.addEventListener('input', (e) => { const t = e.target.closest('[data-inp]'); if (t && E.inp[t.dataset.inp]) E.inp[t.dataset.inp](t, e); });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    if (e.target.id === 'qTask') E.act.tAddQuick(); else if (e.target.id === 'qTask2') E.act.tAddFull();
  });

  E.act.quick = async () => {
    E.vibe(8);
    const v = await E.choose('Quick add', [{ v: 'entry', e: 'notebook-pen', l: 'Journal entry' }, { v: 'thought', e: 'zap', l: 'Quick thought', d: 'Saved to your Inbox' }, { v: 'note', e: 'sticky-note', l: 'Note from template' }, { v: 'task', e: 'square-check-big', l: 'Task' }, { v: 'habit', e: 'circle-check', l: 'Habit' }, { v: 'goal', e: 'target', l: 'Goal' }]);
    if (!v) return;
    if (v === 'entry') E.openEntry(null);
    else if (v === 'note') E.act.noteNew();
    else if (v === 'task') E.editTask(null);
    else if (v === 'habit') E.editHabit(null);
    else if (v === 'goal') E.editGoal(null);
    else if (v === 'thought') { const t = await E.ask('Quick thought', '', { ph: 'Capture it now, sort it later', ok: 'Save' }); if (t) { E.add('notes', { title: '', body: t, nb: 'nb_inbox', tags: [], color: '', pinned: false, archived: false }); E.toast('Saved to Inbox'); } }
  };

  // ---------- housekeeping ----------
  const purge = () => { const cut = Date.now() - 30 * 864e5; ['notes', 'journal'].forEach((s) => E.S[s].filter((x) => x.deletedAt && x.deletedAt < cut).forEach((x) => E.del(s, x.id))); };

  // ---------- boot ----------
  async function boot() {
    try {
      await E.load(); purge(); E.applyTheme(); E.timerInit();
      const h = (location.hash || '').replace('#/', ''); if (TABS.includes(h)) E.ui.tab = h;
      E.$('#nav').addEventListener('click', (e) => { const b = e.target.closest('[data-tab]'); if (b) { if (b.dataset.tab === E.ui.tab) E.$('#main').scrollTo({ top: 0, behavior: 'smooth' }); else E.go(b.dataset.tab); } });
      E.on('change', () => E.render());
      E.render();
      (E.fx && E.fx.bootOut ? E.fx.bootOut(E.$('#boot')) : E.$('#boot').remove());
      if (!E.st().onboarded && !E.live('journal').length && !E.live('notes').length) E.onboard();
      else if (!E.st().onboarded) E.setSt({ onboarded: true });
      if (E.hasPin()) E.lock();
      document.addEventListener('visibilitychange', () => { if (!document.hidden) { E.render(); const tm = E.timerState(); if (tm.running && tm.endAt <= Date.now()) E.timerInit(); } });
      E.notify.sync();
      if (E.autoUpdateCheck) E.autoUpdateCheck();
      if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol) && !E.isNative()) navigator.serviceWorker.register('sw.js').catch(() => {});
    } catch (err) {
      console.error(err);
      const b = E.$('#boot'); if (b) b.innerHTML = '<div style="padding:24px;font:16px system-ui"><h2>Something went wrong</h2><p>' + esc(err.message || err) + '</p></div>';
    }
  }
  window.addEventListener('error', (e) => console.error('Uncaught:', e.message));
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
