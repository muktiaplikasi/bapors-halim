/* api.js — klien REST ke Google Apps Script (POST text/plain agar bebas preflight CORS).
   Fitur kecepatan: dedupe request baca yang sedang berjalan, retry baca sekali, pemanasan (?ping). */
(function () {
  const SES = 'bapors.sesi.v1', BOOT = 'bapors.boot.v1';
  const inflight = {};
  let onSesi = function () {};
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const gas = () => String((window.APP_CONFIG || {}).GAS_URL || '');

  const store = {
    get() { try { const s = JSON.parse(localStorage.getItem(SES)); if (s && s.exp > Date.now() && s.token) return s; } catch (e) {} return null; },
    set(s) { try { localStorage.setItem(SES, JSON.stringify(s)); } catch (e) {} },
    clear() { try { localStorage.removeItem(SES); sessionStorage.removeItem(BOOT); } catch (e) {} },
    getBoot() { try { return JSON.parse(sessionStorage.getItem(BOOT)); } catch (e) { return null; } },
    setBoot(d) { try { sessionStorage.setItem(BOOT, JSON.stringify(d)); } catch (e) {} }
  };

  async function raw(action, data) {
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 30000);
    try {
      const res = await fetch(gas(), { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action, data: data || {}, token: (store.get() || {}).token || '' }), signal: ctl.signal });
      return await res.json();
    } finally { clearTimeout(t); }
  }

  async function api(action, data) {
    const isRead = /^(boot|ver|admin\.data)$/.test(action);
    const key = action + '|' + JSON.stringify(data || {});
    if (isRead && inflight[key]) return inflight[key];
    const run = (async () => {
      for (let i = 0; i < (isRead ? 2 : 1); i++) {
        try {
          const j = await raw(action, data);
          if (!j.success) { const e = new Error(j.message || 'Gagal'); e.code = j.code; if (j.code === 'SESI') { store.clear(); onSesi(); } throw e; }
          return j;
        } catch (e) { if (e.code) throw e; if (i === 0 && isRead) await sleep(500); }
      }
      const e = new Error(isRead ? 'Koneksi bermasalah. Periksa internet Anda.' : 'Koneksi terputus. Muat ulang halaman untuk memeriksa apakah data sudah tersimpan.');
      e.code = 'NET'; throw e;
    })();
    if (isRead) { inflight[key] = run; const done = () => { delete inflight[key]; }; run.then(done, done); }
    return run;
  }

  window.API = {
    api, store,
    setOnSesi(f) { onSesi = f; },
    prewarm() { try { fetch(gas() + '?ping', { cache: 'no-store' }).catch(() => {}); } catch (e) {} },
    async config() { const r = await fetch(gas() + '?action=config', { cache: 'no-store' }); return (await r.json()).data; },
    configured() { return /^https:\/\/script\.google\.com\/.+\/exec$/.test(gas()); }
  };
})();
