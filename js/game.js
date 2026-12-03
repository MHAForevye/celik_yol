// Çelik Yol — arcade sürüş, düşman birlikleri ve parça bazlı araç hasarı.
(() => {
  'use strict';
  const $ = id => document.getElementById(id), P = Physics, T = (x, level) => P.T(x, level || activeLevel);
  const cv = $('c'), g = cv.getContext('2d');
  let W = 0, H = 0, VW = 0, VH = 0, VOY = 0, S = 1, DPR = 1, dprCap = 2.25;
  const resize = () => {
    W = innerWidth; H = innerHeight;
    DPR = Math.min(dprCap, Math.max(1, window.devicePixelRatio || 1));
    cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
    cv.style.width = W + 'px'; cv.style.height = H + 'px';
    g.setTransform(DPR, 0, 0, DPR, 0, 0);
    VW = W; VH = Math.min(H, W * 9 / 16); VOY = (H - VH) / 2; S = VH / 520;
    document.documentElement.style.setProperty('--view-top', VOY + 'px');
    document.documentElement.style.setProperty('--view-bottom', (H - VOY - VH) + 'px');
  };
  addEventListener('resize', resize); resize();

  const UP = {
    engine: ['Motor', 100, 'Daha yüksek sürüş gücü'],
    fuel: ['Yakıt deposu', 80, 'Daha uzun menzil'],
    boost: ['Nitro sistemi', 90, 'Daha uzun nitro süresi'],
    armor: ['Gövde zırhı', 120, 'Gelen hasarı azaltır'],
    suspension: ['Süspansiyon', 110, 'Zıplama ve iniş darbelerini yumuşatır'],
    tires: ['Arazi lastikleri', 95, 'Yol tutuşunu ve frenlemeyi iyileştirir'],
    transmission: ['Şanzıman', 130, 'Hızlanma ve son hızı artırır'],
  };
  const defaults = { v: 7, coins: 0, build: null, builds: {}, progress: {}, best: 0, condition: 100, lv: { engine: 0, fuel: 0, boost: 0, armor: 0, suspension: 0, tires: 0, transmission: 0 }, cfg: { partDamage: true, sound: true, music: true, haptics: true } };
  let sv = defaults;
  try {
    const old = JSON.parse(localStorage.getItem('zy') || '{}');
    sv = { ...defaults, ...old, lv: { ...defaults.lv, ...(old.lv || {}) }, cfg: { ...defaults.cfg, ...(old.cfg || {}) }, builds: { ...(old.builds || {}) }, progress: { ...(old.progress || {}) } };
  } catch (e) { sv = defaults; }
  const store = () => { try { localStorage.setItem('zy', JSON.stringify(sv)); } catch (e) {} };
  if (window.AudioFX) { AudioFX.setEnabled(sv.cfg.sound !== false); AudioFX.setMusic(sv.cfg.music !== false); }
  const cost = k => Math.round(UP[k][1] * 1.55 ** sv.lv[k]);

  let mode = 'menu', paused = 0, inp = {}, mapReturn = 'menu';
  let activeLevel = null, buildLevel = null, buildReturn = 'levels', editGrid = null, selectedBlock = 'wood', buildUndo = [], buildRedo = [], buildPointerDown = false, lastBuildPointerAt = 0, lastPaintCell = '';
  let car, zombies, debris, fx, pickups, delivered;
  let cam, nextEnemy, nextPickup, kills, dist, fuelMax, boostMax, runStarted, idle, crashT, landingCD = 0;
  let last = 0, accumulator = 0, smokeClock = 0;
  let combo = 0, comboT = 0, bestCombo = 0, bonusCoins = 0, popups = [], hitFlash = 0, dustClock = 0, attractX = 140, perfAvg = 16.7, slowFrames = 0, clockT = 0;
  const vibrate = ms => { if (sv.cfg.haptics && navigator.vibrate) { try { navigator.vibrate(ms); } catch (e) {} } };

  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const speed = () => Math.hypot(car.vx, car.vy);
  const ZONES = [
    { name: 'TERK EDİLMİŞ ŞEHİR', at: 0, sky: ['#343a48','#bf805b','#e4a66c','#45403e'], far: '#6c6260', near: '#484649', note: 'Boş sokaklar ve paslı araç enkazları' },
    { name: 'ÇİFTLİK YOLU', at: 900, sky: ['#344b42','#7f9b67','#d2b17a','#303941'], far: '#536b58', near: '#35483b', note: 'Yıkılmış ahırlar ve çitler' },
    { name: 'SIK ORMAN', at: 1900, sky: ['#172b29','#476553','#8a9871','#191e29'], far: '#303f38', near: '#202d28', note: 'Sisli ağaçlar ve dar geçitler' },
    { name: 'MEZARLIK', at: 3000, sky: ['#26313d','#65717d','#a98a79','#27383a'], far: '#4a555e', near: '#304044', note: 'Eski mezar taşları ve kırık duvarlar' },
    { name: 'TÜNEL AĞZI', at: 4200, sky: ['#39353a','#8d716e','#c7a17c','#443630'], far: '#665a59', near: '#51433b', note: 'Karanlık geçitler ve çökmüş yollar' },
    { name: 'SON OTOYOL', at: 5600, sky: ['#252b43','#655b79','#cf8b80','#34313b'], far: '#62566a', near: '#3c3945', note: 'Açık arazide son teslimat hattı' }
  ];
  const zoneAt = x => { const m = x / 40; let z = ZONES[0]; for (const q of ZONES) if (m >= q.at) z = q; return z; };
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
  delete sv.paint; delete sv.partWear; // Sabit SUV döneminden kalan alanlar blok aracına ait değildir.
  sv.lv = Object.fromEntries(Object.keys(UP).map(k => [k, safeNumber(sv.lv?.[k], 0, 0, 10, true)]));
  const rawProgress = sv.progress && typeof sv.progress === 'object' ? sv.progress : {};
  sv.progress = {};
  for (const [id, record] of Object.entries(rawProgress)) {
    if (!Levels.byId[id] || !record || typeof record !== 'object') continue;
    sv.progress[id] = {
      stars: safeNumber(record.stars, 0, 0, 3, true),
      best: safeNumber(record.best, 0, 0, 1000000, true),
      cargoOk: record.cargoOk === true,
      completed: record.completed === true,
    };
  }
  sv.builds = sv.builds && typeof sv.builds === 'object' ? sv.builds : {};
  sv.v = 7;
  sv.cfg = Object.fromEntries(Object.keys(defaults.cfg).map(k => [k, typeof sv.cfg?.[k] === 'boolean' ? sv.cfg[k] : defaults.cfg[k]]));

  function init() {
    inp = {};
    const l = sv.lv;
    let grid = Builder.normalize((activeLevel && sv.builds[activeLevel.id]) || ((!activeLevel || activeLevel.id === Levels.first) ? sv.build : null) || Builder.DEFAULT,
      activeLevel?.grid?.[0] || Builder.COLS, activeLevel?.grid?.[1] || Builder.ROWS);
    const gridRules = { cols: activeLevel?.grid?.[0] || Builder.COLS, rows: activeLevel?.grid?.[1] || Builder.ROWS };
    if (!Builder.validate(grid, gridRules).valid) grid = Builder.normalize(Builder.DEFAULT, gridRules.cols, gridRules.rows);
    const model = Builder.compile(grid, gridRules);
    fuelMax = (activeLevel?.fuel || 22) + 3 * l.fuel; boostMax = 2.4 + .65 * l.boost;
    const blockHP = Object.fromEntries(model.blocks.map(b => [b.key, b.hp]));
    car = {
      x: 100, y: T(100, activeLevel) - model.wheelBottom - 5, vx: 0, vy: 0, a: 0, w: 0, wr: 0,
      fuel: fuelMax, boost: boostMax, health: clamp(Number(sv.condition == null ? 100 : sv.condition), 0, 100),
      blockHP, model, level: activeLevel, cargoLost: false, cargoOk: true,
      doorThreat: 0,
      rpm: 900, gear: 1, impact: 0, power: model.stats.power * (1 + .12 * l.engine) * (1 + .055 * l.transmission),
      boostPower: 600, boosting: false, rocketReady: model.stats.rocket > 0, rocketBurn: 0,
      crash: clamp(Number(sv.condition == null ? 100 : sv.condition),0,100) <= 0 || model.wheels.length < 1,
    };
    zombies = []; debris = []; fx = []; pickups = [];
    cam = { x: car.x - 150, y: car.y - 250, shake: 0 };
    delivered = 0; nextEnemy = activeLevel?.zombies?.safeStart || 620; nextPickup = 1200; kills = 0; dist = 0; runStarted = 0; idle = 0; crashT = 0; landingCD = 0;
    combo = 0; comboT = 0; bestCombo = 0; bonusCoins = 0; popups = []; hitFlash = 0; dustClock = 0;
    const rocket = $('rocketBtn'); if (rocket) rocket.classList.toggle('hide', !model.stats.rocket);
    const edit = $('editBuild'); if (edit) edit.classList.toggle('hide', !activeLevel);
  }

  function spark(x, y, count = 8, color = '#ffc16b', power = 220) {
    for (let i = 0; i < count; i++) {
      const a = rand(-Math.PI, Math.PI), v = rand(power * .25, power);
      if (fx.length < 260) fx.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: rand(.18, .55), max: .55, c: color, s: rand(1.5, 3.8), gy: 500 });
    }
  }
  function popup(x, y, text, color = '#ffe2a1', size = 15) {
    if (popups.length < 14) popups.push({ x, y, text, color, size, l: 1.05, max: 1.05 });
  }
  function breakBlock(key) {
    if (!car?.model) return;
    const oldModel = car.model, broken = oldModel.blocks.find(b => b.key === key);
    if (!broken) return;
    const grid = Builder.clone(oldModel.grid); grid[broken.r][broken.c] = null;
    if (broken.id === 'cargo') car.cargoLost = true;
    const groups = Builder.connectedComponents(grid);
    const main = groups.find(group => group.some(cell => cell.id === 'engine')) || groups.slice().sort((a, b) => b.length - a.length)[0] || [];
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
    // Kütle merkezi değişince ayakta kalan blokların dünya koordinatı aynı kalır.
    const dx = model.center.x - oldModel.center.x, dy = model.center.y - oldModel.center.y;
    const co = Math.cos(car.a), si = Math.sin(car.a);
    car.x += dx * co - dy * si; car.y += dx * si + dy * co;
    const previousHP = car.blockHP || {};
    car.model = model;
    car.blockHP = Object.fromEntries(model.blocks.map(b => [b.key, previousHP[b.key] == null ? b.hp : previousHP[b.key]]));
    if (!model.stats.cargo) car.cargoLost = true;
    car.power = model.stats.power * (1 + .12 * sv.lv.engine) * (1 + .055 * sv.lv.transmission);
    if (!model.stats.wheels || !model.stats.power) car.crash = true;
    spark(car.x + broken.x, car.y + broken.y, 12, broken.id === 'wood' ? '#c99a5b' : '#aab8b6', 190);
    if (window.AudioFX) AudioFX.play(broken.id === 'wood' || broken.id === 'cargo' ? 'woodbreak' : 'metalbreak');
    popup(car.x + broken.x, car.y + broken.y - 20, broken.id === 'cargo' ? 'KARGO DÜŞTÜ!' : 'PARÇA KOPTU', broken.id === 'cargo' ? '#ffb77b' : '#e4d0a3', 13);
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
    const candidates = (car.model?.blocks || []).filter(b => b.id !== 'wheel' && b.id !== 'bigwheel' && (car.blockHP[b.key] ?? 0) > 0)
      .sort((a,b) => side > 0 ? b.x - a.x : a.x - b.x);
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
    popup(z.x, T(z.x) - 60, '+' + gain + (combo > 1 ? '  x' + combo : ''), '#a8e08c', 15);
    if (window.AudioFX) AudioFX.play('splat');
    spark(z.x, T(z.x) - 22, 14, '#7fae5a', 190);
  }
  function updateEnemies(dt) {
    const rules = activeLevel?.zombies || { density: .55, types: ['walker','runner','fatty'], safeStart: 620 };
    while (nextEnemy < car.x + VW / S + 750) {
      const seed = (activeLevel?.seed || 876) + Math.floor(nextEnemy / 23);
      const n = 1 + Math.floor((Math.sin(seed * 12.9898) * .5 + .5) * (1 + rules.density * 5));
      for (let i = 0; i < Math.min(n, 6); i++) zombies.push(Zombies.create(nextEnemy + i * (35 + (i % 3) * 14), seed + i * 7.1, rules.types));
      nextEnemy += 430 + Math.abs(Math.sin(seed * 4.17)) * (850 - rules.density * 330);
    }
    for (const z of zombies) {
      if (!z.alive) continue;
      const spec = Zombies.update(z, dt), dx = z.x - car.x;
      const near = Math.abs(dx) < 48 && Math.abs(car.y - (T(car.x) - 28)) < 90;
      const speedNow = Math.abs(car.vx);
      const impactPower = speedNow + Math.max(0, car.model.mass - 10) * 12 + (car.model.stats.crush || 0) * 90;
      if (near && z.jump < .32 && speedNow > 105 && z.hitCD <= 0) {
        const strength = Math.max(1, Math.floor(impactPower / Math.max(100, spec.threshold)));
        z.hp = Math.max(0, z.hp - strength); z.hitCD = .42;
        if (z.hp <= 0) { killZombie(z); car.vx *= z.big ? .88 : .98; continue; }
        car.vx *= .84; damageCar(spec.damage * .7, 'impact', car.x + (dx > 0 ? 20 : -20));
        popup(z.x, T(z.x) - 54, 'DİRENİYOR!', '#e8cb91', 11);
      }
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
  function drawZombie(z) {
    const spec = Zombies.TYPES[z.type] || Zombies.TYPES.walker;
    const groundY = T(z.x), jumpY = z.jump > 0 ? Math.sin((1 - z.jump) * Math.PI) * 48 : 0;
    const s = spec.scale, w = Math.sin(z.phase), dir = Math.sign(car.x - z.x) || 1;
    g.save(); g.translate(z.x, groundY - jumpY); g.scale(dir * s, s);
    g.fillStyle = '#00000033'; g.beginPath(); g.ellipse(0, jumpY / Math.max(.5,s), 16 + jumpY * .09, 4, 0, 0, 7); g.fill();
    g.strokeStyle = '#384a3c'; g.lineWidth = 6; g.lineCap = 'round';
    g.beginPath(); g.moveTo(-3, -22); g.lineTo(-6 + w * 7, -1); g.moveTo(3, -22); g.lineTo(6 - w * 7, -1); g.stroke();
    g.fillStyle = z.type === 'runner' ? '#5d7353' : '#695c70'; g.beginPath(); g.roundRect(-10, -47, 20, 28, 5); g.fill();
    g.strokeStyle = spec.color; g.lineWidth = z.type === 'gravedigger' ? 7 : 5;
    g.beginPath(); g.moveTo(5, -42); g.lineTo(24, -38 + w * 3); g.moveTo(5, -35); g.lineTo(22, -31 - w * 3); g.stroke();
    g.fillStyle = spec.color; g.beginPath(); g.arc(2, -56, z.type === 'gravedigger' ? 12 : 9, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#e7dfab'; g.fillRect(-2, -59, 3, 3); g.fillRect(5, -59, 3, 3);
    g.fillStyle = '#563b35'; g.fillRect(0, -51, 8, 2);
    if (z.hp > 1) { g.strokeStyle = '#d7c18f'; g.lineWidth = 2; g.beginPath(); g.arc(2, -35, 15, -.6, .7); g.stroke(); }
    if (z.type === 'gravedigger') { g.fillStyle = '#c1b38e'; g.fillRect(-10,-69,22,5); g.fillRect(-5,-74,12,5); }
    g.restore();
  }

  function update(dt) {
    const oldX = car.x;
    const boostBeforeStep = car.boosting, rocketBeforeStep = car.rocketReady;
    for (let i = 0; i < 4; i++) {
      const result = P.step(car, inp, dt / 4, { power: car.power, boost: car.boostPower, suspension: 1 + .11 * sv.lv.suspension, traction: 1 + .1 * sv.lv.tires, steering: 1 + .035 * sv.lv.tires });
      if (result?.invalid) { car.crash = true; break; }
      for (const hit of (result?.hits || [])) damageBlock(hit.key, hit.amount);
    }
    if (car.boosting && !boostBeforeStep && window.AudioFX) AudioFX.play('boost');
    if (rocketBeforeStep && !car.rocketReady && window.AudioFX) AudioFX.play('rocket');
    landingCD = Math.max(0, landingCD - dt);
    car.doorThreat = Math.max(0, (car.doorThreat || 0) - dt * 1.8);
    if (car.impact > 180 && landingCD <= 0) { damageCar(Math.min(16, (car.impact - 150) * .025 / (1 + .14 * sv.lv.suspension)), 'impact', car.x + 12); cam.shake = Math.max(cam.shake || 0, Math.min(8, car.impact * .018)); spark(car.x, car.y + 15, 12, '#d5c1a0', 210); landingCD = .55; }
    car.impact *= .35;
    smokeClock -= dt;
    if (car.health < 34 && smokeClock <= 0 && fx.length < 250) {
      smokeClock = .13; fx.push({ x: car.x - 34, y: car.y - 37, vx: rand(-22, 5), vy: rand(-42, -18), l: .9, max: .9, c: '#7f898b88', s: rand(4, 8), gy: -3, smoke: 1 });
    }
    dist = Math.max(0, (car.x - 100) / 40);
    comboT = Math.max(0, comboT - dt); if (comboT <= 0) combo = 0;
    hitFlash = Math.max(0, hitFlash - dt * 2.4);
    for (const q of popups) { q.l -= dt; q.y -= 34 * dt; } popups = popups.filter(q => q.l > 0);
    dustClock -= dt;
    if (car.ground && Math.abs(car.vx) > 170 && dustClock <= 0 && fx.length < 230) {
      dustClock = .045; const co = Math.cos(car.a), si = Math.sin(car.a);
      fx.push({ x: car.x - 32 * co - 17 * si, y: car.y - 32 * si + 17 * co, vx: -Math.abs(car.vx) * .12 + rand(-14, 6), vy: rand(-34, -8), l: .55, max: .55, c: '#c9b894', s: rand(3, 6.5), gy: -18, dust: 1 });
    }
    updateEnemies(dt);
    if (car.cargoLost) { over(); return; }

    while (nextPickup < car.x + W / S + 500) { const roll = Math.random(); pickups.push({ x: nextPickup, used: false, kind: roll < .36 ? 'repair' : roll < .68 ? 'fuel' : 'nitro' }); nextPickup += rand(1250, 1800); }
    for (const p of pickups) if (!p.used && Math.abs(p.x - car.x) < 48 && Math.abs(T(p.x) - car.y) < 82) {
      p.used = true;
      if (window.AudioFX) AudioFX.play('pickup');
      if (p.kind === 'repair') {
        car.health = Math.min(100, car.health + 18);
        const damaged = car.model.blocks.filter(b => (car.blockHP[b.key] ?? b.hp) < b.hp).sort((a, b) => (car.blockHP[a.key] ?? a.hp) / a.hp - (car.blockHP[b.key] ?? b.hp) / b.hp)[0];
        if (damaged) car.blockHP[damaged.key] = Math.min(damaged.hp, (car.blockHP[damaged.key] ?? damaged.hp) + 28);
        spark(p.x,T(p.x)-18,12,'#9de2a4',170);
      }
      else if (p.kind === 'nitro') { car.boost = Math.min(boostMax, car.boost + 1.4); spark(p.x,T(p.x)-18,10,'#65d6ec',150); }
      else { car.fuel = Math.min(fuelMax, car.fuel + 4); spark(p.x,T(p.x)-18,8,'#a7d77b',140); }
    }
    for (const d of debris) {
      d.vy += 850 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.a += d.w * dt; d.life -= dt;
      const ground = T(d.x) - 4;
      if (d.y > ground) { d.y = ground; d.vy *= -.24; d.vx *= .72; d.w *= .7; }
    }
    for (const f of fx) { f.vy += (f.gy || 0) * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.l -= dt; }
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
    setHud('am', 't', 'Ezilen ' + kills + (activeLevel ? '/' + (activeLevel.stars?.zombiesCrushed || 0) : '')); setHud('di', 't', Math.floor(dist) + ' m'); setHud('sp', 't', Math.round(sp / 6) + ' km/s');
    setHud('zone', 't', zoneAt(car.x).name);
    const goal = activeLevel ? activeLevel.goalX / 40 : 6000;
    if (!delivered && dist >= goal && !car.cargoLost) { delivered = 1; bonusCoins += activeLevel ? 110 : 300; popup(car.x, car.y - 80, 'TESLİMAT EDİLDİ!', '#ffe27a', 22); over(); }
    if (oldX > car.x + 180) car.x = oldX - 180;
  }

  const hc = {};
  const setHud = (id, kind, v) => { const k = id + kind; if (hc[k] === v) return; hc[k] = v; const el = $(id); if (kind === 'w') el.style.width = v; else el.textContent = v; };

  // ---- Ekranlar ----
  function show(id) {
    ['menu', 'levelSelect', 'build', 'garage', 'map', 'settings', 'over', 'pause'].forEach(s => $(s).classList.toggle('hide', s !== id));
    const running = id === null;
    if (window.AudioFX && id !== null && id !== 'over') AudioFX.scene(id === 'pause' ? 'pause' : 'menu'); else if (window.AudioFX && id === null && mode === 'run') AudioFX.scene('run');
    if (!running) { inp = {}; if (window.AudioFX) AudioFX.updateEngine(0, 0, false, false); }
    $('hud').classList.toggle('hide', !running); $('ctl').classList.toggle('hide', !running);
  }
  function play() {
    if (window.AudioFX) AudioFX.unlock();
    init(); mode = 'run'; paused = 0; accumulator = 0; show(null); for (const k in hc) delete hc[k];
    if (window.AudioFX) AudioFX.scene('run');
    try { document.documentElement.requestFullscreen?.().catch(() => {}); } catch (e) {}
    try { screen.orientation?.lock?.('landscape').catch(() => {}); } catch (e) {}
  }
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
    const earned = campaign ? (succeeded ? 100 + stars * 35 + bonusCoins : Math.floor(dist * .45) + bonusCoins) : Math.floor(dist * 1.15) + bonusCoins;
    sv.coins += earned; sv.best = Math.max(sv.best, km); sv.condition = car.health; store(); mode = 'over'; paused = 0;
    if (window.AudioFX) { AudioFX.play(succeeded ? 'success' : 'fail'); AudioFX.scene('menu'); }
    vibrate([60, 40, 90]);
    const lost = (debris || []).filter(d => d.kind === 'block').length;
    const tile = (k, v) => `<div class="stat-tile"><small>${k}</small><b>${v}</b></div>`;
    const next = campaign ? Levels.next(activeLevel.id) : null;
    const title = succeeded ? 'TESLİMAT TAMAM!' : car.cargoLost ? 'KARGO KAYBEDİLDİ' : car.health <= 0 || car.crash ? 'ARAÇ HAREKETSİZ' : 'TESLİMAT BAŞARISIZ';
    const mainAction = campaign && succeeded && next ? `<button id="nextLevel" class="primary">SONRAKİ BÖLÜM · ${next.id}</button>` : campaign ? `<button id="retryBuild" class="primary">TASARIMI DÜZENLE</button>` : `<button id="again" class="primary">TEKRAR DENE</button>`;
    $('over').innerHTML = `<div class="eyebrow">${campaign ? 'DÜNYA ' + activeLevel.world + ' / BÖLÜM ' + activeLevel.id : 'HAYATTA KALMA RAPORU'}</div><h2>${title}</h2>
      <div class="stars" aria-label="${stars} yıldız">${[0, 1, 2].map(i => `<span class="${i < stars ? 'on' : ''}">★</span>`).join('')}</div>
      ${isRecord ? '<div class="record-banner">YENİ REKOR!</div>' : ''}
      <div class="over-grid">${tile('MESAFE', km + ' m')}${tile('REKOR', sv.best + ' m')}${tile('EZİLEN ZOMBİ', kills)}${tile('EN İYİ KOMBO', 'x' + Math.max(1, bestCombo))}${tile('KOPAN PARÇA', lost)}${tile('KAZANÇ', '₡ ' + earned)}</div>
      <p class="over-bal">Bakiye: <b>₡ ${sv.coins}</b></p>
      ${mainAction}<button id="again">BAŞTAN DENE</button><button id="levelResults">BÖLÜM HARİTASI</button><button id="home">ANA MENÜ</button>`;
    show('over');
  }
  function showLevelSelect() {
    mode = 'levels';
    const totalStars = Object.values(sv.progress).reduce((sum, p) => sum + (p?.stars || 0), 0);
    const groups = [1, 2, 3].map(world => {
      const meta = Levels.WORLD_NAMES[world];
      const cards = Levels.WORLD.filter(level => level.world === world).map(level => {
        const index = Levels.WORLD.findIndex(v => v.id === level.id);
        const done = sv.progress[level.id] || {};
        const unlocked = index === 0 || !!(sv.progress[Levels.WORLD[index - 1].id]?.completed);
        const stars = Math.max(0, Math.min(3, done.stars || 0));
        return `<button class="level-card ${unlocked ? '' : 'locked'} ${done.completed ? 'done' : ''}" data-level="${level.id}" ${unlocked ? '' : 'disabled'}>
          <span class="level-top"><b>${level.id}</b><span>${unlocked ? '★'.repeat(stars) + '☆'.repeat(3-stars) : '🔒'}</span></span>
          <strong>${level.name}</strong><small>${level.area} · Hedef ${level.goal} m</small>
          <span class="level-desc">${unlocked ? (done.completed ? 'TAMAMLANDI · ' + (done.best || 0) + ' m en iyi' : level.hint) : 'Önceki bölümü tamamla'}</span>
        </button>`;
      }).join('');
      const worldStars = Levels.WORLD.filter(level => level.world === world).reduce((sum, level) => sum + Math.min(3, sv.progress[level.id]?.stars || 0), 0);
      return `<section class="level-world"><div class="level-world-head"><div><div class="eyebrow">DÜNYA ${world}</div><h3>${meta.name}</h3><p>${meta.subtitle}</p></div><span class="world-stars">★ ${worldStars} / 15</span></div><div class="level-grid">${cards}</div></section>`;
    }).join('');
    $('levelSelect').innerHTML = `<div class="levels-wrap"><div class="levels-head"><div><div class="eyebrow">15 BÖLÜM · 3 DÜNYA</div><h2>BÖLÜM HARİTASI</h2></div><span class="credit-pill">★ ${totalStars} / 45</span></div>
      <p class="levels-intro">Aracını ızgarada kur, her teslimatta kargoyu koru ve zombilerin arasından geç.</p>
      ${groups}
      <div class="levels-actions"><button id="levelsBack" class="primary">ANA MENÜ</button><button id="levelsGarage">GARAJ</button></div></div>`;
    show('levelSelect');
  }
  function beginLevel(id) {
    const level = Levels.byId[id]; if (!level) return;
    const index = Levels.WORLD.findIndex(v => v.id === id);
    if (index > 0 && !sv.progress[Levels.WORLD[index - 1].id]?.completed) return;
    activeLevel = level; sv.selectedLevel = id;
    showBuild(level, 'levels');
  }
  function showBuild(level, returnTo = 'levels') {
    buildLevel = level || Levels.byId[sv.selectedLevel] || Levels.WORLD[0];
    buildReturn = returnTo; mode = 'build';
    const [cols, rows] = buildLevel.grid || [Builder.COLS, Builder.ROWS];
    const saved = sv.builds[buildLevel.id] || (sv.build && buildLevel.id === Levels.first ? sv.build : Builder.DEFAULT);
    editGrid = Builder.normalize(saved, cols, rows);
    if (!editGrid.some(row => row.some(Boolean))) editGrid = Builder.normalize(Builder.DEFAULT, cols, rows);
    buildUndo = []; buildRedo = []; selectedBlock = buildLevel.allowed.includes('wood') ? 'wood' : buildLevel.allowed[0];
    renderBuild();
    show('build');
  }
  function buildRules() {
    return { cols: buildLevel.grid[0], rows: buildLevel.grid[1], allowed: buildLevel.allowed,
      maxBlocks: buildLevel.budget.blocks, maxCost: buildLevel.budget.coins };
  }
  function buildValidation() { return Builder.validate(editGrid, buildRules()); }
  function rememberBuild() {
    buildUndo.push(Builder.clone(editGrid)); if (buildUndo.length > 40) buildUndo.shift(); buildRedo = [];
  }
  function renderBuild() {
    if (!buildLevel || !editGrid) return;
    const [cols, rows] = buildLevel.grid, check = buildValidation(), stats = check.stats;
    const cells = editGrid.map((row, r) => row.map((id, c) => {
      const block = id && Builder.BLOCKS[id];
      return `<button class="build-cell ${block ? 'filled material-' + block.material : ''}" data-cell="${r},${c}" aria-label="${r+1}. satır ${c+1}. sütun ${block ? block.name : 'boş'}" title="${block ? block.name + ' · dokun: sil/değiştir' : 'Parça yerleştir'}">${block ? `<span>${block.short}</span>` : '<i>+</i>'}</button>`;
    }).join('')).join('');
    const palette = buildLevel.allowed.map(id => {
      const block = Builder.BLOCKS[id], selected = selectedBlock === id;
      return `<button class="part-choice ${selected ? 'selected' : ''}" data-block="${id}" aria-pressed="${selected}"><b>${block.short}</b><span>${block.name}</span><small>${block.mass} kütle · ${block.cost} ₡</small></button>`;
    }).join('');
    const reason = check.valid ? 'Tasarım hazır. Teslimat kutusu, motor ve tekerlekler bağlı.' : check.errors[0];
    $('build').innerHTML = `<div class="builder-wrap">
      <div class="builder-head"><button id="buildBack" class="builder-icon" aria-label="Geri">←</button><div><div class="eyebrow">${buildLevel.id} · ${buildLevel.area}</div><h2>${buildLevel.name}</h2></div><span class="builder-goal">HEDEF ${buildLevel.goal} m</span></div>
      <div class="builder-hint"><b>İPUCU</b><span>${buildLevel.hint}</span><small>En fazla ${buildLevel.budget.blocks} blok · ${buildLevel.budget.coins} kredi bütçesi</small></div>
      <div class="build-workspace"><div class="build-grid" style="--build-cols:${cols};--build-rows:${rows}">${cells}</div>
        <div class="build-side"><div class="build-stats"><span><small>BLOK</small><b>${stats.blocks}/${buildLevel.budget.blocks}</b></span><span><small>KÜTLE</small><b>${stats.mass.toFixed(1)}</b></span><span><small>GÜÇ</small><b>${Math.round(stats.power)}</b></span><span><small>TEKER</small><b>${stats.wheels}</b></span><span><small>MALİYET</small><b>${stats.cost}/${buildLevel.budget.coins}</b></span></div>
          <div class="build-status ${check.valid ? 'valid' : 'invalid'}"><b>${check.valid ? '✓ ARAÇ HAZIR' : 'TASARIM GEREKLİ'}</b><span>${reason}</span>${check.errors.length > 1 ? `<small>+ ${check.errors.length-1} başka koşul</small>` : ''}</div>
          <div class="build-tools"><button id="buildUndo" ${buildUndo.length ? '' : 'disabled'}>↶ GERİ AL</button><button id="buildRedo" ${buildRedo.length ? '' : 'disabled'}>↷ YİNELE</button><button id="buildClear">TEMİZLE</button><button id="buildReset">SON TASARIM</button></div>
        </div>
      </div>
      <div class="build-bottom"><div class="part-palette">${palette}<button class="part-choice erase ${selectedBlock === 'erase' ? 'selected' : ''}" data-block="erase"><b>⌫</b><span>Silgi</span><small>Parça kaldır</small></button></div>
        <div class="build-start"><span>${check.valid ? 'Tasarımın kaydedilir ve sürüş başlar.' : 'Başlatmak için tasarımı düzelt.'}</span><button id="buildStart" class="primary" ${check.valid ? '' : 'disabled'}>✓ BAŞLA</button></div></div>
    </div>`;
  }
  function startBuiltLevel() {
    const check = buildValidation(); if (!check.valid) return;
    editGrid = Builder.clone(check.grid); activeLevel = buildLevel;
    sv.builds[buildLevel.id] = Builder.clone(editGrid); sv.build = Builder.clone(editGrid); sv.selectedLevel = buildLevel.id; store();
    play();
  }
  function updateBuildCell(r, c) {
    const cell = $('build').querySelector(`[data-cell="${r},${c}"]`);
    if (!cell) return;
    const id = editGrid[r][c], block = id && Builder.BLOCKS[id];
    cell.className = 'build-cell' + (block ? ` filled material-${block.material}` : '');
    cell.innerHTML = block ? `<span>${block.short}</span>` : '<i>+</i>';
    cell.title = block ? block.name + ' · dokun: sil/değiştir' : 'Parça yerleştir';
  }
  function buildCell(r, c, shouldRender = true, record = true, toggleSame = true) {
    if (!editGrid?.[r] || c < 0 || c >= editGrid[r].length) return;
    const current = editGrid[r][c], next = selectedBlock === 'erase' ? null : selectedBlock;
    if ((current || null) === (next || null)) {
      if (!current || !toggleSame) return;
      if (record) rememberBuild(); editGrid[r][c] = null;
    } else {
      if (record) rememberBuild(); editGrid[r][c] = next;
    }
    if (shouldRender) renderBuild(); else updateBuildCell(r, c);
  }

  function garage() {
    mode = 'garage';
    const level = activeLevel || Levels.byId[sv.selectedLevel] || Levels.WORLD[0];
    const source = sv.builds?.[level.id] || sv.build || Builder.DEFAULT;
    const grid = Builder.normalize(source, level.grid[0], level.grid[1]);
    const model = Builder.compile(grid, { cols: level.grid[0], rows: level.grid[1] });
    const health = clamp(sv.condition, 0, 100);
    const repairCost = Math.max(0, Math.round((100 - health) * .72));
    const progressEntries = Object.values(sv.progress || {});
    const completed = progressEntries.filter(v => v?.completed).length;
    const stars = progressEntries.reduce((n, v) => n + clamp(v?.stars || 0, 0, 3), 0);
    const upgrades = Object.keys(UP).map(k => `<div class="shop-card"><b>${UP[k][0]}</b><small>${UP[k][2]}</small><span class="level">SEVİYE ${sv.lv[k]}/10</span><button data-u="${k}" ${sv.lv[k] >= 10 || sv.coins < cost(k) ? 'disabled' : ''}>${sv.lv[k] >= 10 ? 'MAKSİMUM' : '₡ ' + cost(k) + ' · YÜKSELT'}</button></div>`).join('');
    const cell = 44, svgW = model.cols * cell, svgH = model.rows * cell + 34;
    const blockShapes = model.blocks.map(b => {
      const x = (b.c + .5) * cell, y = (b.r + .5) * cell;
      if (b.id === 'wheel' || b.id === 'bigwheel') {
        const r = b.id === 'bigwheel' ? 18 : 15;
        return `<g><circle cx="${x}" cy="${y+8}" r="${r}" fill="#151c1f" stroke="#070b0d" stroke-width="5"/><circle cx="${x}" cy="${y+8}" r="${r*.58}" fill="#aab4ad" stroke="#485958" stroke-width="4"/><circle cx="${x}" cy="${y+8}" r="${r*.18}" fill="#27363a"/><path d="M${x-r*.72} ${y+8}h${r*1.44}m-${r*.72} -${r*.72}v${r*1.44}" stroke="#737e78" stroke-width="2"/></g>`;
      }
      if (b.id === 'cargo') return `<g><rect x="${x-19}" y="${y-17}" width="38" height="34" rx="4" fill="#d4a15c" stroke="#49301d" stroke-width="3"/><path d="M${x-14} ${y-7}h28M${x} ${y-15}v30" stroke="#704629" stroke-width="3"/><path d="M${x-7} ${y+2}l7 6 7-6" fill="none" stroke="#f7e2b4" stroke-width="2.5"/></g>`;
      if (b.id === 'engine') return `<g><rect x="${x-18}" y="${y-15}" width="36" height="30" rx="5" fill="#8d6544" stroke="#382d28" stroke-width="3"/><circle cx="${x}" cy="${y}" r="9" fill="#bfc9bd" stroke="#26363a" stroke-width="3"/><path d="M${x+18} ${y-7}h6v14h-6" fill="#d1b06e" stroke="#382d28" stroke-width="2"/></g>`;
      if (b.id === 'spike') return `<path d="M${x-20} ${y+13}l9-25 9 25 9-25 9 25z" fill="#d7ddd0" stroke="#293538" stroke-width="3"/>`;
      if (b.id === 'rocket') return `<g><rect x="${x-18}" y="${y-10}" width="36" height="20" rx="8" fill="#ad563d" stroke="#462b29" stroke-width="3"/><path d="M${x+16} ${y-7}l12 7-12 7z" fill="#e7c88c"/><path d="M${x-20} ${y-6}l-9-6v24l9-6" fill="#aab8af" stroke="#462b29" stroke-width="2"/></g>`;
      if (b.id === 'fan') return `<g><rect x="${x-15}" y="${y-12}" width="30" height="24" rx="4" fill="#647e7b" stroke="#26383a" stroke-width="3"/><circle cx="${x}" cy="${y}" r="4" fill="#e2d5ad"/><path d="M${x} ${y-4}q-3-19 9-14 7 9-5 14m0 4q19-3 14 9-9 7-14-5m-4 0q3 19-9 14-7-9 5-14m0-4q-19 3-14-9 9-7 14 5" fill="#d4dfd2" stroke="#304144" stroke-width="2"/></g>`;
      if (b.id === 'spring') return `<g><rect x="${x-19}" y="${y-15}" width="38" height="30" rx="4" fill="#798a86" stroke="#2e3b3c" stroke-width="3"/><path d="M${x-12} ${y}h5l4-9 7 18 5-9h4" fill="none" stroke="#e0d7b6" stroke-width="3"/></g>`;
      if (b.id === 'shield') return `<g><path d="M${x-17} ${y-16}h34v32h-34z" fill="#637d79" stroke="#283a3c" stroke-width="3"/><path d="M${x-10} ${y-15}v30m10-30v30m10-30v30M${x-16} ${y}h32" stroke="#d0d9c8" stroke-width="2"/></g>`;
      const isIron = b.id === 'iron';
      return `<g><rect x="${x-19}" y="${y-17}" width="38" height="34" rx="3" fill="${isIron ? '#879a99' : '#ad7746'}" stroke="${isIron ? '#293b40' : '#51331f'}" stroke-width="3"/><path d="M${x-14} ${y-8}h28M${x-14} ${y+3}h28" stroke="${isIron ? '#d9e2db' : '#e1b575'}" stroke-width="2" opacity=".72"/><circle cx="${x-13}" cy="${y-11}" r="2" fill="#29373b"/><circle cx="${x+13}" cy="${y+11}" r="2" fill="#29373b"/></g>`;
    }).join('');
    const preview = `<svg class="garage-car-svg" viewBox="0 0 ${svgW} ${svgH}" role="img" aria-label="Kaydedilmiş blok araç tasarımı"><path d="M12 ${svgH-18}h${svgW-24}" stroke="#b9c8b7" stroke-width="3" stroke-dasharray="10 10" opacity=".5"/><ellipse cx="${svgW/2}" cy="${svgH-10}" rx="${svgW*.34}" ry="7" fill="#000" opacity=".38"/>${blockShapes}</svg>`;
    $('garage').innerHTML = `<div class="garage-wrap">
      <div class="garage-head"><div><div class="eyebrow">ARAÇ ATÖLYESİ / SAHA HAZIRLIĞI</div><h2>GARAJ</h2></div><span class="credit-pill">₡ ${sv.coins} KREDİ</span></div>
      <section class="garage-hero"><div class="garage-visual">${preview}</div>
        <div class="garage-stats"><div class="condition-pill">ARAÇ DURUMU · ${Math.round(health)}%</div>
          <div class="stat-line"><span>Gövde dayanımı</span><div class="mini-bar"><i style="width:${health}%"></i></div><b>${Math.round(health)}%</b></div>
          <div class="stat-line"><span>En iyi mesafe</span><b>${sv.best} m</b></div>
          <div class="stat-line"><span>Blok sayısı</span><b>${model.stats.blocks}</b></div>
          <div class="stat-line"><span>Kütle / güç</span><b>${model.stats.mass.toFixed(1)} / ${Math.round(model.stats.power)}</b></div>
          <div class="stat-line"><span>Tekerlek</span><b>${model.stats.wheels}</b></div>
          <div class="stat-line"><span>Bölüm / yıldız</span><b>${completed}/15 · ${stars}/45</b></div>
        </div>
      </section>
      <section class="garage-section"><div class="section-title"><span>DONANIM / YÜKSELTMELER</span><span>7 MODÜL</span></div><div class="shop-grid">${upgrades}</div></section>
      <div class="garage-actions"><button id="repairCar" class="primary" ${repairCost===0 || sv.coins < repairCost ? 'disabled' : ''}>GÖVDE ONARIMI · ₡ ${repairCost}</button><button id="garageBuild">TASARIMI DÜZENLE</button><button id="go" class="primary">OYUNA DÖN</button><button id="home">ANA MENÜ</button></div>
      <small>Parçaların kütlesi, yerleşimi ve sayısı sürüş fiziğini doğrudan etkiler. Kayıtlı tasarımın bölüm için saklanır.</small>
    </div>`;
    show('garage');
  }
  function mapScreen() {
    mapReturn = (mode === 'run' || mode === 'pause') ? 'pause' : mode === 'over' ? 'over' : 'menu';
    paused = mapReturn === 'pause' ? 1 : paused;
    const km = mode === 'run' || mode === 'pause' ? Math.floor(dist) : sv.best;
    const z = zoneAt(km * 40);
    const maxRoute = 6800, percent = clamp(km / maxRoute * 100, 0, 100);
    const nodes = ZONES.map((q, i) => {
      const reached = km >= q.at, active = z.name === q.name;
      return `<div class="route-node ${reached?'done':''} ${active?'current':''}"><span class="dot"></span><b>${q.name}</b><small>${q.at.toLocaleString('tr-TR')} m<br>${q.note}</small></div>`;
    }).join('');
    $('map').innerHTML = `<div class="map-wrap"><div class="map-head"><div><div class="eyebrow">SEKTÖR TAKİP SİSTEMİ</div><h2>YOL HARİTASI</h2></div><span class="credit-pill">EN İYİ · ${sv.best} m</span></div>
      <div class="map-summary"><span>MEVCUT BÖLGE<br><b>${z.name}</b></span><span>İLERLEME<br><b>${km.toLocaleString('tr-TR')} m</b></span><span>SONRAKİ HEDEF<br><b>${(ZONES.find(q=>q.at>km)?.name || 'SON SEKTÖR')}</b></span></div>
      <div class="route-box"><div class="route-track"><div class="route-progress" style="width:${percent}%"></div></div><div class="route-nodes">${nodes}</div><div class="map-legend">Harita, ilerledikçe açılan altı ana bölgeyi ve kontrol noktalarını gösterir.</div></div>
      <div class="map-actions"><button id="mapBack" class="primary">${mapReturn==='pause'?'OYUNA DÖN':mapReturn==='over'?'RAPORA DÖN':'ANA MENÜ'}</button><button id="mapGarage">GARAJ</button></div>
    </div>`;
    show('map');
  }
  function settings() {
    mode = 'settings';
    const row = (key, title, note) => `<div class="setting"><span>${title}<small>${note}</small></span><button class="toggle" data-cfg="${key}">${sv.cfg[key] ? 'AÇIK' : 'KAPALI'}</button></div>`;
    $('settings').innerHTML = `<div class="eyebrow">OYUN TERCİHLERİ</div><h2>AYARLAR</h2>
      ${row('partDamage', 'Parça hasarı', 'Araç parçaları hasar alır ve kopabilir')}
      ${row('sound', 'Ses efektleri', 'Motor, zombi, kırılma ve ikmal sesleri')}
      ${row('music', 'Müzik', 'Oyun içi ve menü müziği')}
      ${row('haptics', 'Titreşim', 'Hasar ve kombo geri bildirimi')}
      <button id="settingsBack" class="primary">GERİ DÖN</button>`;
    show('settings');
  }

  // Izgarada dokunup sürükleyerek parça boyama. Tek dokunuş ve fare tıklaması da desteklenir.
  const buildRoot = $('build');
  buildRoot.addEventListener('pointerdown', e => {
    const cell = e.target.closest('[data-cell]');
    if (!cell || mode !== 'build' || buildPointerDown) return;
    e.preventDefault(); buildPointerDown = true; lastBuildPointerAt = Date.now(); lastPaintCell = cell.dataset.cell;
    rememberBuild();
    try { buildRoot.setPointerCapture(e.pointerId); } catch (err) {}
    const [r, c] = lastPaintCell.split(',').map(Number);
    buildCell(r, c, false, false, true);
  });
  buildRoot.addEventListener('pointermove', e => {
    if (!buildPointerDown || mode !== 'build') return;
    const cell = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-cell]');
    if (!cell || !buildRoot.contains(cell) || cell.dataset.cell === lastPaintCell) return;
    lastPaintCell = cell.dataset.cell; lastBuildPointerAt = Date.now();
    const [r, c] = lastPaintCell.split(',').map(Number);
    buildCell(r, c, false, false, false);
  });
  const finishBuildPointer = e => {
    if (!buildPointerDown) return;
    buildPointerDown = false; lastPaintCell = ''; lastBuildPointerAt = Date.now();
    try { buildRoot.releasePointerCapture(e.pointerId); } catch (err) {}
    renderBuild();
  };
  buildRoot.addEventListener('pointerup', finishBuildPointer);
  buildRoot.addEventListener('pointercancel', finishBuildPointer);
  buildRoot.addEventListener('lostpointercapture', finishBuildPointer);

  document.addEventListener('click', e => {
    const el = e.target.closest('button'); if (!el) return;
    const id = el.id, upgrade = el.dataset.u, cfg = el.dataset.cfg;
    if (el.dataset.cell && Date.now() - lastBuildPointerAt < 550) return;
    if (window.AudioFX) { AudioFX.unlock(); AudioFX.play('click'); }
    if (id === 'play') showLevelSelect();
    else if (id === 'survival') { activeLevel = null; play(); }
    else if (id === 'again' || id === 'go') play();
    else if (id === 'nextLevel') { const next = activeLevel && Levels.next(activeLevel.id); if (next) beginLevel(next.id); else showLevelSelect(); }
    else if (id === 'retryBuild') showBuild(activeLevel || Levels.WORLD[0], 'levels');
    else if (id === 'levelResults') showLevelSelect();
    else if (el.dataset.level) beginLevel(el.dataset.level);
    else if (el.dataset.block) { selectedBlock = el.dataset.block; renderBuild(); }
    else if (el.dataset.cell) { const [r,c] = el.dataset.cell.split(',').map(Number); buildCell(r,c); }
    else if (id === 'buildStart') startBuiltLevel();
    else if (id === 'buildBack') { if (buildReturn === 'pause') { mode = 'pause'; paused = 1; show('pause'); } else showLevelSelect(); }
    else if (id === 'buildClear') { rememberBuild(); editGrid = editGrid.map(row => row.map(() => null)); renderBuild(); }
    else if (id === 'buildReset') { rememberBuild(); editGrid = Builder.normalize(sv.builds[buildLevel.id] || Builder.DEFAULT, buildLevel.grid[0], buildLevel.grid[1]); renderBuild(); }
    else if (id === 'buildUndo' && buildUndo.length) { buildRedo.push(Builder.clone(editGrid)); editGrid = buildUndo.pop(); renderBuild(); }
    else if (id === 'buildRedo' && buildRedo.length) { buildUndo.push(Builder.clone(editGrid)); editGrid = buildRedo.pop(); renderBuild(); }
    else if (id === 'levelsBack') { mode = 'menu'; show('menu'); }
    else if (id === 'levelsGarage' || id === 'gar' || id === 'togar') garage();
    else if (id === 'opts') settings();
    else if (id === 'mapBtn' || id === 'pauseMap' || id === 'resultMap') mapScreen();
    else if (id === 'mapBack') { if (mapReturn === 'pause') { mode = 'pause'; paused = 1; show('pause'); } else if (mapReturn === 'over') { mode = 'over'; show('over'); } else { mode = 'menu'; show('menu'); } }
    else if (id === 'mapGarage') garage();
    else if (id === 'repairCar') { const fee = Math.max(0, Math.round((100 - clamp(sv.condition, 0, 100)) * .72)); if (fee <= sv.coins && fee > 0) { sv.coins -= fee; sv.condition = 100; if (car) { car.health = 100; car.crash = false; } store(); garage(); } }
    else if (id === 'settingsBack' || id === 'home') { mode = 'menu'; activeLevel = null; show('menu'); }
    else if (id === 'resume') { paused = 0; mode = 'run'; show(null); }
    else if (id === 'editBuild' && activeLevel) showBuild(activeLevel, 'pause');
    else if (id === 'garageBuild') showBuild(activeLevel || Levels.byId[sv.selectedLevel] || Levels.WORLD[0], 'levels');
    else if (id === 'quit') { paused = 0; activeLevel = null; mode = 'menu'; show('menu'); }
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
    const k = KM[e.key.length > 1 ? e.key : e.key.toLowerCase()];
    if (k) { inp[k] = v; e.preventDefault(); }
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

  // ---- Arka plan ve çizimler ----
  const fract = n => n - Math.floor(n);
  const hash = n => fract(Math.sin(n * 127.1 + 311.7) * 43758.5453123);
  function skyline(par, col, base, mn, mx, bw) {
    const off = cam.x * par, start = Math.floor(off / bw);
    for (let i = start; i < start + W / bw + 3; i++) {
      const x = i * bw - off, n = hash(i * 17.13 + par * 91.7);
      const h = mn + n * (mx - mn), width = bw * (.72 + hash(i * 3.9) * .27);
      const top = base - h;
      const grad = g.createLinearGradient(x, top, x + width, base);
      grad.addColorStop(0, col); grad.addColorStop(1, '#11171c99');
      g.fillStyle = grad; g.fillRect(x, top, width, h + VH);
      g.fillStyle = '#aeb5b522'; g.fillRect(x + 2, top, Math.max(2, width - 4), 2);
      // Recessed windows, grouped in subtle bands.
      for (let wy = top + 13; wy < base - 10; wy += 19) {
        for (let wx = x + 8; wx < x + width - 7; wx += 15) {
          const q = hash(i * 731 + wy * 2.1 + wx * .17);
          if (q > .24) {
            g.fillStyle = q > .87 ? '#e6b97855' : '#111b2555';
            g.fillRect(wx, wy, 5, 7);
            g.fillStyle = '#d9e4e422'; g.fillRect(wx, wy, 5, 1);
          }
        }
      }
      if (n > .68) {
        g.fillStyle = '#20282e'; g.fillRect(x + width * .62, top - 9, 3, 9);
        g.beginPath(); g.arc(x + width * .62 + 1.5, top - 10, 2, 0, Math.PI * 2); g.fillStyle = '#d69b5e77'; g.fill();
      }
      if (n < .17) {
        g.fillStyle = '#343a3c'; g.fillRect(x + width * .17, top - 7, width * .45, 7);
        g.fillStyle = '#171d20'; g.fillRect(x + width * .25, top - 13, 4, 6);
      }
    }
  }

  function drawScreenFx() {
    const sp = Math.abs(car.vx);
    if (car.boosting || sp > 640) {
      g.save(); g.strokeStyle = '#dfeaf0'; g.lineWidth = 1.4; g.globalAlpha = car.boosting ? .34 : .13; g.beginPath();
      for (let i = 0; i < 16; i++) {
        const k = hash(i * 7.3 + 1), y = VH * (.08 + .74 * k), len = 50 + sp * .12 + k * 60;
        const x = ((hash(i * 3.1 + 2) * (VW + 200) - clockT * (900 + sp) * (.5 + k)) % (VW + 200) + VW + 200) % (VW + 200) - 100;
        g.moveTo(x, y); g.lineTo(x + len, y);
      }
      g.stroke(); g.restore();
    }
    const low = car.health < 30 ? (.5 + .5 * Math.sin(clockT * 7)) * (1 - car.health / 30) : 0;
    const a = Math.max(hitFlash * .55, low * .4);
    if (a > .01) {
      const rg = g.createRadialGradient(VW / 2, VH / 2, VH * .35, VW / 2, VH / 2, VH * .95);
      rg.addColorStop(0, 'rgba(190,30,20,0)'); rg.addColorStop(1, 'rgba(190,30,20,' + a.toFixed(3) + ')');
      g.fillStyle = rg; g.fillRect(0, 0, VW, VH);
    }
    if (combo > 1 && comboT > 0) {
      g.save(); g.textAlign = 'center'; const cx = VW / 2, cy = VH * .17, t = 'KOMBO x' + combo;
      g.font = '900 ' + Math.round(clamp(VH * .06, 14, 40)) + 'px system-ui,sans-serif'; g.lineWidth = 4; g.strokeStyle = '#071016'; g.strokeText(t, cx, cy);
      g.fillStyle = combo > 4 ? '#8fe3ff' : '#ffe2a1'; g.fillText(t, cx, cy);
      g.fillStyle = '#0a1318aa'; g.fillRect(cx - 60, cy + 8, 120, 4); g.fillStyle = '#d7a35f'; g.fillRect(cx - 60, cy + 8, 120 * clamp(comboT / 3.4, 0, 1), 4); g.restore();
    }
  }

  function drawCar() {
    const model = car.model;
    g.save(); g.translate(car.x, car.y); g.rotate(car.a);
    const bounds = model.blocks;
    const halfWidth = Math.max(42, ...bounds.map(b => Math.abs(b.x) + 16));
    const groundY = model.wheelBottom + 10;
    g.fillStyle = '#05090c66'; g.beginPath(); g.ellipse(0, groundY - 3, halfWidth + 17, 7, 0, 0, Math.PI * 2); g.fill();

    // Tekerlekler şasinin arkasında; her tekerin konumu doğrudan tasarım ızgarasından gelir.
    for (const wheel of model.wheels) {
      if ((car.blockHP[wheel.key] ?? 0) <= 0) continue;
      const radius = wheel.radius;
      g.save(); g.translate(wheel.x, wheel.y); g.rotate(car.wr);
      g.fillStyle = '#090e10'; g.beginPath(); g.arc(0,0,radius,0,Math.PI*2); g.fill();
      g.strokeStyle = '#3c4545'; g.lineWidth = radius * .23; g.stroke();
      g.strokeStyle = '#707b77'; g.lineWidth = 1.3; g.beginPath(); g.arc(0,0,radius*.68,0,Math.PI*2); g.stroke();
      for (let i=0;i<12;i++) { g.save(); g.rotate(i*Math.PI/6); g.fillStyle = i%2 ? '#293233' : '#59615c'; g.fillRect(-1.5,-radius+1,3,4); g.restore(); }
      g.fillStyle = wheel.id === 'bigwheel' ? '#b3a47a' : '#929b94'; g.beginPath(); g.arc(0,0,radius*.39,0,Math.PI*2); g.fill();
      g.fillStyle = '#293437'; g.beginPath(); g.arc(0,0,radius*.28,0,Math.PI*2); g.fill();
      g.strokeStyle = '#d1d4c7'; g.lineWidth = 1;
      for (let i=0;i<6;i++) { const a=i*Math.PI/3; g.beginPath(); g.moveTo(Math.cos(a)*2,Math.sin(a)*2); g.lineTo(Math.cos(a)*radius*.25,Math.sin(a)*radius*.25); g.stroke(); }
      g.restore();
    }

    // Bloklar: ahşap damarları, demir perçinleri ve ayrı işlevli ekipmanlar.
    for (const block of model.blocks.slice().sort((a,b) => a.y - b.y)) {
      if ((car.blockHP[block.key] ?? 0) <= 0) continue;
      if (block.id === 'wheel' || block.id === 'bigwheel') {
        g.strokeStyle = '#9ba39a'; g.lineWidth = 2; g.beginPath(); g.moveTo(block.x,block.y-7); g.lineTo(block.x,block.y+7); g.stroke();
        continue;
      }
      const damaged = (car.blockHP[block.key] ?? block.hp) < block.hp * .42;
      g.save(); g.translate(block.x, block.y);
      if (block.id === 'wood') {
        const grad = g.createLinearGradient(0,-14,0,14); grad.addColorStop(0,'#d5a66a'); grad.addColorStop(.45,'#a87542'); grad.addColorStop(1,'#704526');
        g.fillStyle = grad; g.strokeStyle = '#35251a'; g.lineWidth = 2.2; g.beginPath(); g.roundRect(-13,-13,26,26,3); g.fill(); g.stroke();
        g.strokeStyle = '#e8bf7f88'; g.lineWidth = 1; g.beginPath(); g.moveTo(-8,-7); g.quadraticCurveTo(0,-10,8,-7); g.moveTo(-8,1); g.quadraticCurveTo(0,-1,8,1); g.moveTo(-7,8); g.lineTo(7,8); g.stroke();
        for (const x of [-9,9]) for (const y of [-9,9]) { g.fillStyle='#4b3424'; g.beginPath(); g.arc(x,y,1.5,0,7); g.fill(); g.fillStyle='#e6c58f'; g.beginPath(); g.arc(x-.35,y-.35,.55,0,7); g.fill(); }
      } else if (block.id === 'iron' || block.id === 'shield' || block.id === 'spring') {
        const grad = g.createLinearGradient(-12,-12,12,14); grad.addColorStop(0,'#aeb9b6'); grad.addColorStop(.4,'#657477'); grad.addColorStop(1,'#303d41');
        g.fillStyle=grad; g.strokeStyle='#182327'; g.lineWidth=2.3; g.beginPath(); g.roundRect(-13,-13,26,26,3); g.fill(); g.stroke();
        g.strokeStyle='#d6dfd766'; g.lineWidth=1; g.strokeRect(-8,-8,16,16);
        for (const x of [-9,9]) for (const y of [-9,9]) { g.fillStyle='#1f2a2d'; g.beginPath(); g.arc(x,y,2,0,7); g.fill(); g.fillStyle='#d1d5cf'; g.beginPath(); g.arc(x-.5,y-.5,.8,0,7); g.fill(); }
        if (block.id === 'shield') { g.strokeStyle='#c6d4c5'; g.lineWidth=2; g.beginPath(); g.moveTo(-7,-6); g.lineTo(7,6); g.moveTo(7,-6); g.lineTo(-7,6); g.stroke(); }
        if (block.id === 'spring') { g.strokeStyle='#e1bd76'; g.lineWidth=2; g.beginPath(); for(let i=0;i<5;i++){const x=-8+i*4; if(!i)g.moveTo(x,-6); else g.lineTo(x,i%2?6:-6);} g.stroke(); }
      } else if (block.id === 'cargo') {
        g.fillStyle='#b37d49'; g.strokeStyle='#3a281a'; g.lineWidth=2.6; g.beginPath(); g.roundRect(-13,-13,26,26,3); g.fill(); g.stroke();
        g.fillStyle='#e5bd7c'; g.fillRect(-9,-9,18,5); g.fillRect(-9,4,18,5);
        g.strokeStyle='#6d452a'; g.lineWidth=1.2; g.beginPath(); g.moveTo(-8,-5); g.lineTo(8,5); g.moveTo(8,-5); g.lineTo(-8,5); g.stroke();
        g.fillStyle='#fff0c5'; g.font='bold 5px system-ui'; g.textAlign='center'; g.fillText('KARGO',0,2);
      } else if (block.id === 'engine') {
        g.fillStyle='#394b4d'; g.strokeStyle='#172326'; g.lineWidth=2.4; g.beginPath(); g.roundRect(-13,-12,26,24,4); g.fill(); g.stroke();
        g.fillStyle='#bd7443'; g.fillRect(-8,-8,16,16); g.strokeStyle='#f0bd75'; g.lineWidth=1; g.strokeRect(-8,-8,16,16);
        g.fillStyle='#283538'; g.beginPath(); g.arc(0,0,5.5,0,7); g.fill(); g.strokeStyle='#c6d0c8'; g.lineWidth=1.4; g.stroke();
        g.fillStyle='#b8c4bd'; g.fillRect(-11,-14,7,3); g.fillRect(4,-14,7,3);
      } else if (block.id === 'fan') {
        g.fillStyle='#3d5258'; g.strokeStyle='#162328'; g.lineWidth=2; g.beginPath(); g.roundRect(-13,-13,26,26,4); g.fill(); g.stroke();
        g.translate(0,0); g.fillStyle='#a9c8c9';
        for(let i=0;i<4;i++){g.save();g.rotate(i*Math.PI/2+performance.now()*.0015);g.beginPath();g.ellipse(0,-6,3.4,6.5,.2,0,7);g.fill();g.restore();}
        g.fillStyle='#26393e'; g.beginPath(); g.arc(0,0,3.2,0,7); g.fill();
      } else if (block.id === 'rocket') {
        g.fillStyle='#b7c2bd'; g.strokeStyle='#273438'; g.lineWidth=2.2; g.beginPath(); g.roundRect(-12,-8,24,16,7); g.fill(); g.stroke();
        g.fillStyle='#d46d43'; g.beginPath(); g.moveTo(11,-7); g.lineTo(17,0); g.lineTo(11,7); g.closePath(); g.fill();
        g.fillStyle='#39474a'; g.fillRect(-8,-6,8,12);
      } else if (block.id === 'spike') {
        g.fillStyle='#626e70'; g.strokeStyle='#202a2d'; g.lineWidth=2; g.beginPath(); g.roundRect(-13,-9,23,18,3); g.fill(); g.stroke();
        g.fillStyle='#d0d5cc'; g.strokeStyle='#202a2d'; g.beginPath(); g.moveTo(7,-9); g.lineTo(17,0); g.lineTo(7,9); g.closePath(); g.fill(); g.stroke();
        g.strokeStyle='#edf1dc'; g.lineWidth=1; g.beginPath(); g.moveTo(9,-6); g.lineTo(15,0); g.lineTo(9,6); g.stroke();
      }
      if (damaged) { g.strokeStyle='#17191b'; g.lineWidth=2; g.beginPath(); g.moveTo(-7,-8); g.lineTo(-1,-1); g.lineTo(-5,5); g.lineTo(4,10); g.stroke(); }
      g.restore();
    }
    if (car.boosting || car.rocketBurn > 0) {
      const pulse = 11 + Math.sin(performance.now()/35)*3, flame = g.createLinearGradient(-halfWidth-5,0,-halfWidth-pulse-8,0);
      flame.addColorStop(0,'#efffff'); flame.addColorStop(.35,'#77d9ef'); flame.addColorStop(1,'#df743b');
      g.fillStyle=flame; g.shadowColor='#62cbed'; g.shadowBlur=12; g.beginPath(); g.moveTo(-halfWidth-4,-4); g.quadraticCurveTo(-halfWidth-pulse,-8,-halfWidth-pulse-8,0); g.quadraticCurveTo(-halfWidth-pulse,7,-halfWidth-4,4); g.closePath(); g.fill(); g.shadowBlur=0;
    }
    if (car.doorThreat > .1) { g.strokeStyle='#ffb34f'; g.lineWidth=2.2; g.beginPath(); g.arc(0,0,halfWidth*.58+5*Math.sin(performance.now()/100),-.7,.9); g.stroke(); }
    g.restore();
  }

  function drawDebris(d) {
    g.save(); g.translate(d.x, d.y); g.rotate(d.a);
    if (d.kind === 'block') {
      const wood = d.blockId === 'wood' || d.blockId === 'cargo';
      g.fillStyle = wood ? '#98663b' : '#667579'; g.strokeStyle = '#20282b'; g.lineWidth = 2; g.fillRect(-12,-12,24,24); g.strokeRect(-12,-12,24,24);
      g.fillStyle = '#d5c09a'; g.fillRect(-8,-7,16,2); g.fillRect(-8,5,16,2);
    } else {
      g.fillStyle = '#8b6848'; g.strokeStyle = '#20282b'; g.lineWidth = 2;
      g.fillRect(-10, -8, 20, 16); g.strokeRect(-10, -8, 20, 16);
    }
    g.restore();
  }
  function drawRoadDetails(x0, x1, bottom) {
    // Broken road paint and subtle asphalt grain, deterministic so no shimmer while driving.
    g.save(); g.lineCap = 'round';
    for (let x = Math.floor(x0 / 150) * 150; x < x1; x += 150) {
      const xA = x + 28, xB = x + 82;
      g.strokeStyle = '#b7b1a377'; g.lineWidth = 4;
      g.beginPath(); g.moveTo(xA, T(xA) + 54); g.lineTo(xB, T(xB) + 54); g.stroke();
      g.strokeStyle = '#171e2188'; g.lineWidth = 1.1;
      g.beginPath(); g.moveTo(xA, T(xA) + 58); g.lineTo(xB, T(xB) + 58); g.stroke();
    }
    for (let x = Math.floor(x0 / 44) * 44; x < x1; x += 44) {
      for (let j = 0; j < 3; j++) {
        const q = hash(x * .11 + j * 17.7), q2 = hash(x * .31 + j * 5.3);
        const px = x + 5 + q * 34, py = T(px) + 13 + q2 * Math.min(170, Math.max(25, bottom - T(px) - 15));
        g.fillStyle = q > .55 ? '#89908b22' : '#080d1025';
        g.beginPath(); g.ellipse(px, py, 1 + q2 * 2.1, .6 + q * 1.2, q * 2, 0, Math.PI * 2); g.fill();
      }
      if (hash(x * .07) > .82) {
        const px = x + 12 + hash(x * .23) * 15, py = T(px) + 28 + hash(x * .19) * 22;
        g.strokeStyle = '#0d141755'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(px, py); g.lineTo(px + 6, py + 2); g.lineTo(px + 10, py - 1); g.stroke();
      }
    }
    // Gravel, reflector posts, weeds and occasional road signage.
    for (let x = Math.floor(x0 / 220) * 220; x < x1; x += 220) {
      const y = T(x), q = hash(x * .037 + 9);
      for (let j = 0; j < 5; j++) {
        const gx = x - 28 + j * 10 + hash(x + j * 5) * 7;
        const gy = y - 2 + hash(x * .1 + j) * 8;
        g.fillStyle = j % 2 ? '#b6a89199' : '#535b59';
        g.beginPath(); g.ellipse(gx, gy, 2 + hash(x + j * 11) * 2, 1.1, -.2, 0, Math.PI * 2); g.fill();
      }
      if (q > .22) {
        g.fillStyle = '#202a29'; g.fillRect(x + 87, y - 25, 3, 25);
        g.fillStyle = '#d1a66a'; g.fillRect(x + 83, y - 23, 10, 4);
        g.fillStyle = '#e4d4ad'; g.fillRect(x + 85, y - 22, 6, 1.2);
      }
      if (q > .76) {
        g.strokeStyle = '#333b39'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(x + 130, y - 5); g.lineTo(x + 133, y - 31); g.stroke();
        g.fillStyle = '#d5b16f'; g.beginPath(); g.moveTo(x + 133, y - 31); g.lineTo(x + 145, y - 27); g.lineTo(x + 133, y - 22); g.closePath(); g.fill();
      }
    }
    g.restore();
  }

  function drawZoneDetails(zone) {
    const scroll = cam.x;
    if (zone.name === 'TERK EDİLMİŞ ŞEHİR') {
      for (let i = 0; i < 5; i++) {
        const x = ((i * 245 - scroll * .19) % (VW + 260) + VW + 260) % (VW + 260);
        const h = VH * (.25 + (i % 3) * .045), y = VH * .65 - h;
        g.fillStyle = i % 2 ? '#353b42' : '#4a4546'; g.fillRect(x, y, 94 + (i % 2) * 23, h);
        g.fillStyle = '#77736b'; g.fillRect(x - 3, y, 100 + (i % 2) * 23, 5);
        for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
          g.fillStyle = (r + c + i) % 3 ? '#18252c' : '#b98a61';
          g.fillRect(x + 13 + c * 23, y + 17 + r * 24, 10, 13);
        }
        if (i % 2 === 0) { g.strokeStyle = '#20282a'; g.lineWidth = 4; g.beginPath(); g.moveTo(x + 8, y + h * .68); g.lineTo(x + 78, y + h * .48); g.stroke(); }
      }
    } else if (zone.name === 'ÇİFTLİK YOLU') {
      for (let i = 0; i < 6; i++) {
        const x = ((i * 180 - scroll * .16) % (VW + 210) + VW + 210) % (VW + 210);
        const y = VH * (.57 + (i % 2) * .06);
        g.strokeStyle = '#38483c'; g.lineWidth = 4; g.beginPath(); g.moveTo(x, y + 45); g.lineTo(x, y); g.moveTo(x + 72, y + 45); g.lineTo(x + 72, y); g.moveTo(x, y + 12); g.lineTo(x + 72, y + 12); g.moveTo(x, y + 34); g.lineTo(x + 72, y + 34); g.stroke();
        g.fillStyle = '#9a7751'; g.fillRect(x + 94, y + 14, 70, 35); g.fillStyle = '#74503d'; g.beginPath(); g.moveTo(x + 88, y + 15); g.lineTo(x + 129, y - 11); g.lineTo(x + 170, y + 15); g.closePath(); g.fill();
        g.fillStyle = '#20272a'; g.fillRect(x + 121, y + 28, 14, 21);
      }
    } else if (zone.name === 'SIK ORMAN') {
      for (let i = 0; i < 10; i++) {
        const x = ((i * 112 - scroll * (.13 + (i % 3) * .025)) % (VW + 150) + VW + 150) % (VW + 150);
        const base = VH * (.67 + (i % 2) * .045), height = VH * (.22 + (i % 4) * .035);
        g.fillStyle = i % 2 ? '#253b35' : '#1e332f'; g.fillRect(x - 4, base - height * .35, 8, height * .45);
        g.beginPath(); g.moveTo(x, base - height); g.lineTo(x - height * .34, base - height * .25); g.lineTo(x + height * .34, base - height * .25); g.closePath(); g.fill();
        g.beginPath(); g.moveTo(x, base - height * .72); g.lineTo(x - height * .29, base - height * .03); g.lineTo(x + height * .29, base - height * .03); g.closePath(); g.fill();
      }
    } else if (zone.name === 'MEZARLIK') {
      for (let i = 0; i < 10; i++) {
        const x = ((i * 115 - scroll * .18) % (VW + 160) + VW + 160) % (VW + 160);
        const y = VH * (.62 + (i % 3) * .035), w = 20 + (i % 3) * 4, h = 38 + (i % 4) * 8;
        g.fillStyle = '#4b5555'; g.beginPath(); g.roundRect(x - w / 2, y - h, w, h, [8, 8, 2, 2]); g.fill();
        g.strokeStyle = '#8a9288'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y - h + 8); g.lineTo(x, y - 8); g.moveTo(x - 5, y - h + 17); g.lineTo(x + 5, y - h + 17); g.stroke();
      }
    } else if (zone.name === 'TÜNEL AĞZI') {
      for (let x = -70; x < VW + 120; x += 165) {
        g.strokeStyle = '#171d25'; g.lineWidth = 12; g.beginPath(); g.moveTo(x, VH * .62); g.lineTo(x, VH * .34); g.quadraticCurveTo(x + 78, VH * .04, x + 156, VH * .34); g.lineTo(x + 156, VH * .62); g.stroke();
        g.strokeStyle = '#84909a66'; g.lineWidth = 2; g.beginPath(); g.moveTo(x + 10, VH * .58); g.quadraticCurveTo(x + 78, VH * .13, x + 146, VH * .58); g.stroke();
        const lamp = g.createRadialGradient(x + 78, VH * .29, 1, x + 78, VH * .29, 42); lamp.addColorStop(0, '#e6d5a855'); lamp.addColorStop(1, '#e6d5a800');
        g.fillStyle = lamp; g.fillRect(x + 36, VH * .12, 84, 84); g.fillStyle = '#dfd2aa'; g.fillRect(x + 73, VH * .27, 10, 3);
      }
    } else {
      g.fillStyle = '#594b4388'; g.beginPath(); g.moveTo(0, VH * .66); g.lineTo(VW * .18, VH * .45); g.lineTo(VW * .32, VH * .65); g.lineTo(VW * .52, VH * .42); g.lineTo(VW * .73, VH * .65); g.lineTo(VW, VH * .48); g.lineTo(VW, VH); g.lineTo(0, VH); g.closePath(); g.fill();
      g.strokeStyle = '#292e2e'; g.lineWidth = 3;
      for (let i = 0; i < 5; i++) { const x = ((i * 230 - scroll * .13) % (VW + 260) + VW + 260) % (VW + 260), y = VH * (.54 + (i % 2) * .06); g.beginPath(); g.moveTo(x, y + 48); g.lineTo(x, y); g.moveTo(x - 12, y + 10); g.lineTo(x + 12, y + 10); g.stroke(); }
      for (let i = 0; i < 4; i++) { const x = ((i * 260 - scroll * .2) % (VW + 290) + VW + 290) % (VW + 290); g.fillStyle = '#6b6158'; g.fillRect(x, VH * .6, 74, 24); g.strokeStyle = '#b4a184'; g.lineWidth = 2; g.strokeRect(x, VH * .6, 74, 24); }
    }
  }
  function drawWorld() {
    // Portre ekranda da yatay 16:9 oyun alanı; üst ve alt bölgeler siyah kalır.
    g.fillStyle = '#080a0c'; g.fillRect(0, 0, W, H);
    g.save();
    g.beginPath(); g.rect(0, VOY, VW, VH); g.clip();
    g.translate(0, VOY);
    if (cam && cam.shake > .05) g.translate(rand(-cam.shake, cam.shake), rand(-cam.shake * .55, cam.shake * .55));
    const zone = zoneAt(cam.x + VW / S * .5);
    const sky = g.createLinearGradient(0, 0, 0, VH);
    sky.addColorStop(0, zone.sky[0]); sky.addColorStop(.47, zone.sky[1]); sky.addColorStop(.72, zone.sky[2]); sky.addColorStop(1, zone.sky[3]);
    g.fillStyle = sky; g.fillRect(0, 0, VW, VH);
    const glow = zone.name === 'TÜNEL AĞZI' ? '#9ab9dd' : zone.name === 'MEZARLIK' ? '#c7b4a2' : '#ffd28a';
    const sunX = VW * .78, sunY = VH * .42, sunR = Math.min(VW, VH) * .115;
    const bloom = g.createRadialGradient(sunX, sunY, 2, sunX, sunY, sunR * 1.8);
    bloom.addColorStop(0, glow + 'cc'); bloom.addColorStop(.25, glow + '55'); bloom.addColorStop(1, glow + '00');
    g.fillStyle = bloom; g.fillRect(sunX - sunR * 2, sunY - sunR * 2, sunR * 4, sunR * 4);
    g.fillStyle = glow + '99'; g.beginPath(); g.arc(sunX, sunY, sunR * .42, 0, Math.PI * 2); g.fill();
    // Fine atmospheric bands improve depth without adding heavy textures.
    const haze = g.createLinearGradient(0, VH * .38, 0, VH * .77); haze.addColorStop(0, '#d5c0a000'); haze.addColorStop(.55, '#d5c0a018'); haze.addColorStop(1, '#11182000');
    g.fillStyle = haze; g.fillRect(0, VH * .3, VW, VH * .5);
    skyline(.12, zone.far, VH * .67, 55, 150, 82);
    skyline(.28, zone.near, VH * .72, 40, 125, 57);
    // Bölgeye göre arka plan siluetleri: binalar, ahırlar, ağaçlar, mezar taşları ve tünel ağzı.
    if (zone.name === 'TERK EDİLMİŞ ŞEHİR') {
      g.fillStyle = '#303840';
      for (let i = 0; i < 5; i++) { const x = ((i * 230 - cam.x * .2) % (VW + 210) + VW + 210) % (VW + 210); g.fillRect(x, VH * (.32 + (i % 2) * .05), 18, VH * .34); g.fillRect(x - 8, VH * (.32 + (i % 2) * .05), 34, 6); }
    } else if (zone.name === 'ÇİFTLİK YOLU') {
      for (let i = 0; i < 3; i++) { const x = ((i * 310 - cam.x * .17) % (VW + 350) + VW + 350) % (VW + 350); const y = VH * .57; g.fillStyle = '#3e4b3e'; g.fillRect(x, y - 70, 112, 70); g.fillStyle = '#55463a'; g.beginPath(); g.moveTo(x - 12, y - 70); g.lineTo(x + 56, y - 116); g.lineTo(x + 124, y - 70); g.closePath(); g.fill(); g.fillStyle = '#1d2727'; g.fillRect(x + 43, y - 38, 28, 38); }
    } else if (zone.name === 'SIK ORMAN') {
      for (let i = 0; i < 11; i++) { const x = ((i * 108 - cam.x * .19) % (VW + 150) + VW + 150) % (VW + 150); g.fillStyle = i % 2 ? '#263b35' : '#1d302e'; g.beginPath(); g.moveTo(x, VH * .24); g.lineTo(x - 55, VH * .65); g.lineTo(x + 55, VH * .65); g.closePath(); g.fill(); }
    } else if (zone.name === 'MEZARLIK') {
      g.fillStyle = '#39434a';
      for (let i = 0; i < 8; i++) { const x = ((i * 130 - cam.x * .2) % (VW + 160) + VW + 160) % (VW + 160); g.beginPath(); g.roundRect(x, VH * .48, 18, VH * .2, 7); g.fill(); g.fillRect(x + 8, VH * .44, 3, 13); }
    } else if (zone.name === 'TÜNEL AĞZI') {
      g.fillStyle = '#11172188'; g.fillRect(0, VH * .25, VW, VH * .3); g.strokeStyle = '#65717d'; g.lineWidth = 5; g.beginPath(); g.moveTo(0, VH * .52); g.lineTo(0, VH * .27); g.lineTo(VW, VH * .27); g.lineTo(VW, VH * .52); g.stroke();
      for (let x = 30; x < VW; x += 110) { g.fillStyle = '#d3c18b88'; g.fillRect(x, VH * .29, 18, 3); }
    } else {
      g.fillStyle = '#7e5444'; g.beginPath(); g.moveTo(0, VH * .73); g.quadraticCurveTo(VW * .25, VH * .36, VW * .48, VH * .73); g.quadraticCurveTo(VW * .74, VH * .45, VW, VH * .7); g.lineTo(VW, VH); g.lineTo(0, VH); g.fill();
    }
    drawZoneDetails(zone);
    g.save(); g.scale(S, S); g.translate(-cam.x, -cam.y);
    const x0 = cam.x - 50, x1 = cam.x + VW / S + 50, bottom = cam.y + VH / S + 100;
    g.beginPath(); g.moveTo(x0, bottom);
    for (let x = x0; x <= x1; x += 8) g.lineTo(x, T(x));
    g.lineTo(x1, bottom); g.closePath();
    const asphalt = g.createLinearGradient(0, T(cam.x), 0, bottom);
    asphalt.addColorStop(0, '#394044'); asphalt.addColorStop(.28, '#292f33'); asphalt.addColorStop(1, '#171e22');
    g.fillStyle = asphalt; g.fill();
    g.beginPath(); for (let x = x0; x <= x1; x += 8) x === x0 ? g.moveTo(x, T(x)) : g.lineTo(x, T(x));
    g.lineWidth = 5; g.strokeStyle = '#aaa19a'; g.stroke();
    // Road edge highlight and detailed road texture.
    g.lineWidth = 1.2; g.strokeStyle = '#e0c99d55'; g.beginPath();
    for (let x = x0; x <= x1; x += 10) x === x0 ? g.moveTo(x, T(x) - 1) : g.lineTo(x, T(x) - 1); g.stroke();
    drawRoadDetails(x0, x1, bottom);
    // Kısa yol kenarı bariyerleri
    for (let x = Math.floor(x0 / 180) * 180; x < x1; x += 180) {
      const y = T(x) - 8; g.fillStyle = '#44484a'; g.fillRect(x, y - 22, 5, 22); g.fillRect(x + 5, y - 22, 75, 3);
      g.fillStyle = '#d3a45c'; g.fillRect(x + 16, y - 20, 12, 3);
    }
    for (const p of pickups) {
      const y = T(p.x), col = p.kind==='repair'?'#7bd89b':p.kind==='nitro'?'#69cde5':'#a4c77a';
      g.fillStyle = '#11191d'; g.fillRect(p.x - 11, y - 29, 22, 23); g.fillStyle = col; g.fillRect(p.x - 8, y - 26, 16, 17); g.fillStyle = '#27352b'; g.fillRect(p.x - 4, y - 22, 8, 9); g.fillStyle = '#f5e2bd'; g.fillRect(p.x - 3, y - 32, 6, 4);
    }
    zombies.forEach(z => z.alive && drawZombie(z));
    drawCar();
    debris.forEach(drawDebris);
    for (const f of fx) {
      g.globalAlpha = clamp(f.l / (f.max || .55), 0, 1);
      g.strokeStyle = f.c; g.fillStyle = f.c;
      if (f.ring) { g.lineWidth = 3; g.beginPath(); g.arc(f.x, f.y, f.s * (1 + (1 - f.l / f.max) * 2), 0, Math.PI * 2); g.stroke(); }
      else if (f.dust) { g.globalAlpha *= .42; g.beginPath(); g.arc(f.x, f.y, f.s * (1.1 + (1 - f.l / f.max) * .9), 0, Math.PI * 2); g.fill(); }
      else if (f.smoke) { g.globalAlpha *= .45; g.shadowColor = '#899396'; g.shadowBlur = 9; g.beginPath(); g.arc(f.x, f.y, f.s * (1.1 - f.l / f.max * .35), 0, Math.PI * 2); g.fill(); g.shadowBlur = 0; }
      else { g.shadowColor = f.c; g.shadowBlur = 7; g.beginPath(); g.arc(f.x, f.y, Math.max(1, f.s * .55), 0, Math.PI * 2); g.fill(); g.shadowBlur = 0; }
    }
    for (const q of popups) {
      g.globalAlpha = clamp(q.l / q.max * 1.6, 0, 1); g.font = '900 ' + q.size + 'px system-ui,sans-serif'; g.textAlign = 'center';
      g.lineWidth = 3; g.strokeStyle = '#0a0f13'; g.strokeText(q.text, q.x, q.y); g.fillStyle = q.color; g.fillText(q.text, q.x, q.y);
    }
    g.globalAlpha = 1; g.restore();
    const vignette = g.createLinearGradient(0, 0, 0, VH); vignette.addColorStop(0, '#05080b55'); vignette.addColorStop(.22, '#05080b00'); vignette.addColorStop(.78, '#05080b00'); vignette.addColorStop(1, '#05080b66');
    g.fillStyle = vignette; g.fillRect(0, 0, VW, VH);
    if (mode === 'run' || mode === 'pause') drawScreenFx();
    // Üst ince ilerleme çizgisi
    if (mode === 'run') {
      g.fillStyle = '#090b0d88'; g.fillRect(0, 0, VW, 4);
      g.fillStyle = '#d7a35f'; g.fillRect(0, 0, Math.min(VW, dist * 1.8), 4);
    }
    g.restore();
  }
  function dial(cx, cy, r, value, max, label, unit) {
    g.save();
    g.fillStyle = '#111820e8'; g.strokeStyle = '#c1b39a'; g.lineWidth = 1.4;
    g.beginPath(); g.arc(cx,cy,r,0,Math.PI*2); g.fill(); g.stroke();
    g.strokeStyle = '#9b9d98'; g.lineWidth = 1.2;
    const a0 = Math.PI*.78, sweep = Math.PI*1.44;
    for(let i=0;i<=8;i++){const a=a0+sweep*i/8;g.beginPath();g.moveTo(cx+Math.cos(a)*(r-4),cy+Math.sin(a)*(r-4));g.lineTo(cx+Math.cos(a)*(r-1),cy+Math.sin(a)*(r-1));g.stroke();}
    const a=a0+sweep*clamp(value/max,0,1);
    g.strokeStyle = '#d84b39'; g.lineWidth=2.2; g.beginPath(); g.moveTo(cx,cy); g.lineTo(cx+Math.cos(a)*(r-6),cy+Math.sin(a)*(r-6)); g.stroke();
    g.fillStyle='#e4d4b6';g.beginPath();g.arc(cx,cy,2.2,0,Math.PI*2);g.fill();
    g.fillStyle='#f2e7d5';g.font=`bold ${Math.max(6,r*.34)}px system-ui`;g.textAlign='center';g.fillText(label,cx,cy+r*.52);
    g.fillStyle='#b9b2a5';g.font=`${Math.max(5,r*.25)}px system-ui`;g.fillText(unit,cx,cy+r*.78);
    g.restore();
  }
  function drawDashboard() {
    // Portre telefonda oyun alanı çok sığ olduğundan analog göstergeleri gizle; HUD dijital değerleri göstermeye devam eder.
    if (H > W * 1.12) return;
    const r = clamp(VW*.043, 15, 27), cy = VOY + VH - (r + 62), cx = VW/2;
    const kmh = Math.abs(car.vx)/6;
    dial(cx-r*2.25,cy,r,kmh,180,'HIZ','KM/H');
    dial(cx,cy,r,car.rpm||900,8000,'DEVİR','RPM');
    dial(cx+r*2.25,cy,r,car.fuel,fuelMax,'YAKIT','');
    g.fillStyle='#f4e7d4';g.font='bold 9px system-ui';g.textAlign='center';g.fillText('VİTES '+(car.gear||1),cx,cy-r-5);
  }
  function draw() { drawWorld(); if (mode === 'run' || mode === 'pause') drawDashboard(); }

  // Ana menüde araç yolda yavaşça ilerler; sahne canlı görünür.
  function attract(dt) {
    if (zombies.length || debris.length || fx.length || popups.length || pickups.length) { zombies = []; debris = []; fx = []; popups = []; pickups = []; }
    attractX += 170 * dt; const x = attractX, sl = (T(x + 28) - T(x - 28)) / 56;
    car.x = x; car.y = T(x) - 29; car.a = Math.atan(sl) * .92; car.vx = 170; car.vy = 0; car.wr += 170 / 14 * dt; car.rpm = 1500;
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
      while (mode === 'run' && !paused && accumulator >= STEP) { update(STEP); accumulator -= STEP; }
    } else {
      accumulator = 0;
      if (mode === 'menu') attract(frameDt);
    }
    draw(); requestAnimationFrame(loop);
  }
  if (window.AudioFX) AudioFX.setEnabled(sv.cfg.sound !== false);
  init(); show('menu'); requestAnimationFrame(loop);
})();
