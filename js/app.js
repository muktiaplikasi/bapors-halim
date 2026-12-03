/* app.js — BAPORS Bea Cukai Halim. Semua data dimuat sekali (boot) lalu seluruh menu, filter,
   dan grafik dihitung di browser → pindah menu & ganti filter instan tanpa menunggu server. */
(function () {
  'use strict';
  const { api, store } = API, { E, COL } = Charts;
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const BLN_P = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  const NOW = new Date(), pad = (n) => String(n).padStart(2, '0');
  const TODAY = NOW.getFullYear() + '-' + pad(NOW.getMonth() + 1) + '-' + pad(NOW.getDate());
  const S = { me: null, d: null, rev: 0, f: { cabor: 'all', per: 'tahun', tahun: NOW.getFullYear() }, tbl: {}, admin: null, adminTab: 'request', loginMode: 'login', cfg: null, stale: false, busy: 0, act: Date.now(), pf: 'semua', mine: false };

  // ---------- Util ----------
  const rp = (n) => (Number(n) < 0 ? '-' : '') + 'Rp ' + String(Math.abs(Math.round(Number(n) || 0))).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const tgl = (s) => { s = String(s || ''); if (!/^\d{4}-\d{2}-\d{2}/.test(s)) return s || '-'; return +s.slice(8, 10) + ' ' + BLN[+s.slice(5, 7) - 1] + ' ' + s.slice(0, 4); };
  const cut = (s, n) => (String(s).length > n ? String(s).slice(0, n - 1) + '…' : String(s));
  const SHORT = { 'Catur, Domino': 'Catur', 'Menembak, Memanah': 'Menembak', 'Tenis Lapangan & Padel': 'Tenis/Padel', 'Esports, Permainan Lainnya': 'Esports', 'Umum (BAPORS)': 'Umum' };
  const sh = (c) => SHORT[c] || cut(c, 11);
  const can = (k) => S.me.izin.lihat.indexOf(k) > -1, canIn = (k) => S.me.izin.input.indexOf(k) > -1;
  const ICON = {
    dash: '<rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/>',
    info: '<path d="M3 21h18M5 21V7l7-4 7 4v14M9 9h1M14 9h1M9 13h1M14 13h1M10 21v-4h4v4"/>',
    rab: '<path d="M3 7a2 2 0 0 1 2-2h13v4"/><path d="M3 7v11a2 2 0 0 0 2 2h14a1 1 0 0 0 1-1v-9a1 1 0 0 0-1-1H5a2 2 0 0 1-2-2"/><circle cx="16.5" cy="14.5" r="1"/>',
    rencana: '<circle cx="12" cy="12" r="9"/><path d="M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18M3 12h18"/>',
    permintaan: '<path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4M9 12h6M9 16h6"/>',
    setuju: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
    kegiatan: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4M16 3v4M3 10h18M9 15l2 2 4-4"/>',
    admin: '<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/><circle cx="12" cy="11" r="2"/><path d="M8.5 16a4 4 0 0 1 7 0"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>', out: '<path d="M9 21H5V3h4M16 17l5-5-5-5M21 12H9"/>', dl: '<path d="M12 3v12m-5-5 5 5 5-5M4 21h16"/>',
    plus: '<path d="M12 5v14M5 12h14"/>', up: '<path d="m3 17 6-6 4 4 8-8M15 7h6v6"/>', pay: '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/>',
    bank: '<path d="M3 10 12 4l9 6M5 10v8M9 10v8M15 10v8M19 10v8M3 20h18"/>', clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', img: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="1.5"/><path d="m21 15-5-5L5 21"/>',
    file: '<path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4"/>', link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>', pie: '<path d="M12 3v9h9"/><path d="M20.5 15A9 9 0 1 1 9 3.5"/>'
  };
  const ic = (n, c) => `<svg class="i ${c || ''}" viewBox="0 0 24 24" aria-hidden="true">${ICON[n] || ''}</svg>`;
  const badge = (s) => `<span class="badge ${s === 'Disetujui' ? 'ok' : s === 'Ditolak' ? 'no' : s === 'Menunggu' ? 'wait' : 'n'}">${E(s)}</span>`;

  function toast(m, t) { const el = document.createElement('div'); el.className = 'toast ' + (t || ''); el.textContent = m; $('#toasts').appendChild(el); setTimeout(() => el.remove(), t === 'err' ? 6000 : 3500); }
  function modal(html) { closeModal(); const m = document.createElement('div'); m.className = 'modal'; m.innerHTML = `<div class="dlg" role="dialog" aria-modal="true">${html}</div>`; m.addEventListener('pointerdown', (e) => { if (e.target === m) closeModal(); }); $('#modalRoot').appendChild(m); const f = $('input,textarea,select', m); if (f) f.focus(); return m; }
  function closeModal() { $('#modalRoot').innerHTML = ''; if (S.stale) staleCheck(); }
  const hide = (el, v) => { el.hidden = v; };
  function setSync(st) { const e = $('#sync'); if (!e) return; e.className = 'sync ' + (st === 'busy' ? 'busy' : st === 'off' ? 'off' : ''); e.lastChild.textContent = st === 'busy' ? 'Sinkron…' : st === 'off' ? 'Offline' : 'Tersinkron'; }
  const busy = async (p) => { S.busy++; setSync('busy'); try { return await p; } finally { S.busy--; if (!S.busy) setSync('ok'); } };

  // ---------- Masuk & pendaftaran ----------
  async function showLogin(note, tone) {
    hide($('#boot'), true); hide($('#app'), true); hide($('#login'), false);
    if (!API.configured()) { $('#login').innerHTML = `<div class="login-card"><h1>Konfigurasi belum diisi</h1><p>Buka <code>js/config.js</code> lalu isi <code>GAS_URL</code> dengan URL Web App Apps Script (berakhiran <code>/exec</code>).</p></div>`; return; }
    API.prewarm();
    drawLogin(note, tone);
    if (!S.cfg) { try { S.cfg = await API.config(); drawLogin(note, tone); } catch (e) { S.cfg = { mode: 'email', cabor: [] }; drawLogin('Server belum merespons. Coba muat ulang.', 'err'); } }
  }
  function brandHtml() { return `<div class="brand"><div class="logo">B</div><div><b>BAPORS</b><small>Bea Cukai Halim</small></div></div>`; }
  function drawLogin(note, tone) {
    const cfg = S.cfg || { mode: 'email', cabor: [] }, el = $('#login'), nt = note ? `<div class="warnbox" style="margin-bottom:12px;${tone === 'ok' ? 'background:rgba(34,165,89,.12);border-color:rgba(34,165,89,.4);color:#86efac' : ''}">${E(note)}</div>` : '';
    if (S.loginMode === 'login') {
      el.innerHTML = `<div class="login-card">${brandHtml()}<h1>Masuk</h1><p>${cfg.mode === 'google' ? 'Masuk dengan akun Google yang terdaftar.' : 'Masukkan email Google yang terdaftar.'}</p>${nt}
        ${cfg.mode === 'google' ? '<div id="gbtn" style="min-height:44px;display:flex;justify-content:center"><span class="spin"></span></div>' : `<form id="fLogin" novalidate><div class="f" style="grid-column:auto"><label for="lgEmail">Email Google</label><input id="lgEmail" type="email" autocomplete="email" inputmode="email" placeholder="nama@gmail.com" required></div><button class="btn pri" style="width:100%;margin-top:14px;height:40px" type="submit">Masuk</button></form>`}
        <div class="tabs-link">Belum punya akun? <button type="button" data-act="mode-req">Ajukan akun baru</button></div></div>`;
      if (cfg.mode === 'google') initGoogle(cfg.googleClientId);
    } else {
      el.innerHTML = `<div class="login-card">${brandHtml()}<h1>Request User Baru</h1><p>Akun aktif setelah disetujui admin.</p>${nt}
        <form id="fReq" novalidate class="formgrid" style="margin-top:0">
          <div class="f w4"><label>NIP (18 digit)<em>*</em></label><input name="nip" inputmode="numeric" maxlength="18" required><div class="msg"></div></div>
          <div class="f w4"><label>Nama lengkap<em>*</em></label><input name="nama" required><div class="msg"></div></div>
          <div class="f w4"><label>Jabatan<em>*</em></label><input name="jabatan" placeholder="mis. Anggota 3 Billiar" required><div class="msg"></div></div>
          <div class="f w4"><label>Cabor (boleh kosong)</label><select name="cabor"><option value="">— Tidak ada —</option>${(cfg.cabor || []).map((c) => `<option>${E(c)}</option>`).join('')}</select></div>
          <div class="f w4"><label>Email Google<em>*</em></label><input name="email" type="email" required><div class="msg"></div></div>
          <div class="actions"><button type="button" class="btn ghost" data-act="mode-login">Kembali</button><button class="btn pri" type="submit">Kirim pengajuan</button></div></form></div>`;
    }
  }
  function initGoogle(cid) {
    const go = () => { try { google.accounts.id.initialize({ client_id: cid, callback: (r) => doLogin({ idToken: r.credential }) }); google.accounts.id.renderButton($('#gbtn'), { theme: 'filled_black', size: 'large', width: 320 }); } catch (e) { $('#gbtn').textContent = 'Gagal memuat Google Sign-In.'; } };
    if (window.google && google.accounts) return go();
    const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true; s.onload = go; s.onerror = () => { const g = $('#gbtn'); if (g) g.textContent = 'Gagal memuat Google Sign-In.'; }; document.head.appendChild(s);
  }
  async function doLogin(payload) {
    const btn = $('#fLogin button'); if (btn) { btn.disabled = true; btn.innerHTML = '<span class="spin"></span>'; }
    try { const j = await api('auth.login', payload); store.set({ token: j.data.token, exp: Date.now() + 11.9 * 3600e3, user: j.data.user }); S.d = null; enter(j.data.user); }
    catch (e) { S.loginMode = 'login'; drawLogin(e.message, 'err'); if (e.code === 'BELUM_TERDAFTAR') { const b = $('.tabs-link'); if (b) b.insertAdjacentHTML('afterbegin', ''); } }
  }
  function validateEmail(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v); }

  // ---------- Masuk ke aplikasi ----------
  async function enter(user) {
    S.me = user; hide($('#boot'), true); hide($('#login'), true); hide($('#app'), false);
    chrome();
    const c = store.getBoot(); if (c && c.email === user.email && c.d) { S.d = c.d; S.rev++; route(true); } else { S.d = null; $('#view').innerHTML = skeleton(); }
    if (!location.hash || location.hash === '#') location.hash = '#/dashboard';
    try { await refresh(true); } catch (e) { if (!S.d) $('#view').innerHTML = `<div class="panel empty">${E(e.message)}<br><button class="btn" data-act="reload" style="margin-top:10px">Coba lagi</button></div>`; }
    schedulePoll();
  }
  const skeleton = () => `<div class="grid kpis">${'<div class="skel"></div>'.repeat(4)}</div><div class="grid r2" style="margin-top:16px"><div class="skel c8" style="min-height:280px"></div><div class="skel c4" style="min-height:280px"></div></div>`;
  async function refresh(force) {
    const j = await busy(api('boot'));
    if (!force && S.d && j.data.ver === S.d.ver && !S.dirtyLocal) return;
    S.d = j.data; S.dirtyLocal = false; S.rev++; store.setBoot({ email: S.me.email, d: S.d });
    if (isEditing()) { S.stale = true; $('#stale').hidden = false; } else route(true);
  }
  function isEditing() {
    if ($('#modalRoot').firstChild) return true;
    const a = document.activeElement; if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && $('#view').contains(a) && !a.dataset.filter && !a.dataset.search) return true;
    return $$('form[data-form]', $('#view')).some((f) => f.dataset.dirty === '1');
  }
  function staleCheck() { if (S.stale && !isEditing()) { S.stale = false; $('#stale').hidden = true; route(true); } }
  function schedulePoll() {
    clearTimeout(S.pt);
    const wait = Date.now() - S.act < 120000 ? 30000 : 90000;
    S.pt = setTimeout(async () => {
      if (S.me && document.visibilityState === 'visible') { try { const j = await api('ver'); if (S.d && j.data.ver !== S.d.ver) await refresh(); setSync('ok'); } catch (e) { if (e.code === 'NET') setSync('off'); } }
      if (S.me) schedulePoll();
    }, wait);
  }
  ['pointerdown', 'keydown', 'scroll'].forEach((ev) => addEventListener(ev, () => { S.act = Date.now(); }, { passive: true, capture: true }));
  document.addEventListener('visibilitychange', async () => { if (document.visibilityState === 'visible' && S.me && S.d) { try { const j = await api('ver'); if (j.data.ver !== S.d.ver) await refresh(); } catch (e) {} } });

  function logout() { clearTimeout(S.pt); store.clear(); S.me = null; S.d = null; S.admin = null; location.hash = ''; S.loginMode = 'login'; showLogin(); }
  API.setOnSesi(() => { S.me = null; clearTimeout(S.pt); S.loginMode = 'login'; showLogin('Sesi berakhir. Silakan masuk kembali.'); });

  // ---------- Kerangka ----------
  const NAV = [
    { id: 'dashboard', l: 'Dashboard Pengurus', i: 'dash', ok: () => can('dash') },
    { id: 'info', l: 'Informasi Kepengurusan', i: 'info', ok: () => can('info') },
    { id: 'rab', l: 'Rancangan Anggaran (RAB)', i: 'rab', ok: () => can('rab') },
    { id: 'rencana', l: 'Rencana Biaya Cabor', i: 'rencana', ok: () => can('rencana') },
    { id: 'permintaan', l: 'Permintaan Dana', i: 'permintaan', ok: () => can('permintaan') },
    { id: 'persetujuan', l: 'Persetujuan Dana', i: 'setuju', ok: () => S.me.izin.setuju, badge: true },
    { id: 'kegiatan', l: 'Kegiatan BAPORS', i: 'kegiatan', ok: () => can('kegiatan') },
    { id: 'admin', l: 'Admin Kelola User', i: 'admin', ok: () => S.me.izin.admin }
  ];
  const menus = () => NAV.filter((n) => n.ok());
  function pendingN() { const d = S.d; return d ? (d.permintaan ? d.permintaan.filter((r) => r.Status === 'Menunggu').length : d.pending.n) : 0; }
  function chrome() {
    const peran = S.me.peran.join(' · ') || 'Pengguna';
    $('#rail').innerHTML = `<div><div class="brand"><div class="logo">B</div><div><b>BAPORS</b><small>BC Halim</small></div></div><div class="navlbl">Menu Operasional</div><nav class="nav" id="nav"></nav></div><div class="rail-foot"><span>STATUS</span><span class="sync" id="sync"><i></i>Tersinkron</span></div>`;
    $('#top').innerHTML = `<div class="l"><button class="iconbtn" id="menuBtn" data-act="menu" aria-label="Menu">${ic('menu')}</button><span class="hide-md">${E(new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }))}</span><span class="chip hide-md">KPPBC TMP A Jakarta</span><button class="btn sm" id="stale" data-act="stale" hidden>Data baru tersedia · Muat</button></div>
      <div class="me"><div><b>${E(S.me.nama)}</b><small>${E(peran)}</small></div><div class="avatar">${E((S.me.nama || '?').trim()[0].toUpperCase())}</div><button class="iconbtn" data-act="logout" title="Keluar" aria-label="Keluar">${ic('out')}</button></div>`;
    drawNav();
  }
  function drawNav() {
    const cur = curRoute(), n = pendingN();
    $('#nav').innerHTML = menus().map((m) => `<a href="#/${m.id}" class="${m.id === cur ? 'on' : ''}" ${m.id === cur ? 'aria-current="page"' : ''}>${ic(m.i)}<span>${E(m.l)}</span>${m.badge && n ? `<span class="badge">${n}</span>` : ''}</a>`).join('');
  }
  const curRoute = () => { const p = (location.hash || '').replace(/^#\/?/, '').split('?')[0]; const ok = menus().map((m) => m.id); return ok.indexOf(p) > -1 ? p : ok[0]; };
  const VIEWS = { dashboard: () => viewDash(), info: () => viewInfo(), rab: () => viewRab(), rencana: () => viewRencana(), permintaan: () => viewPermintaan(), persetujuan: () => viewPersetujuan(), kegiatan: () => viewKegiatan(), admin: () => viewAdmin() };
  function route(keepScroll) {
    if (!S.me) return;
    const id = curRoute(), y = keepScroll ? scrollY : 0;
    drawNav();
    if (!S.d) { $('#view').innerHTML = skeleton(); return; }
    $('#view').innerHTML = VIEWS[id]();
    Charts.paint($('#view'));
    if (id === 'admin') loadAdmin(false);
    scrollTo(0, y); closeRail();
  }
  addEventListener('hashchange', () => { if (S.me) { $('#stale') && staleCheck(); route(false); } });
  const closeRail = () => { $('#rail').classList.remove('open'); const s = $('.scrim'); if (s) s.remove(); };

  // ---------- Perhitungan (di browser, memoized) ----------
  function range() { const p = S.f.per; if (p === 'sem1') return [1, 6]; if (p === 'sem2') return [7, 12]; if (/^tw\d$/.test(p)) { const q = +p[2]; return [(q - 1) * 3 + 1, q * 3]; } if (/^b\d+$/.test(p)) { return [+p.slice(1), +p.slice(1)]; } return [1, 12]; }
  const cabOk = (c) => S.f.cabor === 'all' || c === S.f.cabor;
  const sum = (a) => a.reduce((x, r) => x + Number(r.Jumlah || 0), 0);
  function calc() {
    const key = S.rev + '|' + JSON.stringify(S.f); if (calc.k === key) return calc.v;
    const d = S.d, [a, b] = range(), y = S.f.tahun;
    const inP = (t) => { if (!t) return false; const yy = +String(t).slice(0, 4), m = +String(t).slice(5, 7); return yy === y && m >= a && m <= b; };
    const pm = (d.pemasukan || []).filter((r) => inP(r.Tanggal) && cabOk(r.Cabor)), pg = (d.pengeluaran || []).filter((r) => inP(r.Tanggal) && cabOk(r.Cabor));
    const rc = (d.rencana || []).filter((r) => String(r.Tahun) === String(y) && cabOk(r.Cabor)), kg = (d.kegiatan || []).filter((r) => inP(r.Tanggal) && cabOk(r.Cabor));
    let lastM = y === NOW.getFullYear() ? Math.min(b, NOW.getMonth() + 1) : b; if (lastM < a) lastM = b;
    const months = []; for (let m = a; m <= lastM; m++) months.push(m);
    const byM = (arr) => months.map((m) => sum(arr.filter((r) => +String(r.Tanggal).slice(5, 7) === m)));
    const grp = (arr, f) => { const o = {}; arr.forEach((r) => { o[r.Cabor] = (o[r.Cabor] || 0) + Number(f ? f(r) : r.Jumlah || 0); }); return Object.keys(o).map((k) => ({ label: k, value: o[k] })).sort((p, q) => q.value - p.value); };
    const tPm = sum(pm), tPg = sum(pg), planAll = (d.rencana || []).filter((r) => String(r.Tahun) === String(y) && cabOk(r.Cabor)), plan = sum(planAll);
    let mn, mt; if (d.permintaan) { const w = d.permintaan.filter((r) => r.Status === 'Menunggu' && cabOk(r.Cabor)); mn = w.length; mt = sum(w); } else { mn = d.pending.n; mt = d.pending.total; }
    const pgYear = (d.pengeluaran || []).filter((r) => String(r.Tanggal).slice(0, 4) === String(y) && cabOk(r.Cabor)); let cum = 0;
    const cumVals = months.map((m) => { cum += sum(pgYear.filter((r) => +String(r.Tanggal).slice(5, 7) === m)); return plan ? Math.round((cum / plan) * 1000) / 10 : 0; });
    // Jika periode tidak mulai Januari, kumulatif tetap dari Januari
    const pre = pgYear.filter((r) => +String(r.Tanggal).slice(5, 7) < a); const preSum = sum(pre); const cumVals2 = plan ? months.map((m, i) => Math.round(((preSum + (cumVals[i] / 100) * plan - 0) / plan) * 1000) / 10) : cumVals;
    S._c = calc.v = { pm, pg, rc, kg, months, tPm, tPg, saldo: tPm - tPg, mn, mt, trendPm: byM(pm), trendPg: byM(pg), perCabor: grp(pg), plan, planBy: grp(planAll), real: plan ? (tPg / plan) * 100 : null, cum: preSum ? cumVals2 : cumVals };
    calc.k = key; return calc.v;
  }

  // ---------- Komponen tampilan ----------
  function filtersHtml(extra) {
    const f = S.f, yrs = {}; yrs[NOW.getFullYear()] = 1; yrs[f.tahun] = 1;
    ['pemasukan', 'pengeluaran', 'kegiatan'].forEach((k) => (S.d[k] || []).forEach((r) => { if (r.Tanggal) yrs[String(r.Tanggal).slice(0, 4)] = 1; })); (S.d.rencana || []).forEach((r) => { yrs[r.Tahun] = 1; });
    const per = [['tahun', 'Setahun penuh'], ['sem1', 'Semester I'], ['sem2', 'Semester II'], ['tw1', 'Triwulan I'], ['tw2', 'Triwulan II'], ['tw3', 'Triwulan III'], ['tw4', 'Triwulan IV']].concat(BLN_P.map((m, i) => ['b' + (i + 1), m]));
    return `<div class="filters"><select data-filter="cabor" aria-label="Filter cabor"><option value="all">Semua Cabor (${S.d.cabor.length})</option>${S.d.cabor.concat([S.d.caborUmum]).map((c) => `<option ${f.cabor === c ? 'selected' : ''}>${E(c)}</option>`).join('')}</select>
      <select data-filter="tahun" aria-label="Tahun">${Object.keys(yrs).sort().reverse().map((y) => `<option ${String(f.tahun) === y ? 'selected' : ''}>${y}</option>`).join('')}</select>
      <select data-filter="per" aria-label="Periode">${per.map((p) => `<option value="${p[0]}" ${f.per === p[0] ? 'selected' : ''}>${p[1]}</option>`).join('')}</select>${extra || ''}</div>`;
  }
  const head = (t, sub, extra) => `<div class="pagehead"><div><h1><i></i>${E(t)}</h1><p>${E(sub)}</p></div>${extra || ''}</div>`;
  const perLabel = () => { const p = S.f.per; return (p === 'tahun' ? 'Tahun ' + S.f.tahun : p === 'sem1' ? 'Semester I ' + S.f.tahun : p === 'sem2' ? 'Semester II ' + S.f.tahun : /^tw/.test(p) ? 'Triwulan ' + ['I', 'II', 'III', 'IV'][+p[2] - 1] + ' ' + S.f.tahun : BLN_P[+p.slice(1) - 1] + ' ' + S.f.tahun) + (S.f.cabor === 'all' ? '' : ' · ' + S.f.cabor); };
  const kpi = (c, t, v, s, i) => `<div class="kpi ${c}"><div class="t"><span>${t}</span>${ic(i)}</div><div class="v num">${v}</div><div class="s">${s}</div></div>`;
  const panel = (cls, title, sub, body, tools) => `<section class="panel ${cls}"><div class="ph"><div><h2>${title}</h2>${sub ? `<small>${sub}</small>` : ''}</div><div class="tools">${tools || ''}</div></div>${body}</section>`;
  const dlBtn = (t) => `<button class="btn ghost sm" data-act="png" data-t="${E(t)}" title="Unduh grafik (PNG)" aria-label="Unduh grafik">${ic('img', 'sm')}</button>`;
  const empty = (m) => `<div class="empty">${m || 'Belum ada data'}</div>`;
  function legend(items) { return `<div class="legend">${items.map((x) => `<span><i style="background:${x.color}"></i>${E(x.label)}</span>`).join('')}</div>`; }

  // Tabel generik dengan pencarian, "muat lebih banyak", dan ekspor Excel/PDF
  function table(id, o) {
    S.tbl[id] = { title: o.title, cols: o.cols, rows: o.rows, q: '', n: o.limit || 25, limit: o.limit || 25 };
    return `<section class="panel tablecard" data-tid="${id}"><div class="ph"><div><h2>${E(o.title)}</h2>${o.sub ? `<small>${E(o.sub)}</small>` : ''}</div><div class="tools">${o.search === false ? '' : `<input type="search" data-search="${id}" placeholder="Cari…" aria-label="Cari">`}<button class="btn sm" data-act="xlsx" data-t="${id}">${ic('dl', 'sm')} Excel</button><button class="btn sm" data-act="pdf" data-t="${id}">${ic('dl', 'sm')} PDF</button></div></div><div class="twrap"><table><thead><tr>${o.cols.map((c) => `<th class="${c.cls || ''}">${E(c.h)}</th>`).join('')}</tr></thead><tbody>${tbody(id)}</tbody></table></div><div data-more="${id}">${moreBtn(id)}</div></section>`;
  }
  function visibleRows(id) { const t = S.tbl[id], q = t.q.trim().toLowerCase(); return q ? t.rows.filter((r) => t.cols.some((c) => String(c.v ? c.v(r) : '').toLowerCase().indexOf(q) > -1)) : t.rows; }
  function tbody(id) {
    const t = S.tbl[id], rows = visibleRows(id).slice(0, t.n);
    if (!rows.length) return `<tr><td colspan="${t.cols.length}"><div class="empty" style="min-height:90px">${t.q ? 'Tidak ada hasil' : 'Belum ada data'}</div></td></tr>`;
    return rows.map((r) => `<tr>${t.cols.map((c) => `<td class="${c.cls || ''} ${c.wrap ? 'wrap' : ''}">${c.html ? c.html(r) : E(c.f ? c.f(r) : c.v(r))}</td>`).join('')}</tr>`).join('');
  }
  function moreBtn(id) { const t = S.tbl[id], tot = visibleRows(id).length; return tot > t.n ? `<button class="more" data-act="more" data-t="${id}">Tampilkan lebih banyak (${tot - t.n} lagi)</button>` : ''; }
  function refreshTable(id) { const s = $(`[data-tid="${id}"]`); if (!s) return; $('tbody', s).innerHTML = tbody(id); $(`[data-more="${id}"]`, s).innerHTML = moreBtn(id); }
  const cNum = (h, k) => ({ h, cls: 'r num', num: true, v: (r) => Number(r[k] || 0), f: (r) => rp(r[k]) });
  const cDate = { h: 'Tanggal', v: (r) => r.Tanggal, f: (r) => tgl(r.Tanggal) };
  const cCab = { h: 'Cabor', v: (r) => r.Cabor, html: (r) => `<span class="dot" style="background:${caborColor(r.Cabor)}"></span>${E(r.Cabor)}` };
  const caborColor = (c) => { const i = (S.d.cabor || []).indexOf(c); return i < 0 ? '#8C909F' : COL[i % COL.length]; };

  // ---------- Dashboard ----------
  function viewDash() {
    const c = calc(), d = S.d, per = perLabel();
    const kp = `<div class="grid kpis">${kpi('g', 'Total Pemasukan', rp(c.tPm), `${ic('up', 'sm')} ${E(per)}`, 'up')}${kpi('b', 'Total Pengeluaran', rp(c.tPg), `${ic('pie', 'sm')} ${c.tPm ? ((c.tPg / c.tPm) * 100).toFixed(1) + '% dari pemasukan' : 'Dari permintaan dana disetujui'}`, 'pay')}${kpi('r', 'Saldo Kas', rp(c.saldo), `${ic('bank', 'sm')} Pemasukan − pengeluaran`, 'bank')}${kpi('y', 'Permintaan Menunggu', c.mn + ' Berkas', `${ic('clock', 'sm')} ${rp(c.mt)} perlu persetujuan`, 'clock')}</div>`;
    const lbl = c.months.map((m) => BLN[m - 1]);
    const trend = c.trendPm.some((v) => v) || c.trendPg.some((v) => v) ? Charts.reg('trend', 'line', { labels: lbl, series: [{ name: 'Pemasukan', color: COL[0], values: c.trendPm }, { name: 'Pengeluaran', color: COL[1], values: c.trendPg }] }) + legend([{ label: 'Pemasukan (' + rp(c.tPm) + ')', color: COL[0] }, { label: 'Pengeluaran (' + rp(c.tPg) + ')', color: COL[1] }]) : empty();
    const top6 = c.perCabor.slice(0, 6).map((x, i) => ({ label: x.label, short: sh(x.label), value: x.value, color: COL[i % COL.length] })), totPg = c.tPg || 1;
    const bar = top6.length ? Charts.reg('bar', 'bars', { items: top6 }) + legend(top6.map((x) => ({ label: `${sh(x.label)} (${((x.value / totPg) * 100).toFixed(1)}%)`, color: x.color }))) : empty();
    const t5 = c.perCabor.slice(0, 5), lain = c.perCabor.slice(5).reduce((a, x) => a + x.value, 0), dn = t5.map((x, i) => ({ label: x.label, value: x.value, color: COL[i] })); if (lain > 0) dn.push({ label: 'Lainnya', value: lain, color: '#6B7280' });
    const donut = dn.length ? `<div class="donutwrap">${Charts.reg('donut', 'donut', { items: dn, center: Charts.short(c.tPg), sub: 'Pengeluaran' })}</div>` + legend(dn.map((x) => ({ label: `${sh(x.label)} · ${((x.value / totPg) * 100).toFixed(0)}%`, color: x.color }))) : empty();
    const tp = c.planBy.slice(0, 5), mx = tp[0] ? tp[0].value : 1, totPlan = c.plan || 1;
    const hb = tp.length ? tp.map((x, i) => `<div class="hb"><div class="row"><b>${i + 1}. ${E(x.label)}</b><span class="num">${rp(x.value)}</span></div><div class="bar"><i style="width:${Math.max(3, (x.value / mx) * 100)}%;background:${COL[(i + 2) % COL.length]}"></i></div></div>`).join('') + `<div class="legend" style="justify-content:space-between;border-top:1px solid var(--line);padding-top:10px"><span>${tp.length} cabor teratas</span><span class="num">${rp(tp.reduce((a, x) => a + x.value, 0))} (${((tp.reduce((a, x) => a + x.value, 0) / totPlan) * 100).toFixed(1)}%)</span></div>` : empty('Belum ada rencana anggaran');
    const real = c.real == null ? empty('Belum ada rencana anggaran') : `<div class="big num">${c.real.toFixed(1)}%</div><div class="hint" style="margin:4px 0 8px">Pengeluaran ${rp(c.tPg)} dari rencana ${rp(c.plan)}</div>${Charts.reg('spark', 'spark', { labels: lbl, values: c.cum, color: '#F97316', fmt: (v) => v + '%' })}<div class="legend" style="justify-content:space-between;border-top:1px solid var(--line);padding-top:10px"><span>Sisa rencana ${S.f.tahun}</span><span class="num">${rp(Math.max(c.plan - c.tPg, 0))}</span></div>`;
    let recent = '';
    if (d.permintaan) {
      const rows = d.permintaan.slice().reverse().filter((r) => cabOk(r.Cabor)).slice(0, 5);
      recent = `<section class="panel tablecard c12" style="grid-column:span 12"><div class="ph"><div><h2>Pengajuan Dana Terkini</h2></div><a href="#/permintaan" class="btn ghost sm">Lihat semua →</a></div><div class="twrap"><table><thead><tr><th>ID / Tanggal</th><th>Cabor</th><th>Keperluan</th><th class="r">Nominal</th><th>Status</th></tr></thead><tbody>${rows.length ? rows.map((r) => `<tr><td><b style="color:#7fb0ff">${E(r.ID)}</b><br><span class="hint">${tgl(r.Tanggal)}</span></td><td><span class="dot" style="background:${caborColor(r.Cabor)}"></span>${E(r.Cabor)}</td><td class="wrap">${E(cut(r.Uraian, 70))}</td><td class="r num">${rp(r.Jumlah)}</td><td>${badge(r.Status)}</td></tr>`).join('') : `<tr><td colspan="5">${empty()}</td></tr>`}</tbody></table></div></section>`;
    }
    return head('Dashboard Pengurus BAPORS', `Ringkasan anggaran, pemasukan, pengeluaran & kegiatan · ${per}`, filtersHtml(`<button class="btn pri" data-act="report">${ic('dl', 'sm')} Unduh Laporan</button>`)) + kp +
      `<div class="grid r2" style="margin-top:16px">${panel('c8', 'Tren Pemasukan vs Pengeluaran', 'Per bulan (Rupiah)', trend, dlBtn('Tren Pemasukan vs Pengeluaran'))}${panel('c4', 'Pengeluaran per Cabor', 'Enam cabor teratas', bar, dlBtn('Pengeluaran per Cabor'))}
      ${panel('c4', 'Komposisi Pengeluaran', 'Lima cabor terbesar + lainnya', donut, dlBtn('Komposisi Pengeluaran'))}${panel('c4', 'Top Cabor', 'Rencana anggaran terbesar ' + S.f.tahun, hb)}${panel('c4', 'Realisasi Rencana', 'Pengeluaran ÷ rencana anggaran', real, c.real == null ? '' : `<span class="pill y">${c.real >= 100 ? 'Melampaui' : 'Berjalan'}</span>`)}${recent}</div>`;
  }

  // ---------- Informasi kepengurusan ----------
  function viewInfo() {
    const d = S.d, sk = d.sk || {}, st = d.struktur || [];
    const skBox = `<section class="panel skcard"><div><h2 style="margin:0;font-size:16px">Surat Keputusan Kepala Kantor</h2><div class="hint">Nomor <b class="num">${E(sk.Nomor || '-')}</b> · ${tgl(sk.Tanggal)} · ${st.length} jabatan</div></div>${sk.TautanPDF ? `<a class="btn pri" href="${E(sk.TautanPDF)}" target="_blank" rel="noopener">${ic('file', 'sm')} Buka PDF SK</a>` : `<span class="pill">Tautan PDF SK belum diatur${S.me.izin.admin ? ' — atur di Admin Kelola User' : ''}</span>`}</section>`;
    return head('Informasi Kepengurusan', 'Susunan pengurus BAPORS sesuai Lampiran I SK', '') + skBox + `<div style="margin-bottom:14px"><input type="search" data-search="info" placeholder="Cari nama, jabatan, atau cabor…" style="max-width:360px"></div><div id="infoBody">${infoBody('')}</div>`;
  }
  function infoBody(q) {
    q = q.trim().toLowerCase(); const st = (S.d.struktur || []).filter((r) => !q || (r.Nama + ' ' + r.Jabatan + ' ' + r.Cabor).toLowerCase().indexOf(q) > -1);
    const grp = (title, rows) => rows.length ? panel('', title, rows.length + ' orang', rows.map((r) => `<div class="person"><div>${E(r.Nama)}</div><span>${E(r.Jabatan)}</span></div>`).join('')) : '';
    const top = ['Pembina', 'Ketua', 'Sekretariat', 'Bendahara'].map((k) => grp(k, st.filter((r) => r.Kelompok === k))).join('');
    const cab = S.d.cabor.map((c, i) => grp(`${i + 1}. ${c}`, st.filter((r) => r.Cabor === c))).join('');
    return st.length ? `<div class="caborgrid" style="margin-bottom:16px">${top}</div><div class="caborgrid">${cab}</div>` : empty('Tidak ada hasil');
  }

  // ---------- Form ----------
  function fld(o) {
    const w = o.w || '', id = 'f_' + o.name;
    let inp;
    if (o.type === 'select') inp = `<select id="${id}" name="${o.name}" ${o.req ? 'required' : ''}>${o.opts.map((x) => `<option ${x === o.value ? 'selected' : ''}>${E(x)}</option>`).join('')}</select>`;
    else if (o.type === 'textarea') inp = `<textarea id="${id}" name="${o.name}" maxlength="${o.max || 300}"></textarea>`;
    else if (o.type === 'file') inp = `<input id="${id}" name="${o.name}" type="file" accept="image/jpeg,image/png,image/webp,application/pdf" style="height:auto;padding:7px 10px">`;
    else inp = `<input id="${id}" name="${o.name}" type="${o.type === 'money' ? 'text' : o.type || 'text'}" ${o.type === 'money' ? 'inputmode="numeric" class="money" autocomplete="off"' : ''} ${o.value != null ? `value="${E(o.value)}"` : ''} ${o.ph ? `placeholder="${E(o.ph)}"` : ''} ${o.req ? 'required' : ''} ${o.max ? `maxlength="${o.max}"` : ''}>`;
    return `<div class="f ${w}"><label for="${id}">${E(o.label)}${o.req ? '<em>*</em>' : ''}</label>${inp}<div class="msg"></div></div>`;
  }
  function formCard(id, title, fields, extra) { return `<details class="panel formcard" ${S.openForm === id ? 'open' : ''}><summary>${ic('plus')} ${E(title)}</summary><form data-form="${id}" novalidate class="formgrid">${fields.map(fld).join('')}<div class="actions"><span class="hint" data-fmsg></span>${extra || ''}<button class="btn pri" type="submit">Simpan</button></div></form></details>`; }
  const myCabor = () => { const c = String(S.me.cabor || '').split(' | ')[0]; return S.d.cabor.indexOf(c) > -1 ? c : S.d.cabor[0]; };
  const caborOpts = (umum) => (umum ? S.d.cabor.concat([S.d.caborUmum]) : S.d.cabor);
  function setErr(form, name, msg) { const el = form.elements[name]; if (!el) return; el.classList.toggle('err', !!msg); const m = el.closest('.f').querySelector('.msg'); if (m) m.textContent = msg || ''; }
  const moneyVal = (s) => Number(String(s || '').replace(/\D/g, '')) || 0;
  function vForm(form, rules) { let ok = true; Object.keys(rules).forEach((k) => { const m = rules[k](form.elements[k].value); setErr(form, k, m); if (m) ok = false; }); return ok; }
  const R = { req: (n) => (v) => (String(v).trim() ? '' : n + ' wajib diisi.'), tgl: (v) => (/^\d{4}-\d{2}-\d{2}$/.test(v) ? '' : 'Tanggal wajib diisi.'), jml: (v) => (moneyVal(v) > 0 ? '' : 'Isi angka lebih dari 0.') };

  const FORMS = {
    pemasukan: { act: 'pemasukan.add', rules: { tanggal: R.tgl, uraian: R.req('Uraian'), jumlah: R.jml },
      data: (f) => ({ tanggal: f.tanggal.value, uraian: f.uraian.value, cabor: f.cabor.value, jumlah: moneyVal(f.jumlah.value), sumber: f.sumber.value }),
      ok: (r) => { (S.d.pemasukan = S.d.pemasukan || []).push(r.row); }, msg: 'Pemasukan dicatat.' },
    rencana: { act: 'rencana.add', rules: { tahun: (v) => (/^20\d{2}$/.test(v) ? '' : 'Tahun tidak valid.'), uraian: R.req('Uraian'), jumlah: R.jml },
      data: (f) => ({ tahun: f.tahun.value, cabor: f.cabor.value, uraian: f.uraian.value, jumlah: moneyVal(f.jumlah.value), status: f.status.value }),
      ok: (r) => { (S.d.rencana = S.d.rencana || []).push(r.row); }, msg: 'Rencana anggaran dicatat.' },
    permintaan: { act: 'permintaan.add', rules: { tanggal: R.tgl, uraian: R.req('Uraian'), jumlah: R.jml },
      data: (f) => ({ tanggal: f.tanggal.value, cabor: f.cabor.value, uraian: f.uraian.value, jumlah: moneyVal(f.jumlah.value) }),
      ok: (r) => { (S.d.permintaan = S.d.permintaan || []).push(r.row); S.d.pending.n++; S.d.pending.total += r.row.Jumlah; }, msg: 'Permintaan dana diajukan ke bendahara.' },
    kegiatan: { act: 'kegiatan.add', rules: { tanggal: R.tgl, nama: R.req('Nama kegiatan'), tautan: (v) => (!v || /^https:\/\//.test(v) ? '' : 'Tautan harus diawali https://') },
      data: async (f) => {
        const o = { tanggal: f.tanggal.value, cabor: f.cabor.value, nama: f.nama.value, lokasi: f.lokasi.value, peserta: f.peserta.value, biaya: moneyVal(f.biaya.value), tautan: f.tautan.value.trim() };
        const file = f.bukti.files[0]; if (file) o.bukti = await prepFile(file); return o;
      }, ok: (r) => { (S.d.kegiatan = S.d.kegiatan || []).push(r.row); }, msg: 'Kegiatan dicatat.' }
  };
  function prepFile(file) {
    return new Promise((res, rej) => {
      const done = (b64, mime, name) => (b64.length > 6900000 ? rej(new Error('Berkas terlalu besar (maks ±5 MB).')) : res({ nama: name, mime, b64 }));
      if (file.type === 'application/pdf') { const fr = new FileReader(); fr.onload = () => done(String(fr.result).split(',')[1], file.type, file.name); fr.onerror = () => rej(new Error('Gagal membaca berkas.')); return fr.readAsDataURL(file); }
      if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return rej(new Error('Bukti harus JPG, PNG, WEBP, atau PDF.'));
      const img = new Image(), u = URL.createObjectURL(file);
      img.onload = () => { const k = Math.min(1, 1600 / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(u); done(c.toDataURL('image/jpeg', 0.82).split(',')[1], 'image/jpeg', file.name.replace(/\.\w+$/, '') + '.jpg'); };
      img.onerror = () => rej(new Error('Gambar tidak dapat dibaca.')); img.src = u;
    });
  }
  async function submitForm(form) {
    const id = form.dataset.form, def = FORMS[id]; if (!def) return;
    if (!vForm(form, def.rules)) { toast('Periksa isian yang bertanda merah.', 'err'); return; }
    const btn = $('button[type=submit]', form), old = btn.innerHTML; btn.disabled = true; btn.innerHTML = '<span class="spin"></span> Menyimpan…';
    try {
      const data = await def.data(form.elements); const j = await busy(api(def.act, data));
      def.ok(j.data); S.rev++; S.dirtyLocal = true; form.dataset.dirty = '0'; S.openForm = null; toast(def.msg, 'ok'); route(true); drawNav();
      refresh(true).catch(() => {});
    } catch (e) { toast(e.message, 'err'); btn.disabled = false; btn.innerHTML = old; }
  }

  // ---------- RAB ----------
  function viewRab() {
    const c = calc(), d = S.d;
    const form = canIn('pemasukan') ? formCard('pemasukan', 'Catat Pemasukan', [{ name: 'tanggal', label: 'Tanggal', type: 'date', req: 1, value: TODAY }, { name: 'cabor', label: 'Cabor', type: 'select', opts: caborOpts(true), value: d.caborUmum }, { name: 'uraian', label: 'Uraian', req: 1, w: 'w2', max: 200 }, { name: 'jumlah', label: 'Jumlah (Rp)', type: 'money', req: 1, ph: '0' }, { name: 'sumber', label: 'Sumber', type: 'select', opts: d.sumber }]) : '';
    const sortD = (a) => a.slice().sort((x, y) => String(y.Tanggal).localeCompare(String(x.Tanggal)) || String(y.ID).localeCompare(String(x.ID)));
    return head('Rancangan Anggaran Biaya (RAB)', 'Rincian pemasukan dan pengeluaran · ' + perLabel(), filtersHtml()) +
      `<div class="grid kpis" style="grid-template-columns:repeat(3,1fr);margin-bottom:16px">${kpi('g', 'Total Pemasukan', rp(c.tPm), c.pm.length + ' transaksi', 'up')}${kpi('b', 'Total Pengeluaran', rp(c.tPg), c.pg.length + ' transaksi', 'pay')}${kpi('r', 'Saldo', rp(c.saldo), 'Pemasukan − pengeluaran', 'bank')}</div>` + form +
      `<div class="grid" style="gap:16px">${table('pmk', { title: 'Rincian Pemasukan', sub: 'Diinput oleh pengurus', rows: sortD(c.pm), cols: [cDate, { h: 'Uraian', v: (r) => r.Uraian, wrap: 1 }, cCab, { h: 'Sumber', v: (r) => r.Sumber, html: (r) => `<span class="badge n">${E(r.Sumber)}</span>` }, cNum('Jumlah', 'Jumlah')] })}
      ${table('png', { title: 'Rincian Pengeluaran', sub: 'Otomatis dari permintaan dana yang disetujui', rows: sortD(c.pg), cols: [cDate, { h: 'Uraian', v: (r) => r.Uraian, wrap: 1 }, cCab, { h: 'ID Permintaan', v: (r) => r.IDPermintaan, f: (r) => r.IDPermintaan || '-' }, cNum('Jumlah', 'Jumlah')] })}</div>`;
  }

  // ---------- Rencana ----------
  function viewRencana() {
    const c = calc(), d = S.d, tot = c.plan, rel = c.tPg;
    const form = canIn('rencana') ? formCard('rencana', 'Tambah Rencana Anggaran Cabor', [{ name: 'tahun', label: 'Tahun', type: 'number', req: 1, value: S.f.tahun }, { name: 'cabor', label: 'Cabor', type: 'select', opts: caborOpts(false), value: myCabor() }, { name: 'uraian', label: 'Uraian', req: 1, w: 'w2', max: 200 }, { name: 'jumlah', label: 'Jumlah (Rp)', type: 'money', req: 1, ph: '0' }, { name: 'status', label: 'Status', type: 'select', opts: d.statusRencana }]) : '';
    const tp = c.planBy.slice(0, 8), mx = tp[0] ? tp[0].value : 1;
    const chart = tp.length ? tp.map((x, i) => `<div class="hb"><div class="row"><b>${E(x.label)}</b><span class="num">${rp(x.value)}</span></div><div class="bar"><i style="width:${Math.max(3, (x.value / mx) * 100)}%;background:${COL[i % COL.length]}"></i></div></div>`).join('') : empty('Belum ada rencana anggaran');
    const rows = c.rc.slice().sort((a, b) => b.Jumlah - a.Jumlah);
    return head('Rencana Biaya Cabor', 'Rencana anggaran tiap cabang olahraga · Tahun ' + S.f.tahun, `<div class="filters">${filtersHtml().replace('<div class="filters">', '').replace(/<select data-filter="per"[\s\S]*?<\/select>/, '').replace(/<\/div>$/, '')}</div>`) +
      `<div class="grid kpis" style="grid-template-columns:repeat(3,1fr);margin-bottom:16px">${kpi('b', 'Total Rencana', rp(tot), rows.length + ' butir rencana', 'rencana')}${kpi('g', 'Realisasi (Pengeluaran)', rp(rel), 'Periode terpilih', 'pay')}${kpi('y', 'Serapan', c.real == null ? '-' : c.real.toFixed(1) + '%', 'Realisasi ÷ rencana', 'pie')}</div>` + form +
      `<div class="grid r2">${panel('c4', 'Rencana per Cabor', 'Diurutkan dari terbesar', chart)}<div class="c8" style="min-width:0">${table('rnc', { title: 'Daftar Rencana', rows, cols: [{ h: 'Tahun', v: (r) => r.Tahun }, cCab, { h: 'Uraian', v: (r) => r.Uraian, wrap: 1 }, { h: 'Status', v: (r) => r.Status, html: (r) => `<span class="badge ${r.Status === 'Selesai' ? 'ok' : r.Status === 'Berjalan' ? 'wait' : 'n'}">${E(r.Status)}</span>` }, cNum('Jumlah', 'Jumlah')] })}</div></div>`;
  }

  // ---------- Permintaan dana ----------
  const isMine = (r) => (S.me.nip && String(r.PemohonNIP) === S.me.nip) || (r.PemohonEmail && String(r.PemohonEmail).toLowerCase() === S.me.email);
  function viewPermintaan() {
    const d = S.d, all = (d.permintaan || []).slice().reverse();
    const form = canIn('permintaan') ? formCard('permintaan', 'Ajukan Permintaan Dana', [{ name: 'tanggal', label: 'Tanggal', type: 'date', req: 1, value: TODAY }, { name: 'cabor', label: 'Cabor', type: 'select', opts: caborOpts(true), value: myCabor() }, { name: 'uraian', label: 'Uraian keperluan', req: 1, w: 'w2', max: 300 }, { name: 'jumlah', label: 'Jumlah (Rp)', type: 'money', req: 1, ph: '0' }]) : '';
    let rows = all.filter((r) => (S.pf === 'semua' || r.Status === S.pf) && (!S.mine || isMine(r)));
    const chips = ['semua', 'Menunggu', 'Disetujui', 'Ditolak'].map((k) => `<button class="chipbtn ${S.pf === k ? 'on' : ''}" data-act="pf" data-k="${k}">${k === 'semua' ? 'Semua' : k} (${k === 'semua' ? all.length : all.filter((r) => r.Status === k).length})</button>`).join('') + (canIn('permintaan') ? `<button class="chipbtn ${S.mine ? 'on' : ''}" data-act="mine">Milik saya</button>` : '');
    return head('Permintaan Dana', 'Pengajuan dana kegiatan dan status persetujuan bendahara', '') + form + `<div class="chips" style="margin-bottom:14px">${chips}</div>` +
      table('dna', { title: 'Daftar Permintaan', rows, cols: [{ h: 'ID / Tanggal', v: (r) => r.ID + ' ' + r.Tanggal, html: (r) => `<b style="color:#7fb0ff">${E(r.ID)}</b><br><span class="hint">${tgl(r.Tanggal)}</span>` }, { h: 'Pemohon', v: (r) => r.Pemohon }, cCab, { h: 'Keperluan', v: (r) => r.Uraian, wrap: 1 }, cNum('Nominal', 'Jumlah'), { h: 'Status', v: (r) => r.Status, html: (r) => badge(r.Status) }, { h: 'Keputusan', v: (r) => r.Bendahara + ' ' + r.Catatan, wrap: 1, html: (r) => r.Bendahara ? `${E(r.Bendahara)}<br><span class="hint">${E(r.Catatan || '')}</span>` : '<span class="hint">—</span>' }] });
  }
  function viewPersetujuan() {
    const all = (S.d.permintaan || []), wait = all.filter((r) => r.Status === 'Menunggu').reverse();
    const cards = wait.length ? `<div class="reqs">${wait.map((r) => { const mine = isMine(r); return `<section class="panel req"><div style="display:flex;justify-content:space-between;gap:8px;align-items:center"><b style="color:#7fb0ff">${E(r.ID)}</b>${badge('Menunggu')}</div><div class="amt num">${rp(r.Jumlah)}</div><div>${E(r.Uraian)}</div><div class="meta"><span><span class="dot" style="background:${caborColor(r.Cabor)}"></span>${E(r.Cabor)}</span><span>${E(r.Pemohon)}</span><span>${tgl(r.Tanggal)}</span></div>${mine ? '<div class="warnbox">Anda pemohon permintaan ini — tidak dapat memutuskannya sendiri. Bendahara lain yang memutuskan.</div>' : `<div class="btns"><button class="btn ok" style="flex:1" data-act="putus" data-id="${E(r.ID)}" data-k="Disetujui">Setujui</button><button class="btn bad" style="flex:1" data-act="putus" data-id="${E(r.ID)}" data-k="Ditolak">Tolak</button></div>`}</section>`; }).join('')}</div>` : `<section class="panel">${empty('Tidak ada permintaan yang menunggu 🎉')}</section>`;
    const done = all.filter((r) => r.Status !== 'Menunggu').reverse();
    return head('Persetujuan Dana', 'Setujui atau tolak permintaan dana. Persetujuan otomatis masuk ke pengeluaran RAB.', `<span class="pill y">${wait.length} menunggu · ${rp(wait.reduce((a, r) => a + r.Jumlah, 0))}</span>`) + cards +
      `<div style="margin-top:16px">${table('riw', { title: 'Riwayat Keputusan', rows: done, limit: 10, cols: [{ h: 'ID / Tanggal', v: (r) => r.ID, html: (r) => `<b style="color:#7fb0ff">${E(r.ID)}</b><br><span class="hint">${tgl(r.TanggalKeputusan || r.Tanggal)}</span>` }, { h: 'Pemohon', v: (r) => r.Pemohon }, cCab, { h: 'Keperluan', v: (r) => r.Uraian, wrap: 1 }, cNum('Nominal', 'Jumlah'), { h: 'Status', v: (r) => r.Status, html: (r) => badge(r.Status) }, { h: 'Oleh', v: (r) => r.Bendahara }] })}</div>`;
  }
  function putusModal(id, k) {
    const r = (S.d.permintaan || []).find((x) => x.ID === id); if (!r) return;
    const ok = k === 'Disetujui';
    modal(`<h3>${ok ? 'Setujui' : 'Tolak'} permintaan dana</h3><div class="hint">${E(r.ID)} · ${E(r.Cabor)} · ${E(r.Pemohon)}</div><div class="amt num" style="font-size:22px;font-weight:700;margin:10px 0 2px">${rp(r.Jumlah)}</div><div>${E(r.Uraian)}</div>
      <form id="fPutus" data-id="${E(id)}" data-k="${k}" novalidate><div class="f"><label>${ok ? 'Catatan (opsional)' : 'Alasan penolakan'}${ok ? '' : '<em>*</em>'}</label><textarea name="catatan" maxlength="300" placeholder="${ok ? 'mis. cair via transfer' : 'Wajib diisi'}"></textarea><div class="msg"></div></div>
      <div class="actions"><button type="button" class="btn ghost" data-act="close">Batal</button><button class="btn ${ok ? 'ok' : 'bad'}" type="submit">${ok ? 'Setujui' : 'Tolak'}</button></div></form>`);
  }
  async function doPutus(form) {
    const id = form.dataset.id, k = form.dataset.k, cat = form.elements.catatan.value.trim();
    if (k === 'Ditolak' && !cat) { setErr(form, 'catatan', 'Catatan penolakan wajib diisi.'); return; }
    const btn = $('button[type=submit]', form); btn.disabled = true; btn.innerHTML = '<span class="spin"></span>';
    try {
      const j = await busy(api('permintaan.putuskan', { id, keputusan: k, catatan: cat }));
      const r = S.d.permintaan.find((x) => x.ID === id); Object.assign(r, { Status: k, Bendahara: S.me.nama, Catatan: cat, TanggalKeputusan: TODAY }); S.d.pending.n = Math.max(0, S.d.pending.n - 1); S.d.pending.total = Math.max(0, S.d.pending.total - r.Jumlah);
      if (j.data.pengeluaran) (S.d.pengeluaran = S.d.pengeluaran || []).push(j.data.pengeluaran);
      S.rev++; S.dirtyLocal = true; $('#modalRoot').innerHTML = ''; toast(k === 'Disetujui' ? 'Disetujui. Baris pengeluaran ditambahkan ke RAB.' : 'Permintaan ditolak.', 'ok'); route(true); refresh(true).catch(() => {});
    } catch (e) { toast(e.message, 'err'); btn.disabled = false; btn.textContent = k; if (e.code === 'SUDAH' || e.code === 'SELF') refresh(true).catch(() => {}); }
  }

  // ---------- Kegiatan ----------
  function viewKegiatan() {
    const c = calc(), d = S.d;
    const form = canIn('kegiatan') ? formCard('kegiatan', 'Catat Kegiatan', [{ name: 'tanggal', label: 'Tanggal', type: 'date', req: 1, value: TODAY }, { name: 'cabor', label: 'Cabor', type: 'select', opts: caborOpts(true), value: myCabor() }, { name: 'nama', label: 'Nama kegiatan', req: 1, w: 'w2', max: 200 }, { name: 'lokasi', label: 'Lokasi', max: 150 }, { name: 'peserta', label: 'Jumlah peserta', type: 'number', value: '' }, { name: 'biaya', label: 'Realisasi biaya (Rp)', type: 'money', ph: '0' }, { name: 'bukti', label: 'Unggah bukti / kuitansi (JPG, PNG, PDF)', type: 'file', w: 'w2' }, { name: 'tautan', label: 'atau tautan bukti (https://…)', w: 'w2', max: 400 }]) : '';
    const rows = c.kg.slice().sort((a, b) => String(b.Tanggal).localeCompare(String(a.Tanggal)));
    return head('Kegiatan BAPORS', 'Pencatatan kegiatan dan realisasi biaya · ' + perLabel(), filtersHtml()) +
      `<div class="grid kpis" style="grid-template-columns:repeat(3,1fr);margin-bottom:16px">${kpi('g', 'Jumlah Kegiatan', rows.length, 'Periode terpilih', 'kegiatan')}${kpi('b', 'Total Peserta', rows.reduce((a, r) => a + Number(r.Peserta || 0), 0), 'Akumulasi peserta', 'info')}${kpi('r', 'Realisasi Biaya', rp(rows.reduce((a, r) => a + Number(r.RealisasiBiaya || 0), 0)), 'Total kegiatan', 'pay')}</div>` + form +
      table('kgt', { title: 'Daftar Kegiatan', rows, cols: [cDate, { h: 'Kegiatan', v: (r) => r.NamaKegiatan, wrap: 1 }, cCab, { h: 'Lokasi', v: (r) => r.Lokasi }, { h: 'Peserta', cls: 'r num', num: 1, v: (r) => Number(r.Peserta || 0) }, cNum('Realisasi', 'RealisasiBiaya'), { h: 'Bukti', v: (r) => r.TautanBukti, f: (r) => r.TautanBukti || '-', html: (r) => (/^https:\/\//.test(r.TautanBukti || '') ? `<a href="${E(r.TautanBukti)}" target="_blank" rel="noopener">${ic('link', 'sm')} Buka</a>` : '<span class="hint">—</span>') }] });
  }

  // ---------- Admin ----------
  async function loadAdmin(force) {
    if (S.admin && !force) return;
    try { const j = await api('admin.data'); S.admin = j.data; if (curRoute() === 'admin' && !isEditing()) { $('#view').innerHTML = viewAdmin(); } } catch (e) { toast(e.message, 'err'); }
  }
  function viewAdmin() {
    const a = S.admin; if (!a) return head('Admin Kelola User', 'Memuat…') + skeleton();
    const pend = a.requests.filter((r) => r.Status === 'Menunggu');
    const tabs = [['request', `Request User (${pend.length})`], ['user', `Pengguna (${a.users.length})`], ['sk', 'Tautan SK'], ['notif', 'Notifikasi Email']].map((t) => `<button class="${S.adminTab === t[0] ? 'on' : ''}" data-act="atab" data-k="${t[0]}">${t[1]}</button>`).join('');
    let body = '';
    if (S.adminTab === 'request') body = (pend.length ? `<div class="reqs">${pend.map((r) => `<section class="panel req"><div style="display:flex;justify-content:space-between"><b style="color:#7fb0ff">${E(r.ID)}</b>${badge('Menunggu')}</div><div><b>${E(r.Nama)}</b><br><span class="hint">${E(r.Jabatan)}${r.Cabor ? ' · ' + E(r.Cabor) : ''}</span></div><div class="meta"><span class="num">NIP ${E(r.NIP)}</span><span>${E(r.Email)}</span><span>${tgl(r.Tanggal)}</span></div><div class="hint">${(S.d.struktur || []).some((x) => x.Nama.toLowerCase() === String(r.Nama).toLowerCase()) ? 'Nama tercantum di SK.' : 'Nama TIDAK ditemukan di SK — periksa dulu.'} Peran awal: User Lainnya (ubah di tab Pengguna).</div><div class="btns"><button class="btn ok" style="flex:1" data-act="rq" data-id="${E(r.ID)}" data-k="Disetujui">Setujui</button><button class="btn bad" style="flex:1" data-act="rq" data-id="${E(r.ID)}" data-k="Ditolak">Tolak</button></div></section>`).join('')}</div>` : `<section class="panel">${empty('Tidak ada pengajuan yang menunggu')}</section>`) +
      `<div style="margin-top:16px">${table('rqh', { title: 'Riwayat Pengajuan', rows: a.requests.filter((r) => r.Status !== 'Menunggu'), limit: 10, cols: [{ h: 'ID', v: (r) => r.ID }, { h: 'Nama', v: (r) => r.Nama }, { h: 'Email', v: (r) => r.Email }, { h: 'Status', v: (r) => r.Status, html: (r) => badge(r.Status) }, { h: 'Catatan', v: (r) => r.CatatanAdmin, wrap: 1 }] })}</div>`;
    else if (S.adminTab === 'user') body = table('usr', { title: 'Pengguna & Hak Akses', sub: 'Isi email Google tiap pengurus agar dapat masuk', rows: a.users, limit: 30, cols: [{ h: 'Nama', v: (r) => r.nama, html: (r) => `<b>${E(r.nama)}</b><br><span class="hint">${E(cut(r.jabatan, 50))}</span>`, wrap: 1 }, { h: 'Cabor', v: (r) => r.cabor }, { h: 'Peran', v: (r) => r.peran }, { h: 'Email', v: (r) => r.email, html: (r) => (r.email ? E(r.email) : '<span class="badge no">belum diisi</span>') }, { h: 'Status', v: (r) => r.aktif, html: (r) => (r.aktif === 'YA' ? badge('Disetujui').replace('Disetujui', 'Aktif') : '<span class="badge n">Nonaktif</span>') }, { h: '', v: () => '', html: (r) => `<button class="btn sm" data-act="uedit" data-nip="${E(r.nip)}">Ubah</button>` }] });
    else if (S.adminTab === 'sk') { const sk = a.sk || {}; body = `<section class="panel"><form id="fSk" novalidate class="formgrid" style="margin-top:0"><div class="f w2"><label>Nomor SK</label><input name="nomor" value="${E(sk.Nomor || 'KEP-999/KBC.0801/2026')}"></div><div class="f"><label>Tanggal</label><input type="date" name="tanggal" value="${E(sk.Tanggal || '2026-11-11')}"></div><div class="f w4"><label>Tautan PDF SK di Google Drive (https://…)</label><input name="url" value="${E(sk.TautanPDF || '')}" placeholder="Unggah PDF SK ke Drive → Bagikan → salin tautan"></div><div class="actions"><button class="btn pri" type="submit">Simpan tautan SK</button></div></form></section>`; }
    else body = `<section class="panel"><div class="hint" style="margin-bottom:10px">Sisa kuota email harian: <b>${a.kuotaEmail == null ? '-' : a.kuotaEmail}</b> · Email dikirim oleh pemicu tiap 1 menit, satu kali per kejadian (tanpa kirim ulang otomatis).</div></section><div style="margin-top:16px">${table('ntf', { title: '15 Notifikasi Terakhir', search: false, rows: a.notif, cols: [{ h: 'Waktu', v: (r) => String(r.waktu).replace('T', ' ') }, { h: 'Kejadian', v: (r) => r.event }, { h: 'Tujuan', v: (r) => r.tujuan }, { h: 'Status', v: (r) => r.status, html: (r) => `<span class="badge ${r.status === 'Terkirim' ? 'ok' : r.status === 'Gagal' ? 'no' : 'wait'}">${E(r.status)}</span>` }, { h: 'Respon', v: (r) => r.respon, wrap: 1 }] })}</div>`;
    return head('Admin Kelola User', 'Persetujuan akun baru, hak akses, tautan SK, dan notifikasi', '') + `<div class="tabs">${tabs}</div>` + body;
  }
  function userModal(nip) {
    const u = S.admin.users.find((x) => x.nip === nip); if (!u) return; const peran = String(u.peran).split(',').map((s) => s.trim());
    modal(`<h3>${E(u.nama)}</h3><div class="hint">${E(u.jabatan)}</div><form id="fUser" data-nip="${E(nip)}" novalidate><div class="f"><label>Email Google</label><input name="email" type="email" value="${E(u.email)}" placeholder="nama@gmail.com"><div class="msg"></div></div><div class="f"><label>Peran</label><div class="checks">${['Pembina', 'Ketua', 'Pengurus', 'Bendahara', 'User Lainnya'].map((p) => `<label><input type="checkbox" name="peran" value="${p}" ${peran.indexOf(p) > -1 ? 'checked' : ''}>${p}</label>`).join('')}</div></div><div class="f"><div class="checks"><label><input type="checkbox" name="aktif" ${u.aktif === 'YA' ? 'checked' : ''}>Akun aktif</label><label><input type="checkbox" name="admin" ${u.admin === 'YA' ? 'checked' : ''}>Admin (kelola user)</label></div></div><div class="actions"><button type="button" class="btn ghost" data-act="close">Batal</button><button class="btn pri" type="submit">Simpan</button></div></form>`);
  }
  async function adminCall(action, data, okMsg) { try { await busy(api(action, data)); toast(okMsg, 'ok'); $('#modalRoot').innerHTML = ''; S.rev++; await loadAdmin(true); refresh(true).catch(() => {}); } catch (e) { toast(e.message, 'err'); return false; } return true; }
  function rqModal(id, k) {
    const ok = k === 'Disetujui';
    modal(`<h3>${ok ? 'Setujui' : 'Tolak'} pengajuan ${E(id)}</h3><form id="fRq" data-id="${E(id)}" data-k="${k}" novalidate><div class="f"><label>Catatan${ok ? ' (opsional)' : '<em>*</em>'}</label><textarea name="catatan" maxlength="300"></textarea><div class="msg"></div></div><div class="actions"><button type="button" class="btn ghost" data-act="close">Batal</button><button class="btn ${ok ? 'ok' : 'bad'}" type="submit">${ok ? 'Setujui' : 'Tolak'}</button></div></form>`);
  }

  // ---------- Ekspor ----------
  const LIB = { xlsx: 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js', jspdf: 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js', at: 'https://cdnjs.cloudflare.com/ajax/libs/jspdf-autotable/3.8.2/jspdf.plugin.autotable.min.js' };
  const loaded = {};
  const loadLib = (k) => loaded[k] || (loaded[k] = new Promise((res, rej) => { const s = document.createElement('script'); s.src = LIB[k]; s.onload = res; s.onerror = () => { delete loaded[k]; rej(new Error('Pustaka ekspor gagal dimuat (perlu internet).')); }; document.head.appendChild(s); }));
  const fname = (t) => String(t).replace(/[^\w]+/g, '_') + '_' + TODAY;
  async function exportTable(id, kind) {
    const t = S.tbl[id]; if (!t) return; const cols = t.cols.filter((c) => c.h), rows = visibleRows(id);
    try {
      toast('Menyiapkan ' + (kind === 'xlsx' ? 'Excel' : 'PDF') + '…');
      if (kind === 'xlsx') { await loadLib('xlsx'); const aoa = [cols.map((c) => c.h)].concat(rows.map((r) => cols.map((c) => (c.num ? c.v(r) : c.f ? c.f(r) : c.v(r))))); const ws = XLSX.utils.aoa_to_sheet(aoa), wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, t.title.slice(0, 30)); XLSX.writeFile(wb, fname(t.title) + '.xlsx'); }
      else { await loadLib('jspdf'); await loadLib('at'); const doc = new jspdf.jsPDF({ orientation: cols.length > 5 ? 'landscape' : 'portrait', unit: 'pt', format: 'a4' }); doc.setFontSize(14); doc.text('BAPORS Bea Cukai Halim — ' + t.title, 40, 40); doc.setFontSize(9); doc.text('Dicetak ' + tgl(TODAY) + (S.f ? ' · ' + perLabel() : ''), 40, 56); doc.autoTable({ startY: 68, head: [cols.map((c) => c.h)], body: rows.map((r) => cols.map((c) => String(c.f ? c.f(r) : c.v(r) == null ? '' : c.v(r)))), styles: { fontSize: 8, cellPadding: 4 }, headStyles: { fillColor: [30, 111, 217] }, columnStyles: cols.reduce((o, c, i) => { if (c.num) o[i] = { halign: 'right' }; return o; }, {}) }); doc.save(fname(t.title) + '.pdf'); }
    } catch (e) { toast(e.message, 'err'); }
  }
  async function exportReport() {
    const c = calc(); try {
      toast('Menyiapkan laporan…'); await loadLib('xlsx'); const wb = XLSX.utils.book_new(), add = (n, aoa) => XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(aoa), n);
      add('Ringkasan', [['BAPORS Bea Cukai Halim'], ['Periode', perLabel()], ['Total Pemasukan', c.tPm], ['Total Pengeluaran', c.tPg], ['Saldo Kas', c.saldo], ['Permintaan Menunggu (berkas)', c.mn], ['Nilai Permintaan Menunggu', c.mt], ['Total Rencana', c.plan], ['Realisasi (%)', c.real == null ? '' : Math.round(c.real * 10) / 10]]);
      add('Pemasukan', [['Tanggal', 'Uraian', 'Cabor', 'Sumber', 'Jumlah']].concat(c.pm.map((r) => [r.Tanggal, r.Uraian, r.Cabor, r.Sumber, r.Jumlah])));
      add('Pengeluaran', [['Tanggal', 'Uraian', 'Cabor', 'ID Permintaan', 'Jumlah']].concat(c.pg.map((r) => [r.Tanggal, r.Uraian, r.Cabor, r.IDPermintaan, r.Jumlah])));
      add('Rencana', [['Tahun', 'Cabor', 'Uraian', 'Status', 'Jumlah']].concat(c.rc.map((r) => [r.Tahun, r.Cabor, r.Uraian, r.Status, r.Jumlah])));
      add('Kegiatan', [['Tanggal', 'Cabor', 'Kegiatan', 'Lokasi', 'Peserta', 'Realisasi Biaya', 'Bukti']].concat(c.kg.map((r) => [r.Tanggal, r.Cabor, r.NamaKegiatan, r.Lokasi, r.Peserta, r.RealisasiBiaya, r.TautanBukti])));
      XLSX.writeFile(wb, fname('Laporan_BAPORS') + '.xlsx');
    } catch (e) { toast(e.message, 'err'); }
  }

  // ---------- Event ----------
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]'); if (!b) return; const a = b.dataset.act;
    if (a === 'mode-req') { S.loginMode = 'request'; drawLogin(); } else if (a === 'mode-login') { S.loginMode = 'login'; drawLogin(); }
    else if (a === 'logout') logout(); else if (a === 'close') closeModal(); else if (a === 'reload') location.reload();
    else if (a === 'menu') { const r = $('#rail'); if (r.classList.contains('open')) closeRail(); else { r.classList.add('open'); const s = document.createElement('div'); s.className = 'scrim'; s.onclick = closeRail; document.body.appendChild(s); } }
    else if (a === 'stale') { S.stale = false; $('#stale').hidden = true; route(true); }
    else if (a === 'more') { S.tbl[b.dataset.t].n += S.tbl[b.dataset.t].limit * 2; refreshTable(b.dataset.t); }
    else if (a === 'xlsx' || a === 'pdf') exportTable(b.dataset.t, a); else if (a === 'report') exportReport();
    else if (a === 'png') { if (!Charts.png(b.closest('.panel'), b.dataset.t)) toast('Belum ada grafik untuk diunduh.'); }
    else if (a === 'putus') putusModal(b.dataset.id, b.dataset.k);
    else if (a === 'pf') { S.pf = b.dataset.k; route(true); } else if (a === 'mine') { S.mine = !S.mine; route(true); }
    else if (a === 'atab') { S.adminTab = b.dataset.k; $('#view').innerHTML = viewAdmin(); }
    else if (a === 'rq') rqModal(b.dataset.id, b.dataset.k); else if (a === 'uedit') userModal(b.dataset.nip);
  });
  document.addEventListener('change', (e) => { const f = e.target.dataset && e.target.dataset.filter; if (!f) return; S.f[f] = f === 'tahun' ? +e.target.value : e.target.value; route(true); });
  document.addEventListener('input', (e) => {
    const t = e.target;
    if (t.classList && t.classList.contains('money')) { const d = t.value.replace(/\D/g, '').replace(/^0+(?=\d)/, ''); t.value = d.replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
    if (t.dataset && t.dataset.search) { const id = t.dataset.search; if (id === 'info') { $('#infoBody').innerHTML = infoBody(t.value); } else if (S.tbl[id]) { S.tbl[id].q = t.value; S.tbl[id].n = S.tbl[id].limit; refreshTable(id); } return; }
    const form = t.closest && t.closest('form[data-form]'); if (form) { form.dataset.dirty = '1'; if (t.classList.contains('err')) t.classList.remove('err'); }
  });
  document.addEventListener('toggle', (e) => { if (e.target.classList && e.target.classList.contains('formcard')) S.openForm = e.target.open ? $('form', e.target).dataset.form : null; }, true);
  document.addEventListener('submit', async (e) => {
    e.preventDefault(); const f = e.target;
    if (f.id === 'fLogin') { const em = f.elements.lgEmail.value.trim(); if (!validateEmail(em)) return toast('Format email tidak valid.', 'err'); doLogin({ email: em }); }
    else if (f.id === 'fReq') {
      const v = f.elements; let ok = true; const chk = (n, c, m) => { const bad = !c; setErr(f, n, bad ? m : ''); if (bad) ok = false; };
      chk('nip', /^\d{18}$/.test(v.nip.value.trim()), 'NIP harus 18 digit angka.'); chk('nama', v.nama.value.trim(), 'Nama wajib diisi.'); chk('jabatan', v.jabatan.value.trim(), 'Jabatan wajib diisi.'); chk('email', validateEmail(v.email.value.trim()), 'Format email tidak valid.'); if (!ok) return;
      const btn = $('button[type=submit]', f); btn.disabled = true; btn.innerHTML = '<span class="spin"></span>';
      try { await api('auth.requestUser', { nip: v.nip.value.trim(), nama: v.nama.value.trim(), jabatan: v.jabatan.value.trim(), cabor: v.cabor.value, email: v.email.value.trim() }); S.loginMode = 'login'; drawLogin('Pengajuan terkirim. Admin akan memprosesnya; Anda dapat masuk setelah disetujui.', 'ok'); }
      catch (err) { btn.disabled = false; btn.textContent = 'Kirim pengajuan'; toast(err.message, 'err'); }
    }
    else if (f.dataset.form) submitForm(f);
    else if (f.id === 'fPutus') doPutus(f);
    else if (f.id === 'fRq') { const k = f.dataset.k, c = f.elements.catatan.value.trim(); if (k === 'Ditolak' && !c) return setErr(f, 'catatan', 'Catatan penolakan wajib diisi.'); adminCall('admin.requestPutuskan', { id: f.dataset.id, keputusan: k, catatan: c }, k === 'Disetujui' ? 'Akun disetujui. Email pemberitahuan masuk antrean.' : 'Pengajuan ditolak.'); }
    else if (f.id === 'fUser') { const v = f.elements, em = v.email.value.trim(); if (em && !validateEmail(em)) return setErr(f, 'email', 'Format email tidak valid.'); const peran = $$('input[name=peran]:checked', f).map((x) => x.value); if (!peran.length) return toast('Pilih minimal satu peran.', 'err'); adminCall('admin.userUbah', { nip: f.dataset.nip, email: em, peran, aktif: v.aktif.checked, admin: v.admin.checked }, 'Pengguna diperbarui.'); }
    else if (f.id === 'fSk') { const v = f.elements; adminCall('admin.skSet', { nomor: v.nomor.value, tanggal: v.tanggal.value, url: v.url.value.trim() }, 'Tautan SK disimpan.'); }
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { closeModal(); closeRail(); } });

  // ---------- Mulai ----------
  (function init() {
    if (!API.configured()) { showLogin(); return; }
    API.prewarm();
    const s = store.get();
    if (s && s.user) enter(s.user); else showLogin();
  })();
})();
