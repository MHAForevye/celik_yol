// Çelik Yol v8 — arcade sürüş, serbest araç tasarımı, parça bazlı hasar ve çizgi film sahnesi.
(() => {
  'use strict';
  const $ = id => document.getElementById(id), P = Physics, T = (x, level) => P.T(x, level || activeLevel);
  const cv = $('c'), g = cv.getContext('2d');
  let W = 0, H = 0, VW = 0, VH = 0, VOY = 0, S = 1, DPR = 1, dprCap = 2;
  const resize = () => {
    W = innerWidth; H = innerHeight;
    DPR = Math.min(dprCap, Math.max(1, window.devicePixelRatio || 1));
    cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
    cv.style.width = W + 'px'; cv.style.height = H + 'px';
    g.setTransform(DPR, 0, 0, DPR, 0, 0);
    VW = W; VH = Math.min(H, W * 9 / 16); VOY = (H - VH) / 2; S = VH / 520;
    document.documentElement.style.setProperty('--view-top', VOY + 'px');
    document.documentElement.style.setProperty('--view-bottom', (H - VOY - VH) + 'px');
    if (mode === 'build') { layoutBuild(); drawBuild(); }
  };

  const UP = {
    engine: ['Motor', 100, 'Daha yüksek sürüş gücü'],
    fuel: ['Yakıt deposu', 80, 'Daha uzun menzil'],
    boost: ['Nitro sistemi', 90, 'Daha uzun nitro süresi'],
    armor: ['Gövde zırhı', 120, 'Gelen hasarı azaltır'],
    suspension: ['Süspansiyon', 110, 'Zıplama ve iniş darbelerini yumuşatır'],
    tires: ['Arazi lastikleri', 95, 'Yol tutuşunu ve frenlemeyi iyileştirir'],
    transmission: ['Şanzıman', 130, 'Hızlanma ve son hızı artırır'],
  };
  const defaults = { v: 8, coins: 0, build: null, builds: {}, chans: {}, progress: {}, best: 0, condition: 100, lv: { engine: 0, fuel: 0, boost: 0, armor: 0, suspension: 0, tires: 0, transmission: 0 }, cfg: { partDamage: true, sound: true, music: true, haptics: true } };
  let sv = defaults;
  try {
    const old = JSON.parse(localStorage.getItem('zy') || '{}');
    sv = { ...defaults, ...old, lv: { ...defaults.lv, ...(old.lv || {}) }, cfg: { ...defaults.cfg, ...(old.cfg || {}) }, builds: { ...(old.builds || {}) }, chans: { ...(old.chans || {}) }, progress: { ...(old.progress || {}) } };
  } catch (e) { sv = defaults; }
  const store = () => { try { localStorage.setItem('zy', JSON.stringify(sv)); } catch (e) {} };
  if (window.AudioFX) { AudioFX.setEnabled(sv.cfg.sound !== false); AudioFX.setMusic(sv.cfg.music !== false); }
  // Banka bağlıyken bakiye ve garaj seviyeleri FOREVYE NEXUS'tan gelir; bağlı değilken yerel kayıt kullanılır.
  const bankOn = () => !!(window.Bank && Bank.connected());
  const bal = () => bankOn() ? Bank.balance() : sv.coins;
  const lvOf = k => bankOn() ? Math.max(0, Math.min(10, Number(Bank.levels()[k]) || 0)) : sv.lv[k];
  const cost = k => Math.round(UP[k][1] * 1.55 ** lvOf(k));
  let bankRun = null, spending = false;

  let mode = 'menu', paused = 0, inp = {}, mapReturn = 'menu';
  let activeLevel = null, buildLevel = null, buildReturn = 'levels', editGrid = null, selectedBlock = 'wood', buildUndo = [], buildRedo = [], buildPointerDown = false, lastPaintCell = '', lastCheck = null, hoverCell = null;
  let editCh = null, activeCh = 0, fireLatch = {};
  let boss = null, bossDone = false, arena = null, waves = [];
  const chasmWarned = new Set();
  let car, zombies, debris, fx, pickups, delivered;
  let chunks = [], barrels = [], nests = [], bullets = [], gas = [], nextBarrel = 0, nextNest = 0, nextMine = 0, nextPad = 0, nextSpike = 0, nextSlick = 0, sndClock = 0, nestKills = 0, flipTotal = 0, boomCount = 0;
  let cam, nextHorde, nextEnemy, nextPickup, kills, dist, fuelMax, boostMax, runStarted, idle, crashT, landingCD = 0;
  let last = 0, accumulator = 0, smokeClock = 0, hitStop = 0, frameNo = 0;
  let combo = 0, comboT = 0, bestCombo = 0, bonusCoins = 0, popups = [], hitFlash = 0, dustClock = 0, attractX = 140, perfAvg = 16.7, slowFrames = 0, clockT = 0;
  const vibrate = ms => { if (sv.cfg.haptics && navigator.vibrate) { try { navigator.vibrate(ms); } catch (e) {} } };

  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const speed = () => Math.hypot(car.vx, car.vy);
  const icon = (n, cls = '') => `<svg class="ic ${cls}"><use href="#i-${n}"/></svg>`;
  // Hayatta kalma modunda mesafeye göre dünya teması değişir; bölümlerde dünya numarası belirler.
  const ZONES = [
    { name: 'ÇİFTLİK YOLU', theme: 'jungle', at: 0, note: 'Güneşli yollar, çitler ve palmiyeler' },
    { name: 'SIK ORMAN', theme: 'jungle', at: 600, note: 'Yemyeşil tepeler ve kocaman yapraklar' },
    { name: 'TERK EDİLMİŞ ŞEHİR', theme: 'city', at: 1200, note: 'Gün batımında boş sokaklar' },
    { name: 'ŞEHİR ÇIKIŞI', theme: 'city', at: 1900, note: 'Işıklı gökdelenler ve kırık direkler' },
    { name: 'MEZARLIK', theme: 'grave', at: 2700, note: 'Dolunay, yarasalar ve mezar taşları' },
    { name: 'TÜNEL AĞZI', theme: 'grave', at: 3600, note: 'Sisli, uğursuz son teslimat hattı' },
  ];
  const zoneAt = x => { const m = x / 40; let z = ZONES[0]; for (const q of ZONES) if (m >= q.at) z = q; return z; };
  const themeNow = () => Scenery.THEMES[activeLevel ? Scenery.themeForWorld(activeLevel.world) : ((mode === 'run' || mode === 'pause' || mode === 'over') && cam ? zoneAt(cam.x + VW / S * .4).theme : 'jungle')];
  // Kayıt dosyası eski sürümlerden veya bozuk localStorage verisinden gelse bile güvenli aralıklara alınır.
  const safeNumber = (value, fallback, min, max, integer = false) => {
    const n = Number(value);
    if (!Number.isFinite(n)) return fallback;
    const bounded = Math.max(min, Math.min(max, n));
    return integer ? Math.floor(bounded) : bounded;
  };
  sv.coins = safeNumber(sv.coins, 0, 0, 99999999, true);
  sv.best = safeNumber(sv.best, 0, 0, 10000000, true);
  sv.condition = safeNumber(sv.condition, 100, 0, 100);
  delete sv.paint; delete sv.partWear;
  sv.lv = Object.fromEntries(Object.keys(UP).map(k => [k, safeNumber(sv.lv?.[k], 0, 0, 10, true)]));
  const rawProgress = sv.progress && typeof sv.progress === 'object' ? sv.progress : {};
  sv.progress = {};
  for (const [id, record] of Object.entries(rawProgress)) {
    if (!Levels.byId[id] || !record || typeof record !== 'object') continue;
    sv.progress[id] = { stars: safeNumber(record.stars, 0, 0, 3, true), best: safeNumber(record.best, 0, 0, 1000000, true), cargoOk: record.cargoOk === true, completed: record.completed === true };
  }
  sv.builds = sv.builds && typeof sv.builds === 'object' ? sv.builds : {};
  sv.chans = sv.chans && typeof sv.chans === 'object' ? sv.chans : {};
  sv.v = 8;
  sv.cfg = Object.fromEntries(Object.keys(defaults.cfg).map(k => [k, typeof sv.cfg?.[k] === 'boolean' ? sv.cfg[k] : defaults.cfg[k]]));

  // ---- Tasarım ızgarası: eski küçük ızgaralı kayıtlar yeni ızgaraya ortalanarak taşınır ----
  const gridDims = level => [level?.grid?.[0] || Builder.COLS, level?.grid?.[1] || Builder.ROWS];
  const savedGrid = level => (level && sv.builds[level.id]) || ((!level || level.id === Levels.first) ? sv.build : null);
  function fitGrid(raw, cols, rows) {
    const smaller = !Array.isArray(raw) || raw.length < rows || (raw[0] || []).length < cols;
    return smaller ? Builder.recenter(raw, cols, rows) : Builder.normalize(raw, cols, rows);
  }
  function loadGrid(level) {
    const [cols, rows] = gridDims(level), raw = savedGrid(level);
    return raw ? fitGrid(raw, cols, rows) : Builder.defaultGrid(cols, rows);
  }
  // v13: motor/roket kanal haritası (bölüm başına; yalnızca kanala bağlanabilen parçalarda değer taşır)
  function loadChans(level, grid) {
    const [cols, rows] = gridDims(level);
    return Builder.normalizeChans(level ? sv.chans[level.id] : null, grid, cols, rows);
  }
  const upgMul = () => (1 + .12 * lvOf('engine')) * (1 + .055 * lvOf('transmission'));

  function init() {
    inp = {};
    const l = Object.fromEntries(Object.keys(UP).map(k => [k, lvOf(k)])), [cols, rows] = gridDims(activeLevel), rules = { cols, rows };
    let grid = loadGrid(activeLevel), chans = loadChans(activeLevel, grid), check = Builder.validate(grid, { cols, rows, chans });
    if (!check.valid) { grid = Builder.defaultGrid(cols, rows); chans = Builder.emptyChans(cols, rows); check = Builder.validate(grid, { cols, rows, chans }); }
    const model = Builder.compile(check.mainGrid, { cols, rows, chans }), st = model.stats;
    fuelMax = (activeLevel?.fuel || 22) + 3 * l.fuel; boostMax = 2.4 + .65 * l.boost;
    const blockHP = Object.fromEntries(model.blocks.map(b => [b.key, b.hp]));
    const upg = upgMul(), cond = clamp(Number(sv.condition ?? 100), 60, 100);
    car = {
      x: 100, y: T(100, activeLevel) - model.bottom - 5, vx: 0, vy: 0, a: 0, w: 0, wr: 0,
      fuel: fuelMax, boost: boostMax, health: cond,
      blockHP, model, level: activeLevel, cargoLost: false, cargoOk: true, doorThreat: 0, initialCost: st.cost,
      rpm: 900, gear: 1, impact: 0, power: st.power * upg, air: st.air * upg,
      devs: P.buildDevs(model, upg), rk: {}, on: {}, chPrev: [0, 0, 0, 0, 0, 0, 0], chIn: [false, false, false, false, false, false, false], gripMul: 1,
      boostPower: 600, boosting: false, ground: true,
      crash: cond <= 0 || !Builder.canMove(st),
    };
    zombies = []; debris = []; fx = []; pickups = []; chunks = []; barrels = []; nests = []; bullets = []; gas = []; sndClock = 0; nestKills = 0; flipTotal = 0; boomCount = 0; nextPad = (activeLevel?.zombies?.safeStart || 620) + 1900; nextMine = (activeLevel?.zombies?.safeStart || 620) + 2400;
    nextBarrel = (activeLevel?.zombies?.safeStart || 620) + 420; nextNest = (activeLevel?.zombies?.safeStart || 620) + 1500;
    nextSpike = (activeLevel?.zombies?.safeStart || 620) + 2700; nextSlick = (activeLevel?.zombies?.safeStart || 620) + 1800; car.slickN = 0; car.fell = 0; car.stall = 0; chasmWarned.clear(); boss = null; bossDone = false; arena = null; waves = []; car.bossCD = 0; car.bossRamCD = 0; car.gateCD = 0; car.freezeT = 0;
    { const bb = $('bossBar'); if (bb) bb.classList.add('hide'); }
    cam = { x: car.x - 150, y: car.y - 250, shake: 0 };
    delivered = 0; nextEnemy = activeLevel?.zombies?.safeStart || 620; nextPickup = 1200; nextHorde = 3600; hitStop = 0; kills = 0; dist = 0; runStarted = 0; idle = 0; crashT = 0; landingCD = 0;
    combo = 0; comboT = 0; bestCombo = 0; bonusCoins = 0; popups = []; hitFlash = 0; dustClock = 0;
    buildChannelUI();
    const edit = $('editBuild'); if (edit) edit.classList.toggle('hide', !activeLevel);
    $('trackBox').classList.toggle('hide', !activeLevel);
  }

  // ---- Efektler: kıvılcım, bulut, yıldız, kıymık ----
  const FXMAX = 280;
  function spark(x, y, count = 8, color = '#ffc16b', power = 220) {
    for (let i = 0; i < count; i++) {
      const a = rand(-Math.PI, Math.PI), v = rand(power * .25, power);
      if (fx.length < FXMAX) fx.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: rand(.2, .55), max: .55, c: color, s: rand(1.6, 3.6), gy: 500 });
    }
  }
  function puffs(x, y, n = 3, r = 9, power = 90, tone) {
    for (let i = 0; i < n && fx.length < FXMAX; i++) fx.push({ kind: 'puff', x: x + rand(-8, 8), y: y + rand(-6, 6), vx: rand(-power, power), vy: rand(-power * .9, -power * .1), l: rand(.45, .75), max: .75, s: r * rand(.7, 1.2), gy: 30, tone });
  }
  function stars(x, y, n = 5, power = 230) {
    for (let i = 0; i < n && fx.length < FXMAX; i++) { const a = -Math.PI / 2 + rand(-1.5, 1.5), v = rand(power * .45, power); fx.push({ kind: 'star', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: rand(.5, .85), max: .85, s: rand(4, 7.5), gy: 520, rot: rand(0, 6), spin: rand(-8, 8) }); }
  }
  function splinters(x, y, n = 8, cols = ['#e0a35a', '#b87a33']) {
    for (let i = 0; i < n && fx.length < FXMAX; i++) { const a = rand(-Math.PI, Math.PI), v = rand(70, 250); fx.push({ kind: 'plank', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 80, l: rand(.6, 1), max: 1, s: rand(3, 6), gy: 700, rot: rand(0, 6), spin: rand(-12, 12), c: cols[i % cols.length] }); }
  }
  function popup(x, y, text, color = '#ffe9a8', size = 17) {
    if (popups.length < 14) popups.push({ x, y, text, color, size, l: 1.1, max: 1.1 });
  }

  // ---- v10: fiziksel kıymıklar, patlayıcı variller, makineli tüfek yuvaları ----
  const CHUNKMAX = 110;
  const blockWorld = b => { const co = Math.cos(car.a), si = Math.sin(car.a); return { x: car.x + b.x * co - b.y * si, y: car.y + b.x * si + b.y * co }; };
  const dmgMul = () => {
    const protection = 1 - Math.min(.35, (car.model?.stats.shield || 0) * .09);
    return (1 - .055 * lvOf('armor')) / Math.max(.55, car.model?.stats?.armorMul || 1) * protection;
  };
  const CHUNK_STYLE = {
    wood:  { mat: 'wood', kinds: ['plank', 'plank', 'splint', 'splint'], cols: [['#e0a35a', '#8a5522'], ['#b87a33', '#6a3f16'], ['#cf9548', '#7a4a1c']] },
    cargo: { mat: 'wood', kinds: ['plank', 'plank', 'splint'], cols: [['#e3b26a', '#8d5d26'], ['#c98f45', '#6a4318']] },
    iron:  { mat: 'iron', kinds: ['plate', 'plate', 'bolt', 'plate'], cols: [['#b9c3c9', '#5b666d'], ['#8d979d', '#3e474d'], ['#d3dadd', '#6b757b']] },
    engine:{ mat: 'iron', kinds: ['plate', 'gear', 'bolt', 'plate'], cols: [['#8794a0', '#2f383e'], ['#aeb7bd', '#4a555c'], ['#6e7a84', '#252c31']] },
    rocket:{ mat: 'iron', kinds: ['cone', 'fin', 'tube', 'fin', 'plate'], cols: [['#e0402d', '#4a0f0a'], ['#f2efe6', '#a82418']], noHalf: 1 },
    wheel: { mat: 'iron', kinds: ['rubber', 'bolt', 'rubber'], cols: [['#1d2024', '#050607'], ['#aab4ba', '#4a555c']] },
  };
  const chunkStyle = id => id === 'wood' ? CHUNK_STYLE.wood : id === 'cargo' ? CHUNK_STYLE.cargo : id === 'rocket' ? CHUNK_STYLE.rocket
    : (id === 'engine' || id === 'plane' || id === 'jet' || id === 'fan') ? CHUNK_STYLE.engine : (id === 'wheel' || id === 'bigwheel') ? CHUNK_STYLE.wheel : CHUNK_STYLE.iron;
  // Bloktan gerçek kıymık/parça koparır: yerçekimi, zıplama ve yerde kalma ile fizik oynar.
  function shed(block, n, big = 0, strength = 1, pos) {
    if (!car?.model) return;
    const st = chunkStyle(block.id), p = pos || blockWorld(block), side = car.hitSide || -1;
    for (let i = 0; i < n; i++) {
      const half = big > i && !st.noHalf, kind = half ? 'half' : st.kinds[i % st.kinds.length], col = st.cols[i % st.cols.length];
      chunks.push({ x: p.x + rand(-9, 9), y: p.y + rand(-9, 9), vx: car.vx * rand(.35, .7) + side * rand(20, 150) * strength + rand(-60, 60), vy: -rand(70, 260) * strength,
        a: rand(0, 6.28), w: rand(-10, 10), s: half ? rand(7, 10) : rand(3.4, 6.4), kind, c1: col[0], c2: col[1], mat: st.mat, life: rand(6, 9), max: 9 });
    }
    while (chunks.length > CHUNKMAX) chunks.shift();
  }
  function updateChunks(dt) {
    const fr = Math.pow(.86, dt * 60);
    for (const k of chunks) {
      k.vy += 900 * dt; k.x += k.vx * dt; k.y += k.vy * dt; k.a += k.w * dt; k.life -= dt;
      const gy = T(k.x) - k.s * .45;
      if (k.y > gy) {
        k.y = gy;
        if (k.vy > 120) { k.vy *= -.34; k.vx *= .78; k.w *= .6; } else { k.vy = 0; k.vx *= fr; k.w *= .8; }
      }
    }
    chunks = chunks.filter(k => k.life > 0 && k.x > car.x - 1100);
  }
  const blast = (x, y, R, life = .5) => { if (fx.length < FXMAX) fx.push({ kind: 'ring', x, y, s: R, l: life, max: life, vx: 0, vy: 0, gy: 0 }); };
  function placeBarrels(x, n, kind) {
    for (let i = 0; i < n; i++) {
      let bx = x + i * 27 + rand(-5, 5);
      for (let t = 0; t < 6 && P.blocked(bx, activeLevel, 40); t++) bx += 330;
      barrels.push({ x: bx, alive: 1, fuse: 0, kind: kind || 'red', lean: rand(-.05, .05) });
    }
  }
  function placePad(x) {
    for (let t = 0; t < 6 && P.blocked(x, activeLevel, 60); t++) x += 330;
    barrels.push({ x, alive: 1, fuse: 0, kind: 'pad', cool: 0, sq: 0 });
  }
  function spit(z) {
    const dir = Math.sign(car.x - z.x) || 1, t = clamp(Math.abs(car.x - z.x) / 380, .55, 1.1), gy = 520;
    const sx = z.x + dir * 8, sy = T(z.x) - 42, tx = car.x + car.vx * t * .8, ty = car.y + car.vy * t * .5;
    bullets.push({ x: sx, y: sy, vx: (tx - sx) / t, vy: (ty - sy) / t - .5 * gy * t, l: 2.4, acid: 1, g: gy });
    z.bite = .45; puffs(sx, sy, 2, 6, 40, '#9cf04a');
    if (window.AudioFX) AudioFX.play('splat');
  }
  const inert = k => k === 'pad' || k === 'spikes' || k === 'slick';
  function shieldBreak(z) {
    const gy = T(z.x), dir = Math.sign(car.x - z.x) || -1;
    popup(z.x, gy - 84, 'KALKAN KIRILDI!', '#cfe8ff', 16); spark(z.x + dir * 22, gy - 30, 10, '#dff2ff', 240);
    for (let i = 0; i < 5; i++) chunks.push({ x: z.x + dir * 24, y: gy - 24 - i * 6, vx: dir * rand(60, 200) + rand(-40, 40), vy: -rand(120, 300), a: rand(0, 6), w: rand(-10, 10), s: rand(4, 7), kind: i % 2 ? 'plank' : 'half', c1: '#a9bdce', c2: '#566b80', mat: 'iron', life: rand(4, 6), max: 6 });
    if (window.AudioFX) AudioFX.play('impact');
  }
  function placeSpikes(x) {
    for (let t = 0; t < 8 && P.blocked(x, activeLevel, 90); t++) x += 300;
    const w = 108 + Math.floor(Math.random() * 3) * 18;
    barrels.push({ x, alive: 1, fuse: 0, kind: 'spikes', w, ang: Math.atan2(T(x + w / 2) - T(x - w / 2), w) * .9, hit: {}, worn: 0, warned: 0 });
  }
  function placeSlick(x) {
    for (let t = 0; t < 8 && P.blocked(x, activeLevel, 190); t++) x += 300;
    barrels.push({ x, alive: 1, fuse: 0, kind: 'slick', w: 250 + Math.floor(Math.random() * 4) * 40, ice: (activeLevel?.world === 4) || (activeLevel?.weather || '').includes('snow'), warned: 0 });
  }
  function placeMines(x) {
    const n = 2 + (Math.random() < .4 ? 1 : 0);
    for (let i = 0; i < n; i++) { let bx = x + i * 38; for (let t = 0; t < 6 && P.blocked(bx, activeLevel, 40); t++) bx += 330; barrels.push({ x: bx, alive: 1, fuse: 0, kind: 'mine' }); }
  }
  function spawnNest(x) {
    const world = activeLevel?.world || ({ jungle: 1, city: 2, grave: 3 }[zoneAt(x).theme] || 1);
    for (let i = 0; i < 8 && P.blocked(x, activeLevel, 110); i++) x += 260;
    nests.push({ x, gy: T(x), kind: Hazards.kindOf(world), world, zt: ['runner', 'jumper', 'walker'][world - 1] || 'runner', alive: 1, hp: 7, hurt: 0, dir: -1, ang: Math.PI, cd: 1, burst: 0, burstMax: 4 + world, shot: 0, windup: 0, flash: 0, warned: 0, smoke: 0, smokeClock: 0 });
    if (Math.random() < .65) placeBarrels(x - rand(85, 175), Math.random() < .4 ? 2 : 1);
    if (Math.random() < .35) placeBarrels(x + rand(60, 110), 1);
  }
  function destroyNest(n) {
    if (!n.alive) return;
    n.alive = 0; n.burst = 0; n.windup = 0; n.smoke = 6; kills += 2; bonusCoins += 25; nestKills++;
    popup(n.x, n.gy - 140, 'NİŞANCI ETKİSİZ! +25 FN', '#ffd9a0', 18);
    const p = Hazards.nestPivot(n), K = Hazards.KIND[n.kind] || Hazards.KIND.hut;
    debris.push({ kind: 'zombie', ztype: n.zt, x: n.x + p.x, y: n.gy + p.y + 20, vx: rand(-130, 130), vy: -rand(300, 430), a: 0, w: rand(-8, 8), life: 2.4, phase: 0, dir: n.dir || 1, scale: .8 });
    for (let i = 0; i < 18; i++) {
      const brick = n.kind !== 'hut' && i % 3;
      chunks.push({ x: n.x + rand(-55, 55), y: n.gy - rand(20, 110), vx: rand(-170, 170), vy: -rand(80, 330), a: rand(0, 6), w: rand(-9, 9), s: rand(4.5, 8.5), kind: brick ? 'brick' : i % 2 ? 'plank' : 'half',
        c1: brick ? K.wall[1] : '#c98f45', c2: K.trim, mat: brick ? 'iron' : 'wood', life: rand(7, 10), max: 10 });
    }
    while (chunks.length > CHUNKMAX + 20) chunks.shift();
    puffs(n.x, n.gy - 60, 6, 24, 120, '#6a625a'); puffs(n.x, n.gy - 36, 4, 18, 100, '#ffb347'); spark(n.x, n.gy - 70, 16, '#ffd27a', 300); blast(n.x, n.gy - 60, 110, .45);
    cam.shake = Math.max(cam.shake, 9); vibrate(50);
    if (window.AudioFX) AudioFX.play('woodbreak');
  }
  function explode(b) {
    if (!b.alive) return; b.alive = 0;
    if (b.kind === 'toxic') {
      gas.push({ x: b.x, l: 6.5, r: 115, em: 0 }); puffs(b.x, T(b.x) - 20, 6, 18, 90, '#7fe05a'); spark(b.x, T(b.x) - 20, 8, '#c8ff9a', 160);
      popup(b.x, T(b.x) - 70, 'ZEHİRLİ GAZ!', '#b6ff7a', 17); cam.shake = Math.max(cam.shake || 0, 4);
      if (window.AudioFX) AudioFX.play('splat');
      for (const o of barrels) if (o.alive && !o.fuse && !inert(o.kind) && Math.abs(o.x - b.x) < 120) o.fuse = .12;
      return;
    }
    if (b.kind === 'fire') {
      gas.push({ x: b.x, l: 5, r: 95, em: 0, fire: 1 }); puffs(b.x, T(b.x) - 20, 4, 18, 100, '#ff8a2e');
      boomAt(b.x, T(b.x) - 17, 115, .5); popup(b.x, T(b.x) - 80, 'ATEŞ!', '#ffcf7a', 17); return;
    }
    const mine = b.kind === 'mine';
    boomAt(b.x, T(b.x) - (mine ? 5 : 17), mine ? 100 : 175, mine ? .55 : 1);
  }
  function boomAt(bx, by, R, k, src) {
    boomCount++; blast(bx, by, R); puffs(bx, by, 3, 16, 150, '#ffb347'); puffs(bx, by - 10, 3, 14, 120, '#ff8a2e'); puffs(bx, by - 20, 3, 20, 80, '#5a5048');
    spark(bx, by, 22, '#ffd27a', 380);
    for (let i = 0; i < 7; i++) chunks.push({ x: bx + rand(-8, 8), y: by + rand(-14, 6), vx: rand(-240, 240), vy: -rand(150, 420), a: rand(0, 6), w: rand(-14, 14), s: rand(4, 7), kind: i % 3 ? 'plate' : 'half', c1: i % 2 ? '#c4301f' : '#8a1f14', c2: '#3a0a06', mat: 'iron', life: rand(6, 9), max: 9 });
    while (chunks.length > CHUNKMAX + 20) chunks.shift();
    cam.shake = Math.max(cam.shake || 0, 11 * k); hitStop = Math.max(hitStop, .05 * k); vibrate(Math.round(70 * k));
    if (window.AudioFX) AudioFX.play('boom');
    if (mode === 'run' && car?.model) {
      const dx = car.x - bx, dy = car.y - by, d = Math.hypot(dx, dy), reach = R + 40;
      if (d < reach) {
        const f = clamp(1 - Math.max(0, d - 20) / reach, .12, 1), m = dmgMul() * k * (car.blastT > 0 ? .35 : 1), mw = 1 / Math.sqrt(Math.max(.8, car.model.mass / 10));
        car.blastT = .8;
        const list = car.model.blocks.map(blk => ({ key: blk.key, ...blockWorld(blk) }));
        for (const it of list) {
          const bd = Math.hypot(it.x - bx, it.y - by);
          if (bd < R) { car.hitSide = Math.sign(it.x - bx) || 1; damageBlock(it.key, (11 * (1 - bd / R) + 1) * m); }
        }
        car.health = Math.max(0, car.health - 11 * f * m); hitFlash = 1;
        // Bu fizikte yerçekimi kütleye bölündüğü için (etkin ≈ 80 px/s²) itiş küçük tutulur: en fazla ~60-80 px yükselir.
        car.vy -= 100 * f * mw; car.vx += (dx >= 0 ? 1 : -1) * 40 * f * mw; car.w += (dx >= 0 ? -1 : 1) * .9 * f * mw;
        if (car.health <= 0) car.crash = true;
      }
    }
    let boom = 0;
    for (const z of zombies) {
      if (!z.alive) continue;
      const dd = Math.abs(z.x - bx); if (dd >= R) continue;
      z.hp -= dd < R * .55 ? 9 : 2;
      if (z.hp <= 0) { killZombie(z, bx); boom++; } else { z.x += Math.sign(z.x - bx || 1) * 40; z.hitCD = .5; gore(z.x, T(z.x) - 30, 5); }
    }
    if (boom >= 3) popup(bx, by - 70, 'PATLAMA x' + boom + '!', '#ffb27a', 22);
    if (src !== 'boss' && boss && boss.alive && boss.state !== 'die' && boss.shown) {
      const r = Bosses.rect(boss, T), dd = Math.hypot(Math.max(r.x0 - bx, 0, bx - r.x1), Math.max(r.y0 - by, 0, by - r.y1));
      if (dd < R) hurtBoss((dd < R * .5 ? 11 : 4.5) * boss.def.boom, clamp(bx, r.x0, r.x1), clamp(by, r.y0, r.y1), 'boom');
    }
    for (const n of nests) if (n.alive && Math.abs(n.x - bx) < R * 1.35) destroyNest(n);
    for (const o of barrels) if (o.alive && !o.fuse && !inert(o.kind)) { const dd = Math.abs(o.x - bx); if (dd < R * .9) o.fuse = .1 + dd * .0009; }
  }
  function bulletHit(blk, bl) {
    const m = dmgMul(), sh = blk.spec.shield ? .55 : 1;
    car.hitSide = Math.sign(bl.vx) || 1;
    spark(bl.x, bl.y, bl.big ? 9 : 4, bl.acid ? '#9cf04a' : bl.ice || bl.freeze ? '#bff2ff' : '#ffd27a', bl.big ? 240 : 150);
    const big = bl.dmg > 0;
    damageBlock(blk.key, (big ? bl.dmg : bl.acid ? 2.6 : 3.2) * m * sh);
    if (bl.freeze && car) { car.freezeT = Math.max(car.freezeT || 0, 2.6); popup(car.x, car.y - 80, 'DONDU!', '#bfe9ff', 18); }
    if (!car || !car.model) return;
    car.health = Math.max(0, car.health - (big ? bl.dmg * .5 : .6) * m * sh); hitFlash = Math.min(1, hitFlash + .1);
    cam.shake = Math.max(cam.shake || 0, 1.4);
    if (sndClock <= 0) { if (window.AudioFX) AudioFX.play('impact'); sndClock = .12; vibrate(14); }
    if (car.health <= 0) car.crash = true;
  }
  function fireNest(n, mx, my) {
    const a = n.ang + rand(-1, 1) * .04, ca = Math.cos(n.ang), sa = Math.sin(n.ang);
    bullets.push({ x: mx + ca * 42, y: my + sa * 42, vx: Math.cos(a) * 780, vy: Math.sin(a) * 780, l: 1.5 });
    n.flash = .05; spark(mx + ca * 44, my + sa * 44, 2, '#ffd27a', 120);
    chunks.push({ kind: 'shell', x: mx, y: my, vx: -(n.dir || 1) * rand(30, 80), vy: -rand(80, 160), a: rand(0, 6), w: rand(-12, 12), s: 3, c1: '#e8b84a', c2: '#a07a22', mat: 'iron', life: 3, max: 3 });
    if (window.AudioFX) AudioFX.play('gun');
  }
  function updateHazards(dt) {
    sndClock = Math.max(0, sndClock - dt); car.blastT = Math.max(0, (car.blastT || 0) - dt);
    const hz = activeLevel?.hazards || { barrels: .9, nests: .5 + clamp(dist / 1500, 0, 1) * .9 };
    while (nextBarrel < car.x + VW / S + 700) { placeBarrels(nextBarrel, 1 + (Math.random() < .25 ? 1 : 0) + (Math.random() < .06 ? 1 : 0), (r => r < .2 ? 'toxic' : r < .32 ? 'fire' : 'red')(Math.random())); nextBarrel += rand(1100, 2200) / Math.max(.3, hz.barrels); }
    const mines = hz.mines != null ? hz.mines : (dist > 600 ? .8 : 0);
    while (mines > 0 && nextMine < car.x + VW / S + 700) { placeMines(nextMine); nextMine += rand(1500, 3000) / mines; }
    while (hz.nests > 0 && nextNest < car.x + VW / S + 900) { spawnNest(nextNest); nextNest += rand(2700, 4300) / hz.nests; }
    const pads = hz.pads != null ? hz.pads : .6;
    while (pads > 0 && nextPad < car.x + VW / S + 700) { placePad(nextPad); nextPad += rand(2600, 4400) / pads; }
    while (hz.spikes > 0 && nextSpike < car.x + VW / S + 800) { placeSpikes(nextSpike); nextSpike += rand(2300, 3900) / hz.spikes; }
    while (hz.slicks > 0 && nextSlick < car.x + VW / S + 800) { placeSlick(nextSlick); nextSlick += rand(1900, 3500) / hz.slicks; }
    if (activeLevel?.chasm) for (const q of P.chasmList(activeLevel)) {
      if (q.off || q.x < car.x || q.x - car.x > 760) continue;
      if (!chasmWarned.has(q.k)) { chasmWarned.add(q.k); popup(q.x - q.run * .5, T(q.x - q.run * .5) - 110, 'UÇURUM! HIZLAN', '#ffd9a0', 20); if (window.AudioFX) AudioFX.play('warning'); }
      break;
    }
    // Kaygan zemin: tekerleklerin kaçı kaygan yüzeyde? (hava olayı çarpanı ile birlikte tutuş düşer)
    let slickWheels = 0;
    const wheelsAll = car.model.blocks.filter(b => b.spec.wheel && (car.blockHP[b.key] ?? 1) > 0);
    for (const b of barrels) {
      if (!b.alive || b.kind !== 'slick' || Math.abs(b.x - car.x) > b.w / 2 + 120) continue;
      for (const blk of wheelsAll) { const w = blockWorld(blk); if (Math.abs(w.x - b.x) < b.w / 2 && w.y + blk.spec.radius > T(w.x) - 9) slickWheels++; }
      if (!b.warned && b.x - car.x < 520 && b.x > car.x) { b.warned = 1; popup(b.x - b.w / 2, T(b.x) - 90, b.ice ? 'BUZ!' : 'KAYGAN ZEMİN!', '#bfe9ff', 17); }
    }
    const gripTarget = (window.Weather ? Weather.gripOf(activeLevel?.weather) : 1) * (1 - .7 * clamp(slickWheels / Math.max(1, wheelsAll.length), 0, 1)) * (car.freezeT > 0 ? .55 : 1);
    car.gripMul += (gripTarget - car.gripMul) * Math.min(1, dt * 9);
    if (slickWheels && Math.abs(car.vx) > 120 && fx.length < FXMAX - 20 && Math.random() < .35) puffs(car.x - 24 + rand(-12, 12), car.y + 22, 1, 5, 70, activeLevel?.world === 4 ? '#e6f6ff' : '#8f96ae');
    // varillere temas: patlar
    for (const b of barrels) {
      if (!b.alive) continue;
      if (b.kind === 'spikes') {
        if (Math.abs(b.x - car.x) < b.w / 2 + 110) {
          if (!b.warned && b.x > car.x && b.x - car.x < 560) { b.warned = 1; popup(b.x, T(b.x) - 100, 'ÇİVİLİ BARİYER!', '#ffd9a0', 17); }
          for (const blk of car.model.blocks) {
            if ((car.blockHP[blk.key] ?? 1) <= 0 || b.hit[blk.key]) continue;
            const w = blockWorld(blk), r = blk.spec.wheel ? blk.spec.radius : 12;
            if (Math.abs(w.x - b.x) < b.w / 2 && w.y + r > T(w.x) - 7) {
              b.hit[blk.key] = 1; b.worn++;
              damageBlock(blk.key, blk.spec.wheel ? Math.max(24, blk.hp * .62) : 7);
              if (blk.spec.wheel) { popup(w.x, w.y - 40, 'PATLAK!', '#ffb27a', 18); car.vx *= .9; }
              spark(w.x, w.y + r * .6, 8, '#e8eef0', 200); puffs(w.x, w.y + r, 2, 6, 60, '#d8d2c0'); cam.shake = Math.max(cam.shake || 0, 2.2);
              if (window.AudioFX) AudioFX.play('impact'); vibrate(16);
            }
          }
        }
        continue;
      }
      if (b.kind === 'slick') continue;
      if (b.kind === 'pad') {
        b.cool = Math.max(0, b.cool - dt); b.sq = Math.max(0, b.sq - dt);
        if (b.cool <= 0 && Math.abs(b.x - car.x) < 70) {
          for (const blk of car.model.blocks) { const w = blockWorld(blk), r = blk.spec.wheel ? blk.spec.radius : 13; if (Math.abs(w.x - b.x) < 26 && w.y + r > T(b.x) - 14) {
            b.cool = .8; b.sq = .3; car.vy = clamp(Math.min(car.vy, 0) - 70 * clamp(10 / Math.max(6, car.model.mass), .6, 1.2), -170, 0); car.vx *= 1.04;
            popup(b.x, T(b.x) - 50, 'ZIPLA!', '#c9ffa0', 16); puffs(b.x, T(b.x) - 6, 3, 8, 90, '#e8f5c8'); stars(b.x, T(b.x) - 20, 4, 180);
            if (window.AudioFX) AudioFX.play('boost'); break; } }
        }
        continue;
      }
      if (b.fuse > 0) { b.fuse -= dt; if (b.fuse <= 0) explode(b); continue; }
      if (Math.abs(b.x - car.x) > 130) continue;
      const mn = b.kind === 'mine', by = T(b.x) - (mn ? 5 : 17);
      for (const blk of car.model.blocks) {
        const w = blockWorld(blk), r = blk.spec.wheel ? blk.spec.radius : 13;
        if (Math.hypot(w.x - b.x, w.y - by) < r + (mn ? 9 : 15)) { b.fuse = .001; break; }
      }
    }
    // makineli tüfek yuvaları
    for (const n of nests) {
      if (!n.alive) { if (n.smoke > 0) { n.smoke -= dt; n.smokeClock -= dt; if (n.smokeClock <= 0 && fx.length < FXMAX - 30) { n.smokeClock = .22; puffs(n.x + rand(-30, 30), n.gy - 22, 1, 12, 30, '#6a625a'); } } continue; }
      n.flash = Math.max(0, n.flash - dt); n.hurt = Math.max(0, (n.hurt || 0) - dt);
      const dx = car.x - n.x;
      if (Math.abs(dx) > 36) n.dir = dx > 0 ? 1 : -1;
      const p = Hazards.nestPivot(n), mx = n.x + p.x, my = n.gy + p.y, dist2 = Math.hypot(car.x - mx, car.y - my), t = dist2 / 780;
      const want = Math.atan2(car.y + car.vy * t * .7 - my, car.x + car.vx * t * .85 - mx);
      n.ang += Math.atan2(Math.sin(want - n.ang), Math.cos(want - n.ang)) * Math.min(1, dt * 9);
      const active = dx > -300 && dx < 820 && !car.crash;
      if (active) {
        if (!n.warned) { n.warned = 1; popup(n.x, n.gy - 150, 'MAKİNELİ TÜFEK!', '#ff9a6a', 18); if (window.AudioFX) AudioFX.play('warning'); }
        if (n.windup > 0) { n.windup -= dt; if (n.windup <= 0) { n.burst = n.burstMax; n.shot = 0; } }
        else if (n.burst > 0) { n.shot -= dt; if (n.shot <= 0) { fireNest(n, mx, my); n.burst--; n.shot = .09; if (n.burst <= 0) n.cd = rand(1.3, 2.3); } }
        else { n.cd -= dt; if (n.cd <= 0) n.windup = .42; }
      } else { n.windup = 0; n.burst = 0; }
    }
    // mermiler (iki alt adım: hızlı araç mermiyi tünelleyemesin)
    for (const bl of bullets) {
      for (let s2 = 0; s2 < 2 && bl.l > 0; s2++) {
        if (bl.g) bl.vy += bl.g * dt / 2;
        bl.x += bl.vx * dt / 2; bl.y += bl.vy * dt / 2;
        if (bl.y > T(bl.x) - 1) {
          if (bl.boom) boomAt(bl.x, T(bl.x) - 6, bl.boom, .8, 'boss');
          else if (bl.big) { puffs(bl.x, T(bl.x), 3, 12, 90, bl.big === 'snow' ? '#e8f6ff' : '#cbb98a'); cam.shake = Math.max(cam.shake || 0, 4); if (window.AudioFX) AudioFX.play('impact'); }
          else puffs(bl.x, T(bl.x), 1, 4, 30, '#cbb98a');
          bl.l = 0; break;
        }
        for (const b of barrels) if (b.alive && !b.fuse && !inert(b.kind) && Math.abs(bl.x - b.x) < 14 && bl.y > T(b.x) - 36) { b.fuse = .05; bl.l = 0; }
        if (bl.l <= 0) break;
        if (bl.own) {
          let used = false;
          if (boss && boss.alive && boss.state !== 'die' && boss.shown) { const r = Bosses.rect(boss, T); if (bl.x > r.x0 && bl.x < r.x1 && bl.y > r.y0 && bl.y < r.y1) { hurtBoss(boss.def.bullet, bl.x, bl.y, 'bullet'); bl.l = 0; used = true; } }
          if (!used) for (const z of zombies) {
            const zs = (Zombies.TYPES[z.type] || Zombies.TYPES.walker).scale, gy = T(z.x);
            if (z.alive && Math.abs(bl.x - z.x) < 13 * zs && bl.y < gy + 4 && bl.y > gy - 66 * zs) {
              if (z.sh > 0) { z.sh--; bl.l = 0; used = true; spark(bl.x, bl.y, 5, '#dff2ff', 180); if (z.sh <= 0) shieldBreak(z); break; }
              z.hp -= 1; z.hitCD = .2; bl.l = 0; used = true; spark(bl.x, bl.y, 4, '#b8ff7a', 140);
              if (z.hp <= 0) killZombie(z, z.x - Math.sign(bl.vx || 1));
              break;
            }
          }
          if (!used) for (const n of nests) {
            const K = Hazards.KIND[n.kind] || Hazards.KIND.hut;
            if (n.alive && Math.abs(bl.x - n.x) < K.w / 2 + 6 && bl.y > n.gy - K.h - 40 && bl.y < n.gy) {
              n.hp--; n.hurt = .12; bl.l = 0; spark(bl.x, bl.y, 5, '#ffd27a', 160);
              if (n.hp <= 0) destroyNest(n);
              break;
            }
          }
          if (bl.l <= 0) break;
        } else if (Math.abs(bl.x - car.x) < 170) {
          for (const blk of car.model.blocks) {
            const w = blockWorld(blk), r = blk.spec.wheel ? blk.spec.radius : 14;
            if (Math.hypot(w.x - bl.x, w.y - bl.y) < r + 2 + (bl.big ? 10 : 0)) { if (bl.boom) boomAt(bl.x, bl.y, bl.boom, .8, 'boss'); else bulletHit(blk, bl); bl.l = 0; break; }
          }
        }
        if (!car.model) break;
      }
      bl.l -= dt;
    }
    bullets = bullets.filter(b => b.l > 0);
    barrels = barrels.filter(b => (b.alive || b.fuse > 0) && b.x > car.x - 700);
    nests = nests.filter(n => n.x > car.x - 900);
    let gasHit = false;
    for (const g2 of gas) {
      g2.l -= dt; g2.em -= dt;
      if (g2.em <= 0 && fx.length < FXMAX - 20) { g2.em = .09; puffs(g2.x + rand(-g2.r * .7, g2.r * .7), T(g2.x) - rand(8, 50), 1, rand(14, 22), 14, g2.fire ? (Math.random() < .5 ? '#ff8a2e' : '#ffcf5a') : g2.ice ? (Math.random() < .5 ? '#e6f6ff' : '#9fdcf5') : '#7fe05a'); }
      for (const z of zombies) if (z.alive && Math.abs(z.x - g2.x) < g2.r) { z.tox = (z.tox || 0) + dt; if (z.tox > (g2.fire ? .45 : 1.1)) { z.hp = 0; killZombie(z); } }
      if (!gasHit && Math.abs(car.x - g2.x) < g2.r && car.y > T(car.x) - 150) {
        gasHit = true;
        car.health = Math.max(0, car.health - (g2.fire ? 4.5 : g2.ice ? 2.6 : 3) * dt * dmgMul()); car.vx *= 1 - (g2.fire ? .15 : g2.ice ? .3 : .5) * dt; hitFlash = Math.max(hitFlash, .12);
        if (g2.ice) car.freezeT = Math.max(car.freezeT || 0, 1.8);
        if (car.health <= 0) car.crash = true;
      }
    }
    gas = gas.filter(g2 => g2.l > 0 && g2.x > car.x - 900);
    updateTurrets(dt);
    updateChunks(dt);
  }
  // ---- v13: motor / roket kanalları ----
  let chEls = {}, chSig = '';
  const chSignature = st => (st.chUsed || []).map(k => k + ':' + (st.chInfo[k].rocket ? 'r' : '') + ((st.chInfo[k].engine + st.chInfo[k].air + st.chInfo[k].fan) ? 'm' : '')).join(',') + '|' + (st.chInfo[0] && st.chInfo[0].rocket ? 'R' : '-');
  function buildChannelUI() {
    const st = car.model.stats, strip = $('chStrip'), used = st.chUsed || [];
    chSig = chSignature(st); chEls = {};
    if (strip) {
      strip.innerHTML = used.map(k => {
        const C = Builder.CHANNELS[k], q = st.chInfo[k], motor = q.engine + q.air + q.fan, rocket = q.rocket;
        return `<button class="b ch ${rocket && !motor ? 'rk' : ''}" data-k="c${k}" style="--chc:${C.color};--chi:${C.ink};--cht:${C.txt}" aria-label="Kanal ${k}${motor ? ', motor' : ''}${rocket ? ', roket' : ''}">${icon(motor ? 'gas' : 'rocket')}<em>${k}</em>${rocket ? '<i class="cnt"></i>' : ''}</button>`;
      }).join('');
      strip.querySelectorAll('.b').forEach(bindBtn);
      strip.classList.toggle('hide', !used.length);
      strip.querySelectorAll('.b.ch').forEach(b => { const cnt = b.querySelector('.cnt'); if (cnt) chEls[+b.dataset.k.slice(1)] = cnt; });
    }
    const mainRocket = $('rocketBtn'), hasMain = !!(st.chInfo[0] && st.chInfo[0].rocket);
    if (mainRocket) { mainRocket.classList.toggle('hide', !hasMain); if (hasMain) chEls[0] = mainRocket.querySelector('.cnt'); }
    refreshChannelHud(true);
  }
  // Parça kopunca kanal listesi değişmişse düğmeler yeniden kurulur.
  function refreshChannelUI() { if (car && car.model && chSignature(car.model.stats) !== chSig) buildChannelUI(); }
  function refreshChannelHud(force) {
    if (!car || !car.model) return;
    for (const k in chEls) {
      const el = chEls[k]; if (!el) continue;
      const n = P.rocketsLeft(car, +k);
      if (!force && el._n === n) continue;
      el._n = n; el.textContent = n; el.parentNode.classList.toggle('empty', n === 0);
    }
  }
  function launchRocket(k) {
    const d = P.fireRocket(car, k); if (!d) return;
    const blk = car.model.blocks.find(b => b.key === d.key); if (!blk) return;
    const w = blockWorld(blk), co = Math.cos(car.a), si = Math.sin(car.a);
    puffs(w.x - co * 14, w.y - si * 14, 4, 10, 110, '#ffe2b0'); spark(w.x - co * 16, w.y - si * 16, 12, '#ffb347', 280);
    cam.shake = Math.max(cam.shake || 0, 2.6); vibrate(22);
    if (window.AudioFX) AudioFX.play('rocket');
    refreshChannelHud();
  }
  // Yanan roketlerin alev ve duman efekti (her roket kendi konumundan)
  function rocketFx(dt) {
    car.rfx = (car.rfx || 0) - dt; if (car.rfx > 0 || !car.rk) return; car.rfx = .035;
    const co = Math.cos(car.a), si = Math.sin(car.a);
    for (const d of car.devs) {
      const r = car.rk[d.key]; if (!r || r.s !== 1 || fx.length > FXMAX - 24) continue;
      const blk = car.model.blocks.find(b => b.key === d.key); if (!blk) continue;
      const w = blockWorld(blk), bx = w.x - co * 21, by = w.y - si * 21;
      fx.push({ kind: 'puff', x: bx, y: by, vx: -co * 110 + rand(-25, 25) + car.vx * .1, vy: -si * 110 + rand(-25, 25), l: .5, max: .5, s: rand(5, 8), gy: -10, tone: Math.random() < .5 ? '#ff9a3a' : '#e8e1d2' });
      fx.push({ x: bx, y: by, vx: -co * 240 + rand(-60, 60), vy: -si * 240 + rand(-60, 60), l: rand(.15, .3), max: .3, c: '#ffd46a', s: rand(2, 3.4), gy: 0 });
    }
  }
  // ======================= v13: BOSS =======================
  const hopV = h => -Math.sqrt(2 * (900 / Math.max(6, car.model.mass)) * h);
  const bossCtx = {
    get car() { return car; }, T: x => T(x), get arena() { return arena; }, blockWorld: b => blockWorld(b), rand,
    hitCar(dmg, srcX) { if ((car.bossCD || 0) > 0 || car.crash) return false; car.bossCD = .6; damageCar(dmg, 'impact', srcX); hitFlash = 1; return true; },
    // Geri tepme: oyunda yerçekimi kuvvet olarak uygulanır (ivme = 900/kütle); bu yüzden sabit hız yerine sıçrama yüksekliği verilir.
    knock(vx, hop, w) { car.vx = vx; car.vy = Math.min(car.vy, hopV(hop)); car.w += w; },
    wave(x, dir, v, dmg, kind, life) { waves.push({ x, dir, v, dmg, kind, l: life, max: life, hit: 0 }); },
    proj(p) { bullets.push(p); },
    spawnZ(type, x) { if (!P.blocked(x, activeLevel, 20)) zombies.push(Zombies.create(x, Math.random() * 999, [type])); },
    zCount: () => zombies.reduce((n, z) => n + (z.alive ? 1 : 0), 0),
    gas(x, l, r, kind) { gas.push({ x, l, r, em: 0, fire: kind === 'fire', ice: kind === 'ice' }); },
    slick(x, w, ice) { barrels.push({ x, alive: 1, fuse: 0, kind: 'slick', w, ice: !!ice, warned: 1 }); },
    dropBarrel(x, kind) { barrels.push({ x, alive: 1, fuse: 0, kind, lean: rand(-.05, .05) }); },
    mine(x) { barrels.push({ x, alive: 1, fuse: 0, kind: 'mine' }); },
    puffs: (...a) => puffs(...a), spark: (...a) => spark(...a), stars: (...a) => stars(...a),
    shake(v) { cam.shake = Math.max(cam.shake || 0, v); },
    sfx(n) { if (window.AudioFX) AudioFX.play(n); },
    warn(text) { popup(car.x + 150, car.y - 130, text, '#ffb27a', 22); },
    reward(ph) { pickups.push({ x: car.x + 420, used: false, kind: 'repair' }, { x: car.x + 580, used: false, kind: ph >= 3 ? 'nitro' : 'fuel' }); },
  };
  function showBossBanner(name) {
    const el = $('banner'); if (!el) return; el.classList.add('hide');
    el.innerHTML = `<div class="sign boss"><small>BOSS SAVAŞI</small><b>${name}</b></div>`; el.classList.remove('long');
    void el.offsetWidth; el.classList.remove('hide');
    clearTimeout(showBanner.t); showBanner.t = setTimeout(() => el.classList.add('hide'), 2700);
  }
  function startBoss(bd) {
    const def = Bosses.TYPES[bd.type]; if (!def) { bossDone = true; return; }
    arena = { x0: car.x - 60, gx: car.x + (bd.arena || 2800), open: 0 };
    boss = Bosses.create(bd.type, car.x + 780); boss.dieT = 0;
    // Arena temizliği: sıradan engeller boss alanına girmez
    const clear = arena.gx + 700;
    nextEnemy = Math.max(nextEnemy, clear); nextHorde = Math.max(nextHorde, clear + 2500); nextBarrel = Math.max(nextBarrel, clear); nextNest = Math.max(nextNest, clear);
    nextMine = Math.max(nextMine, clear); nextPad = Math.max(nextPad, clear); nextSpike = Math.max(nextSpike, clear); nextSlick = Math.max(nextSlick, clear);
    barrels = barrels.filter(b => b.x < car.x + 150 || b.x > arena.gx);
    nests = nests.filter(n => n.x < car.x + 150 || n.x > arena.gx);
    zombies = zombies.filter(z => !z.alive || z.x < car.x + 450);
    pickups.push({ x: car.x + 320, used: false, kind: 'repair' }, { x: car.x + 470, used: false, kind: 'fuel' });
    showBossBanner(def.name); if (window.AudioFX) AudioFX.play('roar'); vibrate([40, 30, 60]);
    const bb = $('bossBar'); if (bb) { bb.classList.remove('hide'); bb.classList.toggle('ph', !!def.phases); $('bossName').textContent = def.name; delete hc.bossFillw; delete hc.bossGhostw; }
  }
  function bossOverlap(b) {
    const r = Bosses.rect(b, T); let pen = 0, n = 0, by = 0;
    for (const blk of car.model.blocks) {
      const w = blockWorld(blk), rad = blk.spec.wheel ? blk.spec.radius : 14;
      if (w.y > r.y0 - rad * .6 && w.y < r.y1 + rad && w.x > r.x0 - rad && w.x < r.x1 + rad) { pen = Math.max(pen, w.x + rad - r.x0); by += w.y; n++; }
    }
    return n ? { pen, by: by / n, r } : null;
  }
  function hurtBoss(dmg, x, y, kind) {
    if (!boss || !boss.alive || boss.state === 'die' || dmg <= 0) return;
    boss.hp = Math.max(0, boss.hp - dmg); boss.hurt = kind === 'bullet' ? .07 : .2;
    if (kind === 'bullet') spark(x, y, 3, '#ffd27a', 150);
    else { popup(x, y - 34, '-' + Math.round(dmg), '#ffe9a0', 20); spark(x, y, 9, '#fff2a0', 270); }
    if (boss.hp <= 0) bossDie();
  }
  function bossDie() {
    if (!boss || boss.state === 'die') return;
    boss.state = 'die'; boss.dieT = 0; boss.tele = null; boss.hp = 0; boss.burst = 0; boss.hurt = 0; boss.vy = 0;
    hitStop = .2; cam.shake = Math.max(cam.shake || 0, 14); vibrate([80, 40, 120]);
    waves = []; bullets = bullets.filter(b => b.own); gas = gas.filter(q => q.fire && false);
    if (window.AudioFX) AudioFX.play('bossdown');
    popup(car.x + 160, car.y - 140, 'BOSS YENİLDİ!', '#ffe27a', 30);
  }
  function finishBoss() {
    const b = boss, r = Bosses.rect(b, T), cx = r.cx, cy = r.cy;
    boomAt(cx, cy, 150, 1, 'boss'); boomAt(cx - 50, cy + 20, 110, .7, 'boss'); gore(cx, cy, 22); stars(cx, cy - 20, 14, 360);
    for (let i = 0; i < 12; i++) chunks.push({ x: cx + rand(-40, 40), y: cy + rand(-40, 30), vx: rand(-260, 260), vy: -rand(120, 460), a: rand(0, 6), w: rand(-10, 10), s: rand(5, 9), kind: i % 3 ? 'plate' : 'half', c1: '#7a838a', c2: '#2c3236', mat: 'iron', life: rand(6, 9), max: 9 });
    bonusCoins += b.def.reward; kills += 8;
    popup(cx, r.y0 - 50, '+' + b.def.reward + ' FN', '#ffe27a', 26);
    for (let i = 0; i < 3; i++) pickups.push({ x: car.x + 360 + i * 150, used: false, kind: ['repair', 'fuel', 'nitro'][i] });
    boss.alive = 0; bossDone = true; arena.open = .001; boss = null;
    const bb = $('bossBar'); if (bb) bb.classList.add('hide');
    if (window.AudioFX) AudioFX.play('success');
  }
  function bossContact(b) {
    const d = b.def; b.ov = null; if (b.state === 'die' || !b.shown) return;
    const ov = bossOverlap(b); b.ov = ov; if (!ov) return;
    const r = ov.r, hy = ov.by;
    if (d.kind === 'air') {
      if (b.state === 'kami') { boomAt(b.x, b.y, 155, 1.15, 'boss'); bossDie(); return; }
      if ((car.bossRamCD || 0) <= 0) {
        car.bossRamCD = .8; const rel = Math.abs(car.vx - b.vx), power = rel + Math.max(0, car.model.mass - 10) * 12 + (car.model.stats.crush || 0) * 90;
        hurtBoss(clamp(Math.round(power / 40), 3, 16) * d.ram * (b.state === 'dive' ? 1.25 : 1), b.x, b.y, 'ram');
        b.vy = -220; b.vx += 140; car.vx *= .75; car.vy -= 30; bossCtx.hitCar(d.touch, b.x); stars(b.x, b.y, 6, 240); cam.shake = Math.max(cam.shake, 7);
      }
      return;
    }
    // zemin boss'ları katıdır: araç dışarı itilir
    if (car.x < r.cx) car.x -= Math.min(ov.pen, 50) * .9;
    const rel = car.vx - (b.vx || 0);
    if (rel > 60 && (car.bossRamCD || 0) <= 0) {
      car.bossRamCD = .55;
      const power = rel + Math.max(0, car.model.mass - 10) * 12 + (car.model.stats.crush || 0) * 90;
      let dmg = clamp(Math.round(power / 46), 2, 18) * d.ram * (b.stunMul || 1);
      if (b.type === 'bus' && hy > T(b.x) - 64) dmg *= 1.5; // arka kapı zayıf nokta
      hurtBoss(dmg, r.x0, hy, 'ram');
      car.vx = -Math.max(50, rel * .3); car.vy = Math.min(car.vy, hopV(14)); car.w -= .3;
      cam.shake = Math.max(cam.shake || 0, 6 + dmg * .3); hitStop = Math.min(.1, .04 + dmg * .004); vibrate(40);
      stars(r.x0, hy, 5, 220); puffs(r.x0, hy, 2, 10, 80, '#cbb98a'); if (window.AudioFX) AudioFX.play('impact');
      if (b.state !== 'stun' && b.state !== 'recover') damageCar(d.touch, 'impact', car.x + 20);
    } else if (car.x < r.cx) car.vx = Math.min(car.vx, Math.max(0, b.vx || 0) * .9);
  }
  function updateWaves(dt) {
    for (const w of waves) {
      w.l -= dt; w.x += w.dir * w.v * dt;
      if (fx.length < FXMAX - 12 && Math.random() < dt * 22) puffs(w.x + rand(-30, 20), T(w.x) - 4, 1, rand(7, 12), 60, w.kind === 'ice' ? '#e6f6ff' : '#cbb98a');
      if (!w.hit && Math.abs(car.x - w.x) < 66 && car.y + car.model.bottom > T(car.x) - 36 && !car.crash) {
        w.hit = 1;
        if (bossCtx.hitCar(w.dmg, w.x)) { car.vy = Math.min(car.vy, hopV(38)); car.vx *= .6; car.w += rand(-1, 1); if (w.kind === 'ice') { car.freezeT = 2.6; popup(car.x, car.y - 80, 'DONDU!', '#bfe9ff', 18); } }
      }
      for (const z of zombies) if (z.alive && Math.abs(z.x - w.x) < 34) { z.hp = 0; killZombie(z, w.x); }
    }
    waves = waves.filter(w => w.l > 0);
  }
  function updateBoss(dt) {
    const bd = activeLevel?.boss; if (!bd) return;
    if (!boss && !bossDone && !car.crash && car.x >= bd.at * activeLevel.goalX) startBoss(bd);
    if (!arena) return;
    car.bossCD = Math.max(0, car.bossCD - dt); car.bossRamCD = Math.max(0, car.bossRamCD - dt); car.gateCD = Math.max(0, car.gateCD - dt); car.freezeT = Math.max(0, car.freezeT - dt);
    if (boss) {
      if (boss.state === 'die') {
        boss.dieT += dt / 1.7;
        if (boss.def.kind === 'air') { boss.vy += 700 * dt; boss.y += boss.vy * dt; boss.x += boss.vx * dt * .5; if (boss.y > T(boss.x) - 30) { boss.y = T(boss.x) - 30; boss.dieT = Math.max(boss.dieT, 1); } }
        if (fx.length < FXMAX - 20 && Math.random() < .5) { const r = Bosses.rect(boss, T); puffs(r.cx + rand(-30, 30), r.cy + rand(-30, 20), 1, rand(10, 18), 40, Math.random() < .5 ? '#3a3631' : '#ff9a3a'); }
        if (boss.dieT >= 1) finishBoss();
      } else {
        bossContact(boss); Bosses.update(boss, dt, bossCtx);
        if (boss.crash && boss.state !== 'die') { boomAt(boss.x, T(boss.x) - 20, 150, 1.1, 'boss'); bossDie(); }
      }
    }
    // Arena kapısı: boss yenilene kadar yol kapalı
    if (arena.open < .5) {
      const fxx = Math.max(...car.model.blocks.map(b => b.x)) + 18, lim = arena.gx - 22;
      if (car.x + fxx > lim) {
        car.x = lim - fxx;
        const height = T(car.x) - (car.y + car.model.bottom);
        if (height > 45 && !(car.stall > 0) && !car.crash) {
          car.stall = 1.6; car.vx = -150; car.vy = Math.max(car.vy, 60); car.w -= .35;
          popup(car.x - 40, car.y - 60, 'KAPIYA TAKILDIN! DÜŞÜYORSUN', '#ffb27a', 18);
          cam.shake = Math.max(cam.shake || 0, 6); stars(arena.gx, car.y, 5, 200); if (window.AudioFX) AudioFX.play('metalbreak');
        }
        if (car.vx > 90 && car.gateCD <= 0) { car.gateCD = .5; damageCar(Math.min(7, car.vx * .014), 'impact', car.x + 24); cam.shake = Math.max(cam.shake || 0, 5); stars(arena.gx, T(arena.gx) - 60, 4, 200); if (window.AudioFX) AudioFX.play('metalbreak'); }
        car.vx = Math.min(car.vx, car.stall > 0 ? -60 : 0);
      }
    }
    if (arena.open > 0 && arena.open < 1) arena.open = Math.min(1, arena.open + dt * .7);
    updateWaves(dt);
    if (boss) { const f = clamp(boss.hp / boss.max, 0, 1) * 100; setHud('bossFill', 'w', f.toFixed(1) + '%'); setHud('bossGhost', 'w', f.toFixed(1) + '%'); }
  }
  // Otomatik taret: en yakın zombi / nişancı / uzaktaki varili seçer, hedefi önceden kestirip ateş eder.
  function updateTurrets(dt) {
    if (!car.model.stats.turret) return;
    car.aim = car.aim || {}; car.tcd = car.tcd || {}; car.tflash = car.tflash || {};
    for (const blk of car.model.blocks) {
      if (!blk.spec.turret) continue;
      const k = blk.key, w = blockWorld(blk), px = w.x, py = w.y + 1;
      car.tflash[k] = Math.max(0, (car.tflash[k] || 0) - dt); car.tcd[k] = Math.max(0, (car.tcd[k] || 0) - dt);
      let best = null, bs = 1e9;
      const pick = (tx, ty, score) => { if (score < bs) { bs = score; best = { tx, ty }; } };
      for (const z of zombies) { if (!z.alive) continue; const d = Math.abs(z.x - px), ty = T(z.x) - 28; if (d < 560 && Math.abs(ty - py) < 300) pick(z.x, ty, d); }
      for (const n of nests) { if (!n.alive) continue; const K = Hazards.KIND[n.kind] || Hazards.KIND.hut, d = Math.abs(n.x - px); if (d < 760) pick(n.x, n.gy - K.h * .6, d * .8); }
      for (const b of barrels) { if (!b.alive || b.fuse || b.kind === 'mine' || inert(b.kind)) continue; const d = b.x - px; if (d > 230 && d < 620 && b.x > car.x + 200) pick(b.x, T(b.x) - 17, d * .9); }
      if (boss && boss.alive && boss.state !== 'die' && boss.shown) { const r = Bosses.rect(boss, T), d = Math.abs(r.cx - px); if (d < 840 && r.x1 > px - 40) pick(r.cx, r.cy, d * .65); }
      let want = 0;
      if (best) { const d = Math.hypot(best.tx - px, best.ty - py), t = d / 950; want = Math.atan2(best.ty - car.vy * t * .6 - py, best.tx - car.vx * t * .6 - px) - car.a; }
      const cur = car.aim[k] || 0, diff = Math.atan2(Math.sin(want - cur), Math.cos(want - cur));
      car.aim[k] = cur + diff * Math.min(1, dt * 12);
      if (best && Math.abs(diff) < .14 && car.tcd[k] <= 0) {
        const wa = car.aim[k] + car.a, ca = Math.cos(wa), sa = Math.sin(wa);
        bullets.push({ x: px + ca * 20, y: py + sa * 20, vx: ca * 950 + car.vx * .6, vy: sa * 950 + car.vy * .6, l: 1.1, own: 1 });
        car.tcd[k] = .27; car.tflash[k] = .05; spark(px + ca * 22, py + sa * 22, 2, '#bff3ff', 120);
        if (window.AudioFX) AudioFX.play('gun');
      }
    }
  }
  // ---- v14: elle sökme. Araçta bir parçaya dokun/tıkla: balon patlar, diğerleri sökülür. ----
  const HANDS = new Set(['balloon', 'umbrella', 'rocket', 'fan', 'plane', 'jet', 'engine', 'spike', 'spring', 'plate', 'turret', 'repair']);
  // Sökülünce kargo düşecek ya da araç hareketsiz kalacaksa izin verilmez.
  function safeToRemove(blk) {
    const grid = Builder.clone(car.model.grid); grid[blk.r][blk.c] = null;
    const main = Builder.connectedComponents(grid).sort((a, b) => Builder.groupScore(b) - Builder.groupScore(a))[0] || [];
    if (!main.some(q => q.id === 'cargo')) return 'KARGO DÜŞER!';
    const only = grid.map((row, r) => row.map((id, c) => main.some(q => q.r === r && q.c === c) ? id : null));
    return Builder.canMove(Builder.compile(only, { cols: car.model.cols, rows: car.model.rows }).stats) ? '' : 'ARAÇ HAREKETSİZ KALIR!';
  }
  function handRemove(blk) {
    const w = blockWorld(blk);
    if (!HANDS.has(blk.id)) { popup(w.x, w.y - 30, 'BU PARÇA SÖKÜLEMEZ', '#ffd9a0', 14); return false; }
    const why = safeToRemove(blk);
    if (why) { popup(w.x, w.y - 30, why, '#ffb0a0', 16); return false; }
    breakBlock(blk.key, true); vibrate(20);
    return true;
  }
  function popBalloon() {
    const list = car.model.blocks.filter(b => b.id === 'balloon').sort((a, b) => a.y - b.y);
    for (const b of list) if (handRemove(b)) return;
  }
  function tapCar(sx, sy) {
    if (mode !== 'run' || paused || car.crash) return;
    const x = sx / S + cam.x, y = (sy - VOY) / S + cam.y;
    let best = null, bd = 1e9;
    for (const b of car.model.blocks) {
      const w = blockWorld(b);
      // balonun görseli hücresinin üstünde durur
      const d = b.id === 'balloon' ? Math.min(Math.hypot(x - w.x, y - w.y), Math.hypot(x - w.x, y - (w.y - 30)) - 10) : Math.hypot(x - w.x, y - w.y);
      const reach = b.id === 'balloon' ? 30 : 24;
      // sökülebilen parçalar, komşu çerçevelere göre hafif öncelikli
      const score = d - (HANDS.has(b.id) ? 6 : 0);
      if (d < reach && score < bd) { bd = score; best = b; }
    }
    if (best) handRemove(best);
  }
  cv.addEventListener('pointerdown', e => { if (mode === 'run') { e.preventDefault(); const r = cv.getBoundingClientRect(); tapCar(e.clientX - r.left, e.clientY - r.top); } });
  addEventListener('keydown', e => { if (mode === 'run' && !paused && !e.repeat && e.key.toLowerCase() === 'x' && car && !car.crash) popBalloon(); });
  const blockPower = id => { const b = Builder.BLOCKS[id]; return b ? b.material : 'wood'; };
  function breakBlock(key, byHand) {
    if (!car?.model) return;
    const oldModel = car.model, broken = oldModel.blocks.find(b => b.key === key);
    if (!broken) return;
    const grid = Builder.clone(oldModel.grid); grid[broken.r][broken.c] = null;
    if (broken.id === 'cargo') car.cargoLost = true;
    const groups = Builder.connectedComponents(grid);
    const main = groups.slice().sort((a, b) => Builder.groupScore(b) - Builder.groupScore(a))[0] || [];
    const keep = new Set(main.map(cell => cell.r * oldModel.cols + cell.c));
    for (const group of groups) for (const cell of group) {
      const cellKey = cell.r * oldModel.cols + cell.c;
      if (!keep.has(cellKey)) {
        if (cell.id === 'cargo') car.cargoLost = true;
        const detached = oldModel.blocks.find(b => b.key === cellKey);
        if (detached) debris.push({ kind: 'block', blockId: detached.id, x: car.x + detached.x * Math.cos(car.a) - detached.y * Math.sin(car.a), y: car.y + detached.x * Math.sin(car.a) + detached.y * Math.cos(car.a), vx: car.vx * .35 + rand(-100, 100), vy: car.vy * .25 - rand(65, 145), a: car.a, w: rand(-5, 5), life: 8 });
        grid[cell.r][cell.c] = null;
      }
    }
    const model = Builder.compile(grid, { cols: oldModel.cols, rows: oldModel.rows, cellSize: oldModel.cellSize, chans: oldModel.chans });
    const dx = model.center.x - oldModel.center.x, dy = model.center.y - oldModel.center.y;
    const co = Math.cos(car.a), si = Math.sin(car.a);
    car.x += dx * co - dy * si; car.y += dx * si + dy * co;
    const previousHP = car.blockHP || {};
    car.model = model;
    car.lost = (car.lost || 0) + oldModel.blocks.length - model.blocks.length - (byHand ? 1 : 0);
    car.blockHP = Object.fromEntries(model.blocks.map(b => [b.key, previousHP[b.key] == null ? b.hp : previousHP[b.key]]));
    if (!model.stats.cargo) car.cargoLost = true;
    const upg = upgMul();
    car.power = model.stats.power * upg; car.air = model.stats.air * upg; car.devs = P.buildDevs(model, upg);
    if (!Builder.canMove(model.stats)) car.crash = true;
    refreshChannelUI();
    const rx = broken.x - dx, ry = broken.y - dy, bx = car.x + rx * co - ry * si, by = car.y + rx * si + ry * co, mat = blockPower(broken.id);
    if (mat === 'cloth') { for (let i = 0; i < 9; i++) fx.push({ kind: 'plank', x: bx, y: by - 14, vx: rand(-140, 140), vy: rand(-200, 20), l: rand(.6, 1), max: 1, s: rand(2.5, 4), gy: 260, rot: rand(0, 6), spin: rand(-10, 10), c: ['#ff6b5e', '#ffd23a', '#4db8ff', '#7fe05a'][i % 4] }); puffs(bx, by - 14, 2, 8, 70); }
    else if (mat === 'wood' || mat === 'cargo') { shed(broken, 9, 3, 1.25, { x: bx, y: by }); splinters(bx, by, 4); puffs(bx, by, 2, 9, 80); }
    else { shed(broken, 8, 3, 1.25, { x: bx, y: by }); spark(bx, by, 12, '#dfe6ea', 240); puffs(bx, by, 2, 9, 80, '#cfd6da'); }
    if (window.AudioFX) AudioFX.play(mat === 'wood' || mat === 'cargo' ? 'woodbreak' : 'metalbreak');
    popup(bx, by - 22, broken.id === 'cargo' ? 'KARGO DÜŞTÜ!' : mat === 'cloth' ? 'PAT!' : byHand ? 'SÖKÜLDÜ' : 'PARÇA KOPTU', broken.id === 'cargo' ? '#ffb77b' : '#ffffff', 15);
    // Kullanılmamış roket parçalanınca patlar ve komşu bloklara zarar verir.
    if (!byHand && broken.id === 'rocket' && !(car.rk && car.rk[key])) {
      blast(bx, by, 70, .4); spark(bx, by, 16, '#ffb347', 300); puffs(bx, by, 3, 12, 110, '#ff8a2e'); popup(bx, by - 40, 'ROKET PATLADI!', '#ffb27a', 17);
      for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (car?.model) damageBlock((broken.r + dr) * oldModel.cols + broken.c + dc, 9 * dmgMul());
    }
  }
  function damageBlock(key, amount) {
    if (!sv.cfg.partDamage || !car?.model || !Number.isFinite(amount) || amount <= 0) return;
    const block = car.model.blocks.find(b => b.key === key); if (!block) return;
    const hp = car.blockHP[key] == null ? block.hp : car.blockHP[key];
    if (hp <= 0) return;
    if (block.id === 'cargo' && amount > 0) car.cargoOk = false;
    const after = Math.max(0, hp - amount);
    car.blockHP[key] = after;
    if (after > 0) {
      // Her darbe kıymık koparır; yapısal eşiklerde (%66, %33) iri parçalar düşer.
      if (amount >= 1.2 || Math.random() < .5) shed(block, clamp(Math.round(amount / 3.2), 1, 3), 0, clamp(amount / 8, .5, 1.5));
      for (const th of [.66, .33]) if (hp / block.hp > th && after / block.hp <= th) {
        shed(block, 3, 2, 1.1); const q = blockWorld(block); spark(q.x, q.y, 6, '#ffe6a8', 150);
        if (window.AudioFX) AudioFX.play('crack');
      }
    }
    if (after <= 0) breakBlock(key);
  }
  function damageCar(amount, source = 'impact', impactX = car.x + 20) {
    if (amount <= 0 || !car || mode !== 'run') return;
    const protection = 1 - Math.min(.35, (car.model?.stats.shield || 0) * .09);
    const reduction = (1 - .055 * lvOf('armor')) / Math.max(.55, car.model?.stats?.armorMul || 1);
    const d = amount * reduction * protection;
    if (window.AudioFX) AudioFX.play(source === 'door' ? 'warning' : 'impact');
    if (cam) cam.shake = Math.max(cam.shake || 0, source === 'door' ? 3.5 : 4.5);
    car.health = Math.max(0, car.health - d * .72);
    hitFlash = Math.min(1, hitFlash + Math.max(.35, d / 16));
    vibrate(source === 'door' ? 30 : 42);
    const side = impactX < car.x - 12 ? -1 : 1;
    const candidates = (car.model?.blocks || []).filter(b => !b.spec.wheel && (car.blockHP[b.key] ?? 0) > 0).sort((a, b) => side > 0 ? b.x - a.x : a.x - b.x);
    const pool = candidates.slice(0, 3);
    const target = (Math.random() < .5 ? pool[0] : pool[Math.floor(Math.random() * pool.length)]) || car.model?.blocks.find(b => b.id === 'cargo');
    car.hitSide = -side;
    if (target) damageBlock(target.key, d * (source === 'door' ? 2.15 : 1.05));
    if (car.health <= 0) car.crash = true;
  }
  // ---- Zombiler: yürür, hızlı geçersen ezilir, yavaşlarsan ısırır ----
  function killZombie(z, blastX) {
    if (!z || !z.alive) return;
    z.alive = 0; kills++;
    if (z.type === 'bomber' && !z.boomed) { z.boomed = 1; boomAt(z.x, T(z.x) - 24, 115, .5); popup(z.x, T(z.x) - 90, 'BOMBACI PATLADI!', '#ffb27a', 16); }
    combo = comboT > 0 ? combo + 1 : 1; comboT = 3.4; bestCombo = Math.max(bestCombo, combo);
    const gain = Math.round(6 * (1 + Math.min(combo - 1, 6) * .3)); bonusCoins += gain;
    const gy = T(z.x), spec = Zombies.TYPES[z.type] || Zombies.TYPES.walker;
    popup(z.x, gy - 70, '+' + gain + ' FN' + (combo > 1 ? '  x' + combo : ''), '#d6ff8a', 17);
    if (window.AudioFX) AudioFX.play('splat');
    // Çizgi film efekti: zombi havaya fırlar, yıldızlar ve beyaz bulutlar çıkar.
    debris.push({ kind: 'zombie', ztype: z.type, x: z.x, y: gy, vx: blastX != null ? Math.sign(z.x - blastX || 1) * rand(160, 300) : Math.max(90, car.vx * .85) / Math.sqrt(spec.mass) + rand(-30, 40), vy: -rand(blastX != null ? 380 : 260, blastX != null ? 560 : 380) / Math.sqrt(spec.mass), a: 0, w: rand(4, 8) / Math.sqrt(spec.mass), life: 2.2, phase: z.phase, dir: Math.sign(car.x - z.x) || 1, scale: spec.scale });
    gore(z.x, gy - 32, Math.round(8 + spec.mass * 3)); puffs(z.x, gy - 8, 2, 7 + spec.mass, 70, '#8d8574');
  }
  function gore(x, y, n) {
    for (let i = 0; i < n && fx.length < FXMAX; i++) fx.push({ x, y, vx: car.vx * .35 + rand(-130, 130), vy: rand(-240, 40), l: rand(.3, .65), max: .65, c: i % 3 ? '#4b5a1e' : '#5c1f16', s: rand(2, 5), gy: 800 });
  }
  function updateEnemies(dt) {
    const rules = activeLevel?.zombies || { density: .55, types: ['walker', 'runner', 'fatty'], safeStart: 620 };
    while (nextEnemy < car.x + VW / S + 750) {
      const seed = (activeLevel?.seed || 876) + Math.floor(nextEnemy / 23);
      const n = 1 + Math.floor((Math.sin(seed * 12.9898) * .5 + .5) * (1 + rules.density * 5));
      for (let i = 0; i < Math.min(n, 6); i++) { const zx = nextEnemy + i * (35 + (i % 3) * 14); if (!P.blocked(zx, activeLevel, 24)) zombies.push(Zombies.create(zx, seed + i * 7.1, rules.types)); }
      nextEnemy += 430 + Math.abs(Math.sin(seed * 4.17)) * (850 - rules.density * 330);
    }
    if (car.x + VW / S + 200 > nextHorde) {
      for (let i = 0; i < 6 + (activeLevel?.world || 1) * 2; i++) if (!P.blocked(nextHorde + i * 30, activeLevel, 24)) zombies.push(Zombies.create(nextHorde + i * 30, nextHorde + i * 13.7, rules.types));
      if (Math.random() < .7) placeBarrels(nextHorde + 40, Math.random() < .4 ? 2 : 1);
      popup(car.x + 180, car.y - 110, 'SÜRÜ YAKLAŞIYOR', '#ff8a6a', 22);
      nextHorde += 3800;
    }
    const xs = car.model.blocks.map(b => b.x), rear = Math.min(0, ...xs) - 20, front = Math.max(0, ...xs) + 20;
    for (const z of zombies) {
      if (!z.alive) continue;
      const spec = Zombies.update(z, dt), dx = z.x - car.x;
      if (activeLevel?.chasm && P.inPit(z.x, activeLevel)) { z.alive = 0; z.fell = 1; puffs(z.x, T(z.x) - 120, 2, 8, 40, '#8d8574'); continue; }
      if (spec.spit) {
        z.spitCD = (z.spitCD == null ? 1.2 : z.spitCD) - dt;
        if (z.spitCD <= 0 && Math.abs(dx) > 120 && Math.abs(dx) < 560) { spit(z); z.spitCD = 2.3 + rand(0, .9); }
        if (Math.abs(dx) > 320 && Math.abs(dx) < 800) { z.x -= Math.sign(dx) * z.spd * dt; continue; }
        if (Math.abs(dx) <= 320 && Math.abs(dx) > 130) continue;
      }
      if (spec.bomber && Math.abs(dx) < 62 && car.y + car.model.bottom > T(z.x) - 90) { z.alive = 0; z.boomed = 1; boomAt(z.x, T(z.x) - 24, 120, .8); popup(z.x, T(z.x) - 90, 'BOMBACI!', '#ffb27a', 20); continue; }
      const near = dx > rear - 10 && dx < front + 10 && car.y + car.model.bottom > T(car.x) - 55 * spec.scale;
      const speedNow = Math.abs(car.vx);
      const impactPower = speedNow + Math.max(0, car.model.mass - 10) * 12 + (car.model.stats.crush || 0) * 90;
      const closing = car.vx * dx > 0 || Math.abs(dx) < 20, drag = spec.mass / (spec.mass + car.model.mass);
      if (near && closing && z.jump < .32 && speedNow > 105 && z.hitCD <= 0 && z.sh > 0) {
        // Kalkan çarpmayı emer: kalkan kırılır, araç yavaşlar; zombi ikinci çarpmada ezilir.
        z.sh = 0; z.hitCD = .5; car.vx *= .8; car.vy -= 36; cam.shake = Math.max(cam.shake, 3.4); hitStop = .05; vibrate(20); shieldBreak(z); continue;
      }
      if (near && closing && z.jump < .32 && speedNow > 105 && z.hitCD <= 0) {
        z.hp = Math.max(0, z.hp - Math.max(1, Math.floor(impactPower / Math.max(100, spec.threshold)))); z.hitCD = .42;
        // Ağırlık: momentum kaybı, burun kalkması, sarsıntı ve kısa vuruş donması.
        car.vx *= 1 - Math.min(.55, drag * (z.hp <= 0 ? .8 : 1.6));
        car.vy -= spec.mass * 11; car.w -= spec.mass * .05 * Math.sign(car.vx);
        cam.shake = Math.max(cam.shake, spec.mass * 1.3);
        hitStop = Math.min(.09, spec.mass * .012); vibrate(Math.round(12 + spec.mass * 8));
        if (z.hp <= 0) { killZombie(z); continue; }
        damageCar(spec.damage * .7, 'impact', car.x + (dx > 0 ? 20 : -20)); gore(z.x, T(z.x) - 40, 5);
      }
      if (near && closing) car.vx *= 1 - Math.min(.6, drag * 2.5) * dt;
      if (near) {
        if (z.bite <= 0 && z.jump < .75) {
          z.bite = z.type === 'runner' ? .72 : 1;
          const shield = car.model.stats.shield || 0;
          damageCar(spec.damage * (shield ? Math.max(.28, 1 - shield * .48) : 1), 'door', car.x + (dx > 0 ? 20 : -20));
          car.doorThreat = 1;
        }
      } else if (dx > 40 && dx < 420) z.x -= z.spd * dt; else if (dx < -40 && dx > -420) z.x += z.spd * dt;
    }
    zombies = zombies.filter(z => z.x > car.x - 600 && (z.alive || z.x > car.x - 100));
  }

  function update(dt) {
    const oldX = car.x;
    const boostBeforeStep = car.boosting;
    const prevA = car.a;
    // v13: kanal girdileri (1-6) ve roket ateşi (her basış, kanaldaki sıradaki tek roketi ateşler)
    const chIn = car.chIn;
    for (let k = 1; k <= 6; k++) chIn[k] = !!inp['c' + k];
    for (let k = 0; k <= 6; k++) { const kk = k === 0 ? 'rocket' : 'c' + k, down = !!inp[kk]; if ((down && !car.chPrev[k]) || fireLatch[kk]) launchRocket(k); fireLatch[kk] = 0; car.chPrev[k] = down; }
    const stepIn = { gas: inp.gas, brake: inp.brake, tl: inp.tl, tr: inp.tr, boost: inp.boost, ch: chIn };
    for (let i = 0; i < 4; i++) {
      const result = P.step(car, stepIn, dt / 4, { boost: car.boostPower, suspension: 1 + .11 * lvOf('suspension'), traction: 1 + .1 * lvOf('tires'), steering: 1 + .035 * lvOf('tires') });
      if (result?.invalid) { car.crash = true; break; }
      for (const hit of (result?.hits || [])) damageBlock(hit.key, hit.amount);
    }
    // Havada takla ve uzun atlayış bonusu
    if (!car.ground) { car.airRot = (car.airRot || 0) + (car.a - prevA); car.airT = (car.airT || 0) + dt; }
    else {
      if ((car.airT || 0) > .5 && !car.crash) {
        const flips = Math.floor(Math.abs(car.airRot) / 5.6);
        if (flips > 0) { flipTotal += flips; const gain = 25 * flips; bonusCoins += gain; popup(car.x, car.y - 70, 'TAKLA x' + flips + '  +' + gain + ' FN', '#9fe8ff', 20); stars(car.x, car.y - 20, 6, 220); if (window.AudioFX) AudioFX.play('combo'); }
        else if (car.airT > 1.5) { const gain = Math.round(car.airT * 8); bonusCoins += gain; popup(car.x, car.y - 70, 'UZUN ATLAYIŞ +' + gain + ' FN', '#c9f0ff', 16); }
      }
      car.airRot = 0; car.airT = 0;
    }
    if (car.boosting && !boostBeforeStep && window.AudioFX) AudioFX.play('boost');
    rocketFx(dt);
    refreshChannelHud();
    landingCD = Math.max(0, landingCD - dt);
    car.doorThreat = Math.max(0, (car.doorThreat || 0) - dt * 1.8);
    if (car.impact > 180 && landingCD <= 0) { damageCar(Math.min(16, (car.impact - 150) * .025 / (1 + .14 * lvOf('suspension'))), 'impact', car.x + 12); cam.shake = Math.max(cam.shake || 0, Math.min(8, car.impact * .018)); puffs(car.x, car.y + 18, 3, 10, 120); stars(car.x, car.y + 8, 3, 160); landingCD = .55; }
    car.impact *= .35;
    smokeClock -= dt;
    if (car.health < 34 && smokeClock <= 0 && fx.length < FXMAX - 20) {
      smokeClock = .14; fx.push({ kind: 'puff', x: car.x - 20, y: car.y - 30, vx: rand(-22, 5), vy: rand(-52, -26), l: .9, max: .9, s: rand(5, 8), gy: -6, tone: '#aab2b6' });
    }
    dist = Math.max(0, (car.x - 100) / 40);
    comboT = Math.max(0, comboT - dt); if (comboT <= 0) combo = 0;
    hitFlash = Math.max(0, hitFlash - dt * 2.4);
    for (const q of popups) { q.l -= dt; q.y -= 34 * dt; } popups = popups.filter(q => q.l > 0);
    dustClock -= dt;
    if (car.ground && Math.abs(car.vx) > 170 && dustClock <= 0 && fx.length < FXMAX - 30) {
      dustClock = .07; const co = Math.cos(car.a), si = Math.sin(car.a);
      fx.push({ kind: 'puff', x: car.x - 30 * co - 17 * si, y: car.y - 30 * si + 17 * co, vx: -Math.abs(car.vx) * .1 + rand(-14, 6), vy: rand(-30, -8), l: .5, max: .5, s: rand(4, 7), gy: -14, tone: '#f4f0e0' });
    }
    if (car.model.stats.repair) {
      car.repT = (car.repT || 0) - dt;
      if (car.repT <= 0) {
        car.repT = .6; const n = car.model.stats.repair;
        const hurt = car.model.blocks.filter(b => (car.blockHP[b.key] ?? b.hp) < b.hp).sort((a, b) => (car.blockHP[a.key] ?? a.hp) / a.hp - (car.blockHP[b.key] ?? b.hp) / b.hp)[0];
        if (hurt) { car.blockHP[hurt.key] = Math.min(hurt.hp, (car.blockHP[hurt.key] ?? hurt.hp) + 2.4 * n); const q = blockWorld(hurt); spark(q.x, q.y, 3, '#9de2a4', 90); }
        car.health = Math.min(100, car.health + .35 * n);
      }
    }
    updateEnemies(dt);
    if (car.cargoLost) { over(); return; }
    updateHazards(dt);
    if (car.cargoLost) { over(); return; }
    updateBoss(dt);
    // Geri giderken sol sınır: yolun başı; boss savaşında arenanın arka tarafı.
    const back = arena && arena.open < .5 ? Math.max(60, arena.x0 - 500) : 60;
    if (car.x < back) { car.x = back; car.vx = Math.max(0, car.vx); }
    car.ceilCD = Math.max(0, (car.ceilCD || 0) - dt);
    if (car.ceilHit && !car.ceilCD && !car.ground) { car.ceilCD = 4; popup(car.x, car.y - 70, 'UÇUŞ TAVANI', '#cfe9ff', 16); }

    while (nextPickup < car.x + W / S + 500) { const roll = Math.random(); while (P.blocked(nextPickup, activeLevel, 60)) nextPickup += 220; pickups.push({ x: nextPickup, used: false, kind: roll < .36 ? 'repair' : roll < .68 ? 'fuel' : 'nitro' }); nextPickup += rand(1250, 1800); }
    for (const p of pickups) if (!p.used && Math.abs(p.x - car.x) < 55 && car.y + car.model.bottom > T(p.x) - 70) {
      p.used = true;
      if (window.AudioFX) AudioFX.play('pickup');
      const py = T(p.x) - 34;
      if (p.kind === 'repair') {
        car.health = Math.min(100, car.health + 18);
        const damaged = car.model.blocks.filter(b => (car.blockHP[b.key] ?? b.hp) < b.hp).sort((a, b) => (car.blockHP[a.key] ?? a.hp) / a.hp - (car.blockHP[b.key] ?? b.hp) / b.hp)[0];
        if (damaged) car.blockHP[damaged.key] = Math.min(damaged.hp, (car.blockHP[damaged.key] ?? damaged.hp) + 28);
        popup(p.x, py - 20, 'ONARIM', '#c9ffb0', 15); spark(p.x, py, 10, '#9de2a4', 170);
      }
      else if (p.kind === 'nitro') { car.boost = Math.min(boostMax, car.boost + 1.4); popup(p.x, py - 20, 'NİTRO', '#b0e6ff', 15); spark(p.x, py, 10, '#65d6ec', 150); }
      else { car.fuel = Math.min(fuelMax, car.fuel + 4); popup(p.x, py - 20, 'YAKIT', '#fff0a0', 15); spark(p.x, py, 8, '#ffe27a', 140); }
      stars(p.x, py, 5, 200);
    }
    for (const d of debris) {
      d.vy += (d.kind === 'zombie' ? 900 : 850) * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.a += d.w * dt; d.life -= dt;
      const ground = T(d.x) - (d.kind === 'block' ? 4 : 0);
      if (d.y > ground) { if (d.kind === 'zombie' && d.vy > 160) puffs(d.x, ground, 2, 7, 50, '#8d8574'); d.y = ground; d.vy *= -.24; d.vx *= .72; d.w *= d.kind === 'zombie' ? .4 : .7; }
    }
    for (const f of fx) { f.vy += (f.gy || 0) * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.l -= dt; if (f.spin) f.rot += f.spin * dt; }
    debris = debris.filter(d => d.life > 0); fx = fx.filter(f => f.l > 0);
    pickups = pickups.filter(p => !p.used && p.x > car.x - 500);

    const lead = car.vx < -40 ? .55 : .29 + clamp(Math.max(0, car.vx) / 8000, 0, .11);
    const targetCamX = car.x - lead * VW / S;
    cam.x += (targetCamX - cam.x) * Math.min(1, dt * (car.vx < -40 ? 3 : 8));
    cam.y += (car.y - .55 * VH / S - cam.y) * Math.min(1, dt * 4);
    cam.shake = Math.max(0, (cam.shake || 0) - dt * 19);
    if (window.AudioFX) AudioFX.updateEngine(car.rpm, speed(), mode === 'run' && !paused, car.boosting);
    const sp = speed();
    car.gear = clamp(1 + Math.floor(Math.abs(car.vx) / 155), 1, 6);
    const targetRPM = clamp(900 + (Math.abs(car.vx) % 155) * 18 + (car.driving ? 900 : 0) + (car.boosting ? 800 : 0), 850, 7600);
    car.rpm += (targetRPM - car.rpm) * Math.min(1, dt * 5);
    if (sp > 25 || car.x > 125) runStarted = 1;
    idle = runStarted && sp < 10 ? idle + dt : 0;
    if (activeLevel?.chasm && !car.crash) {
      const q = P.chasmAt(car.x, activeLevel);
      if (q && P.inPit(car.x, activeLevel) && car.y > T(car.x) - P.chasmOffset(car.x, activeLevel) - 30 + q.depth * .38) { car.crash = true; car.fell = 1; car.health = 0; popup(car.x, car.y - 120, 'UÇURUMA DÜŞTÜN!', '#ffb0a0', 24); cam.shake = Math.max(cam.shake || 0, 7); if (window.AudioFX) AudioFX.play('fail'); }
    }
    if (car.crash || car.health <= 0) { crashT += dt; if (crashT > .55) over(); }
    else if (idle > (car.fuel > 0 ? 4.2 : 1.4) && !(arena && arena.open < 1)) over(); // boss arenasında hareketsizlik yenilgi sayılmaz

    const pct = v => (Math.round(clamp(v, 0, 100) * 2) / 2) + '%';
    setHud('hp', 'w', pct(car.health)); setHud('fu', 'w', pct(car.fuel / fuelMax * 100)); setHud('bo', 'w', pct(car.boost / boostMax * 100));
    const target = activeLevel?.stars?.zombiesCrushed || 0;
    setHud('am', 't', activeLevel ? kills + ' / ' + target : String(kills)); setHud('di', 't', Math.floor(dist) + ' m'); setHud('sp', 't', Math.round(sp / 6) + ' km/s');
    setHud('zone', 't', activeLevel ? activeLevel.area.toUpperCase() + (activeLevel.weather && window.Weather ? ' · ' + Weather.labelOf(activeLevel.weather) : '') : zoneAt(car.x).name);
    const goal = activeLevel ? activeLevel.goalX / 40 : 6000;
    if (activeLevel) { const f = clamp(dist / goal, 0, 1); setHud('trk', 'w', (f * 100).toFixed(1) + '%'); setHud('trkCar', 'l', (f * 100).toFixed(1) + '%'); }
    if (!delivered && dist >= goal && !car.cargoLost && !(boss && boss.alive) && !(arena && arena.open < .5)) { delivered = 1; bonusCoins += activeLevel ? 110 : 300; popup(car.x, car.y - 80, 'TESLİMAT EDİLDİ!', '#fff2a0', 26); stars(car.x, car.y - 30, 12, 300); over(); }
    if (oldX > car.x + 180) car.x = oldX - 180;
  }

  const hc = {};
  const setHud = (id, kind, v) => { const k = id + kind; if (hc[k] === v) return; hc[k] = v; const el = $(id); if (kind === 'w') el.style.width = v; else if (kind === 'l') el.style.left = v; else el.textContent = v; };

  // ---- Ekranlar ----
  function show(id) {
    ['menu', 'levelSelect', 'build', 'garage', 'map', 'settings', 'over', 'pause'].forEach(s => $(s).classList.toggle('hide', s !== id));
    const running = id === null;
    if (window.AudioFX && id !== null && id !== 'over') AudioFX.scene(id === 'pause' ? 'pause' : 'menu'); else if (window.AudioFX && id === null && mode === 'run') AudioFX.scene('run');
    if (!running) { inp = {}; fireLatch = {}; if (window.AudioFX) AudioFX.updateEngine(0, 0, false, false); $('banner').classList.add('hide'); }
    $('hud').classList.toggle('hide', !running); $('ctl').classList.toggle('hide', !running);
    document.querySelectorAll('.b.pressed').forEach(b => b.classList.remove('pressed'));
  }
  function showBanner() {
    const el = $('banner'); el.classList.add('hide');
    const tip = activeLevel && activeLevel.hint ? activeLevel.hint : '';
    el.innerHTML = activeLevel ? `<div class="sign"><small>${activeLevel.id} · ${activeLevel.area}</small><b>${activeLevel.name}</b></div>${tip ? `<p class="tip">${tip}</p>` : ''}` : '<div class="sign"><b>Hayatta kalma</b></div>';
    el.classList.toggle('long', !!tip);
    void el.offsetWidth; el.classList.remove('hide');
    clearTimeout(showBanner.t); showBanner.t = setTimeout(() => el.classList.add('hide'), tip ? 5200 : 2700);
  }
  function play() {
    if (window.AudioFX) AudioFX.unlock();
    init(); bankRun = bankOn() ? Bank.startRun() : null; fireLatch = {}; mode = 'run'; paused = 0; accumulator = 0; show(null); for (const k in hc) delete hc[k];
    if (window.AudioFX) AudioFX.scene('run');
    showBanner();
    popup(car.x + 40, car.y - 90, car.model.stats.lift ? 'Balona dokun: patlat (X)' : 'Parçaya dokun: sök', '#fff2c0', 15);
    if (car.model.stats.chUsed && car.model.stats.chUsed.length) popup(car.x + 40, car.y - 120, 'KANALLAR: ' + car.model.stats.chUsed.join(' · '), '#cfe9ff', 15);
    try { document.documentElement.requestFullscreen?.().catch(() => {}); } catch (e) {}
    try { screen.orientation?.lock?.('landscape').catch(() => {}); } catch (e) {}
  }
  // Menü sahnesi: temiz, hasarsız araç yolda ilerler.
  function prepMenu() { activeLevel = null; init(); attractX = 140; mode = 'menu'; show('menu'); }
  function over() {
    if (mode === 'over') return;
    const campaign = !!activeLevel, succeeded = !!(delivered && !car.cargoLost);
    const km = Math.floor(dist), prevBest = sv.best, isRecord = km > prevBest && km > 0;
    let stars = 0;
    if (campaign) {
      stars = succeeded ? 1 + (car.cargoOk && !car.cargoLost ? 1 : 0) + (kills >= (activeLevel.stars?.zombiesCrushed || 999) ? 1 : 0) : 0;
      const old = sv.progress[activeLevel.id] || { stars: 0, best: 0 };
      if (succeeded) sv.progress[activeLevel.id] = { stars: Math.max(old.stars || 0, stars), best: Math.max(old.best || 0, km), cargoOk: !car.cargoLost, completed: true };
    } else stars = km >= 1500 ? 3 : km >= 700 ? 2 : km >= 250 ? 1 : 0;
    // Tasarruf bonusu: araç maliyeti bölüm bütçesinin altında kaldıysa tasarım ödüllendirilir (kısıtlama değildir).
    const thrift = !!(campaign && succeeded && car.initialCost <= (activeLevel.budget?.coins ?? 0));
    const earned = (campaign ? (succeeded ? 100 + stars * 35 + bonusCoins : Math.floor(dist * .45) + bonusCoins) : Math.floor(dist * 1.15) + bonusCoins) + (thrift ? 40 : 0);
    const run = bankRun; bankRun = null;
    const toBank = !!run && bankOn();
    if (!toBank && !bankOn()) sv.coins += earned;
    sv.best = Math.max(sv.best, km); sv.condition = Math.max(60, car.health); store(); mode = 'over'; paused = 0;
    if (window.AudioFX) { AudioFX.play(succeeded ? 'success' : 'fail'); AudioFX.scene('menu'); }
    vibrate([60, 40, 90]);
    const lost = car.lost || 0;
    const tile = (k, v) => `<div class="res-tile"><small>${k}</small><b>${v}</b></div>`;
    const next = campaign ? Levels.next(activeLevel.id) : null;
    const title = succeeded ? 'Teslimat tamam!' : car.cargoLost ? 'Kargo kaybedildi' : car.fell ? 'Uçuruma düştün' : (boss && boss.alive && (car.crash || car.health <= 0)) ? 'Boss seni yendi' : car.health <= 0 || car.crash ? 'Araç hareketsiz' : 'Teslimat başarısız';
    const mainAction = campaign && succeeded && next ? `<button id="nextLevel" class="btn lg">${icon('next')}Sonraki · ${next.id}</button>` : campaign ? `<button id="retryBuild" class="btn lg">${icon('wrench')}Tasarımı düzenle</button>` : `<button id="again" class="btn lg">${icon('restart')}Tekrar dene</button>`;
    $('over').innerHTML = `<div class="panel result">
      <div class="ribbon-title ${succeeded ? 'good' : ''}">${title}</div>
      <div class="sub">${campaign ? 'Dünya ' + activeLevel.world + ' · Bölüm ' + activeLevel.id + ' · ' + activeLevel.name + (activeLevel.boss && bossDone ? ' · Boss yenildi' : '') : 'Hayatta kalma raporu'}</div>
      <div class="stars" role="img" aria-label="${stars} yıldız">${[0, 1, 2].map(i => icon('star', i < stars ? 'on' : '')).join('')}</div>
      ${isRecord ? '<div class="record">Yeni rekor!</div>' : ''}${thrift ? '<div class="record" style="background:linear-gradient(#a6ee5c,#4fa51c);border-color:#2f6a0b;text-shadow:0 .09em 0 #2f6a0b">Tasarruf bonusu +40 FN</div>' : ''}
      <div class="res-grid">${tile('Mesafe', km + ' m')}${tile('Rekor', sv.best + ' m')}${tile('Ezilen zombi', kills)}${tile('En iyi kombo', 'x' + Math.max(1, bestCombo))}${tile('Kopan parça', lost)}${tile('Etkisiz nişancı', nestKills)}${tile('Takla', flipTotal)}${tile('Patlama', boomCount)}${tile('Kazanç', earned + ' FN')}</div>
      <p class="bal" id="resBal">${toBank ? 'Kazanç bankaya yazılıyor…' : bankOn() ? 'Bu turun kazancı bankaya yazılamadı.' : 'Bakiye <b>' + sv.coins + ' FN</b>'}</p>
      <div class="res-actions">${mainAction}${campaign ? `<button id="again" class="btn blue">${icon('restart')}Baştan dene</button>` : ''}<button id="levelResults" class="btn blue">${icon('map')}Bölümler</button><button id="home" class="btn cream">${icon('home')}Ana menü</button></div></div>`;
    show('over');
    if (toBank) {
      const line = $('resBal');
      Bank.finishRun(run, earned).then(r => {
        if (!line.isConnected) { if (!r.ok) Bank.toast(r.message); return; }
        if (!r.ok) { line.textContent = r.message; return; }
        const note = r.limit === 'daily' ? ' (günlük kazanç sınırı)' : r.limit ? ' (tur sınırı)' : '';
        line.textContent = `Bankaya +${r.credited} FN${note} · Banka bakiyesi ${Bank.balance()} FN`;
      });
    }
  }
  function showLevelSelect() {
    mode = 'levels'; activeLevel = null;
    const totalStars = Object.values(sv.progress).reduce((sum, p) => sum + (p?.stars || 0), 0);
    const groups = Object.keys(Levels.WORLD_NAMES).map(Number).map(world => {
      const meta = Levels.WORLD_NAMES[world];
      const cards = Levels.WORLD.filter(level => level.world === world).map(level => {
        const index = Levels.WORLD.findIndex(v => v.id === level.id);
        const done = sv.progress[level.id] || {};
        const unlocked = index === 0 || !!(sv.progress[Levels.WORLD[index - 1].id]?.completed);
        const stars = Math.max(0, Math.min(3, done.stars || 0));
        return `<button class="lv ${unlocked ? '' : 'locked'} ${done.completed ? 'done' : ''}" data-level="${level.id}" ${unlocked ? '' : 'disabled'} aria-label="Bölüm ${level.id} ${level.name}${unlocked ? '' : ', kilitli'}">
          <span class="lv-num">${level.id}</span>
          ${unlocked ? `<span class="lv-stars">${[0, 1, 2].map(i => icon('star', i < stars ? 'on' : '')).join('')}</span>` : `<span class="lock">${icon('lock')}</span>`}
          <span class="lv-name">${level.name}</span></button>`;
      }).join('');
      const worldStars = Levels.WORLD.filter(level => level.world === world).reduce((sum, level) => sum + Math.min(3, sv.progress[level.id]?.stars || 0), 0);
      return `<section class="world w${world}"><div class="world-head"><div><h3>${meta.name}</h3><small>${meta.subtitle}</small></div><span class="pill star">${icon('star')} ${worldStars} / ${Levels.WORLD.filter(l => l.world === world).length * 3}</span></div><div class="level-row">${cards}</div></section>`;
    }).join('');
    $('levelSelect').innerHTML = `<div class="page"><header class="page-head"><button id="levelsBack" class="rbtn" aria-label="Ana menü">${icon('back')}</button><div class="sign"><b>Bölümler</b></div><span class="pill star">${icon('star')} ${totalStars} / ${Levels.WORLD.length * 3}</span><button id="levelsGarage" class="rbtn blue" aria-label="Garaj">${icon('wrench')}</button></header>
      <div class="page-body">${groups}</div></div>`;
    show('levelSelect');
  }
  function beginLevel(id) {
    const level = Levels.byId[id]; if (!level) return;
    const index = Levels.WORLD.findIndex(v => v.id === id);
    if (index > 0 && !sv.progress[Levels.WORLD[index - 1].id]?.completed) return;
    activeLevel = level; sv.selectedLevel = id;
    showBuild(level, 'levels');
  }

  // ---- Atölye: serbest tasarım, canvas ızgara, alt palet ----
  const BFIT = { balloon: { s: .42, y: 10 }, umbrella: { s: .62, y: 5 } };
  let bl = { cell: 30, w: 0, h: 0 }, bctx = null;
  const buildRules = () => ({ cols: buildLevel.grid[0], rows: buildLevel.grid[1], chans: editCh });
  const snap = () => ({ g: Builder.clone(editGrid), c: Builder.cloneChans(editCh) });
  const restoreSnap = sn => { editGrid = Builder.clone(sn.g); editCh = Builder.cloneChans(sn.c); };
  function rememberBuild() { buildUndo.push(snap()); if (buildUndo.length > 40) buildUndo.shift(); buildRedo = []; }
  function showBuild(level, returnTo = 'levels') {
    buildLevel = level || Levels.byId[sv.selectedLevel] || Levels.WORLD[0];
    activeLevel = buildLevel; buildReturn = returnTo; mode = 'build';
    const [cols, rows] = buildLevel.grid;
    editGrid = loadGrid(buildLevel);
    if (!editGrid.some(row => row.some(Boolean))) editGrid = Builder.defaultGrid(cols, rows);
    editCh = loadChans(buildLevel, editGrid); activeCh = 0;
    buildUndo = []; buildRedo = []; selectedBlock = 'wood'; hoverCell = null;
    const sel = id => `<button class="pt ${id === selectedBlock ? 'sel' : ''}" data-block="${id}" aria-label="${Builder.BLOCKS[id].name}" aria-pressed="${id === selectedBlock}"><img alt="" src="${Art.icon(id, 56)}"><span class="cost">${Builder.BLOCKS[id].cost}</span></button>`;
    let pal = '', lastCat = '';
    for (const id of Builder.ORDER) { const cat = Builder.BLOCKS[id].cat; if (lastCat && cat !== lastCat) pal += '<span class="gap"></span>'; lastCat = cat; pal += sel(id); }
    pal += `<span class="gap"></span><button class="pt" data-block="erase" aria-label="Silgi" aria-pressed="false">${icon('eraser')}</button><button class="pt" data-block="chan" aria-label="Kanal ayarla" title="Motor ve roketlere kanal ver" aria-pressed="false">${icon('chan')}</button>`;
    const chips = Builder.CHANNELS.map(c => `<button class="chip ${c.id === 0 ? 'on' : ''}" data-chan="${c.id}" style="--chc:${c.color};--chi:${c.ink};--cht:${c.txt}" aria-label="${c.id ? 'Kanal ' + c.label : 'Ana kanal: Gaz ve R'}">${c.label}</button>`).join('');
    $('build').innerHTML = `<div class="build">
      <header class="b-top"><button id="buildBack" class="rbtn" aria-label="Geri">${icon('back')}</button>
        <div class="sign"><small>${buildLevel.id} · ${buildLevel.area}</small><b>${buildLevel.name}</b></div>
        <span class="pill star" title="Bölüm hedefi">${icon('flag')} ${buildLevel.goal} m</span>
        <span class="pill" id="costPill" title="Araç maliyeti. Bütçenin altında kalırsan +40 FN tasarruf bonusu kazanırsın."><span id="costVal">0</span> / ${buildLevel.budget.coins} FN</span></header>
      <div class="b-main">
        <div class="b-tools"><button id="buildUndo" class="rbtn blue sm" aria-label="Geri al">${icon('undo')}</button><button id="buildRedo" class="rbtn blue sm" aria-label="Yinele">${icon('undo', 'flip')}</button><button id="buildClear" class="rbtn blue sm" aria-label="Temizle">${icon('trash')}</button><button id="buildReset" class="rbtn blue sm" aria-label="Son tasarıma dön">${icon('restart')}</button></div>
        <div class="b-stage"><canvas id="bc" role="img" aria-label="Araç tasarım ızgarası. Dokun ya da sürükleyerek parça yerleştir."></canvas></div>
        <aside class="b-side"><div class="part-card"><img id="pcImg" alt=""><b id="pcName"></b><span class="price" id="pcPrice"></span><p id="pcDesc"></p></div>
          <div class="ch-pick" role="group" aria-label="Kanal seç"><div class="ch-row">${chips}</div><small id="chSum"></small></div>
          <div class="b-stats" id="bStats"></div><div class="b-status" id="bStatus"></div></aside>
      </div>
      <footer class="b-foot"><div class="palette" id="palette" role="group" aria-label="Parçalar">${pal}</div><button id="buildStart" class="btn lg pulse">${icon('play')}Başla</button></footer></div>`;
    show('build');
    layoutBuild(); updateBuildInfo(); drawBuild();
  }
  function layoutBuild() {
    const cvs = $('bc'); if (!cvs || !buildLevel) return;
    const rect = cvs.parentElement.getBoundingClientRect(), [cols, rows] = buildLevel.grid;
    const cell = Math.max(16, Math.floor(Math.min((rect.width - 12) / cols, (rect.height - 12) / rows)));
    const w = cell * cols, h = cell * rows, dpr = Math.min(3, Math.max(1, window.devicePixelRatio || 1));
    cvs.style.width = w + 'px'; cvs.style.height = h + 'px'; cvs.width = Math.round(w * dpr); cvs.height = Math.round(h * dpr);
    bctx = cvs.getContext('2d'); bctx.setTransform(dpr, 0, 0, dpr, 0, 0); bl = { cell, w, h };
  }
  // Kanal rozeti: renkli yuvarlak + numara (ANA için "A")
  function chBadge(c, x, y, ch, r) {
    const C = Builder.CHANNELS[ch] || Builder.CHANNELS[0];
    c.beginPath(); c.arc(x, y, r, 0, Art.TAU); c.fillStyle = C.color; c.fill(); c.lineWidth = Math.max(1, r * .24); c.strokeStyle = C.ink; c.stroke();
    c.fillStyle = C.txt; c.font = '900 ' + Math.round(r * 1.25) + 'px ' + Art.FONT; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(ch ? String(ch) : 'A', x, y + r * .07);
  }
  function drawBuild() {
    if (!bctx || !editGrid || !buildLevel) return;
    const c = bctx, { cell, w, h } = bl, [cols, rows] = buildLevel.grid, k = cell / 28, loose = lastCheck?.loose || new Set();
    c.clearRect(0, 0, w, h);
    c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 1; c.setLineDash([3, 4]); c.beginPath();
    for (let i = 1; i < cols; i++) { c.moveTo(i * cell + .5, 0); c.lineTo(i * cell + .5, h); }
    for (let j = 1; j < rows; j++) { c.moveTo(0, j * cell + .5); c.lineTo(w, j * cell + .5); }
    c.stroke(); c.setLineDash([]);
    const drawAt = (id, r, cc, alpha, o) => {
      c.save(); c.globalAlpha = alpha; c.translate((cc + .5) * cell, (r + .5) * cell); c.scale(k, k);
      const f = BFIT[id]; if (f) { c.translate(0, f.y); c.scale(f.s, f.s); }
      Art.drawPart(c, id, Object.assign({ t: 0, hp: 1, on: false, wr: .25, face: 'ok', hue: (r * 3 + cc) | 0, counter: 0 }, o || {})); c.restore();
    };
    for (const layer of Art.LAYERS) for (let r = 0; r < rows; r++) for (let cc = 0; cc < cols; cc++) {
      const id = editGrid[r][cc]; if (!id || layer.indexOf(id) < 0) continue;
      const isLoose = loose.has(r * cols + cc);
      drawAt(id, r, cc, isLoose ? .45 : 1, id === 'plane' || id === 'jet' || id === 'fan' ? { t: .03 } : null);
      if (Builder.isCtrl(id) && !isLoose && (editCh[r][cc] > 0 || selectedBlock === 'chan' || Builder.isCtrl(selectedBlock))) chBadge(c, (cc + 1) * cell - cell * .2, r * cell + cell * .2, editCh[r][cc], cell * .19);
      if (isLoose) { c.strokeStyle = '#e5322d'; c.lineWidth = 2; c.setLineDash([4, 3]); c.strokeRect(cc * cell + 2, r * cell + 2, cell - 4, cell - 4); c.setLineDash([]); }
    }
    if (selectedBlock === 'chan') for (let r = 0; r < rows; r++) for (let cc = 0; cc < cols; cc++) if (Builder.isCtrl(editGrid[r][cc])) { c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 1.6; c.setLineDash([3, 3]); c.strokeRect(cc * cell + 1.5, r * cell + 1.5, cell - 3, cell - 3); c.setLineDash([]); }
    // Ağırlık merkezi işareti
    if (lastCheck?.model?.blocks.length) {
      const m = lastCheck.model, px = (cols / 2) * cell + m.center.x * k, py = (rows / 2) * cell + m.center.y * k;
      c.strokeStyle = 'rgba(40,20,0,.55)'; c.fillStyle = 'rgba(255,214,60,.9)'; c.lineWidth = 1.4; c.beginPath(); c.arc(px, py, cell * .16, 0, Art.TAU); c.fill(); c.stroke();
      c.beginPath(); c.moveTo(px - cell * .3, py); c.lineTo(px + cell * .3, py); c.moveTo(px, py - cell * .3); c.lineTo(px, py + cell * .3); c.stroke();
    }
    if (hoverCell && !buildPointerDown) {
      const [r, cc] = hoverCell;
      if (selectedBlock === 'erase') { if (editGrid[r][cc]) { c.fillStyle = 'rgba(229,50,45,.25)'; c.fillRect(cc * cell, r * cell, cell, cell); } }
      else if (selectedBlock !== 'chan') drawAt(selectedBlock, r, cc, .55);
      c.strokeStyle = selectedBlock === 'chan' ? Builder.CHANNELS[activeCh].color : 'rgba(255,255,255,.95)'; c.lineWidth = 2; c.strokeRect(cc * cell + 1, r * cell + 1, cell - 2, cell - 2);
    }
  }
  function updateBuildInfo() {
    if (!buildLevel || !editGrid) return;
    const check = Builder.validate(editGrid, buildRules()), s = check.stats; lastCheck = check;
    const spec = Builder.BLOCKS[selectedBlock], isChan = selectedBlock === 'chan', CH = Builder.CHANNELS[activeCh];
    $('pcName').textContent = isChan ? 'Kanal ayarla' : spec ? spec.name : 'Silgi';
    $('pcPrice').textContent = isChan ? 'Seçili kanal: ' + (activeCh ? activeCh : 'ANA') : spec ? (spec.cost ? spec.cost + ' FN · ' : 'Ücretsiz · ') + spec.mass + ' kütle' + (Builder.isCtrl(selectedBlock) ? ' · kanal ' + (activeCh ? activeCh : 'ANA') : '') : 'Parçayı kaldırır';
    $('pcDesc').textContent = isChan ? 'Motor, jet, pervane veya roketlere dokun: seçili kanala bağlanır. Her kanalın oyunda kendi düğmesi vardır (klavye 1-6). ANA = Gaz tuşu ve R.' : spec ? spec.desc : 'Dokunduğun ya da sürüklediğin parçaları siler.';
    const img = $('pcImg'); if (spec) { img.src = Art.icon(selectedBlock, 56); img.style.visibility = ''; } else img.style.visibility = 'hidden';
    document.querySelectorAll('#chPick .chip, .ch-pick .chip').forEach(b => b.classList.toggle('on', +b.dataset.chan === activeCh));
    const chName = q => [q.engine && q.engine + ' motor', q.air && q.air + ' hava motoru', q.fan && q.fan + ' pervane', q.rocket && q.rocket + ' roket'].filter(Boolean).join(', ');
    const sum = [0].concat(s.chUsed).filter(k => s.chInfo[k]).map(k => (k ? 'Kanal ' + k : 'ANA') + ': ' + chName(s.chInfo[k]));
    $('chSum').textContent = sum.length ? sum.join(' · ') : 'Kanal: motor ve roketlere ayrı düğme vermek için bir numara seç.';
    $('chSum').style.color = CH && activeCh ? '#fff' : '';
    const ratio = Math.round(Builder.powerRatio(s));
    $('bStats').innerHTML = [['Blok', s.blocks], ['Kütle', s.mass.toFixed(1)], ['Güç/kütle', ratio, ratio > 0 && ratio < 60 ? 'bad' : ''], ['Teker', s.wheels], ['Güç', Math.round(s.power + s.air)], ['Maliyet', s.cost + ' FN']].map(([a, b, cls]) => `<span class="${cls || ''}"><b>${b}</b><small>${a}</small></span>`).join('');
    $('costVal').textContent = s.cost;
    $('costPill').classList.toggle('star', s.cost <= buildLevel.budget.coins);
    const msg = check.valid ? (check.warnings[0] || 'Tasarım hazır. İstediğin gibi değiştirmeye devam edebilirsin.') : check.errors[0];
    $('bStatus').className = 'b-status ' + (check.valid ? 'valid' : 'invalid');
    $('bStatus').innerHTML = `${icon(check.valid ? (check.warnings.length ? 'warn' : 'check') : 'warn')}<span>${check.valid ? '<b>Araç hazır</b>' : '<b>Eksik var</b>'}<small>${msg}</small></span>`;
    $('buildStart').disabled = !check.valid; $('buildStart').classList.toggle('pulse', check.valid);
    $('buildUndo').disabled = !buildUndo.length; $('buildRedo').disabled = !buildRedo.length;
    document.querySelectorAll('.pt').forEach(b => { const on = b.dataset.block === selectedBlock; b.classList.toggle('sel', on); b.setAttribute('aria-pressed', on); });
  }
  function startBuiltLevel() {
    const check = Builder.validate(editGrid, buildRules()); if (!check.valid) return;
    editGrid = Builder.clone(check.grid); activeLevel = buildLevel;
    sv.builds[buildLevel.id] = Builder.clone(editGrid); sv.chans[buildLevel.id] = Builder.normalizeChans(editCh, editGrid, buildLevel.grid[0], buildLevel.grid[1]); sv.build = Builder.clone(editGrid); sv.selectedLevel = buildLevel.id; store();
    play();
  }
  function buildCell(r, c, toggleSame = true) {
    if (!editGrid?.[r] || c < 0 || c >= editGrid[r].length) return false;
    const current = editGrid[r][c] || null, click = () => { if (window.AudioFX) AudioFX.play('click'); };
    if (selectedBlock === 'chan') {
      if (!Builder.isCtrl(current) || editCh[r][c] === activeCh) return false;
      editCh[r][c] = activeCh; click(); return true;
    }
    const next = selectedBlock === 'erase' ? null : selectedBlock;
    if (current === next) {
      if (!current) return false;
      // Kanala bağlanabilen parçaya farklı bir kanal seçiliyken dokunmak kanalı değiştirir; aynı kanalda dokunmak parçayı siler.
      if (Builder.isCtrl(current) && editCh[r][c] !== activeCh) { editCh[r][c] = activeCh; click(); return true; }
      if (!toggleSame) return false;
      editGrid[r][c] = null; editCh[r][c] = 0;
    } else { editGrid[r][c] = next; editCh[r][c] = Builder.isCtrl(next) ? activeCh : 0; }
    if (next) click();
    return true;
  }
  const cellAt = e => {
    const cvs = $('bc'), rect = cvs.getBoundingClientRect(), [cols, rows] = buildLevel.grid;
    const c = Math.floor((e.clientX - rect.left) / rect.width * cols), r = Math.floor((e.clientY - rect.top) / rect.height * rows);
    return r >= 0 && r < rows && c >= 0 && c < cols ? [r, c] : null;
  };

  // ---- Garaj ----
  function drawVehiclePreview(canvas, model) {
    const dpr = Math.min(3, Math.max(1, window.devicePixelRatio || 1)), w = canvas.clientWidth || 320, h = Math.round(w * .58), th = Scenery.THEMES.jungle;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); canvas.style.height = h + 'px';
    const c = canvas.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0);
    Scenery.drawBackdrop(c, th, { W: w, H: h, off: 400, t: 1.2, u: h / 390 });
    const gy = h * .76; Scenery.terrain(c, th, () => gy, 0, w, h + 30);
    if (!model.blocks.length) return;
    let x0 = 1e9, x1 = -1e9, y0 = 1e9;
    for (const b of model.blocks) { x0 = Math.min(x0, b.x - 16); x1 = Math.max(x1, b.x + 20); y0 = Math.min(y0, b.y - 16 - (b.spec.lift ? 34 : 0) - (b.spec.chute ? 12 : 0)); }
    const gw = x1 - x0, gh = model.bottom - y0, k = Math.min(w * .86 / gw, h * .7 / gh, 2.6);
    c.save(); c.translate(w / 2 - (x0 + x1) / 2 * k, gy - model.bottom * k - 2); c.scale(k, k); Art.vehicle(c, model, { t: 1.2, wr: .4, face: 'happy', look: .5, badges: true }); c.restore();
  }
  function garage() {
    mode = 'garage'; activeLevel = null;
    const level = Levels.byId[sv.selectedLevel] || Levels.WORLD[0], [cols, rows] = level.grid;
    const lg0 = loadGrid(level), check = Builder.validate(lg0, { cols, rows, chans: loadChans(level, lg0) }), model = check.model, s = model.stats;
    const health = clamp(sv.condition, 0, 100), repairCost = Math.max(0, Math.round((100 - health) * .72));
    const progressEntries = Object.values(sv.progress || {});
    const completed = progressEntries.filter(v => v?.completed).length, stars = progressEntries.reduce((n, v) => n + clamp(v?.stars || 0, 0, 3), 0);
    const upgrades = Object.keys(UP).map(k => `<div class="shop-card"><b>${UP[k][0]}</b><small>${UP[k][2]}</small><span class="level">Seviye ${lvOf(k)} / 10</span><button class="btn sm ${lvOf(k) >= 10 ? 'cream' : ''}" data-u="${k}" ${lvOf(k) >= 10 || bal() < cost(k) ? 'disabled' : ''}>${lvOf(k) >= 10 ? 'Maksimum' : cost(k) + ' FN · Yükselt'}</button></div>`).join('');
    $('garage').innerHTML = `<div class="page"><header class="page-head"><button id="home" class="rbtn" aria-label="Ana menü">${icon('back')}</button><div class="sign"><b>Garaj</b></div><span class="pill star">${bankOn() ? 'Banka · ' : ''}${bal()} FN</span></header>
      <div class="page-body"><div class="garage-grid"><section class="panel garage-car"><canvas id="gc" role="img" aria-label="Kayıtlı araç tasarımın"></canvas>
        <div class="stat-line"><span>Gövde dayanımı</span><div class="mini-bar"><i style="width:${health}%"></i></div><b>${Math.round(health)}%</b></div>
        <div class="stat-line"><span>En iyi mesafe</span><b>${sv.best} m</b></div>
        <div class="stat-line"><span>Parça · kütle</span><b>${s.blocks} · ${s.mass.toFixed(1)}</b></div>
        <div class="stat-line"><span>Tekerlek · güç</span><b>${s.wheels} · ${Math.round(s.power + s.air)}</b></div>
        <div class="stat-line"><span>Bölüm · yıldız</span><b>${completed}/${Levels.WORLD.length} · ${stars}/${Levels.WORLD.length * 3}</b></div></section>
        <section><div class="shop-grid">${upgrades}</div></section></div>
        <div class="garage-actions"><button id="repairCar" class="btn" ${repairCost === 0 || bal() < repairCost ? 'disabled' : ''}>${icon('wrench')}Onarım · ${repairCost} FN</button><button id="garageBuild" class="btn blue">${icon('wrench')}Tasarımı düzenle</button><button id="go" class="btn lg">${icon('play')}Oyuna dön</button></div>
        <small class="garage-note">Parçaların kütlesi, yerleşimi ve sayısı sürüş fiziğini doğrudan etkiler. Tasarımın her bölüm için ayrı saklanır.</small></div></div>`;
    show('garage'); drawVehiclePreview($('gc'), model);
  }
  function mapScreen() {
    mapReturn = (mode === 'run' || mode === 'pause') ? 'pause' : mode === 'over' ? 'over' : 'menu';
    paused = mapReturn === 'pause' ? 1 : paused;
    const km = mode === 'run' || mode === 'pause' ? Math.floor(dist) : sv.best;
    const z = zoneAt(km * 40), maxRoute = 4500, percent = clamp(km / maxRoute * 100, 0, 100);
    const nodes = ZONES.map(q => `<div class="route-node ${km >= q.at ? 'done' : ''} ${z.name === q.name ? 'current' : ''}"><span class="dot"></span><b>${q.name}</b>${q.at.toLocaleString('tr-TR')} m · ${q.note}</div>`).join('');
    $('map').innerHTML = `<div class="page"><header class="page-head"><button id="mapBack" class="rbtn" aria-label="Geri">${icon('back')}</button><div class="sign"><b>Yol haritası</b></div><span class="pill star">En iyi ${sv.best} m</span></header>
      <div class="page-body"><div class="panel route-box"><div class="map-summary"><span>Mevcut bölge<b>${z.name}</b></span><span>İlerleme<b>${km.toLocaleString('tr-TR')} m</b></span><span>Sonraki hedef<b>${ZONES.find(q => q.at > km)?.name || 'Son sektör'}</b></span></div>
        <div class="route-track"><div class="route-progress" style="width:${percent}%"></div></div><div class="route-nodes">${nodes}</div>
        <div class="map-legend">Hayatta kalma modunda ilerledikçe dünya temaları değişir.</div></div>
        <div class="garage-actions"><button id="mapGarage" class="btn blue">${icon('wrench')}Garaj</button></div></div></div>`;
    show('map');
  }
  function settings() {
    mode = 'settings';
    const row = (key, title, note) => `<div class="setting"><span>${title}<small>${note}</small></span><button class="toggle ${sv.cfg[key] ? 'on' : ''}" data-cfg="${key}" role="switch" aria-checked="${sv.cfg[key]}" aria-label="${title}">${sv.cfg[key] ? 'Açık' : 'Kapalı'}</button></div>`;
    $('settings').innerHTML = `<div class="panel settings-panel"><div class="ribbon-title good">Ayarlar</div>
      ${row('partDamage', 'Parça hasarı', 'Araç parçaları hasar alır ve kopabilir')}${row('sound', 'Ses efektleri', 'Motor, zombi, kırılma ve ikmal sesleri')}${row('music', 'Müzik', 'Oyun içi ve menü müziği')}${row('haptics', 'Titreşim', 'Hasar ve kombo geri bildirimi')}
      <button id="settingsBack" class="btn lg" style="align-self:center;margin-top:.5rem">${icon('check')}Tamam</button></div>`;
    show('settings');
  }

  // ---- Atölye ızgarasında dokun/sürükle ile boyama (tek dokunuş ve fare de desteklenir) ----
  const buildRoot = $('build');
  let strokeBefore = null, hoverRaf = 0;
  const commitStroke = () => { if (strokeBefore) { buildUndo.push(strokeBefore); if (buildUndo.length > 40) buildUndo.shift(); buildRedo = []; strokeBefore = null; } };
  buildRoot.addEventListener('pointerdown', e => {
    if (mode !== 'build' || e.target.id !== 'bc' || buildPointerDown) return;
    const cell = cellAt(e); if (!cell) return;
    e.preventDefault(); buildPointerDown = true; lastPaintCell = cell.join(','); strokeBefore = snap();
    try { e.target.setPointerCapture(e.pointerId); } catch (err) {}
    if (buildCell(cell[0], cell[1], true)) commitStroke();
    hoverCell = null; updateBuildInfo(); drawBuild();
  });
  buildRoot.addEventListener('pointermove', e => {
    if (mode !== 'build' || e.target.id !== 'bc') return;
    const cell = cellAt(e);
    if (buildPointerDown) {
      if (!cell || cell.join(',') === lastPaintCell) return;
      lastPaintCell = cell.join(',');
      if (buildCell(cell[0], cell[1], false)) { commitStroke(); updateBuildInfo(); drawBuild(); }
    } else {
      const same = (!cell && !hoverCell) || (cell && hoverCell && cell[0] === hoverCell[0] && cell[1] === hoverCell[1]);
      if (same) return; hoverCell = cell;
      if (!hoverRaf) hoverRaf = requestAnimationFrame(() => { hoverRaf = 0; drawBuild(); });
    }
  });
  buildRoot.addEventListener('pointerleave', e => { if (e.target.id === 'bc' && hoverCell) { hoverCell = null; drawBuild(); } }, true);
  const finishBuildPointer = e => {
    if (!buildPointerDown) return;
    buildPointerDown = false; lastPaintCell = ''; strokeBefore = null;
    try { e.target.releasePointerCapture(e.pointerId); } catch (err) {}
    updateBuildInfo(); drawBuild();
  };
  buildRoot.addEventListener('pointerup', finishBuildPointer);
  buildRoot.addEventListener('pointercancel', finishBuildPointer);
  buildRoot.addEventListener('lostpointercapture', finishBuildPointer);

  // ---- Harcamalar ----
  async function bankSpend(action) {
    if (spending) return;
    spending = true;
    try { await action(); return true; }
    catch (e) { Bank.toast(e.message); return false; }
    finally { spending = false; if (mode === 'garage') garage(); }
  }
  const repaired = () => { sv.condition = 100; if (car) { car.health = 100; car.crash = false; } store(); };
  async function repairCar() {
    const condition = clamp(sv.condition, 0, 100), fee = Math.max(0, Math.round((100 - condition) * .72));
    if (fee <= 0 || fee > bal()) return;
    if (bankOn()) { await bankSpend(async () => { await Bank.spendRepair(condition); repaired(); }); return; }
    sv.coins -= fee; repaired(); garage();
  }
  function buyUpgrade(k) {
    const level = lvOf(k), price = cost(k);
    if (level >= 10 || bal() < price) return;
    if (bankOn()) { bankSpend(() => Bank.spendUpgrade(k, level)); return; }
    sv.coins -= price; sv.lv[k]++; store(); garage();
  }
  function paintBank() {
    const btn = $('bankBtn'); if (!btn) return;
    const on = bankOn();
    btn.textContent = on ? `Banka · @${Bank.username()} · ${Bank.balance().toLocaleString('tr-TR')} FN` : 'Bankaya bağlan';
    $('bankOff').classList.toggle('hide', !on);
  }
  if (window.Bank) Bank.onChange(() => { paintBank(); if (mode === 'garage') garage(); });

  document.addEventListener('click', e => {
    const el = e.target.closest('button'); if (!el) return;
    const id = el.id, upgrade = el.dataset.u, cfg = el.dataset.cfg;
    if (window.AudioFX) { AudioFX.unlock(); AudioFX.play('click'); }
    if (id === 'play') showLevelSelect();
    else if (id === 'survival') { activeLevel = null; play(); }
    else if (id === 'again') play();
    else if (id === 'rs') { if (mode === 'run' || mode === 'pause') play(); }
    else if (id === 'go') showLevelSelect();
    else if (id === 'nextLevel') { const next = activeLevel && Levels.next(activeLevel.id); if (next) beginLevel(next.id); else showLevelSelect(); }
    else if (id === 'retryBuild') showBuild(activeLevel || Levels.WORLD[0], 'levels');
    else if (id === 'levelResults') showLevelSelect();
    else if (el.dataset.level) beginLevel(el.dataset.level);
    else if (el.dataset.block) { selectedBlock = el.dataset.block; hoverCell = null; updateBuildInfo(); drawBuild(); try { el.scrollIntoView({ inline: 'nearest', block: 'nearest', behavior: 'smooth' }); } catch (err) {} }
    else if (el.dataset.chan != null && el.dataset.chan !== '') { activeCh = +el.dataset.chan; if (!Builder.isCtrl(selectedBlock) && selectedBlock !== 'chan') selectedBlock = 'chan'; hoverCell = null; updateBuildInfo(); drawBuild(); }
    else if (id === 'buildStart') startBuiltLevel();
    else if (id === 'buildBack') { if (buildReturn === 'pause') { mode = 'pause'; paused = 1; show('pause'); } else showLevelSelect(); }
    else if (id === 'buildClear') { rememberBuild(); editGrid = editGrid.map(row => row.map(() => null)); editCh = Builder.emptyChans(buildLevel.grid[0], buildLevel.grid[1]); updateBuildInfo(); drawBuild(); }
    else if (id === 'buildReset') { rememberBuild(); editGrid = loadGrid(buildLevel); editCh = loadChans(buildLevel, editGrid); updateBuildInfo(); drawBuild(); }
    else if (id === 'buildUndo' && buildUndo.length) { buildRedo.push(snap()); restoreSnap(buildUndo.pop()); updateBuildInfo(); drawBuild(); }
    else if (id === 'buildRedo' && buildRedo.length) { buildUndo.push(snap()); restoreSnap(buildRedo.pop()); updateBuildInfo(); drawBuild(); }
    else if (id === 'levelsBack') prepMenu();
    else if (id === 'levelsGarage' || id === 'gar' || id === 'togar' || id === 'mapGarage') garage();
    else if (id === 'opts') settings();
    else if (id === 'mapBtn' || id === 'pauseMap' || id === 'resultMap') mapScreen();
    else if (id === 'mapBack') { if (mapReturn === 'pause') { mode = 'pause'; paused = 1; show('pause'); } else if (mapReturn === 'over') { mode = 'over'; show('over'); } else prepMenu(); }
    else if (id === 'repairCar') repairCar();
    else if (id === 'settingsBack' || id === 'home') prepMenu();
    else if (id === 'resume') { paused = 0; mode = 'run'; show(null); }
    else if (id === 'editBuild' && activeLevel) showBuild(activeLevel, 'pause');
    else if (id === 'garageBuild') showBuild(Levels.byId[sv.selectedLevel] || Levels.WORLD[0], 'levels');
    else if (id === 'quit') { paused = 0; prepMenu(); }
    else if (upgrade) buyUpgrade(upgrade);
    else if (id === 'bankBtn') { if (bankOn()) Bank.refresh(); else if (window.Bank) Bank.link(); }
    else if (id === 'bankOff') Bank.unlink();
    else if (cfg) { sv.cfg[cfg] = !sv.cfg[cfg]; if (cfg === 'sound' && window.AudioFX) AudioFX.setEnabled(sv.cfg.sound); if (cfg === 'music' && window.AudioFX) AudioFX.setMusic(sv.cfg.music); store(); settings(); }
    else if (id === 'pa') { paused = 1; mode = 'pause'; show('pause'); }
  });

  // ---- Dokunmatik + klavye ----
  function bindBtn(el) {
    const k = el.dataset.k;
    const set = v => ev => { ev.preventDefault(); inp[k] = v; if (v) fireLatch[k] = 1; el.classList.toggle('pressed', !!v); };
    el.addEventListener('pointerdown', ev => { try { el.setPointerCapture(ev.pointerId); } catch (e) {} set(1)(ev); });
    el.addEventListener('pointerup', set(0));
    el.addEventListener('pointercancel', set(0));
    el.addEventListener('lostpointercapture', set(0));
  }
  document.querySelectorAll('.b').forEach(bindBtn);
  const KM = { ArrowUp: 'gas', w: 'gas', ArrowDown: 'brake', s: 'brake', ArrowLeft: 'tl', a: 'tl', ArrowRight: 'tr', d: 'tr', Shift: 'boost', b: 'boost', r: 'rocket', 1: 'c1', 2: 'c2', 3: 'c3', 4: 'c4', 5: 'c5', 6: 'c6' };
  const key = v => e => {
    if (e.key === 'Escape' && mode === 'run') { paused = 1; mode = 'pause'; show('pause'); e.preventDefault(); return; }
    if (mode !== 'run') return;
    const k = KM[e.key.length > 1 ? e.key : e.key.toLowerCase()];
    if (k) { inp[k] = v; if (v && !e.repeat) fireLatch[k] = 1; e.preventDefault(); document.querySelectorAll('.b[data-k="' + k + '"]').forEach(b => b.classList.toggle('pressed', !!v)); }
  };
  addEventListener('keydown', key(1)); addEventListener('keyup', key(0));
  addEventListener('contextmenu', e => e.preventDefault());
  // Sekme gizlenince veya pencere odağı kaybolunca oyun otomatik duraklar; takılı kalan tuşlar temizlenir.
  const autoPause = () => {
    inp = {}; document.querySelectorAll('.b.pressed').forEach(b => b.classList.remove('pressed'));
    if (mode === 'run' && !paused) { paused = 1; mode = 'pause'; show('pause'); }
  };
  document.addEventListener('visibilitychange', () => { if (document.hidden) autoPause(); });
  addEventListener('blur', () => { inp = {}; });
  addEventListener('pagehide', autoPause);

  // ---- Çizim ----
  const FONTSTACK = Art.FONT;
  function carFace() {
    if (delivered) return 'happy';
    if (car.doorThreat > .2 || hitFlash > .4) return 'hurt';
    if (!car.ground && car.vy > 40 || car.health < 28) return 'scared';
    return Math.abs(car.vx) > 330 ? 'happy' : 'ok';
  }
  function drawScreenFx() {
    const sp = Math.abs(car.vx);
    if (car.boosting || sp > 640) {
      g.save(); g.strokeStyle = '#ffffff'; g.lineWidth = 2; g.lineCap = 'round'; g.globalAlpha = car.boosting ? .5 : .22; g.beginPath();
      for (let i = 0; i < 14; i++) {
        const k = Art.hash(i * 7.3 + 1), y = VH * (.08 + .7 * k), len = 50 + sp * .12 + k * 60;
        const x = ((Art.hash(i * 3.1 + 2) * (VW + 200) - clockT * (900 + sp) * (.5 + k)) % (VW + 200) + VW + 200) % (VW + 200) - 100;
        g.moveTo(x, y); g.lineTo(x + len, y);
      }
      g.stroke(); g.restore();
    }
    const low = car.health < 30 ? (.5 + .5 * Math.sin(clockT * 7)) * (1 - car.health / 30) : 0;
    const a = Math.max(hitFlash * .5, low * .4);
    if (a > .01) {
      const rg = g.createRadialGradient(VW / 2, VH / 2, VH * .35, VW / 2, VH / 2, VH * .95);
      rg.addColorStop(0, 'rgba(230,50,30,0)'); rg.addColorStop(1, 'rgba(230,50,30,' + a.toFixed(3) + ')');
      g.fillStyle = rg; g.fillRect(0, 0, VW, VH);
    }
    if (combo > 1 && comboT > 0) {
      g.save(); g.textAlign = 'center'; const cx = VW / 2, cy = VH * .2, t = 'KOMBO x' + combo, sz = Math.round(clamp(VH * .075, 16, 46));
      g.font = '900 ' + sz + 'px ' + FONTSTACK; g.lineJoin = 'round'; g.lineWidth = sz * .22; g.strokeStyle = '#4a2a0a'; g.strokeText(t, cx, cy);
      g.fillStyle = combo > 4 ? '#7fe6ff' : '#ffe14a'; g.fillText(t, cx, cy);
      g.fillStyle = 'rgba(40,20,0,.45)'; g.fillRect(cx - 60, cy + 10, 120, 6); g.fillStyle = '#ffd23a'; g.fillRect(cx - 60, cy + 10, 120 * clamp(comboT / 3.4, 0, 1), 6); g.restore();
    }
  }
  function drawCar() {
    const model = car.model, bs = model.blocks;
    let minX = 0, maxX = 0; for (const b of bs) { minX = Math.min(minX, b.x - 14); maxX = Math.max(maxX, b.x + 14); }
    const gy = T(car.x), air = clamp((gy - (car.y + model.bottom)) / 140, 0, 1);
    g.fillStyle = 'rgba(15,45,10,' + (.3 * (1 - air * .75)).toFixed(3) + ')'; g.beginPath(); g.ellipse(car.x, gy + 3, (maxX - minX) * .5 * (1 - air * .3) + 8, 5.5, 0, 0, 7); g.fill();
    g.save(); g.translate(car.x, car.y); g.rotate(car.a);
    Art.vehicle(g, model, { aim: car.aim, flash: car.tflash, t: clockT, hp: car.blockHP, wr: car.wr, on: mode === 'run' ? car.on : null, rk: car.rk, badges: mode === 'run' || mode === 'pause', press: car.chIn, face: carFace(), look: clamp(car.vx / 420, -1, 1), a: car.a });
    if (car.boosting) { g.save(); g.translate(minX - 1, 2); Art.flame(g, 30 + Math.sin(clockT * 40) * 5, 7, clockT); g.restore(); }
    if (car.doorThreat > .1) { g.strokeStyle = '#ffb02e'; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.arc(0, 0, (maxX - minX) * .5 + 8 + 3 * Math.sin(clockT * 18), -.8, .9); g.stroke(); }
    g.restore();
  }
  function drawZombieWorld(z) {
    const spec = Zombies.TYPES[z.type] || Zombies.TYPES.walker, jumpY = z.jump > 0 ? Math.sin((1 - z.jump) * Math.PI) * 48 : 0;
    const zd = Math.sign(car.x - z.x) || 1;
    Art.zombie(g, z, spec, { x: z.x, y: T(z.x), dir: zd, t: clockT, air: jumpY });
    if (z.type === 'bomber') Hazards.vest(g, z.x, T(z.x) - jumpY, zd, clockT, Math.abs(car.x - z.x) < 220);
  }
  function drawDebris(d) {
    if (d.kind === 'zombie') {
      const spec = Zombies.TYPES[d.ztype] || Zombies.TYPES.walker, a = clamp(d.life / .5, 0, 1);
      g.save(); g.globalAlpha = a; Art.zombie(g, { type: d.ztype, phase: d.phase, hp: 0, x: d.x, bite: 0, hitCD: 0, jump: 0 }, spec, { x: d.x, y: d.y, dir: d.dir, t: clockT, dead: true, rot: d.a, shadow: false }); g.restore();
      return;
    }
    g.save(); g.translate(d.x, d.y); g.rotate(d.a); g.globalAlpha = clamp(d.life / 1.2, 0, 1);
    Art.drawPart(g, d.blockId || 'wood', { t: 0, hp: .35, on: false, wr: d.a, face: 'hurt', hue: 0, counter: 0 }); g.restore();
  }
  function drawFx() {
    for (const f of fx) {
      const k = clamp(f.l / (f.max || .55), 0, 1);
      if (f.kind === 'puff') Art.puff(g, f.x, f.y, f.s * (1.1 + (1 - k) * .9), k * .9, f.tone);
      else if (f.kind === 'star') { g.globalAlpha = Math.min(1, k * 2.2); Art.star(g, f.x, f.y, f.s, f.rot, '#ffd23a', '#a56b00', 1.1); g.globalAlpha = 1; }
      else if (f.kind === 'ring') Hazards.ring(g, f);
      else if (f.kind === 'plank') { g.save(); g.globalAlpha = Math.min(1, k * 2); g.translate(f.x, f.y); g.rotate(f.rot); g.fillStyle = f.c; g.strokeStyle = 'rgba(60,30,10,.7)'; g.lineWidth = .8; g.fillRect(-f.s, -f.s * .35, f.s * 2, f.s * .7); g.strokeRect(-f.s, -f.s * .35, f.s * 2, f.s * .7); g.restore(); }
      else { g.globalAlpha = k; g.fillStyle = f.c; g.beginPath(); g.arc(f.x, f.y, Math.max(1, f.s * .6), 0, 7); g.fill(); g.globalAlpha = 1; }
    }
  }
  function drawPopups() {
    g.save(); g.textAlign = 'center'; g.lineJoin = 'round';
    for (const q of popups) {
      g.globalAlpha = clamp(q.l / q.max * 1.6, 0, 1); g.font = '900 ' + q.size + 'px ' + FONTSTACK;
      g.lineWidth = q.size * .24; g.strokeStyle = '#3a1f08'; g.strokeText(q.text, q.x, q.y); g.fillStyle = q.color; g.fillText(q.text, q.x, q.y);
    }
    g.restore();
  }
  function drawWorld() {
    const th = themeNow();
    const bars = g.createLinearGradient(0, VOY + VH - 4, 0, H); bars.addColorStop(0, th.rock[1]); bars.addColorStop(1, th.deep);
    g.fillStyle = bars; g.fillRect(0, 0, W, H);
    if (VOY > 0) { g.fillStyle = th.sky[0]; g.fillRect(0, 0, W, VOY + 2); }
    g.save();
    g.beginPath(); g.rect(0, VOY, VW, VH); g.clip();
    g.translate(0, VOY);
    if (cam && cam.shake > .05) g.translate(rand(-cam.shake, cam.shake), rand(-cam.shake * .55, cam.shake * .55));
    const view = { W: VW, H: VH, off: cam.x * S, t: clockT, u: VH / 390, dpr: DPR };
    Scenery.drawBackdrop(g, th, view);
    g.save(); g.scale(S, S); g.translate(-cam.x, -cam.y);
    const x0 = cam.x - 50, x1 = cam.x + VW / S + 50, bottom = cam.y + VH / S + 140;
    Scenery.terrain(g, th, x => T(x), x0, x1, bottom);
    const scene = mode === 'run' || mode === 'pause' || mode === 'over' || mode === 'menu';
    if (scene && activeLevel?.chasm) for (const q of P.chasmList(activeLevel)) if (!q.off && q.x + q.w + q.edge + 60 > x0 && q.x - q.run - 140 < x1) {
      Hazards.chasm(g, q, x => T(x), x => T(x) - P.chasmOffset(x, activeLevel), th, clockT);
      Hazards.sign(g, q.x - q.run - 70, T(q.x - q.run - 70), 'chasm', clockT);
    }
    for (const r of P.rampList(activeLevel)) if (r.x + r.len + r.drop > x0 && r.x < x1) Hazards.ramp(g, x => T(x), x => P.rampOffset(x, activeLevel), r);
    if (scene) {
      for (const n of nests) if (n.x > x0 - 170 && n.x < x1 + 170) Hazards.nest(g, n, clockT);
      for (const b of barrels) if (b.alive && b.kind === 'slick' && b.x > x0 - b.w && b.x < x1 + b.w) Hazards.slick(g, b, x => T(x), clockT);
      for (const b of barrels) if (b.alive && b.kind !== 'slick' && b.x > x0 - 70 && b.x < x1 + 70) (b.kind === 'mine' ? Hazards.mine : b.kind === 'pad' ? Hazards.pad : b.kind === 'spikes' ? Hazards.spikes : Hazards.barrel)(g, b, T(b.x), clockT);
      for (const p of pickups) if (p.x > x0 - 40 && p.x < x1 + 40) Art.pickup(g, p.kind, p.x, T(p.x), clockT);
      for (const z of zombies) if (z.alive && z.x > x0 - 80 && z.x < x1 + 80) drawZombieWorld(z);
      if (arena && arena.open < 1 && arena.gx > x0 - 60 && arena.gx < x1 + 60) Hazards.gate(g, arena.gx, T(arena.gx), arena.open, clockT, boss ? boss.def.name : 'BOSS');
      for (const w of waves) if (w.x > x0 - 90 && w.x < x1 + 90) BossArt.wave(g, w, x => T(x), clockT);
      if (boss && boss.mark) BossArt.marker(g, boss.mark.x, T(boss.mark.x), 1 - boss.mark.t / boss.mark.max, 112);
      if (boss && boss.x > x0 - 250 && boss.x < x1 + 250) BossArt.draw(g, boss, x => T(x), clockT);
      drawCar();
      debris.forEach(drawDebris);
      for (const k of chunks) if (k.x > x0 - 30 && k.x < x1 + 30) Hazards.chunk(g, k, clamp(k.life, 0, 1));
      for (const bl of bullets) (bl.big || bl.ice || bl.shell || bl.bomb) ? BossArt.proj(g, bl, clockT) : Hazards.bullet(g, bl);
      drawFx(); drawPopups();
    }
    g.globalAlpha = 1; g.restore();
    Scenery.drawForeground(g, th, view);
    if (activeLevel?.weather && window.Weather && (mode === 'run' || mode === 'pause' || mode === 'over')) Weather.draw(g, activeLevel.weather, { W: VW, H: VH, theme: Scenery.themeForWorld(activeLevel.world) }, clockT, { sx: (car.x - cam.x) * S, sy: (car.y - cam.y) * S, a: car.a });
    if (mode === 'run' || mode === 'pause') drawScreenFx();
    g.restore();
  }
  function draw() { drawWorld(); }

  // Ana menüde araç yolda yavaşça ilerler; sahne canlı görünür.
  function attract(dt) {
    if (zombies.length || debris.length || fx.length || popups.length || pickups.length || chunks.length || barrels.length || nests.length || bullets.length) { zombies = []; debris = []; fx = []; popups = []; pickups = []; chunks = []; barrels = []; nests = []; bullets = []; }
    boss = null; arena = null; waves = [];
    attractX += 170 * dt; const x = attractX, sl = (T(x + 28) - T(x - 28)) / 56;
    car.x = x; car.y = T(x) - car.model.bottom - 3; car.a = Math.atan(sl) * .92; car.vx = 170; car.vy = 0; car.wr += 170 / 14 * dt; car.rpm = 1500; car.ground = true; car.doorThreat = 0;
    cam.x = car.x - .29 * VW / S; cam.y = car.y - .55 * VH / S; cam.shake = 0;
  }
  function loop(t) {
    const raw = t - last, frameDt = Math.min(.05, raw / 1000 || 0); last = t; clockT += frameDt;
    // Yavaş cihazlarda çözünürlük kademeli düşer; akıcılık görsel inceliğe tercih edilir.
    if (raw > 0 && raw < 120) {
      perfAvg = perfAvg * .94 + raw * .06;
      if (mode === 'run' && perfAvg > 27 && dprCap > 1.01) { if (++slowFrames > 75) { dprCap = Math.max(1, dprCap - .4); slowFrames = 0; perfAvg = 16.7; resize(); } } else slowFrames = 0;
    }
    if (mode === 'run' && !paused) {
      const STEP = 1 / 60;
      accumulator = Math.min(.1, accumulator + frameDt);
      while (mode === 'run' && !paused && accumulator >= STEP) { if (hitStop > 0) hitStop -= STEP; else update(STEP); accumulator -= STEP; }
    } else {
      accumulator = 0;
      if (mode === 'menu') attract(frameDt);
    }
    if (mode === 'run' || mode === 'menu' || frameNo++ % 6 === 0) draw(); requestAnimationFrame(loop);
  }
  addEventListener('resize', resize); resize();
  if (window.AudioFX) AudioFX.setEnabled(sv.cfg.sound !== false);
  // Geliştirici kancası: yalnızca adres ?debug içerirse açılır (test ve ayar içindir; normal oyunda yoktur).
  if (/[?&]debug\b/.test(location.search)) window.__cy = {
    get car() { return car; }, get zombies() { return zombies; }, get mode() { return mode; }, get barrels() { return barrels; }, get cam() { return cam; },
    get inp() { return inp; }, get sv() { return sv; }, get kills() { return kills; }, get fx() { return fx; }, get level() { return activeLevel; },
    dmg(key, a) { damageBlock(key, a); }, put(kind, x, extra) { barrels.push(Object.assign({ x, alive: 1, fuse: 0, kind, w: 126, ang: 0, hit: {}, worn: 0, warned: 1 }, extra || {})); }, addZ(type, x) { zombies.push(Zombies.create(x, 5.5, [type])); },
    get boss() { return boss; }, get arena() { return arena; }, get waves() { return waves; }, startBoss(type) { startBoss({ type, arena: 2800 }); }, hurt(n) { hurtBoss(n, boss.x, boss.y || 0, 'ram'); },
    tp(x) {
      for (let i = 0; i < 60 && P.blocked(x, activeLevel, 90); i++) x += 100;
      car.x = x; car.y = T(x) - car.model.bottom - 6; car.vx = 0; car.vy = 0; car.a = 0; car.w = 0; cam.x = x - .29 * VW / S; cam.y = car.y - .55 * VH / S;
      nextEnemy = nextBarrel = nextNest = nextMine = nextPad = nextSpike = nextSlick = nextPickup = x + 800; nextHorde = x + 3000;
      zombies = []; barrels = []; nests = []; bullets = []; pickups = [];
    },
  };
  init(); show('menu'); requestAnimationFrame(loop);
  paintBank(); if (window.Bank) Bank.init();
})();
