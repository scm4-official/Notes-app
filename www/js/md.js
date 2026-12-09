/* Evolve — tiny markdown renderer + SVG charts */
(function () {
  const E = window.E;

  // ---------- markdown ----------
  function inline(raw) {
    return raw.split(/(`[^`]+`)/g).map((seg, i) => {
      if (i % 2) return '<code>' + E.esc(seg.slice(1, -1)) + '</code>';
      let s = E.esc(seg);
      s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
      s = s.replace(/(^|[^*\w])\*([^*\s][^*]*?)\*(?!\*)/g, '$1<em>$2</em>');
      s = s.replace(/(^|[^\w])_([^_\s][^_]*?)_(?!\w)/g, '$1<em>$2</em>');
      s = s.replace(/~~([^~]+)~~/g, '<del>$1</del>');
      s = s.replace(/\[\[([^\]]+)\]\]/g, '<a class="wl" data-act="wikilink" data-t="$1">$1</a>');
      s = s.replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
      s = s.replace(/(^|\s)#([\p{L}\p{N}_-]+)/gu, '$1<a class="tag" data-act="tagsearch" data-t="$2">#$2</a>');
      return s;
    }).join('');
  }
  E.md = (src) => {
    const L = String(src || '').replace(/\r/g, '').split('\n'); const out = []; let i = 0, para = [];
    const flush = () => { if (para.length) { out.push('<p>' + para.map(inline).join('<br>') + '</p>'); para = []; } };
    while (i < L.length) {
      const l = L[i];
      if (/^```/.test(l)) { flush(); const buf = []; i++; while (i < L.length && !/^```/.test(L[i])) buf.push(L[i++]); i++; out.push('<pre><code>' + E.esc(buf.join('\n')) + '</code></pre>'); continue; }
      let m;
      if ((m = l.match(/^(#{1,3})\s+(.*)$/))) { flush(); out.push('<h' + m[1].length + '>' + inline(m[2]) + '</h' + m[1].length + '>'); i++; continue; }
      if (/^\s*(---+|\*\*\*+)\s*$/.test(l)) { flush(); out.push('<hr>'); i++; continue; }
      if (/^>\s?/.test(l)) { flush(); const buf = []; while (i < L.length && /^>\s?/.test(L[i])) buf.push(L[i++].replace(/^>\s?/, '')); out.push('<blockquote>' + buf.map(inline).join('<br>') + '</blockquote>'); continue; }
      if (/^\s*[-*]\s+\[[ xX]\]\s?/.test(l)) {
        flush(); const items = [];
        while (i < L.length && (m = L[i].match(/^(\s*)[-*]\s+\[([ xX])\]\s?(.*)$/))) { const on = m[2] !== ' '; items.push('<li class="chk' + (on ? ' on' : '') + '" style="margin-left:' + Math.min(m[1].length, 8) * 6 + 'px"><input type="checkbox" data-act="chk" data-line="' + i + '"' + (on ? ' checked' : '') + '><span>' + inline(m[3]) + '</span></li>'); i++; }
        out.push('<ul class="cl">' + items.join('') + '</ul>'); continue;
      }
      if (/^\s*[-*]\s+/.test(l)) { flush(); const items = []; while (i < L.length && (m = L[i].match(/^(\s*)[-*]\s+(.*)$/)) && !/^\s*[-*]\s+\[[ xX]\]/.test(L[i])) { items.push('<li style="margin-left:' + Math.min(m[1].length, 8) * 6 + 'px">' + inline(m[2]) + '</li>'); i++; } out.push('<ul>' + items.join('') + '</ul>'); continue; }
      if (/^\s*\d+[.)]\s+/.test(l)) { flush(); const items = []; while (i < L.length && (m = L[i].match(/^\s*\d+[.)]\s+(.*)$/))) { items.push('<li>' + inline(m[1]) + '</li>'); i++; } out.push('<ol>' + items.join('') + '</ol>'); continue; }
      if (!l.trim()) { flush(); i++; continue; }
      para.push(l); i++;
    }
    flush();
    return out.join('') || '<p class="muted">Nothing here yet.</p>';
  };
  E.mdPlain = (s) => String(s || '').replace(/```[\s\S]*?```/g, ' ').replace(/^#{1,3}\s+/gm, '').replace(/^\s*[-*]\s+\[[ xX]\]\s?/gm, '• ').replace(/^\s*[-*]\s+/gm, '• ').replace(/^>\s?/gm, '').replace(/\*\*|__|~~|`/g, '').replace(/\[\[([^\]]+)\]\]/g, '$1').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/\s+/g, ' ').trim();
  E.toggleLine = (text, idx) => { const L = text.split('\n'); if (/\[ \]/.test(L[idx])) L[idx] = L[idx].replace('[ ]', '[x]'); else L[idx] = L[idx].replace(/\[[xX]\]/, '[ ]'); return L.join('\n'); };

  // ---------- charts (SVG strings) ----------
  const C = (E.chart = {});
  C.line = (vals, o) => {
    o = o || {}; const W = 320, H = o.h || 130, P = { l: 24, r: 10, t: 10, b: 20 };
    const min = o.min != null ? o.min : 1, max = o.max != null ? o.max : 5, n = vals.length;
    const x = (i) => P.l + (W - P.l - P.r) * (n <= 1 ? 0.5 : i / (n - 1));
    const y = (v) => P.t + (H - P.t - P.b) * (1 - (v - min) / (max - min || 1));
    let g = '';
    for (let v = min; v <= max; v++) g += '<line x1="' + P.l + '" x2="' + (W - P.r) + '" y1="' + y(v) + '" y2="' + y(v) + '" class="grid"/><text x="' + (P.l - 6) + '" y="' + (y(v) + 3) + '" class="axl" text-anchor="end">' + v + '</text>';
    let paths = '', seg = [];
    const endSeg = () => { if (seg.length > 1) paths += '<path d="M' + seg.join('L') + '" class="ln"/>'; seg = []; };
    vals.forEach((v, i) => { if (v == null) endSeg(); else seg.push(x(i).toFixed(1) + ' ' + y(v).toFixed(1)); }); endSeg();
    let dots = ''; if (n <= 40) vals.forEach((v, i) => { if (v != null) dots += '<circle cx="' + x(i).toFixed(1) + '" cy="' + y(v).toFixed(1) + '" r="' + (n > 20 ? 2.2 : 3) + '" class="dot"/>'; });
    let xl = ''; (o.labels || []).forEach((l) => { xl += '<text x="' + x(l.i).toFixed(1) + '" y="' + (H - 4) + '" class="axl" text-anchor="middle">' + E.esc(l.t) + '</text>'; });
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" class="chart" role="img" aria-label="' + E.esc(o.label || 'Line chart') + '">' + g + paths + dots + xl + '</svg>';
  };
  C.bars = (vals, labels, o) => {
    o = o || {}; const W = 320, H = o.h || 120, P = { l: 6, r: 6, t: 14, b: 20 }; const n = vals.length, mx = Math.max(o.max || 0, ...vals, 1);
    const bw = (W - P.l - P.r) / n; let s = '';
    vals.forEach((v, i) => {
      const h = (H - P.t - P.b) * (v / mx), x = P.l + i * bw + bw * 0.18;
      s += '<rect x="' + x.toFixed(1) + '" y="' + (H - P.b - h).toFixed(1) + '" width="' + (bw * 0.64).toFixed(1) + '" height="' + Math.max(h, v ? 2 : 0).toFixed(1) + '" rx="3" class="bar"/>';
      if (v && n <= 16) s += '<text x="' + (x + bw * 0.32).toFixed(1) + '" y="' + (H - P.b - h - 3).toFixed(1) + '" class="axl" text-anchor="middle">' + v + '</text>';
      if (labels && labels[i] != null) s += '<text x="' + (x + bw * 0.32).toFixed(1) + '" y="' + (H - 5) + '" class="axl" text-anchor="middle">' + E.esc(labels[i]) + '</text>';
    });
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" class="chart" role="img" aria-label="' + E.esc(o.label || 'Bar chart') + '">' + s + '</svg>';
  };
  C.heat = (map, weeks, o) => {
    o = o || {}; const cell = 11, gap = 2, st = cell + gap; const ws = E.cfg.weekStart;
    const end = E.today(); const start = E.dAdd(E.wkStart(end, ws), -(weeks - 1) * 7);
    const W = weeks * st + 2, H = 7 * st + 16; let s = '', lastM = -1;
    for (let w = 0; w < weeks; w++) {
      const first = E.dAdd(start, w * 7); const mo = E.pd(first).getMonth();
      if (mo !== lastM && w < weeks - 1) { s += '<text x="' + (w * st) + '" y="9" class="axl">' + E.pd(first).toLocaleDateString(undefined, { month: 'short' }) + '</text>'; lastM = mo; }
      for (let d = 0; d < 7; d++) {
        const day = E.dAdd(start, w * 7 + d); if (day > end) continue; const v = map[day] || 0;
        const lv = v <= 0 ? 0 : v >= (o.cap || 3) ? 4 : Math.min(3, v);
        s += '<rect x="' + (w * st) + '" y="' + (14 + d * st) + '" width="' + cell + '" height="' + cell + '" rx="2.5" class="hm l' + lv + '"><title>' + E.esc(day + ': ' + v) + '</title></rect>';
      }
    }
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" class="chart heat" role="img" aria-label="' + E.esc(o.label || 'Activity heatmap') + '">' + s + '</svg>';
  };
  C.radar = (series, labels) => {
    const W = 300, H = 270, cx = 150, cy = 135, R = 85, n = labels.length;
    const pt = (i, v) => { const a = -Math.PI / 2 + (i * 2 * Math.PI) / n; return [cx + Math.cos(a) * R * (v / 10), cy + Math.sin(a) * R * (v / 10)]; };
    let s = '';
    [2, 4, 6, 8, 10].forEach((lv) => { s += '<polygon points="' + labels.map((_, i) => pt(i, lv).map((z) => z.toFixed(1)).join(',')).join(' ') + '" class="rg"/>'; });
    labels.forEach((l, i) => { const [x, y] = pt(i, 10), [lx, ly] = pt(i, 12.6); s += '<line x1="' + cx + '" y1="' + cy + '" x2="' + x.toFixed(1) + '" y2="' + y.toFixed(1) + '" class="rg"/><text x="' + lx.toFixed(1) + '" y="' + (ly + 4).toFixed(1) + '" class="axl" text-anchor="middle" style="font-size:11px">' + E.esc(l) + '</text>'; });
    series.forEach((se, k) => { s += '<polygon points="' + se.map((v, i) => pt(i, v || 0).map((z) => z.toFixed(1)).join(',')).join(' ') + '" class="rs rs' + (k === series.length - 1 ? 1 : 0) + '"/>'; });
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" class="chart radar" role="img" aria-label="Life wheel radar chart">' + s + '</svg>';
  };
  C.ring = (pct, size, stroke, inner) => {
    size = size || 84; stroke = stroke || 9; const r = (size - stroke) / 2, c = 2 * Math.PI * r, p = E.clamp(pct, 0, 100);
    return '<svg width="' + size + '" height="' + size + '" viewBox="0 0 ' + size + ' ' + size + '" class="ring" role="img" aria-label="' + p + ' percent"><circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" class="rtrack" stroke-width="' + stroke + '" fill="none"/><circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" class="rbar" stroke-width="' + stroke + '" fill="none" stroke-linecap="round" stroke-dasharray="' + (c * p / 100).toFixed(1) + ' ' + c.toFixed(1) + '" transform="rotate(-90 ' + size / 2 + ' ' + size / 2 + ')"/><text x="50%" y="50%" text-anchor="middle" dominant-baseline="central" class="rtxt">' + (inner != null ? inner : p + '%') + '</text></svg>';
  };
})();
