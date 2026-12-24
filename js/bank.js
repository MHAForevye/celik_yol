// Çelik Yol <-> FOREVYE NEXUS Banka. Bağlıyken FN bakiyesi ve garaj seviyeleri bankadan gelir.
window.Bank = (() => {
  'use strict';
  const API = 'https://forevye-nexus.forevyenexus.workers.dev';
  const KEY = 'zy_bank', PENDING = 'zy_bank_link', QUEUE = 'zy_bank_queue';
  const read = (k, f) => { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? f; } catch (e) { return f; } };
  const write = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  let acct = read(KEY, null), listener = () => {}, flushing = null;

  const connected = () => !!(acct && acct.token);
  const save = () => { write(KEY, acct); listener(); };
  const drop = () => { acct = null; write(KEY, null); write(QUEUE, null); listener(); };

  function toast(message) {
    let el = document.getElementById('bankToast');
    if (!el) {
      el = document.createElement('div'); el.id = 'bankToast'; el.setAttribute('role', 'status');
      el.style.cssText = 'position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + .8rem);transform:translateX(-50%);z-index:99;max-width:90vw;padding:.6rem 1rem;border-radius:1rem;background:#3f2410;color:#fff;font-weight:800;text-align:center;box-shadow:0 .4rem 1rem rgba(0,0,0,.35)';
      document.body.appendChild(el);
    }
    el.textContent = message; el.hidden = false;
    clearTimeout(toast.t); toast.t = setTimeout(() => { el.hidden = true; }, 3800);
  }

  async function call(method, path, body) {
    const token = acct && acct.token;
    const headers = {};
    if (body) headers['content-type'] = 'application/json';
    if (token) headers.authorization = 'Bearer ' + token;
    const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 12000);
    let res, data;
    try {
      res = await fetch(API + path, { method, headers, body: body ? JSON.stringify(body) : undefined, signal: ctl.signal, cache: 'no-store' });
      data = await res.json().catch(() => null);
    } catch (e) {
      const err = new Error('Bankaya ulaşılamadı. İnternet bağlantını kontrol et.'); err.retry = true; throw err;
    } finally { clearTimeout(timer); }
    if (!res.ok || !data) {
      const err = new Error(data?.error?.message || 'Banka işlemi tamamlanamadı.');
      err.status = res.status; err.code = data?.error?.code;
      err.retry = res.ok || res.status >= 500 || res.status === 429 || err.code === 'retry';
      if (res.status === 401 && token && acct && acct.token === token) { drop(); toast(err.message); }
      throw err;
    }
    return data;
  }

  function apply(data) {
    if (!acct || typeof data.balance !== 'number') return;
    acct.username = data.username; acct.balance = data.balance; acct.levels = data.levels; save();
  }

  // Gönderilemeyen tur kazançları saklanır; sunucu aynı turu iki kez yazmaz.
  const queued = () => read(QUEUE, []);
  const enqueue = item => write(QUEUE, queued().filter(q => q.run_id !== item.run_id).concat(item).slice(-30));
  const dequeue = id => write(QUEUE, queued().filter(q => q.run_id !== id));
  async function send(item) {
    try { const d = await call('POST', '/api/game/run/finish', item); dequeue(item.run_id); apply(d); return d; }
    catch (e) { if (!e.retry) dequeue(item.run_id); throw e; }
  }
  function flush() {
    if (flushing) return flushing;
    flushing = (async () => {
      for (const item of queued()) {
        if (!connected()) break;
        try { await send(item); } catch (e) { if (e.retry) break; }
      }
    })().finally(() => { flushing = null; });
    return flushing;
  }

  async function refresh() {
    if (!connected()) return;
    try { await flush(); if (connected()) apply(await call('GET', '/api/game/me')); } catch (e) {}
  }

  function link() {
    if (location.protocol !== 'https:') return toast('Banka bağlantısı için oyunu yayın adresinden (https) aç.');
    write(PENDING, Date.now());
    location.assign(API + '/#/game-link/' + encodeURIComponent(location.origin + location.pathname));
  }

  async function unlink() {
    try { await call('POST', '/api/game/logout', {}); } catch (e) {}
    drop();
  }

  async function init() {
    const m = /^#nxg=([A-Za-z0-9_-]{20,80})$/.exec(location.hash);
    if (m) {
      history.replaceState(null, '', location.pathname + location.search);
      // Yalnızca bu oyunun başlattığı bağlantı kabul edilir (başkasının gönderdiği hazır bilet değil).
      const started = read(PENDING, 0); write(PENDING, null);
      if (Date.now() - started < 15 * 60 * 1000) {
        try {
          acct = null; write(QUEUE, null);
          const d = await call('POST', '/api/game/exchange', { ticket: m[1] });
          acct = { token: d.token }; apply(d); toast('Banka bağlandı: @' + d.username);
        } catch (e) { toast(e.message); listener(); }
        return;
      }
      toast('Bağlantıyı oyundaki "Bankaya bağlan" düğmesinden başlat.');
    }
    refresh();
  }
  addEventListener('online', refresh);
  addEventListener('pageshow', e => { if (e.persisted) refresh(); });

  // Tur başında çağrılır; dönen nesne tur bitince finishRun'a verilir.
  function startRun() {
    if (!connected()) return null;
    return { id: flush().then(() => call('POST', '/api/game/run/start', {})).then(d => d.run_id).catch(() => null) };
  }
  async function finishRun(run, amount) {
    const id = await run.id;
    if (!id) return { ok: false, message: 'Tur başında bankaya ulaşılamadı; bu turun kazancı yazılamadı.' };
    const item = { run_id: id, amount: Math.max(0, Math.floor(amount)) };
    enqueue(item);
    try { const d = await send(item); return { ok: true, credited: d.credited, limit: d.limit }; }
    catch (e) { return { ok: false, message: e.retry ? 'Kazanç bağlantı gelince bankaya yazılacak.' : e.message }; }
  }

  async function spendUpgrade(key, level) {
    try { apply(await call('POST', '/api/game/spend', { item: 'upgrade', key, level })); }
    catch (e) { if (e.code === 'level_changed') await refresh(); throw e; }
  }
  async function spendRepair(condition) {
    if (!acct) throw new Error('Banka bağlı değil.');
    // Aynı istek yanıtsız kalırsa aynı anahtarla yinelenir; para iki kez çekilmez.
    const idem = acct.repairIdem || (acct.repairIdem = 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10));
    save();
    try {
      const d = await call('POST', '/api/game/spend', { item: 'repair', condition, idem });
      if (acct) delete acct.repairIdem;
      apply(d);
    } catch (e) { if (!e.retry && acct) { delete acct.repairIdem; save(); } throw e; }
  }

  return {
    init, link, unlink, refresh, toast, connected, startRun, finishRun, spendUpgrade, spendRepair,
    onChange: fn => { listener = fn; },
    username: () => acct?.username || '',
    balance: () => Math.floor((acct?.balance || 0) / 100),
    levels: () => acct?.levels || {},
  };
})();
