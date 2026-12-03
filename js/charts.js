/* charts.js — grafik SVG murni tanpa pustaka (cepat, ringan, tajam di semua lebar layar). */
(function () {
  const COL = ['#2EBD6B', '#8B5CF6', '#F97316', '#14B8A6', '#E11D74', '#FACC15'];
  const GRID = '#3A3D48', MUTED = '#A0A4AE', BG = '#262932', FONT = 'Inter,system-ui,sans-serif';
  const E = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const rp = (n) => 'Rp ' + String(Math.round(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  function niceMax(v) { if (v <= 0) return 1; const p = Math.pow(10, Math.floor(Math.log10(v))), f = v / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 4 ? 4 : f <= 6 ? 6 : f <= 8 ? 8 : 10) * p; }
  function short(v) { const a = Math.abs(v); if (a >= 1e9) return +(v / 1e9).toFixed(1) + 'M'; if (a >= 1e6) return +(v / 1e6).toFixed(1) + 'jt'; if (a >= 1e3) return +(v / 1e3).toFixed(0) + 'rb'; return String(v); }
  const REG = {};

  function line(el, s) {
    const w = Math.max(el.clientWidth, 260), h = Math.round(Math.min(270, Math.max(190, w * 0.34))), m = { l: 44, r: 12, t: 12, b: 26 };
    const max = niceMax(Math.max(1, ...s.series.flatMap((x) => x.values))), iw = w - m.l - m.r, ih = h - m.t - m.b, n = s.labels.length;
    const X = (i) => m.l + (n === 1 ? iw / 2 : (i * iw) / (n - 1)), Y = (v) => m.t + ih - (v / max) * ih;
    let o = `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" font-family="${FONT}">`;
    o += `<defs>${s.series.map((x, k) => `<linearGradient id="g${s.id}${k}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${x.color}" stop-opacity=".25"/><stop offset="1" stop-color="${x.color}" stop-opacity="0"/></linearGradient>`).join('')}</defs>`;
    for (let k = 0; k <= 4; k++) { const v = (max * k) / 4, y = Y(v); o += `<line x1="${m.l}" x2="${w - m.r}" y1="${y}" y2="${y}" stroke="${GRID}" stroke-width="1" ${k ? 'stroke-dasharray="3 3"' : ''}/><text x="${m.l - 8}" y="${y + 3}" text-anchor="end" font-size="10" fill="${MUTED}">${short(v)}</text>`; }
    const every = n > 8 && w < 520 ? 2 : 1;
    s.labels.forEach((l, i) => { if (i % every === 0) o += `<text x="${X(i)}" y="${h - 7}" text-anchor="middle" font-size="10" fill="${MUTED}">${E(l)}</text>`; });
    s.series.forEach((x, k) => {
      const pts = x.values.map((v, i) => `${X(i).toFixed(1)},${Y(v).toFixed(1)}`);
      if (n > 1) o += `<polygon points="${pts.join(' ')} ${X(n - 1)},${m.t + ih} ${X(0)},${m.t + ih}" fill="url(#g${s.id}${k})"/>`;
      o += `<polyline points="${pts.join(' ')}" fill="none" stroke="${x.color}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>`;
      x.values.forEach((v, i) => { o += `<circle cx="${X(i)}" cy="${Y(v)}" r="3.5" fill="${x.color}" stroke="${BG}" stroke-width="2"/>`; });
    });
    const bw = n > 1 ? iw / (n - 1) : iw;
    s.labels.forEach((l, i) => { o += `<rect x="${X(i) - bw / 2}" y="${m.t}" width="${bw}" height="${ih}" fill="transparent" data-tip="${E(l + '\n' + s.series.map((x) => x.name + ': ' + rp(x.values[i])).join('\n'))}"/>`; });
    el.innerHTML = o + '</svg>';
  }

  function bars(el, s) {
    const w = Math.max(el.clientWidth, 200), h = 210, m = { l: 40, r: 6, t: 10, b: 30 }, n = s.items.length;
    const max = niceMax(Math.max(1, ...s.items.map((x) => x.value))), iw = w - m.l - m.r, ih = h - m.t - m.b, slot = iw / n, bw = Math.min(44, slot * 0.62);
    let o = `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" font-family="${FONT}">`;
    for (let k = 0; k <= 3; k++) { const v = (max * k) / 3, y = m.t + ih - (v / max) * ih; o += `<line x1="${m.l}" x2="${w - m.r}" y1="${y}" y2="${y}" stroke="${GRID}" ${k ? 'stroke-dasharray="3 3"' : ''}/><text x="${m.l - 6}" y="${y + 3}" text-anchor="end" font-size="10" fill="${MUTED}">${short(v)}</text>`; }
    s.items.forEach((x, i) => {
      const bh = Math.max(x.value > 0 ? 2 : 0, (x.value / max) * ih), cx = m.l + slot * i + slot / 2, y = m.t + ih - bh;
      o += `<path d="M${cx - bw / 2},${y + bh} V${y + 4} Q${cx - bw / 2},${y} ${cx - bw / 2 + 4},${y} H${cx + bw / 2 - 4} Q${cx + bw / 2},${y} ${cx + bw / 2},${y + 4} V${y + bh} Z" fill="${x.color}" data-tip="${E(x.label + '\n' + rp(x.value))}"/>`;
      o += `<text x="${cx}" y="${h - 10}" text-anchor="middle" font-size="10" fill="${MUTED}">${E(x.short || x.label)}</text>`;
    });
    el.innerHTML = o + '</svg>';
  }

  function donut(el, s) {
    const size = Math.min(Math.max(el.clientWidth, 160), 210), R = size / 2, th = R * 0.4, r = R - th / 2, C = 2 * Math.PI * r;
    const tot = s.items.reduce((a, x) => a + x.value, 0) || 1;
    let off = 0, o = `<svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" font-family="${FONT}" style="max-width:100%"><g transform="rotate(-90 ${R} ${R})">`, lab = '';
    s.items.forEach((x) => {
      const len = (x.value / tot) * C, pct = (x.value / tot) * 100;
      o += `<circle cx="${R}" cy="${R}" r="${r}" fill="none" stroke="${x.color}" stroke-width="${th}" stroke-dasharray="${Math.max(len - 1.5, 0)} ${C - Math.max(len - 1.5, 0)}" stroke-dashoffset="${-off}" data-tip="${E(x.label + '\n' + rp(x.value) + ' · ' + pct.toFixed(1) + '%')}"/>`;
      if (pct >= 6) { const a = ((off + len / 2) / C) * 2 * Math.PI - Math.PI / 2; lab += `<text x="${R + r * Math.cos(a)}" y="${R + r * Math.sin(a) + 3.5}" text-anchor="middle" font-size="11" font-weight="700" fill="#fff" pointer-events="none">${Math.round(pct)}%</text>`; }
      off += len;
    });
    o += `</g>${lab}<text x="${R}" y="${R - 2}" text-anchor="middle" font-size="12" font-weight="700" fill="#fff">${E(s.center || '')}</text><text x="${R}" y="${R + 13}" text-anchor="middle" font-size="10" fill="${MUTED}">${E(s.sub || '')}</text></svg>`;
    el.innerHTML = o;
  }

  function spark(el, s) {
    const w = Math.max(el.clientWidth, 160), h = 70, n = s.values.length, max = Math.max(1, ...s.values) * 1.1, p = 8;
    const X = (i) => p + (n === 1 ? (w - 2 * p) / 2 : (i * (w - 2 * p)) / (n - 1)), Y = (v) => h - 16 - (v / max) * (h - 28);
    const pts = s.values.map((v, i) => `${X(i)},${Y(v)}`);
    let o = `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" font-family="${FONT}"><polyline points="${pts.join(' ')}" fill="none" stroke="${s.color}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>`;
    s.values.forEach((v, i) => { o += `<circle cx="${X(i)}" cy="${Y(v)}" r="3" fill="${s.color}" data-tip="${E(s.labels[i] + '\n' + s.fmt(v))}"/>`; });
    [0, n - 1].forEach((i) => { if (n > 1 || i === 0) o += `<text x="${X(i)}" y="${h - 2}" text-anchor="${i === 0 ? 'start' : 'end'}" font-size="10" fill="${MUTED}">${E(s.labels[i])}</text>`; });
    el.innerHTML = o + '</svg>';
  }
  const TYPES = { line, bars, donut, spark };

  function reg(id, type, spec) { REG[id] = { type, spec: Object.assign({ id }, spec) }; return `<div class="chart" data-cid="${id}"></div>`; }
  function paint(root) {
    (root || document).querySelectorAll('.chart[data-cid]').forEach((el) => {
      const r = REG[el.dataset.cid]; if (!r) return;
      try { TYPES[r.type](el, r.spec); } catch (e) { el.innerHTML = '<div class="empty">Grafik gagal ditampilkan</div>'; console.error(e); }
    });
  }
  let rt; window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => paint(), 120); });

  // Tooltip (mouse & sentuh)
  const tip = () => document.getElementById('tip');
  function showTip(e) {
    const t = e.target.closest && e.target.closest('[data-tip]'), el = tip();
    if (!t) { el.hidden = true; return; }
    el.textContent = t.getAttribute('data-tip'); el.hidden = false;
    const r = el.getBoundingClientRect(); let x = e.clientX + 14, y = e.clientY + 14;
    if (x + r.width > innerWidth - 8) x = e.clientX - r.width - 14; if (y + r.height > innerHeight - 8) y = e.clientY - r.height - 14;
    el.style.left = Math.max(8, x) + 'px'; el.style.top = Math.max(8, y) + 'px';
  }
  document.addEventListener('pointermove', showTip); document.addEventListener('pointerdown', showTip);
  document.addEventListener('scroll', () => { const t = tip(); if (t) t.hidden = true; }, true);

  // Unduh panel grafik sebagai gambar PNG
  function png(panel, nama) {
    const svg = panel.querySelector('.chart svg'); if (!svg) return false;
    const w = svg.viewBox.baseVal.width, h = svg.viewBox.baseVal.height, pad = 20, head = 44, scale = 2;
    const cl = svg.cloneNode(true); cl.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); cl.querySelectorAll('[data-tip]').forEach((n) => n.removeAttribute('data-tip'));
    const img = new Image(), url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(cl)], { type: 'image/svg+xml;charset=utf-8' }));
    img.onload = () => {
      const c = document.createElement('canvas'); c.width = (w + pad * 2) * scale; c.height = (h + pad * 2 + head) * scale;
      const g = c.getContext('2d'); g.scale(scale, scale); g.fillStyle = BG; g.fillRect(0, 0, c.width, c.height);
      g.fillStyle = '#fff'; g.font = '600 16px Inter,Arial,sans-serif'; g.fillText(nama, pad, pad + 14);
      g.fillStyle = MUTED; g.font = '11px Inter,Arial,sans-serif'; g.fillText('BAPORS Bea Cukai Halim · ' + new Date().toLocaleDateString('id-ID'), pad, pad + 32);
      g.drawImage(img, pad, pad + head, w, h); URL.revokeObjectURL(url);
      c.toBlob((b) => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = nama.replace(/[^\w]+/g, '_') + '.png'; document.body.appendChild(a); a.click(); a.remove(); }, 'image/png');
    };
    img.src = url; return true;
  }
  window.Charts = { COL, reg, paint, png, rp, short, E };
})();
