/* Evolve — Notes: list, notebooks, editor */
(function () {
  const E = window.E, esc = E.esc, ic = E.ic, S = E.S;
  const noteTags = (n) => Array.from(new Set((n.tags || []).concat(E.tagsOf(n.body))));
  E.noteTags = noteTags;

  const filtered = () => {
    const u = E.ui, q = (u.nQ || '').trim().toLowerCase(); let ns = S.notes;
    if (u.nNb === 'trash') ns = ns.filter((n) => n.deletedAt);
    else {
      ns = ns.filter((n) => !n.deletedAt);
      if (u.nNb === 'archive') ns = ns.filter((n) => n.archived);
      else { ns = ns.filter((n) => !n.archived); if (u.nNb !== 'all') ns = ns.filter((n) => n.nb === u.nNb); }
    }
    if (u.nTag) ns = ns.filter((n) => noteTags(n).includes(u.nTag));
    if (q) ns = ns.filter((n) => (n.title + ' ' + n.body + ' ' + noteTags(n).join(' ')).toLowerCase().includes(q));
    const key = u.nSort;
    return ns.slice().sort((a, b) => (u.nNb === 'all' || E.get('notebooks', u.nNb) ? (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) : 0) || (key === 'title' ? (a.title || '').localeCompare(b.title || '') : key === 'created' ? b.createdAt - a.createdAt : b.updatedAt - a.updatedAt));
  };
  const card = (n) => {
    const nb = E.get('notebooks', n.nb), tg = noteTags(n).slice(0, 3);
    return '<article class="card note' + (n.color ? ' tinted' : '') + '" style="' + (n.color ? '--nc:' + n.color : '') + '" data-act="openNote" data-id="' + n.id + '"><div class="n-h"><b>' + esc(n.title || 'Untitled') + '</b>' + (n.pinned ? '<span class="n-pin">' + ic('pin', 15) + '</span>' : '') + '</div><p class="snip">' + esc(E.mdPlain(n.body).slice(0, E.ui.nView === 'grid' ? 110 : 150)) + '</p><div class="n-f"><span class="muted xs">' + (nb ? E.ei(nb.e) + ' ' + esc(nb.name) + ' · ' : '') + E.ago(n.updatedAt) + '</span>' + (tg.length ? '<span class="tags">' + tg.map((x) => '<span class="tag">#' + esc(x) + '</span>').join('') + '</span>' : '') + '</div>' +
      (n.deletedAt ? '<div class="row"><button class="btn sm ghost" data-act="nRestore" data-id="' + n.id + '">Restore</button><button class="btn sm danger" data-act="nPurge" data-id="' + n.id + '">Delete forever</button></div>' : '') + '</article>';
  };
  const listHtml = () => {
    const ns = filtered();
    if (!ns.length) return E.ui.nNb === 'trash' ? E.empty('trash-2', 'Trash is empty', 'Deleted notes stay here for 30 days.') : (E.ui.nQ || E.ui.nTag) ? E.empty('search', 'No matches', 'Try another search or clear the filter.') : E.empty('sticky-note', 'No notes here yet', 'Capture ideas, plans and lessons. Use templates to start faster.', '<button class="btn" data-act="noteNew">New note</button>');
    return '<div class="' + (E.ui.nView === 'grid' ? 'ngrid' : 'nlist') + '">' + ns.map(card).join('') + '</div>';
  };

  E.views.notes = {
    head() { return { t: 'Notes', s: E.plural(E.live('notes').length, 'note') }; },
    render() {
      const u = E.ui, nbs = S.notebooks;
      const counts = {}; E.live('notes').forEach((n) => { if (!n.archived) counts[n.nb] = (counts[n.nb] || 0) + 1; });
      const tagCount = {}; E.live('notes').filter((n) => !n.archived).forEach((n) => noteTags(n).forEach((t) => (tagCount[t] = (tagCount[t] || 0) + 1)));
      const tags = Object.keys(tagCount).sort((a, b) => tagCount[b] - tagCount[a]).slice(0, 14);
      let h = '<div class="searchbar">' + ic('search', 18) + '<input id="nSearch" data-inp="nSearch" placeholder="Search notes" value="' + esc(u.nQ || '') + '" autocomplete="off"></div>';
      h += '<div class="chips scroll">' + [{ v: 'all', l: 'All' }].concat(nbs.map((n) => ({ v: n.id, i: n.e, l: esc(n.name) + (counts[n.id] ? ' <small>' + counts[n.id] + '</small>' : '') })), [{ v: 'archive', i: 'archive', l: 'Archive' }, { v: 'trash', i: 'trash-2', l: 'Trash' }]).map((c) => '<button class="chip' + (u.nNb === c.v ? ' on' : '') + '" data-act="nNb" data-v="' + esc(c.v) + '">' + c.l + '</button>').join('') + '<button class="chip" data-act="nbNew" aria-label="New notebook">＋</button></div>';
      if (tags.length) h += '<div class="chips scroll sm2">' + tags.map((t) => '<button class="chip tg' + (u.nTag === t ? ' on' : '') + '" data-act="nTag" data-v="' + esc(t) + '">#' + esc(t) + '</button>').join('') + '</div>';
      h += '<div class="tools"><button class="chip" data-act="nSort">Sort: ' + ({ updated: 'Recent', created: 'Created', title: 'A–Z' })[u.nSort] + '</button><button class="ib" data-act="nView" aria-label="Toggle layout">' + (u.nView === 'grid' ? ic('list', 20) : ic('notes', 20)) + '</button></div>';
      h += '<div id="nList">' + listHtml() + '</div>';
      return h;
    },
  };
  E.inp.nSearch = (el) => { E.ui.nQ = el.value; E.$('#nList').innerHTML = listHtml(); };
  E.act.nNb = (el) => {
    const v = el.dataset.v;
    if (E.ui.nNb === v && E.get('notebooks', v)) return E.manageNb(v);
    E.ui.nNb = v; E.ui.nTag = ''; E.render();
  };
  E.act.nTag = (el) => { E.ui.nTag = E.ui.nTag === el.dataset.v ? '' : el.dataset.v; E.render(); };
  E.act.nView = () => { E.ui.nView = E.ui.nView === 'grid' ? 'list' : 'grid'; E.render(); };
  E.act.nSort = async () => { const v = await E.choose('Sort notes by', [{ v: 'updated', l: 'Recently edited' }, { v: 'created', l: 'Date created' }, { v: 'title', l: 'Title A–Z' }], E.ui.nSort); if (v) { E.ui.nSort = v; E.render(); } };
  E.act.nbNew = async () => { const n = await E.ask('New notebook', '', { ph: 'e.g. Work, Reading list' }); if (n) { const nb = E.add('notebooks', { name: n, e: 'notebook' }); E.ui.nNb = nb.id; E.render(); } };
  E.manageNb = async (id) => {
    const nb = E.get('notebooks', id); const v = await E.choose(nb.name, [{ v: 'ren', e: 'pencil', l: 'Rename' }, { v: 'emoji', e: 'smile', l: 'Change icon' }, { v: 'del', e: 'trash-2', l: 'Delete notebook', d: 'Notes move to Inbox' }]);
    if (v === 'ren') { const n = await E.ask('Rename notebook', nb.name); if (n) { nb.name = n; E.save('notebooks', nb); } }
    else if (v === 'emoji') { const n = await E.pickIcon(nb.e); if (n) { nb.e = n; E.save('notebooks', nb); } }
    else if (v === 'del') { if (await E.confirm('Delete notebook "' + nb.name + '"? Its notes move to Inbox.', { ok: 'Delete', danger: true })) { S.notes.filter((n) => n.nb === id).forEach((n) => { n.nb = 'nb_inbox'; E.save('notes', n); }); E.del('notebooks', id); E.ui.nNb = 'all'; E.render(); } }
  };
  E.act.noteNew = async () => {
    const v = await E.choose('New note', E.NT.map((t) => ({ v: t.id, e: t.e, l: t.n })));
    if (v) E.openNote(null, { tpl: v });
  };
  E.act.openNote = (el) => E.openNote(el.dataset.id);
  E.act.nRestore = (el) => { const n = E.get('notes', el.dataset.id); E.restore('notes', n); E.toast('Restored'); };
  E.act.nPurge = async (el) => { if (await E.confirm('Delete this note permanently?', { ok: 'Delete', danger: true })) E.del('notes', el.dataset.id); };
  E.act.wikilink = (el) => {
    const t = (el.dataset.t || '').trim().toLowerCase(); const n = E.live('notes').find((x) => (x.title || '').trim().toLowerCase() === t);
    if (n) E.openNote(n.id); else E.confirm('No note called "' + el.dataset.t + '". Create it?', { ok: 'Create' }).then((ok) => { if (ok) E.openNote(null, { title: el.dataset.t }); });
  };
  E.act.tagsearch = (el) => {
    const n = E.layers.length; E.ui.nTag = el.dataset.t; E.ui.nNb = 'all'; E.ui.nQ = '';
    if (n) { history.go(-n); setTimeout(() => E.go('notes'), 80); } else E.go('notes');
  };

  // ---------- editor ----------
  E.openNote = (id, o) => {
    o = o || {};
    let n = id && E.get('notes', id), stored = !!n, dead = false, prev = false;
    if (!n) {
      const t = E.NT.find((x) => x.id === (o.tpl || 'blank')) || E.NT[0];
      n = { id: E.uid(), title: o.title || t.t, body: t.b, nb: (E.get('notebooks', E.ui.nNb) ? E.ui.nNb : 'nb_inbox'), tags: [], color: '', pinned: false, archived: false };
      if (o.body) n.body = o.body;
    }
    const empty = () => !(n.title || '').trim() && !(n.body || '').trim();
    const dirtyTpl = () => !stored && (o.tpl && o.tpl !== 'blank'); // template-only notes are saved once edited
    let touched = !!o.body || !!o.title;
    const commit = E.debounce(() => {
      if (dead) return;
      if (!stored) { if (empty() || (!touched && dirtyTpl())) return; stored = true; E.add('notes', n); } else E.save('notes', n);
      const s = E.$('#nSaved', w); if (s) s.textContent = 'Saved';
    }, 450);

    const meta = () => {
      const nb = E.get('notebooks', n.nb); const own = n.tags || [];
      return '<button class="chip" data-act="enNb">' + (nb ? E.ei(nb.e) + ' ' + esc(nb.name) : E.ei('inbox') + ' Inbox') + ' ' + E.ei('chevron-down') + '</button>' + own.map((t) => '<span class="chip on">#' + esc(t) + ' <b data-act="enTagDel" data-t="' + esc(t) + '" aria-label="Remove tag">×</b></span>').join('') + '<button class="chip" data-act="enTag">＋ tag</button>';
    };
    const back = () => {
      const t = (n.title || '').trim().toLowerCase(); if (!t) return '';
      const ls = E.live('notes').filter((x) => x.id !== n.id && (x.body || '').toLowerCase().includes('[[' + t + ']]'));
      return ls.length ? '<div class="backl"><h4>Linked from</h4>' + ls.map((x) => '<button class="chip" data-act="openNoteRepl" data-id="' + x.id + '">' + esc(x.title || 'Untitled') + '</button>').join('') + '</div>' : '';
    };
    const html = '<input class="n-title" id="nTitle" placeholder="Title" value="' + esc(n.title) + '" autocomplete="off" enterkeyhint="next"><div class="chips wrap n-meta" id="nMeta">' + meta() + '</div><textarea class="n-body" id="nBody" placeholder="Start writing…  Use #tags, [[links]] and - [ ] checklists">' + esc(n.body) + '</textarea><div class="n-prev md" id="nPrev" hidden></div>';
    const tb = [['bold', 'Bold'], ['italic', 'Italic'], ['heading', 'Heading'], ['list', 'Bullet list'], ['checklist', 'Checklist'], ['quote', 'Quote'], ['code', 'Code'], ['link', 'Link'], ['notes', 'Link a note']];
    const foot = '<div class="pg-f col"><div class="tbar" id="nTb">' + tb.map((b) => '<button class="ib" data-tb="' + b[0] + '" aria-label="' + b[1] + '">' + ic(b[0] === 'notes' ? 'copy' : b[0], 20) + '</button>').join('') + '</div><div class="row sp-b"><span id="nSaved" class="muted xs">' + (stored ? 'Saved' : 'Not saved yet') + '</span><span id="nWords" class="muted xs"></span></div></div>';
    const w = E.page('', html, {
      right: '<button class="ib" data-act="enPrev" aria-label="Preview">' + ic('eye') + '</button><button class="ib" data-act="enPin" aria-label="Pin">' + ic('pin') + '</button><button class="ib" data-act="enMore" aria-label="More">' + ic('more') + '</button>',
      bodyCls: 'ed note-ed', foot,
      onClose: () => { commit.flush(); dead = true; },
      onMount: (w) => {
        const ta = E.$('#nBody', w), ti = E.$('#nTitle', w), pv = E.$('#nPrev', w);
        const stats = () => { const c = E.words(n.body); E.$('#nWords', w).textContent = c + ' words · ' + Math.max(1, Math.round(c / 220)) + ' min read'; E.$('#nSaved', w).textContent = 'Editing…'; };
        const pinState = () => E.$('[data-act="enPin"]', w).classList.toggle('on', !!n.pinned);
        const edit = () => { touched = true; stats(); commit(); };
        stats(); pinState(); E.$('#nSaved', w).textContent = stored ? 'Saved' : 'Not saved yet';
        if (!stored && !n.title && !o.tpl) setTimeout(() => ti.focus(), 350);
        ti.addEventListener('input', () => { n.title = ti.value; edit(); });
        ta.addEventListener('input', () => { n.body = ta.value; edit(); });
        ti.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); ta.focus(); } });
        // continue lists on Enter
        ta.addEventListener('beforeinput', (e) => {
          if (e.inputType !== 'insertParagraph' && e.inputType !== 'insertLineBreak') return;
          const v = ta.value, s = ta.selectionStart; if (s !== ta.selectionEnd) return;
          const ls = v.lastIndexOf('\n', s - 1) + 1, line = v.slice(ls, s), m = line.match(/^(\s*)([-*]\s+\[[ xX]\]\s|[-*]\s|\d+[.)]\s)(.*)$/);
          if (!m) return; e.preventDefault();
          if (!m[3].trim()) ta.setRangeText('', ls, s, 'end');
          else { let mk = m[2]; if (/^\d/.test(mk)) mk = parseInt(mk, 10) + 1 + mk.match(/[.)]/)[0] + ' '; else mk = mk.replace(/\[[xX]\]/, '[ ]'); ta.setRangeText('\n' + m[1] + mk, s, s, 'end'); }
          ta.dispatchEvent(new Event('input', { bubbles: true }));
        });
        const wrap = (a, b) => { const s = ta.selectionStart, e = ta.selectionEnd, sel = ta.value.slice(s, e); ta.setRangeText(a + sel + b, s, e, 'end'); if (!sel) ta.selectionStart = ta.selectionEnd = s + a.length; ta.focus(); ta.dispatchEvent(new Event('input', { bubbles: true })); };
        const prefix = (p) => {
          const re = /^(#{1,3} |[-*] \[[ xX]\] |[-*] |> )/;
          const s = ta.selectionStart, e = ta.selectionEnd, v = ta.value, ls = v.lastIndexOf('\n', s - 1) + 1; let le = v.indexOf('\n', e); if (le < 0) le = v.length;
          const lines = v.slice(ls, le).split('\n'), all = lines.every((l) => l.startsWith(p));
          ta.setRangeText(lines.map((l) => (all ? l.slice(p.length) : p + l.replace(re, ''))).join('\n'), ls, le, 'end'); ta.focus(); ta.dispatchEvent(new Event('input', { bubbles: true }));
        };
        E.$('#nTb', w).addEventListener('mousedown', (e) => e.preventDefault()); // keep keyboard open
        E.$('#nTb', w).addEventListener('click', async (e) => {
          const b = e.target.closest('[data-tb]'); if (!b) return; if (prev) togglePrev();
          const k = b.dataset.tb;
          if (k === 'bold') wrap('**', '**'); else if (k === 'italic') wrap('*', '*'); else if (k === 'code') wrap('`', '`');
          else if (k === 'heading') prefix('## '); else if (k === 'list') prefix('- '); else if (k === 'checklist') prefix('- [ ] '); else if (k === 'quote') prefix('> ');
          else if (k === 'link') { const s = ta.selectionStart, e2 = ta.selectionEnd, sel = ta.value.slice(s, e2) || 'text'; ta.setRangeText('[' + sel + '](https://)', s, e2, 'end'); ta.selectionStart = ta.selectionEnd = ta.selectionEnd - 1; ta.focus(); ta.dispatchEvent(new Event('input', { bubbles: true })); }
          else if (k === 'notes') {
            const others = E.live('notes').filter((x) => x.id !== n.id && x.title);
            if (!others.length) return E.toast('Create another titled note first');
            const v = await E.choose('Link to a note', others.slice(0, 40).map((x) => ({ v: x.id, e: 'sticky-note', l: x.title })));
            if (v) { const t = E.get('notes', v).title; const s = ta.selectionStart; ta.setRangeText('[[' + t + ']]', s, ta.selectionEnd, 'end'); ta.focus(); ta.dispatchEvent(new Event('input', { bubbles: true })); }
          }
        });
        const renderPrev = () => { pv.innerHTML = E.md(n.body) + back(); };
        const togglePrev = () => { prev = !prev; ta.hidden = prev; pv.hidden = !prev; if (prev) renderPrev(); E.$('[data-act="enPrev"]', w).classList.toggle('on', prev); E.$('#nTb', w).classList.toggle('dim', prev); };
        w.addEventListener('click', async (e) => {
          const b = e.target.closest('[data-act]'); if (!b) return; const a = b.dataset.act;
          if (a === 'chk') return;
          if (a === 'enPrev') togglePrev();
          else if (a === 'enPin') { n.pinned = !n.pinned; pinState(); edit(); E.toast(n.pinned ? 'Pinned to top' : 'Unpinned'); }
          else if (a === 'enNb') { const v = await E.choose('Notebook', S.notebooks.map((x) => ({ v: x.id, e: x.e, l: x.name })), n.nb); if (v) { n.nb = v; E.$('#nMeta', w).innerHTML = meta(); edit(); } }
          else if (a === 'enTag') { const t = await E.ask('Add tag', '', { ph: 'e.g. health' }); if (t) { n.tags = Array.from(new Set((n.tags || []).concat(t.replace(/^#/, '').toLowerCase().replace(/\s+/g, '-')))); E.$('#nMeta', w).innerHTML = meta(); edit(); } }
          else if (a === 'enTagDel') { n.tags = (n.tags || []).filter((x) => x !== b.dataset.t); E.$('#nMeta', w).innerHTML = meta(); edit(); }
          else if (a === 'openNoteRepl') { commit.flush(); const id2 = b.dataset.id; dead = true; E.closeLayer(); setTimeout(() => E.openNote(id2), 260); }
          else if (a === 'enMore') {
            const v = await E.choose('Note', [{ v: 'color', e: 'palette', l: 'Colour' }, { v: 'arch', e: 'archive', l: n.archived ? 'Unarchive' : 'Archive' }, { v: 'dup', e: 'copy', l: 'Duplicate' }, { v: 'share', e: 'share', l: 'Share as text' }, { v: 'exp', e: 'download', l: 'Export as Markdown' }, { v: 'del', e: 'trash-2', l: 'Move to trash' }]);
            if (v === 'color') { const c = await E.choose('Note colour', E.NOTE_COLORS.map((c2) => ({ v: c2 || 'none', e: c2 ? '<span class="dotc" style="background:' + c2 + '"></span>' : 'circle', l: c2 ? c2 : 'None' })), n.color || 'none'); if (c) { n.color = c === 'none' ? '' : c; edit(); } }
            else if (v === 'arch') { n.archived = !n.archived; commit.flush(); E.toast(n.archived ? 'Archived' : 'Unarchived'); }
            else if (v === 'dup') { commit.flush(); E.add('notes', Object.assign({}, n, { id: E.uid(), title: (n.title || 'Untitled') + ' (copy)', createdAt: Date.now(), pinned: false })); E.toast('Duplicated'); }
            else if (v === 'share') E.shareText(n.title || 'Note', (n.title ? n.title + '\n\n' : '') + n.body);
            else if (v === 'exp') E.saveFile(((n.title || 'note').replace(/[^\p{L}\p{N} _-]/gu, '').trim() || 'note') + '.md', '# ' + (n.title || 'Untitled') + '\n\n' + n.body, 'text/markdown');
            else if (v === 'del') { commit.flush(); if (stored) { E.trash('notes', n); dead = true; E.closeLayer(); E.undoToast('Moved to trash', () => E.restore('notes', n)); } else { dead = true; E.closeLayer(); } }
          }
        });
        // interactive checkboxes in preview
        pv.addEventListener('change', (e) => { const c = e.target.closest('[data-act="chk"]'); if (!c) return; n.body = E.toggleLine(n.body, +c.dataset.line); ta.value = n.body; renderPrev(); edit(); });
      },
    });
    return w;
  };
})();
