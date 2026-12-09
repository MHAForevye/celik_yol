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
  const defaults = { v: 8, coins: 0, build: null, builds: {}, progress: {}, best: 0, condition: 100, lv: { engine: 0, fuel: 0, boost: 0, armor: 0, suspension: 0, tires: 0, transmission: 0 }, cfg: { partDamage: true, sound: true, music: true, haptics: true } };
  let sv = defaults;
  try {
    const old = JSON.parse(localStorage.getItem('zy') || '{}');
    sv = { ...defaults, ...old, lv: { ...defaults.lv, ...(old.lv || {}) }, cfg: { ...defaults.cfg, ...(old.cfg || {}) }, builds: { ...(old.builds || {}) }, progress: { ...(old.progress || {}) } };
  } catch (e) { sv = defaults; }
  const store = () => { try { localStorage.setItem('zy', JSON.stringify(sv)); } catch (e) {} };
  if (window.AudioFX) { AudioFX.setEnabled(sv.cfg.sound !== false); AudioFX.setMusic(sv.cfg.music !== false); }
  const cost = k => Math.round(UP[k][1] * 1.55 ** sv.lv[k]);

  let mode = 'menu', paused = 0, inp = {}, mapReturn = 'menu';
  let activeLevel = null, buildLevel = null, buildReturn = 'levels', editGrid = null, selectedBlock = 'wood', buildUndo = [], buildRedo = [], buildPointerDown = false, lastPaintCell = '', lastCheck = null, hoverCell = null;
  let car, zombies, debris, fx, pickups, delivered;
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

  function init() {
    inp = {};
    const l = sv.lv, [cols, rows] = gridDims(activeLevel), rules = { cols, rows };
    let grid = loadGrid(activeLevel), check = Builder.validate(grid, rules);
    if (!check.valid) { grid = Builder.defaultGrid(cols, rows); check = Builder.validate(grid, rules); }
    const model = Builder.compile(check.mainGrid, rules), st = model.stats;
    fuelMax = (activeLevel?.fuel || 22) + 3 * l.fuel; boostMax = 2.4 + .65 * l.boost;
    const blockHP = Object.fromEntries(model.blocks.map(b => [b.key, b.hp]));
    const upg = (1 + .12 * l.engine) * (1 + .055 * l.transmission), cond = clamp(Number(sv.condition ?? 100), 60, 100);
    car = {
      x: 100, y: T(100, activeLevel) - model.bottom - 5, vx: 0, vy: 0, a: 0, w: 0, wr: 0,
      fuel: fuelMax, boost: boostMax, health: cond,
      blockHP, model, level: activeLevel, cargoLost: false, cargoOk: true, doorThreat: 0, initialCost: st.cost,
      rpm: 900, gear: 1, impact: 0, power: st.power * upg, air: st.air * upg,
      boostPower: 600, boosting: false, rocketReady: st.rocket > 0, rocketBurn: 0, ground: true,
      crash: cond <= 0 || !Builder.canMove(st),
    };
    zombies = []; debris = []; fx = []; pickups = [];
    cam = { x: car.x - 150, y: car.y - 250, shake: 0 };
    delivered = 0; nextEnemy = activeLevel?.zombies?.safeStart || 620; nextPickup = 1200; nextHorde = 3600; hitStop = 0; kills = 0; dist = 0; runStarted = 0; idle = 0; crashT = 0; landingCD = 0;
    combo = 0; comboT = 0; bestCombo = 0; bonusCoins = 0; popups = []; hitFlash = 0; dustClock = 0;
    const rocket = $('rocketBtn'); if (rocket) rocket.classList.toggle('hide', !st.rocket);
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
  const blockPower = id => { const b = Builder.BLOCKS[id]; return b ? b.material : 'wood'; };
  function breakBlock(key) {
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
    const model = Builder.compile(grid, { cols: oldModel.cols, rows: oldModel.rows, cellSize: oldModel.cellSize });
    const dx = model.center.x - oldModel.center.x, dy = model.center.y - oldModel.center.y;
    const co = Math.cos(car.a), si = Math.sin(car.a);
    car.x += dx * co - dy * si; car.y += dx * si + dy * co;
    const previousHP = car.blockHP || {};
    car.model = model;
    car.lost = (car.lost || 0) + oldModel.blocks.length - model.blocks.length;
    car.blockHP = Object.fromEntries(model.blocks.map(b => [b.key, previousHP[b.key] == null ? b.hp : previousHP[b.key]]));
    if (!model.stats.cargo) car.cargoLost = true;
    const upg = (1 + .12 * sv.lv.engine) * (1 + .055 * sv.lv.transmission);
    car.power = model.stats.power * upg; car.air = model.stats.air * upg;
    if (!Builder.canMove(model.stats)) car.crash = true;
    const bx = car.x + broken.x * co - broken.y * si, by = car.y + broken.x * si + broken.y * co, mat = blockPower(broken.id);
    if (mat === 'cloth') { for (let i = 0; i < 9; i++) fx.push({ kind: 'plank', x: bx, y: by - 14, vx: rand(-140, 140), vy: rand(-200, 20), l: rand(.6, 1), max: 1, s: rand(2.5, 4), gy: 260, rot: rand(0, 6), spin: rand(-10, 10), c: ['#ff6b5e', '#ffd23a', '#4db8ff', '#7fe05a'][i % 4] }); puffs(bx, by - 14, 2, 8, 70); }
    else if (mat === 'wood' || mat === 'cargo') { splinters(bx, by, 9); puffs(bx, by, 2, 9, 80); }
    else { spark(bx, by, 10, '#dfe6ea', 220); puffs(bx, by, 2, 9, 80, '#cfd6da'); }
    if (window.AudioFX) AudioFX.play(mat === 'wood' || mat === 'cargo' ? 'woodbreak' : 'metalbreak');
    popup(bx, by - 22, broken.id === 'cargo' ? 'KARGO DÜŞTÜ!' : mat === 'cloth' ? 'PAT!' : 'PARÇA KOPTU', broken.id === 'cargo' ? '#ffb77b' : '#ffffff', 15);
  }
  function damageBlock(key, amount) {
    if (!sv.cfg.partDamage || !car?.model || !Number.isFinite(amount) || amount <= 0) return;
    const block = car.model.blocks.find(b => b.key === key); if (!block) return;
    const hp = car.blockHP[key] == null ? block.hp : car.blockHP[key];
    if (hp <= 0) return;
    if (block.id === 'cargo' && amount > 0) car.cargoOk = false;
    car.blockHP[key] = Math.max(0, hp - amount);
    if (car.blockHP[key] <= 0) breakBlock(key);
  }
  function damageCar(amount, source = 'impact', impactX = car.x + 20) {
    if (amount <= 0 || !car || mode !== 'run') return;
    const protection = 1 - Math.min(.35, (car.model?.stats.shield || 0) * .09);
    const reduction = (1 - .055 * sv.lv.armor) / Math.max(.55, car.model?.stats?.armorMul || 1);
    const d = amount * reduction * protection;
    if (window.AudioFX) AudioFX.play(source === 'door' ? 'warning' : 'impact');
    if (cam) cam.shake = Math.max(cam.shake || 0, source === 'door' ? 3.5 : 4.5);
    car.health = Math.max(0, car.health - d * .72);
    hitFlash = Math.min(1, hitFlash + Math.max(.35, d / 16));
    vibrate(source === 'door' ? 30 : 42);
    const side = impactX < car.x - 12 ? -1 : 1;
    const candidates = (car.model?.blocks || []).filter(b => !b.spec.wheel && (car.blockHP[b.key] ?? 0) > 0).sort((a, b) => side > 0 ? b.x - a.x : a.x - b.x);
    const target = candidates[0] || car.model?.blocks.find(b => b.id === 'cargo');
    if (target) damageBlock(target.key, d * (source === 'door' ? 2.15 : 1.05));
    if (car.health <= 0) car.crash = true;
  }
  // ---- Zombiler: yürür, hızlı geçersen ezilir, yavaşlarsan ısırır ----
  function killZombie(z) {
    if (!z || !z.alive) return;
    z.alive = 0; kills++;
    combo = comboT > 0 ? combo + 1 : 1; comboT = 3.4; bestCombo = Math.max(bestCombo, combo);
    const gain = Math.round(6 * (1 + Math.min(combo - 1, 6) * .3)); bonusCoins += gain;
    const gy = T(z.x), spec = Zombies.TYPES[z.type] || Zombies.TYPES.walker;
    popup(z.x, gy - 70, '+' + gain + (combo > 1 ? '  x' + combo : ''), '#d6ff8a', 17);
    if (window.AudioFX) AudioFX.play('splat');
    // Çizgi film efekti: zombi havaya fırlar, yıldızlar ve beyaz bulutlar çıkar.
    debris.push({ kind: 'zombie', ztype: z.type, x: z.x, y: gy, vx: Math.max(90, car.vx * .85) / Math.sqrt(spec.mass) + rand(-30, 40), vy: -rand(260, 380) / Math.sqrt(spec.mass), a: 0, w: rand(4, 8) / Math.sqrt(spec.mass), life: 2.2, phase: z.phase, dir: Math.sign(car.x - z.x) || 1, scale: spec.scale });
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
      for (let i = 0; i < Math.min(n, 6); i++) zombies.push(Zombies.create(nextEnemy + i * (35 + (i % 3) * 14), seed + i * 7.1, rules.types));
      nextEnemy += 430 + Math.abs(Math.sin(seed * 4.17)) * (850 - rules.density * 330);
    }
    if (car.x + VW / S + 200 > nextHorde) {
      for (let i = 0; i < 6 + (activeLevel?.world || 1) * 2; i++) zombies.push(Zombies.create(nextHorde + i * 30, nextHorde + i * 13.7, rules.types));
      popup(car.x + 180, car.y - 110, 'SÜRÜ YAKLAŞIYOR', '#ff8a6a', 22);
      nextHorde += 3800;
    }
    const xs = car.model.blocks.map(b => b.x), rear = Math.min(0, ...xs) - 20, front = Math.max(0, ...xs) + 20;
    for (const z of zombies) {
      if (!z.alive) continue;
      const spec = Zombies.update(z, dt), dx = z.x - car.x;
      const near = dx > rear - 10 && dx < front + 10 && car.y + car.model.bottom > T(car.x) - 55 * spec.scale;
      const speedNow = Math.abs(car.vx);
      const impactPower = speedNow + Math.max(0, car.model.mass - 10) * 12 + (car.model.stats.crush || 0) * 90;
      const closing = car.vx * dx > 0 || Math.abs(dx) < 20, drag = spec.mass / (spec.mass + car.model.mass);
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
    const boostBeforeStep = car.boosting, rocketBeforeStep = car.rocketReady;
    for (let i = 0; i < 4; i++) {
      const result = P.step(car, inp, dt / 4, { power: car.power, air: car.air, boost: car.boostPower, suspension: 1 + .11 * sv.lv.suspension, traction: 1 + .1 * sv.lv.tires, steering: 1 + .035 * sv.lv.tires });
      if (result?.invalid) { car.crash = true; break; }
      for (const hit of (result?.hits || [])) damageBlock(hit.key, hit.amount);
    }
    if (car.boosting && !boostBeforeStep && window.AudioFX) AudioFX.play('boost');
    if (rocketBeforeStep && !car.rocketReady && window.AudioFX) AudioFX.play('rocket');
    landingCD = Math.max(0, landingCD - dt);
    car.doorThreat = Math.max(0, (car.doorThreat || 0) - dt * 1.8);
    if (car.impact > 180 && landingCD <= 0) { damageCar(Math.min(16, (car.impact - 150) * .025 / (1 + .14 * sv.lv.suspension)), 'impact', car.x + 12); cam.shake = Math.max(cam.shake || 0, Math.min(8, car.impact * .018)); puffs(car.x, car.y + 18, 3, 10, 120); stars(car.x, car.y + 8, 3, 160); landingCD = .55; }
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
    updateEnemies(dt);
    if (car.cargoLost) { over(); return; }

    while (nextPickup < car.x + W / S + 500) { const roll = Math.random(); pickups.push({ x: nextPickup, used: false, kind: roll < .36 ? 'repair' : roll < .68 ? 'fuel' : 'nitro' }); nextPickup += rand(1250, 1800); }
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

    const lead = .29 + clamp(Math.max(0, car.vx) / 8000, 0, .11);
    const targetCamX = car.x - lead * VW / S;
    cam.x += (targetCamX - cam.x) * Math.min(1, dt * 8);
    cam.y += (car.y - .55 * VH / S - cam.y) * Math.min(1, dt * 4);
    cam.shake = Math.max(0, (cam.shake || 0) - dt * 19);
    if (window.AudioFX) AudioFX.updateEngine(car.rpm, speed(), mode === 'run' && !paused, car.boosting);
    const sp = speed();
    car.gear = clamp(1 + Math.floor(Math.abs(car.vx) / 155), 1, 6);
    const targetRPM = clamp(900 + (Math.abs(car.vx) % 155) * 18 + (inp.gas ? 900 : 0) + (car.boosting ? 800 : 0), 850, 7600);
    car.rpm += (targetRPM - car.rpm) * Math.min(1, dt * 5);
    if (sp > 25 || car.x > 125) runStarted = 1;
    idle = runStarted && sp < 10 ? idle + dt : 0;
    if (car.crash || car.health <= 0) { crashT += dt; if (crashT > .55) over(); }
    else if (idle > (car.fuel > 0 ? 4.2 : 1.4)) over();

    const pct = v => (Math.round(clamp(v, 0, 100) * 2) / 2) + '%';
    setHud('hp', 'w', pct(car.health)); setHud('fu', 'w', pct(car.fuel / fuelMax * 100)); setHud('bo', 'w', pct(car.boost / boostMax * 100));
    const target = activeLevel?.stars?.zombiesCrushed || 0;
    setHud('am', 't', activeLevel ? kills + ' / ' + target : String(kills)); setHud('di', 't', Math.floor(dist) + ' m'); setHud('sp', 't', Math.round(sp / 6) + ' km/s');
    setHud('zone', 't', activeLevel ? activeLevel.area.toUpperCase() : zoneAt(car.x).name);
    const goal = activeLevel ? activeLevel.goalX / 40 : 6000;
    if (activeLevel) { const f = clamp(dist / goal, 0, 1); setHud('trk', 'w', (f * 100).toFixed(1) + '%'); setHud('trkCar', 'l', (f * 100).toFixed(1) + '%'); }
    if (!delivered && dist >= goal && !car.cargoLost) { delivered = 1; bonusCoins += activeLevel ? 110 : 300; popup(car.x, car.y - 80, 'TESLİMAT EDİLDİ!', '#fff2a0', 26); stars(car.x, car.y - 30, 12, 300); over(); }
    if (oldX > car.x + 180) car.x = oldX - 180;
  }

  const hc = {};
  const setHud = (id, kind, v) => { const k = id + kind; if (hc[k] === v) return; hc[k] = v; const el = $(id); if (kind === 'w') el.style.width = v; else if (kind === 'l') el.style.left = v; else el.textContent = v; };

  // ---- Ekranlar ----
  function show(id) {
    ['menu', 'levelSelect', 'build', 'garage', 'map', 'settings', 'over', 'pause'].forEach(s => $(s).classList.toggle('hide', s !== id));
    const running = id === null;
    if (window.AudioFX && id !== null && id !== 'over') AudioFX.scene(id === 'pause' ? 'pause' : 'menu'); else if (window.AudioFX && id === null && mode === 'run') AudioFX.scene('run');
    if (!running) { inp = {}; if (window.AudioFX) AudioFX.updateEngine(0, 0, false, false); $('banner').classList.add('hide'); }
    $('hud').classList.toggle('hide', !running); $('ctl').classList.toggle('hide', !running);
    document.querySelectorAll('.b.pressed').forEach(b => b.classList.remove('pressed'));
  }
  function showBanner() {
    const el = $('banner'); el.classList.add('hide');
    el.innerHTML = activeLevel ? `<div class="sign"><small>${activeLevel.id} · ${activeLevel.area}</small><b>${activeLevel.name}</b></div>` : '<div class="sign"><b>Hayatta kalma</b></div>';
    void el.offsetWidth; el.classList.remove('hide');
    clearTimeout(showBanner.t); showBanner.t = setTimeout(() => el.classList.add('hide'), 2700);
  }
  function play() {
    if (window.AudioFX) AudioFX.unlock();
    init(); mode = 'run'; paused = 0; accumulator = 0; show(null); for (const k in hc) delete hc[k];
    if (window.AudioFX) AudioFX.scene('run');
    showBanner();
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
    sv.coins += earned; sv.best = Math.max(sv.best, km); sv.condition = Math.max(60, car.health); store(); mode = 'over'; paused = 0;
    if (window.AudioFX) { AudioFX.play(succeeded ? 'success' : 'fail'); AudioFX.scene('menu'); }
    vibrate([60, 40, 90]);
    const lost = car.lost || 0;
    const tile = (k, v) => `<div class="res-tile"><small>${k}</small><b>${v}</b></div>`;
    const next = campaign ? Levels.next(activeLevel.id) : null;
    const title = succeeded ? 'Teslimat tamam!' : car.cargoLost ? 'Kargo kaybedildi' : car.health <= 0 || car.crash ? 'Araç hareketsiz' : 'Teslimat başarısız';
    const mainAction = campaign && succeeded && next ? `<button id="nextLevel" class="btn lg">${icon('next')}Sonraki · ${next.id}</button>` : campaign ? `<button id="retryBuild" class="btn lg">${icon('wrench')}Tasarımı düzenle</button>` : `<button id="again" class="btn lg">${icon('restart')}Tekrar dene</button>`;
    $('over').innerHTML = `<div class="panel result">
      <div class="ribbon-title ${succeeded ? 'good' : ''}">${title}</div>
      <div class="sub">${campaign ? 'Dünya ' + activeLevel.world + ' · Bölüm ' + activeLevel.id + ' · ' + activeLevel.name : 'Hayatta kalma raporu'}</div>
      <div class="stars" role="img" aria-label="${stars} yıldız">${[0, 1, 2].map(i => icon('star', i < stars ? 'on' : '')).join('')}</div>
      ${isRecord ? '<div class="record">Yeni rekor!</div>' : ''}${thrift ? '<div class="record" style="background:linear-gradient(#a6ee5c,#4fa51c);border-color:#2f6a0b;text-shadow:0 .09em 0 #2f6a0b">Tasarruf bonusu +40 ₡</div>' : ''}
      <div class="res-grid">${tile('Mesafe', km + ' m')}${tile('Rekor', sv.best + ' m')}${tile('Ezilen zombi', kills)}${tile('En iyi kombo', 'x' + Math.max(1, bestCombo))}${tile('Kopan parça', lost)}${tile('Kazanç', '₡ ' + earned)}</div>
      <p class="bal">Bakiye <b>₡ ${sv.coins}</b></p>
      <div class="res-actions">${mainAction}${campaign ? `<button id="again" class="btn blue">${icon('restart')}Baştan dene</button>` : ''}<button id="levelResults" class="btn blue">${icon('map')}Bölümler</button><button id="home" class="btn cream">${icon('home')}Ana menü</button></div></div>`;
    show('over');
  }
  function showLevelSelect() {
    mode = 'levels'; activeLevel = null;
    const totalStars = Object.values(sv.progress).reduce((sum, p) => sum + (p?.stars || 0), 0);
    const groups = [1, 2, 3].map(world => {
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
      return `<section class="world w${world}"><div class="world-head"><div><h3>${meta.name}</h3><small>${meta.subtitle}</small></div><span class="pill star">${icon('star')} ${worldStars} / 15</span></div><div class="level-row">${cards}</div></section>`;
    }).join('');
    $('levelSelect').innerHTML = `<div class="page"><header class="page-head"><button id="levelsBack" class="rbtn" aria-label="Ana menü">${icon('back')}</button><div class="sign"><b>Bölümler</b></div><span class="pill star">${icon('star')} ${totalStars} / 45</span><button id="levelsGarage" class="rbtn blue" aria-label="Garaj">${icon('wrench')}</button></header>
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
  const buildRules = () => ({ cols: buildLevel.grid[0], rows: buildLevel.grid[1] });
  function rememberBuild() { buildUndo.push(Builder.clone(editGrid)); if (buildUndo.length > 40) buildUndo.shift(); buildRedo = []; }
  function showBuild(level, returnTo = 'levels') {
    buildLevel = level || Levels.byId[sv.selectedLevel] || Levels.WORLD[0];
    activeLevel = buildLevel; buildReturn = returnTo; mode = 'build';
    const [cols, rows] = buildLevel.grid;
    editGrid = loadGrid(buildLevel);
    if (!editGrid.some(row => row.some(Boolean))) editGrid = Builder.defaultGrid(cols, rows);
    buildUndo = []; buildRedo = []; selectedBlock = 'wood'; hoverCell = null;
    const sel = id => `<button class="pt ${id === selectedBlock ? 'sel' : ''}" data-block="${id}" aria-label="${Builder.BLOCKS[id].name}" aria-pressed="${id === selectedBlock}"><img alt="" src="${Art.icon(id, 56)}"><span class="cost">${Builder.BLOCKS[id].cost}</span></button>`;
    let pal = '', lastCat = '';
    for (const id of Builder.ORDER) { const cat = Builder.BLOCKS[id].cat; if (lastCat && cat !== lastCat) pal += '<span class="gap"></span>'; lastCat = cat; pal += sel(id); }
    pal += `<span class="gap"></span><button class="pt" data-block="erase" aria-label="Silgi" aria-pressed="false">${icon('eraser')}</button>`;
    $('build').innerHTML = `<div class="build">
      <header class="b-top"><button id="buildBack" class="rbtn" aria-label="Geri">${icon('back')}</button>
        <div class="sign"><small>${buildLevel.id} · ${buildLevel.area}</small><b>${buildLevel.name}</b></div>
        <span class="pill star" title="Bölüm hedefi">${icon('flag')} ${buildLevel.goal} m</span>
        <span class="pill" id="costPill" title="Araç maliyeti. Bütçenin altında kalırsan +40 ₡ tasarruf bonusu kazanırsın.">₡ <span id="costVal">0</span> / ${buildLevel.budget.coins}</span></header>
      <div class="b-main">
        <div class="b-tools"><button id="buildUndo" class="rbtn blue sm" aria-label="Geri al">${icon('undo')}</button><button id="buildRedo" class="rbtn blue sm" aria-label="Yinele">${icon('undo', 'flip')}</button><button id="buildClear" class="rbtn blue sm" aria-label="Temizle">${icon('trash')}</button><button id="buildReset" class="rbtn blue sm" aria-label="Son tasarıma dön">${icon('restart')}</button></div>
        <div class="b-stage"><canvas id="bc" role="img" aria-label="Araç tasarım ızgarası. Dokun ya da sürükleyerek parça yerleştir."></canvas></div>
        <aside class="b-side"><div class="part-card"><img id="pcImg" alt=""><b id="pcName"></b><span class="price" id="pcPrice"></span><p id="pcDesc"></p></div>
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
      if (isLoose) { c.strokeStyle = '#e5322d'; c.lineWidth = 2; c.setLineDash([4, 3]); c.strokeRect(cc * cell + 2, r * cell + 2, cell - 4, cell - 4); c.setLineDash([]); }
    }
    // Ağırlık merkezi işareti
    if (lastCheck?.model?.blocks.length) {
      const m = lastCheck.model, px = (cols / 2) * cell + m.center.x * k, py = (rows / 2) * cell + m.center.y * k;
      c.strokeStyle = 'rgba(40,20,0,.55)'; c.fillStyle = 'rgba(255,214,60,.9)'; c.lineWidth = 1.4; c.beginPath(); c.arc(px, py, cell * .16, 0, Art.TAU); c.fill(); c.stroke();
      c.beginPath(); c.moveTo(px - cell * .3, py); c.lineTo(px + cell * .3, py); c.moveTo(px, py - cell * .3); c.lineTo(px, py + cell * .3); c.stroke();
    }
    if (hoverCell && !buildPointerDown) {
      const [r, cc] = hoverCell;
      if (selectedBlock === 'erase') { if (editGrid[r][cc]) { c.fillStyle = 'rgba(229,50,45,.25)'; c.fillRect(cc * cell, r * cell, cell, cell); } }
      else drawAt(selectedBlock, r, cc, .55);
      c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 2; c.strokeRect(cc * cell + 1, r * cell + 1, cell - 2, cell - 2);
    }
  }
  function updateBuildInfo() {
    if (!buildLevel || !editGrid) return;
    const check = Builder.validate(editGrid, buildRules()), s = check.stats; lastCheck = check;
    const spec = Builder.BLOCKS[selectedBlock];
    $('pcName').textContent = spec ? spec.name : 'Silgi';
    $('pcPrice').textContent = spec ? (spec.cost ? '₡ ' + spec.cost + ' · ' : 'Ücretsiz · ') + spec.mass + ' kütle' : 'Parçayı kaldırır';
    $('pcDesc').textContent = spec ? spec.desc : 'Dokunduğun ya da sürüklediğin parçaları siler.';
    const img = $('pcImg'); if (spec) { img.src = Art.icon(selectedBlock, 56); img.style.visibility = ''; } else img.style.visibility = 'hidden';
    const ratio = Math.round(Builder.powerRatio(s));
    $('bStats').innerHTML = [['Blok', s.blocks], ['Kütle', s.mass.toFixed(1)], ['Güç/kütle', ratio, ratio > 0 && ratio < 60 ? 'bad' : ''], ['Teker', s.wheels], ['Güç', Math.round(s.power + s.air)], ['Maliyet', '₡ ' + s.cost]].map(([a, b, cls]) => `<span class="${cls || ''}"><b>${b}</b><small>${a}</small></span>`).join('');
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
    sv.builds[buildLevel.id] = Builder.clone(editGrid); sv.build = Builder.clone(editGrid); sv.selectedLevel = buildLevel.id; store();
    play();
  }
  function buildCell(r, c, toggleSame = true) {
    if (!editGrid?.[r] || c < 0 || c >= editGrid[r].length) return false;
    const current = editGrid[r][c], next = selectedBlock === 'erase' ? null : selectedBlock;
    if ((current || null) === (next || null)) { if (!current || !toggleSame) return false; editGrid[r][c] = null; }
    else editGrid[r][c] = next;
    if (window.AudioFX && next) AudioFX.play('click');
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
    c.save(); c.translate(w / 2 - (x0 + x1) / 2 * k, gy - model.bottom * k - 2); c.scale(k, k); Art.vehicle(c, model, { t: 1.2, wr: .4, face: 'happy', look: .5 }); c.restore();
  }
  function garage() {
    mode = 'garage'; activeLevel = null;
    const level = Levels.byId[sv.selectedLevel] || Levels.WORLD[0], [cols, rows] = level.grid;
    const check = Builder.validate(loadGrid(level), { cols, rows }), model = check.model, s = model.stats;
    const health = clamp(sv.condition, 0, 100), repairCost = Math.max(0, Math.round((100 - health) * .72));
    const progressEntries = Object.values(sv.progress || {});
    const completed = progressEntries.filter(v => v?.completed).length, stars = progressEntries.reduce((n, v) => n + clamp(v?.stars || 0, 0, 3), 0);
    const upgrades = Object.keys(UP).map(k => `<div class="shop-card"><b>${UP[k][0]}</b><small>${UP[k][2]}</small><span class="level">Seviye ${sv.lv[k]} / 10</span><button class="btn sm ${sv.lv[k] >= 10 ? 'cream' : ''}" data-u="${k}" ${sv.lv[k] >= 10 || sv.coins < cost(k) ? 'disabled' : ''}>${sv.lv[k] >= 10 ? 'Maksimum' : '₡ ' + cost(k) + ' · Yükselt'}</button></div>`).join('');
    $('garage').innerHTML = `<div class="page"><header class="page-head"><button id="home" class="rbtn" aria-label="Ana menü">${icon('back')}</button><div class="sign"><b>Garaj</b></div><span class="pill star">₡ ${sv.coins}</span></header>
      <div class="page-body"><div class="garage-grid"><section class="panel garage-car"><canvas id="gc" role="img" aria-label="Kayıtlı araç tasarımın"></canvas>
        <div class="stat-line"><span>Gövde dayanımı</span><div class="mini-bar"><i style="width:${health}%"></i></div><b>${Math.round(health)}%</b></div>
        <div class="stat-line"><span>En iyi mesafe</span><b>${sv.best} m</b></div>
        <div class="stat-line"><span>Parça · kütle</span><b>${s.blocks} · ${s.mass.toFixed(1)}</b></div>
        <div class="stat-line"><span>Tekerlek · güç</span><b>${s.wheels} · ${Math.round(s.power + s.air)}</b></div>
        <div class="stat-line"><span>Bölüm · yıldız</span><b>${completed}/15 · ${stars}/45</b></div></section>
        <section><div class="shop-grid">${upgrades}</div></section></div>
        <div class="garage-actions"><button id="repairCar" class="btn" ${repairCost === 0 || sv.coins < repairCost ? 'disabled' : ''}>${icon('wrench')}Onarım · ₡ ${repairCost}</button><button id="garageBuild" class="btn blue">${icon('wrench')}Tasarımı düzenle</button><button id="go" class="btn lg">${icon('play')}Oyuna dön</button></div>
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
    e.preventDefault(); buildPointerDown = true; lastPaintCell = cell.join(','); strokeBefore = Builder.clone(editGrid);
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
    else if (id === 'buildStart') startBuiltLevel();
    else if (id === 'buildBack') { if (buildReturn === 'pause') { mode = 'pause'; paused = 1; show('pause'); } else showLevelSelect(); }
    else if (id === 'buildClear') { rememberBuild(); editGrid = editGrid.map(row => row.map(() => null)); updateBuildInfo(); drawBuild(); }
    else if (id === 'buildReset') { rememberBuild(); editGrid = loadGrid(buildLevel); updateBuildInfo(); drawBuild(); }
    else if (id === 'buildUndo' && buildUndo.length) { buildRedo.push(Builder.clone(editGrid)); editGrid = buildUndo.pop(); updateBuildInfo(); drawBuild(); }
    else if (id === 'buildRedo' && buildRedo.length) { buildUndo.push(Builder.clone(editGrid)); editGrid = buildRedo.pop(); updateBuildInfo(); drawBuild(); }
    else if (id === 'levelsBack') prepMenu();
    else if (id === 'levelsGarage' || id === 'gar' || id === 'togar' || id === 'mapGarage') garage();
    else if (id === 'opts') settings();
    else if (id === 'mapBtn' || id === 'pauseMap' || id === 'resultMap') mapScreen();
    else if (id === 'mapBack') { if (mapReturn === 'pause') { mode = 'pause'; paused = 1; show('pause'); } else if (mapReturn === 'over') { mode = 'over'; show('over'); } else prepMenu(); }
    else if (id === 'repairCar') { const fee = Math.max(0, Math.round((100 - clamp(sv.condition, 0, 100)) * .72)); if (fee <= sv.coins && fee > 0) { sv.coins -= fee; sv.condition = 100; if (car) { car.health = 100; car.crash = false; } store(); garage(); } }
    else if (id === 'settingsBack' || id === 'home') prepMenu();
    else if (id === 'resume') { paused = 0; mode = 'run'; show(null); }
    else if (id === 'editBuild' && activeLevel) showBuild(activeLevel, 'pause');
    else if (id === 'garageBuild') showBuild(Levels.byId[sv.selectedLevel] || Levels.WORLD[0], 'levels');
    else if (id === 'quit') { paused = 0; prepMenu(); }
    else if (upgrade && sv.lv[upgrade] < 10 && sv.coins >= cost(upgrade)) { sv.coins -= cost(upgrade); sv.lv[upgrade]++; store(); garage(); }
    else if (cfg) { sv.cfg[cfg] = !sv.cfg[cfg]; if (cfg === 'sound' && window.AudioFX) AudioFX.setEnabled(sv.cfg.sound); if (cfg === 'music' && window.AudioFX) AudioFX.setMusic(sv.cfg.music); store(); settings(); }
    else if (id === 'pa') { paused = 1; mode = 'pause'; show('pause'); }
  });

  // ---- Dokunmatik + klavye ----
  document.querySelectorAll('.b').forEach(el => {
    const k = el.dataset.k;
    const set = v => ev => { ev.preventDefault(); inp[k] = v; el.classList.toggle('pressed', !!v); };
    el.addEventListener('pointerdown', ev => { try { el.setPointerCapture(ev.pointerId); } catch (e) {} set(1)(ev); });
    el.addEventListener('pointerup', set(0));
    el.addEventListener('pointercancel', set(0));
    el.addEventListener('lostpointercapture', set(0));
  });
  const KM = { ArrowUp: 'gas', w: 'gas', ArrowDown: 'brake', s: 'brake', ArrowLeft: 'tl', a: 'tl', ArrowRight: 'tr', d: 'tr', Shift: 'boost', b: 'boost', r: 'rocket' };
  const key = v => e => {
    if (e.key === 'Escape' && mode === 'run') { paused = 1; mode = 'pause'; show('pause'); e.preventDefault(); return; }
    if (mode !== 'run') return;
    const k = KM[e.key.length > 1 ? e.key : e.key.toLowerCase()];
    if (k) { inp[k] = v; e.preventDefault(); document.querySelectorAll('.b[data-k="' + k + '"]').forEach(b => b.classList.toggle('pressed', !!v)); }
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
    const thrusting = mode === 'run' && !!inp.gas && car.fuel > 0;
    Art.vehicle(g, model, { t: clockT, hp: car.blockHP, wr: car.wr, gas: thrusting, rocketBurn: car.rocketBurn, rocketSpent: !car.rocketReady && model.stats.rocket > 0, face: carFace(), look: clamp(car.vx / 420, -1, 1), a: car.a });
    if (car.boosting) { g.save(); g.translate(minX - 1, 2); Art.flame(g, 30 + Math.sin(clockT * 40) * 5, 7, clockT); g.restore(); }
    if (car.doorThreat > .1) { g.strokeStyle = '#ffb02e'; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.arc(0, 0, (maxX - minX) * .5 + 8 + 3 * Math.sin(clockT * 18), -.8, .9); g.stroke(); }
    g.restore();
  }
  function drawZombieWorld(z) {
    const spec = Zombies.TYPES[z.type] || Zombies.TYPES.walker, jumpY = z.jump > 0 ? Math.sin((1 - z.jump) * Math.PI) * 48 : 0;
    Art.zombie(g, z, spec, { x: z.x, y: T(z.x), dir: Math.sign(car.x - z.x) || 1, t: clockT, air: jumpY });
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
    if (scene) {
      for (const p of pickups) if (p.x > x0 - 40 && p.x < x1 + 40) Art.pickup(g, p.kind, p.x, T(p.x), clockT);
      for (const z of zombies) if (z.alive && z.x > x0 - 80 && z.x < x1 + 80) drawZombieWorld(z);
      drawCar();
      debris.forEach(drawDebris); drawFx(); drawPopups();
    }
    g.globalAlpha = 1; g.restore();
    Scenery.drawForeground(g, th, view);
    if (mode === 'run' || mode === 'pause') drawScreenFx();
    g.restore();
  }
  function draw() { drawWorld(); }

  // Ana menüde araç yolda yavaşça ilerler; sahne canlı görünür.
  function attract(dt) {
    if (zombies.length || debris.length || fx.length || popups.length || pickups.length) { zombies = []; debris = []; fx = []; popups = []; pickups = []; }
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
  init(); show('menu'); requestAnimationFrame(loop);
})();
