// Çelik Yol — arcade sürüş, düşman birlikleri ve parça bazlı araç hasarı.
(() => {
  'use strict';
  const $ = id => document.getElementById(id), P = Physics, T = P.T;
  const cv = $('c'), g = cv.getContext('2d');
  const agentArt = {};
  if (typeof Image !== 'undefined') ['run','leap','land','climb'].forEach(pose => { const im = new Image(); im.src = 'assets/agent-' + pose + '.png'; agentArt[pose] = im; });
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
    gun: ['Atış sistemi', 70, 'Daha fazla enerji atışı'],
    suspension: ['Süspansiyon', 110, 'Zıplama ve iniş darbelerini yumuşatır'],
    tires: ['Arazi lastikleri', 95, 'Yol tutuşunu ve frenlemeyi iyileştirir'],
    transmission: ['Şanzıman', 130, 'Hızlanma ve son hızı artırır'],
  };
  const defaults = { coins: 0, best: 0, condition: 100, partWear: {}, paint: '#7c8585', lv: { engine: 0, fuel: 0, boost: 0, armor: 0, gun: 0, suspension: 0, tires: 0, transmission: 0 }, cfg: { soldiers: true, agents: true, doorAttack: true, partDamage: true, sound: true, music: true, haptics: true } };
  let sv = defaults;
  try {
    const old = JSON.parse(localStorage.getItem('zy') || '{}');
    sv = { ...defaults, ...old, lv: { ...defaults.lv, ...(old.lv || {}) }, cfg: { ...defaults.cfg, ...(old.cfg || {}) }, partWear: { ...(old.partWear || {}) } };
  } catch (e) { sv = defaults; }
  const store = () => { try { localStorage.setItem('zy', JSON.stringify(sv)); } catch (e) {} };
  if (window.AudioFX) { AudioFX.setEnabled(sv.cfg.sound !== false); AudioFX.setMusic(sv.cfg.music !== false); }
  const cost = k => Math.round(UP[k][1] * 1.55 ** sv.lv[k]);

  let mode = 'menu', paused = 0, inp = {}, mapReturn = 'menu';
  let car, soldiers, agents, shots, enemyShots, pulses, debris, fx, pickups;
  let cam, nextEnemy, nextPickup, fireCD, kills, dist, fuelMax, boostMax, runStarted, idle, crashT, landingCD = 0;
  let last = 0, smokeClock = 0, boostWasOn = false;
  let combo = 0, comboT = 0, bestCombo = 0, bonusCoins = 0, popups = [], hitFlash = 0, dustClock = 0, attractX = 140, perfAvg = 16.7, slowFrames = 0, clockT = 0;
  const vibrate = ms => { if (sv.cfg.haptics && navigator.vibrate) { try { navigator.vibrate(ms); } catch (e) {} } };

  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const speed = () => Math.hypot(car.vx, car.vy);
  const ZONES = [
    { name: 'SANAYİ HATTI', at: 0, sky: ['#343a48','#bf805b','#e4a66c','#45403e'], far: '#6c6260', near: '#484649', note: 'Fabrika bacaları ve eski yollar' },
    { name: 'KÖPRÜ YIKINTILARI', at: 900, sky: ['#25384c','#668a9a','#d2a77c','#303941'], far: '#536b77', near: '#35434a', note: 'Yüksek viyadükler ve kopmuş bağlantılar' },
    { name: 'GECE TÜNELLERİ', at: 1900, sky: ['#111a29','#34455b','#6c6571','#191e29'], far: '#303746', near: '#202631', note: 'Karanlık geçitler ve servis hatları' },
    { name: 'LİMAN BÖLGESİ', at: 3000, sky: ['#263d49','#5b8588','#c48d68','#27383a'], far: '#4a6668', near: '#304548', note: 'Vinçler, konteynerler ve rıhtım' },
    { name: 'KURAK OTOYOL', at: 4200, sky: ['#493b39','#a66d51','#e2a45f','#443630'], far: '#8c6550', near: '#51433b', note: 'Tozlu yamaçlar ve uzun rampalar' },
    { name: 'METRO ÇEVRESİ', at: 5600, sky: ['#252b43','#655b79','#cf8b80','#34313b'], far: '#62566a', near: '#3c3945', note: 'Ray hatları ve yıkılmış istasyonlar' }
  ];
  const zoneAt = x => { const m = x / 40; let z = ZONES[0]; for (const q of ZONES) if (m >= q.at) z = q; return z; };
  const partMeta = {
    hood: { label: 'kaput', x: 17, y: -12, w: 36, h: 10 },
    doorL: { label: 'sol kapı', x: -18, y: -2, w: 20, h: 22 },
    doorR: { label: 'sağ kapı', x: 8, y: -2, w: 20, h: 22 },
    bumper: { label: 'ön tampon', x: 47, y: 12, w: 17, h: 8 },
    roof: { label: 'tavan ekipmanı', x: 2, y: -34, w: 30, h: 9 },
    wheelL: { label: 'arka teker', x: -31, y: 17, w: 27, h: 27 },
    wheelR: { label: 'ön teker', x: 31, y: 17, w: 27, h: 27 },
  };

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
  sv.paint = ['#7c8585','#38566a','#8b3a32','#b49b66'].includes(sv.paint) ? sv.paint : '#7c8585';
  sv.lv = Object.fromEntries(Object.keys(UP).map(k => [k, safeNumber(sv.lv?.[k], 0, 0, 10, true)]));
  sv.partWear = Object.fromEntries(Object.keys(partMeta).filter(k => sv.partWear?.[k] != null).map(k => [k, safeNumber(sv.partWear[k], 100, 0, 100)]));
  sv.cfg = Object.fromEntries(Object.keys(defaults.cfg).map(k => [k, typeof sv.cfg?.[k] === 'boolean' ? sv.cfg[k] : defaults.cfg[k]]));

  function init() {
    inp = {};
    const l = sv.lv;
    const partHealth = {};
    Object.keys(partMeta).forEach(k => partHealth[k] = sv.partWear[k] == null ? 100 : clamp(Number(sv.partWear[k]), 0, 100));
    const detached = {}; Object.keys(partHealth).forEach(k => { if (partHealth[k] <= 0) detached[k] = true; });
    fuelMax = 15 + 3 * l.fuel; boostMax = 2.4 + .65 * l.boost;
    car = {
      x: 100, y: T(100) - 30, vx: 0, vy: 0, a: 0, w: 0, wr: 0,
      fuel: fuelMax, boost: boostMax, ammo: 18 + 8 * l.gun,
      health: clamp(Number(sv.condition == null ? 100 : sv.condition), 0, 100), parts: partHealth, detached, doorThreat: 0, doorSide: 'doorL',
      paint: ['#7c8585','#38566a','#8b3a32','#b49b66'].includes(sv.paint) ? sv.paint : '#7c8585', rpm: 900, gear: 1, impact: 0,
      power: 520 * (1 + .12 * l.engine) * (1 + .055 * l.transmission), boostPower: 600, boosting: false, crash: clamp(Number(sv.condition == null ? 100 : sv.condition),0,100) <= 0 || (detached.wheelL && detached.wheelR),
    };
    soldiers = []; agents = []; shots = []; enemyShots = []; pulses = []; debris = []; fx = []; pickups = [];
    cam = { x: car.x - 150, y: car.y - 250, shake: 0 };
    nextEnemy = 620; nextPickup = 1200; fireCD = 0; kills = 0; dist = 0; runStarted = 0; idle = 0; crashT = 0; landingCD = 0;
    combo = 0; comboT = 0; bestCombo = 0; bonusCoins = 0; popups = []; hitFlash = 0; dustClock = 0;
  }

  function spark(x, y, count = 8, color = '#ffc16b', power = 220) {
    for (let i = 0; i < count; i++) {
      const a = rand(-Math.PI, Math.PI), v = rand(power * .25, power);
      if (fx.length < 260) fx.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: rand(.18, .55), max: .55, c: color, s: rand(1.5, 3.8), gy: 500 });
    }
  }
  function ring(x, y, color = '#66c6e8') {
    if (fx.length < 260) fx.push({ x, y, vx: 0, vy: 0, l: .48, max: .48, c: color, s: 10, ring: 1, gy: 0 });
  }
  function popup(x, y, text, color = '#ffe2a1', size = 15) {
    if (popups.length < 14) popups.push({ x, y, text, color, size, l: 1.05, max: 1.05 });
  }
  function casing(x, y) {
    if (fx.length < 240) fx.push({ x, y, vx: rand(-60, 20), vy: rand(-170, -90), l: .6, max: .6, c: '#d9b86a', s: 2.2, gy: 760 });
  }
  function agentMuzzle(e) { return { x: e.x - 57, y: T(e.x) - 59.5 }; }
  function agentFire(e) {
    const m = agentMuzzle(e), lvl = e.lvl || 1;
    const t = clamp((e.x - car.x) / 560, .05, .9);
    const tx = car.x + car.vx * t * .8, ty = car.y - 12 + car.vy * t * .4;
    const spread = rand(-1, 1) * (.075 - .009 * lvl);
    const ang = Math.atan2(ty - m.y, tx - m.x) + spread, spd = 560 + 22 * lvl;
    enemyShots.push({ x: m.x, y: m.y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, life: 1.3, kind: 'agent' });
    e.flash = .085; e.recoil = 1;
    spark(m.x, m.y, 3, '#ffd9a0', 110); casing(m.x + 30, m.y + 4);
    if (window.AudioFX) AudioFX.play('agentshot');
  }
  function detachPart(name) {
    if (car.detached[name]) return;
    car.detached[name] = true;
    const m = partMeta[name], co = Math.cos(car.a), si = Math.sin(car.a);
    const x = car.x + m.x * co - m.y * si, y = car.y + m.x * si + m.y * co;
    debris.push({ kind: name, x, y, vx: car.vx * .45 + rand(-90, 100), vy: car.vy * .3 - rand(80, 190), a: car.a, w: rand(-5, 5), life: 12 });
    if (cam) cam.shake = Math.max(cam.shake || 0, 2.5);
    spark(x, y, 15, '#e9a65e', 260);
  }
  function damagePart(name, amount) {
    if (!sv.cfg.partDamage || !name || car.detached[name]) return;
    car.parts[name] = Math.max(0, car.parts[name] - amount);
    if (car.parts[name] <= 0) detachPart(name);
  }
  function damageCar(amount, source = 'shot', impactX = car.x + 20) {
    if (amount <= 0 || !car || mode !== 'run') return;
    const reduction = 1 - .055 * sv.lv.armor;
    const d = amount * reduction;
    if (window.AudioFX) AudioFX.play(source === 'pulse' ? 'emp' : source === 'door' ? 'warning' : 'impact');
    if (cam) cam.shake = Math.max(cam.shake || 0, source === 'pulse' ? 6.5 : 3.5);
    car.health = Math.max(0, car.health - d);
    hitFlash = Math.min(1, hitFlash + Math.max(.35, d / 16));
    vibrate(source === 'pulse' ? 55 : source === 'impact' ? 40 : 22);
    if (source === 'door') {
      damagePart(car.doorSide, d * 2.2);
    } else if (source === 'pulse') {
      damagePart('doorL', d * .45); damagePart('doorR', d * .45); damagePart('roof', d * .35);
    } else {
      const choices = impactX < car.x - 18 ? ['doorL', 'wheelL'] : impactX > car.x + 20 ? ['hood', 'bumper', 'wheelR'] : ['roof', 'doorR'];
      damagePart(choices[(Math.random() * choices.length) | 0], d * 1.35);
    }
    spark(car.x + rand(-36, 42), car.y + rand(-25, 20), 7, source === 'pulse' ? '#67d2e9' : '#ffc16b', 170);
    if (car.health <= 0) car.crash = true;
  }
  function killEnemy(e) {
    if (!e || !e.alive) return;
    e.alive = 0; kills++;
    combo = comboT > 0 ? combo + 1 : 1; comboT = 3.4; bestCombo = Math.max(bestCombo, combo);
    const gain = Math.round((e.type === 'agent' ? 14 : 9) * (1 + Math.min(combo - 1, 6) * .3));
    bonusCoins += gain;
    popup(e.x, T(e.x) - 78, '+' + gain + (combo > 1 ? '  x' + combo : ''), combo > 2 ? '#8fe3ff' : '#ffe2a1', combo > 2 ? 17 : 15);
    if (combo === 3 || combo === 5 || combo === 8) { if (window.AudioFX) AudioFX.play('combo'); vibrate(30); }
    if (window.AudioFX) AudioFX.play('down');
    spark(e.x, T(e.x) - 22, 16, e.type === 'agent' ? '#a8cbe2' : '#d7c28c', 210);
    if (Math.random() < .16) pickups.push({ x: e.x, used: false });
  }

  function spawnEncounter(x) {
    const level = Math.min(5, 1 + Math.floor(dist / 450));
    if (sv.cfg.soldiers) {
      const count = 1 + ((Math.random() * Math.min(3, level)) | 0);
      for (let i = 0; i < count; i++) soldiers.push({ type: 'soldier', x: x + i * rand(25, 42), y: 0, hp: 2 + Math.floor(level / 3), alive: 1, phase: rand(0, 6), cd: rand(.4, 1.6), facing: -1, elite: level >= 3 && Math.random() < .28, variant: (Math.random()*3)|0, flash: 0 });
    }
    if (sv.cfg.agents && Math.random() < .72) {
      agents.push({ type: 'agent', x: x + rand(100, 190), y: 0, hp: 2 + (level >= 4 ? 1 : 0), alive: 1, phase: rand(0, 6), cd: rand(.5, 1.3), pulseCD: rand(2, 4), doorTime: 0, attached: false, facing: -1, jump: 0, jumpCD: rand(1.2, 2.8), lvl: level, aim: 0, burst: 0, burstCD: 0, flash: 0, recoil: 0 });
    }
  }

  function updateEnemies(dt) {
    const targetAhead = car.x + VW / S + 750;
    while (nextEnemy < targetAhead) {
      spawnEncounter(nextEnemy);
      nextEnemy += rand(520, 880);
    }
    for (const e of soldiers) {
      if (!e.alive) continue;
      e.phase += dt * 5; e.y = T(e.x); e.flash = Math.max(0, (e.flash || 0) - dt);
      const dx = e.x - car.x;
      e.cd -= dt;
      if (dx > 55 && dx < 650 && e.cd <= 0) {
        e.cd = rand(1.05, 1.85) * (e.elite ? .82 : 1); e.flash = .09;
        enemyShots.push({ x: e.x - 34, y: T(e.x) - 44, vx: -rand(500, 670), vy: rand(-22, 18), life: 1.5, kind: 'arc' });
        spark(e.x - 34, T(e.x) - 44, 2, '#ffd9a0', 90); casing(e.x - 10, T(e.x) - 42);
        if (window.AudioFX) AudioFX.play('shot');
      }
      if (Math.abs(dx) < 43 && Math.abs(car.y - (T(car.x) - 28)) < 65) {
        killEnemy(e); car.vx *= 1 - .035 / (1 + .2 * sv.lv.armor);
      }
    }
    for (const e of agents) {
      if (!e.alive) continue;
      e.phase += dt * 6; e.y = T(e.x); e.jump = Math.max(0, e.jump - dt); e.jumpCD -= dt;
      const dx = e.x - car.x;
      e.cd -= dt; e.pulseCD -= dt;
      e.flash = Math.max(0, e.flash - dt); e.recoil = Math.max(0, e.recoil - dt * 9);
      if (e.burst > 0) {
        e.burstCD -= dt;
        if (e.burstCD <= 0) { agentFire(e); e.burst--; e.burstCD = .11; if (e.burst <= 0) e.cd = rand(1.7, 2.7); }
      } else if (e.aim > 0) {
        e.aim -= dt;
        if (e.aim <= 0) { e.burst = e.lvl >= 3 ? 3 : 2; e.burstCD = 0; }
      } else if (dx > 80 && dx < 540 && e.cd <= 0 && !e.attached && e.jump <= 0) {
        e.aim = .6 - .03 * (e.lvl || 1);
        if (window.AudioFX) AudioFX.play('lock');
      }
      if (dx < 70 && (e.aim > 0 || e.burst > 0)) { e.aim = 0; e.burst = 0; e.cd = rand(.8, 1.4); }
      if (dx > 60 && dx < 300 && e.pulseCD <= 0) {
        e.pulseCD = rand(3.3, 4.8);
        pulses.push({ x: e.x - 18, y: T(e.x) - 42, vx: -rand(190, 260), vy: -rand(180, 240), life: 2.2, spin: 0 });
      }
      const close = Math.abs(dx) < 58 && Math.abs(car.y - (T(car.x) - 28)) < 72;
      if (!e.attached && e.aim <= 0 && e.burst <= 0 && dx > 90 && dx < 260 && e.jumpCD <= 0) { e.jump = .34; e.jumpCD = rand(2.4, 4.0); }
      if (close && sv.cfg.doorAttack && speed() < 230) {
        e.attached = true; e.doorTime += dt; e.x += (car.x - 20 - e.x) * Math.min(1, dt * 8);
        if (e.doorTime < dt * 1.5 && window.AudioFX) AudioFX.play('warning');
        car.doorSide = e.x < car.x ? 'doorL' : 'doorR';
        car.doorThreat = Math.min(1, car.doorThreat + dt * .9);
        if (e.doorTime > 1.15) {
          damageCar(5.5, 'door', car.x - 10); e.doorTime = 0; e.flash = .09;
          spark(car.x - 26, car.y - 6, 4, '#ffd9a0', 120); if (window.AudioFX) AudioFX.play('agentshot');
        }
      } else {
        e.attached = false; e.doorTime = Math.max(0, e.doorTime - dt * 2.2);
        if (car.doorThreat > 0) car.doorThreat = Math.max(0, car.doorThreat - dt * .65);
        if (e.aim <= 0 && e.burst <= 0) { if (dx > 45 && dx < 170) e.x -= 48 * dt; else if (dx >= 170 && dx < 420) e.x -= 70 * dt; }
      }
      if (Math.abs(dx) < 38 && speed() > 280) {
        killEnemy(e); e.x = -1e8;
      }
    }
    soldiers = soldiers.filter(e => e.x > car.x - 500 && (e.alive || e.x > car.x - 100));
    agents = agents.filter(e => e.x > car.x - 500 && (e.alive || e.x > car.x - 100));
  }

  function updateProjectiles(dt) {
    fireCD -= dt;
    if (inp.fire && car.ammo > 0 && fireCD <= 0) {
      car.ammo--; fireCD = Math.max(.10, .22 - .018 * sv.lv.gun);
      const co = Math.cos(car.a), si = Math.sin(car.a);
      shots.push({ x: car.x + 38 * co + 42 * si, y: car.y + 38 * si - 42 * co, vx: 1100 * co + car.vx, vy: 1100 * si + car.vy, life: .8, power: 1 + (sv.lv.gun >= 5 ? 1 : 0) });
      if (window.AudioFX) AudioFX.play('shot');
      spark(car.x + 40, car.y - 23, 2, '#ffdb89', 100);
    }
    for (const b of shots) {
      b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
      for (const e of soldiers) if (e.alive && Math.abs(e.x - b.x) < 17 && Math.abs(T(e.x) - 38 - b.y) < 38) {
        e.hp -= b.power; spark(b.x, b.y, 5, '#e8c37e', 125); b.life = 0; if (e.hp <= 0) killEnemy(e); break;
      }
      if (b.life > 0) for (const e of agents) if (e.alive && Math.abs(e.x - b.x) < 17 && Math.abs(T(e.x) - 38 - b.y) < 38) {
        e.hp -= b.power; spark(b.x, b.y, 5, '#a6d2e5', 125); b.life = 0; if (e.hp <= 0) killEnemy(e); break;
      }
    }
    for (const b of enemyShots) {
      b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
      if (Math.abs(b.x - car.x) < 34 && Math.abs(b.y - (car.y - 12)) < 34) {
        damageCar(b.kind === 'agent' ? 4.4 : 5, 'shot', b.x); b.life = 0;
      }
    }
    for (const p of pulses) {
      p.vy += 360 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; p.spin += dt * 8;
      if (Math.abs(p.x - car.x) < 38 && Math.abs(p.y - (car.y - 8)) < 42) {
        damageCar(12, 'pulse', p.x); ring(car.x, car.y - 12, '#62c8e8'); p.life = 0;
      } else if (p.y >= T(p.x) - 8) {
        ring(p.x, T(p.x) - 7, '#62c8e8'); p.life = 0;
      }
    }
    shots = shots.filter(b => b.life > 0); enemyShots = enemyShots.filter(b => b.life > 0); pulses = pulses.filter(b => b.life > 0);
  }

  function update(dt) {
    const oldX = car.x;
    const boostBeforeStep = car.boosting;
    for (let i = 0; i < 4; i++) P.step(car, inp, dt / 4, { power: car.power, boost: car.boostPower, suspension: 1 + .11 * sv.lv.suspension, traction: 1 + .1 * sv.lv.tires, steering: 1 + .035 * sv.lv.tires });
    if (car.boosting && !boostBeforeStep && window.AudioFX) AudioFX.play('boost');
    landingCD = Math.max(0, landingCD - dt);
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
    updateProjectiles(dt);

    while (nextPickup < car.x + W / S + 500) { const roll = Math.random(); pickups.push({ x: nextPickup, used: false, kind: roll < .28 ? 'repair' : roll < .62 ? 'fuel' : roll < .82 ? 'nitro' : 'ammo' }); nextPickup += rand(1250, 1800); }
    for (const p of pickups) if (!p.used && Math.abs(p.x - car.x) < 48 && Math.abs(T(p.x) - car.y) < 82) {
      p.used = true;
      if (window.AudioFX) AudioFX.play('pickup');
      if (p.kind === 'repair') { car.health = Math.min(100, car.health + 18); const k = Object.keys(car.parts).sort((a,b)=>car.parts[a]-car.parts[b])[0]; if (k && car.parts[k] < 100) { car.parts[k] = Math.min(100, car.parts[k]+35); if (car.parts[k] > 0) delete car.detached[k]; } spark(p.x,T(p.x)-18,12,'#9de2a4',170); }
      else if (p.kind === 'nitro') { car.boost = Math.min(boostMax, car.boost + 1.4); spark(p.x,T(p.x)-18,10,'#65d6ec',150); }
      else if (p.kind === 'ammo') { car.ammo = Math.min(48, car.ammo + 8); spark(p.x,T(p.x)-18,8,'#e2c980',140); }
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
    setHud('am', 't', 'Atış ' + car.ammo); setHud('di', 't', Math.floor(dist) + ' m'); setHud('sp', 't', Math.round(sp / 6) + ' km/s');
    setHud('zone', 't', zoneAt(car.x).name);
    const thr = car.doorThreat < .08; if (hc.thr !== thr) { hc.thr = thr; $('threat').classList.toggle('hide', thr); }
    if (oldX > car.x + 180) car.x = oldX - 180;
  }

  const hc = {};
  const setHud = (id, kind, v) => { const k = id + kind; if (hc[k] === v) return; hc[k] = v; const el = $(id); if (kind === 'w') el.style.width = v; else el.textContent = v; };

  // ---- Ekranlar ----
  function show(id) {
    ['menu', 'garage', 'map', 'settings', 'over', 'pause'].forEach(s => $(s).classList.toggle('hide', s !== id));
    const running = id === null;
    if (window.AudioFX && id !== null && id !== 'over') AudioFX.scene(id === 'pause' ? 'pause' : 'menu'); else if (window.AudioFX && id === null && mode === 'run') AudioFX.scene('run');
    if (!running) { inp = {}; if (window.AudioFX) AudioFX.updateEngine(0, 0, false, false); }
    $('hud').classList.toggle('hide', !running); $('ctl').classList.toggle('hide', !running);
  }
  function play() {
    if (window.AudioFX) AudioFX.unlock();
    init(); mode = 'run'; paused = 0; show(null); for (const k in hc) delete hc[k];
    if (window.AudioFX) AudioFX.scene('run');
    try { document.documentElement.requestFullscreen?.().catch(() => {}); } catch (e) {}
    try { screen.orientation?.lock?.('landscape').catch(() => {}); } catch (e) {}
  }
  function over() {
    if (mode === 'over') return;
    const earned = Math.floor(dist * 1.15) + bonusCoins, km = Math.floor(dist), prevBest = sv.best, isRecord = km > prevBest && km > 0;
    sv.coins += earned; sv.best = Math.max(sv.best, km); sv.condition = car.health; sv.partWear = { ...car.parts }; store(); mode = 'over'; paused = 0;
    if (window.AudioFX) { AudioFX.play('fail'); AudioFX.scene('menu'); }
    vibrate([60, 40, 90]);
    const lost = Object.keys(car.detached).length;
    const stars = km >= 1500 ? 3 : km >= 700 ? 2 : km >= 250 ? 1 : 0;
    const tile = (k, v) => `<div class="stat-tile"><small>${k}</small><b>${v}</b></div>`;
    $('over').innerHTML = `<div class="eyebrow">OPERASYON RAPORU</div><h2>${car.health <= 0 || car.crash ? 'ARAÇ HAREKETSİZ' : 'YOLCULUK SONA ERDİ'}</h2>
      <div class="stars" aria-label="${stars} yıldız">${[0, 1, 2].map(i => `<span class="${i < stars ? 'on' : ''}">★</span>`).join('')}</div>
      ${isRecord ? '<div class="record-banner">YENİ REKOR!</div>' : ''}
      <div class="over-grid">${tile('MESAFE', km + ' m')}${tile('REKOR', sv.best + ' m')}${tile('ETKİSİZ', kills)}${tile('EN İYİ KOMBO', 'x' + Math.max(1, bestCombo))}${tile('KOPAN PARÇA', lost)}${tile('KAZANÇ', '₡ ' + earned)}</div>
      <p class="over-bal">Bakiye: <b>₡ ${sv.coins}</b></p>
      <button id="again" class="primary">TEKRAR DENE</button><button id="togar">GARAJ</button><button id="resultMap">HARİTA</button><button id="home">ANA MENÜ</button>`;
    show('over');
  }
  function garage() {
    mode = 'garage';
    const partTotal = Object.keys(partMeta).reduce((n, k) => n + (car && car.parts ? car.parts[k] : (sv.partWear[k] == null ? 100 : sv.partWear[k])), 0);
    const overall = Math.round((clamp(sv.condition, 0, 100) * .55) + (partTotal / Object.keys(partMeta).length * .45));
    const repairCost = Math.max(0, Math.round((100 - (sv.condition == null ? 100 : sv.condition)) * .72 + Object.values(sv.partWear || {}).reduce((n, v) => n + (100 - clamp(Number(v), 0, 100)), 0) * .20 + Object.values(sv.partWear || {}).filter(v => Number(v) <= 0).length * 38));
    const immobilized = Number(sv.condition) <= 0 || Number(sv.partWear.wheelL) <= 0 && Number(sv.partWear.wheelR) <= 0;
    const paint = ['#7c8585','#38566a','#8b3a32','#b49b66'].includes(sv.paint) ? sv.paint : '#7c8585';
    const partRows = Object.keys(partMeta).map(k => { const value = car && car.parts ? car.parts[k] : (sv.partWear[k] == null ? 100 : sv.partWear[k]); const label = value <= 0 ? 'KOPTU' : Math.round(value) + '%'; return `<div class="stat-line part-stat"><span>${partMeta[k].label}</span><div class="mini-bar"><i style="width:${clamp(value,0,100)}%"></i></div><b>${label}</b></div>`; }).join('');
    const upgrades = Object.keys(UP).map(k => `<div class="shop-card"><b>${UP[k][0]}</b><small>${UP[k][2]}</small><span class="level">SEVİYE ${sv.lv[k]}/10</span><button data-u="${k}" ${sv.lv[k] >= 10 || sv.coins < cost(k) ? 'disabled' : ''}>${sv.lv[k] >= 10 ? 'MAKSİMUM' : '₡ ' + cost(k) + ' · YÜKSELT'}</button></div>`).join('');
    const paints = [['#7c8585','Çelik'],['#38566a','Gece'],['#8b3a32','Kızıl'],['#b49b66','Kum']];
    $('garage').innerHTML = `<div class="garage-wrap">
      <div class="garage-head"><div><div class="eyebrow">ATÖLYE / SAHA HAZIRLIĞI</div><h2>GARAJ</h2></div><span class="credit-pill">₡ ${sv.coins} KREDİ</span></div>
      <section class="garage-hero">
        <div class="garage-visual"><svg class="garage-car-svg" viewBox="0 0 440 170" role="img" aria-label="Zırhlı arazi aracı önizlemesi">
          <defs><linearGradient id="garagePaint" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#d5ddd7"/><stop offset=".23" stop-color="${paint}"/><stop offset=".72" stop-color="${paint}"/><stop offset="1" stop-color="#263033"/></linearGradient><linearGradient id="garageGlass" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#b6dce2"/><stop offset=".5" stop-color="#456b78"/><stop offset="1" stop-color="#12222b"/></linearGradient><linearGradient id="garageTire" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#3a4244"/><stop offset=".5" stop-color="#0b1012"/><stop offset="1" stop-color="#303a3c"/></linearGradient></defs>
          <ellipse cx="220" cy="145" rx="174" ry="10" fill="#05090d" opacity=".58"/>
          <path d="M48 110h337v21H48z" fill="#171e21" stroke="#596260" stroke-width="3"/>
          ${car.detached.wheelL?'':'<g transform="translate(121 126)"><circle r="28" fill="url(#garageTire)" stroke="#111719" stroke-width="5"/><circle r="22" fill="none" stroke="#66706d" stroke-width="2"/>'+Array.from({length:12},(_,i)=>`<path d="M0-27v6" stroke="#77817c" stroke-width="3" transform="rotate(${i*30})"/>`).join('')+'<circle r="14" fill="#8e9893" stroke="#252e30" stroke-width="4"/><circle r="5" fill="#d1d5cb"/></g>'}
          ${car.detached.wheelR?'':'<g transform="translate(321 126)"><circle r="28" fill="url(#garageTire)" stroke="#111719" stroke-width="5"/><circle r="22" fill="none" stroke="#66706d" stroke-width="2"/>'+Array.from({length:12},(_,i)=>`<path d="M0-27v6" stroke="#77817c" stroke-width="3" transform="rotate(${i*30})"/>`).join('')+'<circle r="14" fill="#8e9893" stroke="#252e30" stroke-width="4"/><circle r="5" fill="#d1d5cb"/></g>'}
          <path d="M48 105l13-29q7-13 32-15h196q29 1 47 18l42 31 4 17H48z" fill="url(#garagePaint)" stroke="#182124" stroke-width="5" stroke-linejoin="round"/>
          <path d="M118 69l18-31q5-7 17-7h99q18 0 29 14l20 24z" fill="#17262c" stroke="#111a20" stroke-width="5" stroke-linejoin="round"/>
          <path d="M145 39h50v28h-68z" fill="url(#garageGlass)" stroke="#18262c" stroke-width="3"/><path d="M202 39h48q13 0 22 13l11 16h-81z" fill="url(#garageGlass)" stroke="#18262c" stroke-width="3"/>
          <path d="M145 42l-14 21 19-2 19-19z" fill="#e2f2ed" opacity=".35"/><path d="M208 42l-5 18 11-18z" fill="#d7eff0" opacity=".28"/>
          <path d="M206 43v26M272 43l18 25" stroke="#10191d" stroke-width="4"/>
          <path d="M103 68l-6 39M299 70l5 39" stroke="#263033" stroke-width="3"/>
          ${car.detached.doorL?'':'<path d="M105 72h91v42h-91z" fill="url(#garagePaint)" stroke="#263033" stroke-width="3"/><path d="M118 79v28M183 78v30" stroke="#d1d8cf" opacity=".38" stroke-width="2"/><rect x="173" y="82" width="13" height="3" rx="1.5" fill="#152024"/><path d="M108 112h82" stroke="#586360" stroke-width="4"/>'}
          ${car.detached.doorR?'':'<path d="M199 72h94l9 42h-103z" fill="url(#garagePaint)" stroke="#263033" stroke-width="3"/><path d="M210 79v29M283 78l5 31" stroke="#d1d8cf" opacity=".38" stroke-width="2"/><rect x="272" y="82" width="13" height="3" rx="1.5" fill="#152024"/><path d="M204 112h91" stroke="#586360" stroke-width="4"/>'}
          ${car.detached.hood?'':'<path d="M294 73l45 12 38 27-80 1z" fill="url(#garagePaint)" stroke="#263033" stroke-width="3"/><path d="M311 82l42 17M321 79l42 17" stroke="#e4e7dc" opacity=".36" stroke-width="2"/>'}
          <path d="M56 106h-9v14h18M367 113h19v12h-19" fill="none" stroke="#aab4af" stroke-width="7" stroke-linejoin="round"/>
          <path d="M365 93h14v10h-14z" fill="#e7f6df" stroke="#8eaaab" stroke-width="2"/><path d="M52 93h7v9h-7z" fill="#c45c47"/>
          ${car.detached.roof?'':'<path d="M174 30h112v5H174z" fill="#111a1d"/><path d="M185 28h83v-5h-83z" fill="#46534f"/><path d="M222 21h23v-7h-23z" fill="#252f31"/><path d="M230 14v-9h5v9M234 8h52v3h-52z" fill="#11191c" stroke="#5a6661" stroke-width="1.5"/><path d="M180 29l-3-26" stroke="#33403b" stroke-width="3"/><circle cx="177" cy="3" r="2" fill="#d48c57"/>'}
          <path d="M121 119v-4M321 119v-4" stroke="#d2c28f" stroke-width="2"/>
        </svg></div>
        <div class="garage-stats"><div class="condition-pill">ARAÇ DURUMU · ${overall}%</div>
          <div class="stat-line"><span>Gövde</span><div class="mini-bar"><i style="width:${clamp(sv.condition,0,100)}%"></i></div><b>${Math.round(sv.condition)}%</b></div>
          <div class="stat-line"><span>Parçalar</span><div class="mini-bar"><i style="width:${Math.round(partTotal/7)}%"></i></div><b>${Math.round(partTotal/7)}%</b></div>
          <div class="stat-line"><span>En iyi mesafe</span><b>${sv.best} m</b></div>
          <div class="stat-line"><span>Motor seviyesi</span><b>${sv.lv.engine}/10</b></div>
        </div>
      </section>
      <section class="garage-section"><div class="section-title"><span>PARÇA DURUMU</span><small>Hasar gören parçalar ayrı ayrı izlenir</small></div><div class="damage-grid">${partRows}</div></section>
      <section class="garage-section"><div class="section-title"><span>DONANIM / YÜKSELTMELER</span><span>8 MODÜL</span></div><div class="shop-grid">${upgrades}</div></section>
      <section class="garage-section"><div class="section-title"><span>GÖVDE RENGİ</span><small>Atölye kaplaması</small></div><div class="paint-row">${paints.map(([c,n]) => `<button class="paint-swatch ${paint===c?'selected':''}" title="${n}" aria-label="${n}" data-paint="${c}" style="background:${c}" ${paint===c || sv.coins < 65?'disabled':''}></button><small>${n}</small>`).join('')}</div></section>
      <div class="garage-actions">${immobilized?'<button id="emergencyService">ACİL SAHA SERVİSİ</button>':''}<button id="repairCar" class="primary" ${repairCost===0 || sv.coins < repairCost ? 'disabled' : ''}>TAM ONARIM · ₡ ${repairCost}</button><button id="go" class="primary">OPERASYONA ÇIK</button><button id="home">ANA MENÜ</button></div>
      <small>Hasar ve kopan parçalar görevler arasında korunur. Onarım, gövdeyi ve tüm parçaları yeniler.</small>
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
      ${row('soldiers', 'Asker devriyeleri', 'Yol üzerinde devriye birlikleri')}
      ${row('agents', 'Gölge ajanları', 'Kapüşonlu parkur ajanları yaklaşır ve kapıyı zorlar')}
      ${row('doorAttack', 'Kapı tehdidi', 'Yavaşladığında ajanlar kapıya tutunabilir')}
      ${row('partDamage', 'Parça hasarı', 'Araç parçaları hasar alır ve kopabilir')}
      ${row('sound', 'Ses efektleri', 'Motor, atış, darbe ve ikmal sesleri')}
      ${row('music', 'Müzik', 'Oyun içi ve menü müziği')}
      ${row('haptics', 'Titreşim', 'Hasar ve kombo geri bildirimi')}
      <button id="settingsBack" class="primary">GERİ DÖN</button>`;
    show('settings');
  }

  document.addEventListener('click', e => {
    const el = e.target.closest('button'); if (!el) return;
    const id = el.id, upgrade = el.dataset.u, cfg = el.dataset.cfg, paint = el.dataset.paint;
    if (window.AudioFX) { AudioFX.unlock(); AudioFX.play('click'); }
    if (id === 'play' || id === 'again' || id === 'go') play();
    else if (id === 'gar' || id === 'togar') garage();
    else if (id === 'opts') settings();
    else if (id === 'mapBtn' || id === 'pauseMap' || id === 'resultMap') mapScreen();
    else if (id === 'mapBack') { if (mapReturn === 'pause') { mode = 'pause'; paused = 1; show('pause'); } else if (mapReturn === 'over') { mode = 'over'; show('over'); } else { mode = 'menu'; show('menu'); } }
    else if (id === 'mapGarage') garage();
    else if (id === 'emergencyService') { sv.condition = Math.max(35, Number(sv.condition)||0); sv.partWear = { ...(sv.partWear||{}), wheelL: Math.max(35, Number(sv.partWear?.wheelL ?? 100)), wheelR: Math.max(35, Number(sv.partWear?.wheelR ?? 100)) }; if (car) { car.health = sv.condition; car.crash = false; car.parts.wheelL = sv.partWear.wheelL; car.parts.wheelR = sv.partWear.wheelR; delete car.detached.wheelL; delete car.detached.wheelR; } store(); garage(); }
    else if (id === 'repairCar') { const missing = 100 - (sv.condition == null ? 100 : sv.condition); const partsMissing = Object.values(sv.partWear || {}).reduce((n,v)=>n + 100-clamp(Number(v),0,100),0); const fee = Math.max(0, Math.round(missing*.72 + partsMissing*.20 + Object.values(sv.partWear || {}).filter(v=>Number(v)<=0).length*38)); if (fee <= sv.coins && fee > 0) { sv.coins -= fee; sv.condition = 100; sv.partWear = {}; if (car) { car.health = 100; car.detached = {}; Object.keys(partMeta).forEach(k=>car.parts[k]=100); } store(); garage(); } }
    else if (paint && paint !== sv.paint) { const fee = 65; if (sv.coins >= fee) { sv.coins -= fee; sv.paint = paint; if (car) car.paint = paint; store(); garage(); } }
    else if (id === 'settingsBack' || id === 'home') { mode = 'menu'; show('menu'); }
    else if (id === 'resume') { paused = 0; mode = 'run'; show(null); }
    else if (id === 'quit') { paused = 0; mode = 'menu'; show('menu'); }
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
  const KM = { ArrowUp: 'gas', w: 'gas', ArrowDown: 'brake', s: 'brake', ArrowLeft: 'tl', a: 'tl', ArrowRight: 'tr', d: 'tr', Shift: 'boost', b: 'boost', ' ': 'fire' };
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

  function drawSoldier(e) {
    const y = T(e.x), step = Math.sin(e.phase * 1.15), stride = step * 4.5;
    const elite = !!e.elite;
    const uniform = e.variant === 1 ? '#4b5145' : e.variant === 2 ? '#56534a' : '#3d4b43';
    const vest = elite ? '#303b38' : '#344139';
    g.save(); g.translate(e.x, y); g.scale(-1, 1);
    // Contact shadow and subtle silhouette rim.
    g.fillStyle = '#080b0d77'; g.beginPath(); g.ellipse(0, -1, 14, 3.5, 0, 0, Math.PI * 2); g.fill();
    g.shadowColor = '#0c151b88'; g.shadowBlur = 7;
    // Rear pack, radio aerial and hydration tube.
    g.fillStyle = '#222d29'; g.beginPath(); g.roundRect(-14, -43, 10, 23, 4); g.fill();
    g.fillStyle = '#53604a'; g.fillRect(-13, -39, 7, 7); g.fillRect(-13, -28, 7, 5);
    g.strokeStyle = '#1e2926'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-10, -43); g.lineTo(-12, -57); g.stroke();
    // Legs with articulated knees, straps and heavy boots.
    const drawLeg = (hipX, swing) => {
      g.lineCap = 'round'; g.lineJoin = 'round';
      g.strokeStyle = '#1d2625'; g.lineWidth = 8;
      g.beginPath(); g.moveTo(hipX, -20); g.lineTo(hipX + swing * .5, -10); g.lineTo(hipX + swing, -3); g.stroke();
      g.strokeStyle = uniform; g.lineWidth = 6;
      g.beginPath(); g.moveTo(hipX, -21); g.lineTo(hipX + swing * .5, -11); g.lineTo(hipX + swing, -4); g.stroke();
      g.fillStyle = '#303a35'; g.beginPath(); g.roundRect(hipX + swing * .5 - 3.1, -14, 6.2, 6, 2); g.fill();
      g.strokeStyle = '#68736a'; g.lineWidth = 1; g.beginPath(); g.moveTo(hipX - 2, -18); g.lineTo(hipX + swing * .5 - 1, -12); g.stroke();
      g.fillStyle = '#111719'; g.beginPath(); g.roundRect(hipX + swing - 4, -5, 10, 5, 2); g.fill();
      g.fillStyle = '#56605b'; g.fillRect(hipX + swing + 1, -2, 6, 1.2);
      g.fillStyle = '#1a2222'; g.fillRect(hipX + swing - 2, -7, 4, 2);
    };
    drawLeg(-4, -stride); drawLeg(4, stride);
    // Chest harness and armored vest.
    const torso = g.createLinearGradient(-10, -46, 11, -22);
    torso.addColorStop(0, '#657166'); torso.addColorStop(.42, vest); torso.addColorStop(1, '#1d2828');
    g.fillStyle = uniform; g.beginPath(); g.moveTo(-7, -47); g.lineTo(7, -47); g.lineTo(10, -26); g.lineTo(6, -20); g.lineTo(-7, -20); g.lineTo(-10, -28); g.closePath(); g.fill();
    g.fillStyle = torso; g.beginPath(); g.roundRect(-9, -46, 18, 24, 4); g.fill();
    g.strokeStyle = '#172120'; g.lineWidth = 1.4; g.stroke();
    // Shoulder guards and crossed webbing.
    g.fillStyle = '#566252'; g.beginPath(); g.ellipse(-8, -43, 4.5, 4, -.4, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(8, -43, 4.5, 4, .4, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#a0a08a'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-5, -44); g.lineTo(5, -24); g.moveTo(5, -44); g.lineTo(-5, -24); g.stroke();
    // Magazine pouches, medical pouch and fasteners.
    for (let i = 0; i < 3; i++) {
      const px = -6 + i * 6;
      g.fillStyle = i === 1 ? '#6b5d48' : '#222d29';
      g.beginPath(); g.roundRect(px - 2.2, -34, 4.3, 7, 1.2); g.fill();
      g.fillStyle = '#9c987d'; g.fillRect(px - 1.3, -33, 2.5, 1);
      g.strokeStyle = '#11191a'; g.lineWidth = .7; g.strokeRect(px - 2.2, -34, 4.3, 7);
    }
    g.fillStyle = '#8b4a3f'; g.fillRect(-8, -27, 4, 4); g.fillStyle = '#e6d5b5'; g.fillRect(-7, -26, 2, 2);
    g.fillStyle = '#212b29'; g.fillRect(5, -22, 5, 3);
    // Neck, balaclava, face and helmet.
    g.fillStyle = '#9a8d70'; g.fillRect(-3, -52, 6, 6);
    const face = g.createLinearGradient(-5, -60, 5, -48);
    face.addColorStop(0, '#b2a17d'); face.addColorStop(1, '#605b4e');
    g.fillStyle = '#252d2b'; g.beginPath(); g.ellipse(0, -57, 6.3, 8, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = face; g.beginPath(); g.ellipse(1.5, -56, 4, 5, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#202827'; g.fillRect(-5, -59, 11, 3.5); // eye protection
    g.fillStyle = elite ? '#d18b57' : '#8ca6a1'; g.fillRect(0, -59, 3.2, 1.2);
    g.fillStyle = '#141b1d'; g.beginPath(); g.moveTo(-7, -60); g.quadraticCurveTo(-8, -71, 1, -71); g.quadraticCurveTo(9, -70, 8, -60); g.closePath(); g.fill();
    g.fillStyle = elite ? '#6e5842' : '#72735d'; g.beginPath(); g.moveTo(-7, -64); g.quadraticCurveTo(0, -73, 8, -64); g.lineTo(8, -61); g.lineTo(-7, -61); g.closePath(); g.fill();
    g.strokeStyle = '#222c2b'; g.lineWidth = 1.3; g.beginPath(); g.moveTo(-6, -65); g.lineTo(7, -65); g.stroke();
    g.fillStyle = '#3f4b45'; g.fillRect(-8, -62, 4, 2); g.fillRect(5, -62, 4, 2);
    // Arm joints and tactical gloves.
    g.lineCap = 'round'; g.strokeStyle = '#1d2826'; g.lineWidth = 7;
    g.beginPath(); g.moveTo(-8, -43); g.lineTo(-12, -35); g.lineTo(-3, -31); g.stroke();
    g.strokeStyle = '#596352'; g.lineWidth = 4.8; g.beginPath(); g.moveTo(-8, -43); g.lineTo(-12, -35); g.lineTo(-3, -31); g.stroke();
    g.fillStyle = '#17201f'; g.beginPath(); g.roundRect(-5, -34, 6, 5, 2); g.fill();
    g.strokeStyle = '#1d2826'; g.lineWidth = 7; g.beginPath(); g.moveTo(8, -43); g.lineTo(13, -38); g.lineTo(17, -42); g.stroke();
    g.strokeStyle = '#596352'; g.lineWidth = 4.5; g.beginPath(); g.moveTo(8, -43); g.lineTo(13, -38); g.lineTo(17, -42); g.stroke();
    g.fillStyle = '#17201f'; g.beginPath(); g.arc(18, -43, 3, 0, Math.PI * 2); g.fill();
    // Rifle: stock, receiver, optic, handguard and muzzle.
    g.shadowBlur = 0;
    g.fillStyle = '#101719'; g.beginPath(); g.roundRect(1, -43, 24, 3.2, 1.1); g.fill();
    g.fillStyle = '#37413e'; g.fillRect(7, -45, 9, 5); g.fillRect(17, -44, 6, 2.4);
    g.fillStyle = '#18201f'; g.fillRect(22, -43.5, 11, 1.7); g.fillRect(31, -44.2, 3, 1.3);
    g.fillStyle = '#202b2b'; g.fillRect(9, -47, 5, 2); g.fillRect(10, -48, 3, 1);
    g.fillStyle = '#121819'; g.fillRect(13, -40, 3, 4.4); g.fillRect(3, -42, 2, 3);
    g.strokeStyle = '#89918a'; g.lineWidth = .65; g.beginPath(); g.moveTo(8, -44); g.lineTo(21, -44); g.stroke();
    g.strokeStyle = '#1c2523'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(12, -40); g.lineTo(14, -36); g.stroke();
    // Shoulder patch, elite markings and tiny gear lights.
    g.fillStyle = elite ? '#9e503e' : '#a18c5c'; g.beginPath(); g.roundRect(-10, -45, 4, 4, 1); g.fill();
    g.fillStyle = '#d9d3bd'; g.fillRect(-9, -44, 2, 1);
    g.fillStyle = '#c8b27a'; g.fillRect(7, -31, 1.2, 1.2);
    if (e.flash > 0) {
      g.save(); g.globalAlpha = Math.min(1, e.flash / .09); g.shadowColor = '#ffca73'; g.shadowBlur = 14;
      g.fillStyle = '#fff0bc'; g.beginPath(); g.moveTo(34, -44); g.lineTo(41, -48); g.lineTo(38, -43); g.lineTo(43, -40); g.lineTo(35, -41); g.closePath(); g.fill(); g.restore();
    }
    g.restore();
  }

  // Ajanın nişan alıp ateş ettiği poz: koşu pozlarıyla aynı siyah kapüşonlu siluet, elinde kompakt silah.
  function drawAgentAim(e) {
    const rc = e.recoil || 0, ox = -rc * 3.6, bob = Math.sin(e.phase * .6) * .6;
    g.save(); g.translate(0, bob); g.lineCap = 'round'; g.lineJoin = 'round';
    const dark = '#0a0f15', mid = '#18222c';
    const limb = (pts, w, inner) => {
      g.strokeStyle = dark; g.lineWidth = w; g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); g.stroke();
      g.strokeStyle = inner || mid; g.lineWidth = w - 3.4; g.stroke();
    };
    limb([[-3, -32], [-11, -17], [-17, -5]], 10); limb([[4, -32], [13, -18], [17, -5]], 10);
    g.fillStyle = dark; g.beginPath(); g.roundRect(-23, -9, 12, 6, 2.5); g.roundRect(11, -9, 12, 6, 2.5); g.fill();
    g.fillStyle = '#eef3f4'; g.fillRect(-23, -4, 12, 2.2); g.fillRect(11, -4, 12, 2.2);
    // Gövde (hafif öne eğik) ve göğüs şeritleri
    const tg = g.createLinearGradient(-10, -66, 10, -30); tg.addColorStop(0, '#26323e'); tg.addColorStop(.5, '#121a22'); tg.addColorStop(1, '#0a0f15');
    g.fillStyle = tg; g.strokeStyle = '#33424f'; g.lineWidth = 1.2;
    g.beginPath(); g.moveTo(-11, -65); g.quadraticCurveTo(0, -69, 10, -65); g.lineTo(12, -36); g.lineTo(2, -29); g.lineTo(-10, -33); g.closePath(); g.fill(); g.stroke();
    g.strokeStyle = '#eef3f4'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(-2, -54); g.lineTo(3, -50); g.lineTo(-2, -46); g.moveTo(3, -54); g.lineTo(8, -50); g.lineTo(3, -46); g.stroke();
    g.strokeStyle = '#4a5864'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-10, -37); g.lineTo(11, -39); g.stroke();
    // Arka (destek) kol
    limb([[-1, -61], [13, -52], [30, -57]], 7.5);
    // Kapüşon ve baş
    g.fillStyle = '#0b1016'; g.beginPath(); g.arc(4, -73, 9.6, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.moveTo(-3, -81); g.quadraticCurveTo(-14, -73, -9, -62); g.lineTo(0, -64); g.closePath(); g.fill();
    g.strokeStyle = '#2b3a47'; g.lineWidth = 1.2; g.beginPath(); g.arc(4, -73, 9.6, -2.6, .1); g.stroke();
    g.fillStyle = '#04070a'; g.beginPath(); g.ellipse(9, -72, 4.6, 5.8, .1, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#b9eef6'; g.shadowColor = '#7fe0f2'; g.shadowBlur = 6; g.fillRect(9.2, -74, 2.6, 1.5); g.shadowBlur = 0;
    // Ön kol ve silah (geri tepme ile)
    limb([[6, -61], [20 + ox, -59.5], [35 + ox, -59]], 8.5);
    g.fillStyle = '#eef3f4'; g.fillRect(28 + ox, -63, 3.2, 8);
    g.fillStyle = '#1a2128'; g.strokeStyle = '#46535e'; g.lineWidth = .8;
    g.beginPath(); g.roundRect(31 + ox, -63, 22, 7, 1.6); g.fill(); g.stroke();
    g.fillStyle = '#74848f'; g.fillRect(33 + ox, -62.6, 17, 1.1);
    g.fillStyle = '#10151a'; g.fillRect(52 + ox, -60.8, 5, 2.6); g.fillRect(56 + ox, -61.4, 1.6, 3.8);
    g.fillStyle = '#161c22'; g.beginPath(); g.moveTo(34 + ox, -56); g.lineTo(40 + ox, -56); g.lineTo(38 + ox, -47); g.lineTo(33 + ox, -48); g.closePath(); g.fill();
    g.fillStyle = '#0d1115'; g.fillRect(40 + ox, -56, 5, 9);
    g.fillStyle = '#79d6e6'; g.fillRect(46 + ox, -56, 5, 1.8);
    g.fillStyle = dark; g.beginPath(); g.arc(36.5 + ox, -57.6, 3.5, 0, Math.PI * 2); g.fill();
    if (e.flash > 0) {
      const a = Math.min(1, e.flash / .085); g.save(); g.globalAlpha = a; g.shadowColor = '#ffb04a'; g.shadowBlur = 18;
      g.fillStyle = '#ffe9b0'; g.beginPath(); g.moveTo(58, -59.5); g.lineTo(69, -66); g.lineTo(64, -60); g.lineTo(76, -58.5); g.lineTo(65, -57); g.lineTo(70, -52); g.lineTo(59, -57.5); g.closePath(); g.fill();
      g.fillStyle = '#ff9a3c'; g.beginPath(); g.arc(60, -59.5, 3.4, 0, Math.PI * 2); g.fill(); g.restore();
    }
    g.restore();
  }
  // Nişan alma uyarısı: lazer çizgisi ve ajanın üstünde uyarı işareti.
  function drawAgentAlert(e) {
    if (e.aim <= 0 || e.attached) return;
    const m = agentMuzzle(e), tx = car.x, ty = car.y - 12, pulse = .5 + .5 * Math.sin(clockT * 38);
    g.save(); g.strokeStyle = '#ff4a3a'; g.globalAlpha = .28 + .4 * pulse; g.lineWidth = 1.3; g.setLineDash([7, 5]);
    g.shadowColor = '#ff2a1a'; g.shadowBlur = 6; g.beginPath(); g.moveTo(m.x, m.y); g.lineTo(tx, ty); g.stroke(); g.setLineDash([]);
    g.fillStyle = '#ff5a48'; g.beginPath(); g.arc(tx, ty, 3 + 2 * pulse, 0, Math.PI * 2); g.fill();
    if (Math.floor(e.aim * 16) % 2 === 0) {
      g.globalAlpha = 1; g.shadowBlur = 0; const ax = e.x - 4, ay = T(e.x) - 104;
      g.fillStyle = '#e23c2e'; g.beginPath(); g.moveTo(ax, ay - 13); g.lineTo(ax + 11, ay + 6); g.lineTo(ax - 11, ay + 6); g.closePath(); g.fill();
      g.fillStyle = '#fff'; g.font = '900 12px system-ui,sans-serif'; g.textAlign = 'center'; g.fillText('!', ax, ay + 4);
    }
    g.restore();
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

  function drawAgent(e) {
    const jumpLift = e.jump > 0 ? Math.sin((1 - e.jump / .34) * Math.PI) * 30 : 0;
    const base = e.attached ? car.y + 10 : T(e.x) - jumpLift;
    const phase = Math.sin(e.phase * 1.55);
    const pose = e.attached ? 'climb' : e.jump > 0 ? 'leap' : phase > .76 ? 'land' : 'run';
    const img = agentArt[pose];
    g.save();
    if (!e.attached) {
      g.fillStyle = '#070b10a0'; g.beginPath(); g.ellipse(e.x, T(e.x) - 1, 18, 4, 0, 0, Math.PI * 2); g.fill();
    }
    g.translate(e.x, base); g.scale(-1, 1);
    g.shadowColor = '#9bdfff88'; g.shadowBlur = 13;
    if (!e.attached && (e.aim > 0 || e.burst > 0 || e.flash > 0)) drawAgentAim(e);
    else if (img && img.complete && img.naturalWidth) {
      const h = e.attached ? 72 : 84;
      const w = h * img.naturalWidth / img.naturalHeight;
      g.drawImage(img, -w * .5, -h, w, h);
      // Small cyan reflective details make the tactical silhouette readable at phone scale.
      g.shadowBlur = 0; g.strokeStyle = '#9ad7e977'; g.lineWidth = 1.2;
      g.beginPath(); g.moveTo(-w * .12, -h * .73); g.lineTo(-w * .02, -h * .67); g.stroke();
      g.fillStyle = '#aee7f0'; g.globalAlpha = .65; g.beginPath(); g.arc(w * .02, -h * .82, 1.4, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1;
    } else {
      const swing = Math.sin(e.phase) * 5;
      g.fillStyle = '#10151c'; g.beginPath(); g.moveTo(-12,-38); g.lineTo(9,-43); g.lineTo(14,-20); g.lineTo(5,-11); g.lineTo(-14,-14); g.closePath(); g.fill();
      g.fillStyle = '#0b1016'; g.beginPath(); g.arc(2,-49,10,0,Math.PI*2); g.fill();
      g.strokeStyle = '#10151c'; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath();
      g.moveTo(-5,-15); g.lineTo(-15+swing,-2); g.moveTo(6,-15); g.lineTo(13-swing,-1);
      g.moveTo(-8,-34); g.lineTo(-19,-24+swing); g.moveTo(8,-34); g.lineTo(19,-24-swing); g.stroke();
      g.strokeStyle = '#d3e0df'; g.lineWidth = 3; g.beginPath(); g.moveTo(-5,-34); g.lineTo(7,-30); g.stroke();
    }
    if (e.attached) {
      g.shadowBlur = 0; g.strokeStyle = '#d7f3ff'; g.lineWidth = 2.2;
      g.beginPath(); g.moveTo(-13,-29); g.lineTo(-25,-21); g.stroke();
      g.fillStyle = '#ffb45d'; g.beginPath(); g.arc(-24,-21,2.1,0,Math.PI*2); g.fill();
      if (e.flash > 0) { g.globalAlpha = Math.min(1, e.flash / .09); g.shadowColor = '#ffb04a'; g.shadowBlur = 14; g.fillStyle = '#fff0bc'; g.beginPath(); g.moveTo(-27,-21); g.lineTo(-37,-26); g.lineTo(-33,-21); g.lineTo(-38,-17); g.closePath(); g.fill(); g.globalAlpha = 1; }
    }
    g.restore();
  }

  function drawCar() {
    g.save(); g.translate(car.x, car.y); g.rotate(car.a); g.scale(1.12, 1.08);
    const paint = car.health > 60 ? (car.paint || '#7c8585') : car.health > 25 ? '#665f56' : '#48423d';
    const bodyGrad = g.createLinearGradient(0, -48, 0, 16);
    bodyGrad.addColorStop(0, '#d2d9d4'); bodyGrad.addColorStop(.18, paint); bodyGrad.addColorStop(.58, paint); bodyGrad.addColorStop(1, '#30393b');
    const glassGrad = g.createLinearGradient(-20, -44, 25, -25);
    glassGrad.addColorStop(0, '#b8d4d9'); glassGrad.addColorStop(.35, '#577582'); glassGrad.addColorStop(1, '#172a34');
    // Ground contact, exhaust haze and armored skid plate.
    g.fillStyle = '#070a0c77'; g.beginPath(); g.ellipse(2, 19, 58, 8, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#171d20'; g.beginPath(); g.roundRect(-49, 2, 105, 13, 4); g.fill();
    g.fillStyle = '#535b5b'; g.fillRect(-42, 12, 87, 3);
    g.strokeStyle = '#9b9c91'; g.lineWidth = 2;
    for (const x of [-32, 32]) if (!car.detached[x < 0 ? 'wheelL' : 'wheelR']) {
      g.beginPath(); g.moveTo(x, 1); g.lineTo(x, 16); g.stroke();
    }
    // Wheels behind the body, with deep tread and machined alloy hubs.
    for (const [name, lx] of [['wheelL', -32], ['wheelR', 32]]) {
      g.save(); g.translate(lx, 13); g.rotate(car.wr);
      if (!car.detached[name]) {
        g.fillStyle = '#0c1113'; g.beginPath(); g.arc(0, 0, 16, 0, Math.PI * 2); g.fill();
        g.strokeStyle = '#333c3e'; g.lineWidth = 3.2; g.beginPath(); g.arc(0, 0, 14.3, 0, Math.PI * 2); g.stroke();
        g.strokeStyle = '#717a78'; g.lineWidth = 1.1; g.beginPath(); g.arc(0, 0, 12.6, 0, Math.PI * 2); g.stroke();
        for (let i = 0; i < 12; i++) {
          const a = i * Math.PI / 6;
          g.save(); g.rotate(a); g.fillStyle = i % 2 ? '#303a3c' : '#4a5556'; g.fillRect(-1.2, -16, 2.4, 4); g.restore();
        }
        g.fillStyle = '#8d9693'; g.beginPath(); g.arc(0, 0, 8.5, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#343e40'; g.beginPath(); g.arc(0, 0, 6.4, 0, Math.PI * 2); g.fill();
        g.strokeStyle = '#c0c5be'; g.lineWidth = 1.4;
        for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; g.beginPath(); g.moveTo(Math.cos(a) * 2, Math.sin(a) * 2); g.lineTo(Math.cos(a) * 5.8, Math.sin(a) * 5.8); g.stroke(); }
        g.fillStyle = '#c6c9bf'; g.beginPath(); g.arc(0, 0, 2.1, 0, Math.PI * 2); g.fill();
      } else {
        g.fillStyle = '#5b5044'; g.beginPath(); g.arc(0, 0, 7, 0, Math.PI * 2); g.fill();
        g.strokeStyle = '#d08b4f'; g.lineWidth = 2.5; g.beginPath(); g.arc(0, 0, 10, 0, Math.PI * 2); g.stroke();
        g.strokeStyle = '#e0a45d'; g.beginPath(); g.moveTo(-8, -8); g.lineTo(8, 8); g.moveTo(-8, 8); g.lineTo(8, -8); g.stroke();
      }
      g.restore();
    }
    // Wheel arches and rugged lower side panels.
    g.fillStyle = '#252d2e';
    for (const x of [-32, 32]) { g.beginPath(); g.arc(x, 10, 18, Math.PI, Math.PI * 2); g.lineTo(x + 18, 10); g.lineTo(x - 18, 10); g.closePath(); g.fill(); }
    g.fillStyle = '#333c3d'; g.fillRect(-47, -1, 99, 8);
    g.fillStyle = '#151d20'; g.fillRect(-48, 5, 105, 6);
    // Main raised off-road body shell.
    g.fillStyle = bodyGrad; g.beginPath();
    g.moveTo(-52, -12); g.lineTo(-49, -24); g.quadraticCurveTo(-45, -32, -28, -33);
    g.lineTo(21, -33); g.quadraticCurveTo(35, -32, 44, -22); g.lineTo(54, -11);
    g.lineTo(56, 6); g.quadraticCurveTo(40, 10, 23, 9); g.lineTo(-40, 9); g.quadraticCurveTo(-51, 8, -53, 0); g.closePath(); g.fill();
    g.strokeStyle = '#182124'; g.lineWidth = 2.5; g.stroke();
    // Hood armor plate and ribs.
    if (!car.detached.hood) {
      g.fillStyle = car.parts.hood < 45 ? '#5a5149' : paint;
      g.beginPath(); g.moveTo(19, -28); g.lineTo(39, -24); g.lineTo(53, -11); g.lineTo(21, -7); g.closePath(); g.fill();
      g.strokeStyle = '#253033'; g.lineWidth = 1.3; g.stroke();
      g.strokeStyle = '#d5d8cf66'; g.lineWidth = 1.1; g.beginPath(); g.moveTo(26, -23); g.lineTo(43, -16); g.moveTo(30, -25); g.lineTo(46, -18); g.stroke();
      g.fillStyle = '#515b5b'; g.fillRect(34, -12, 9, 2);
    }
    // Cabin and laminated windows with sharp reflections.
    g.fillStyle = '#1d282e'; g.beginPath(); g.moveTo(-25, -32); g.lineTo(-17, -48); g.quadraticCurveTo(-13, -52, 13, -51); g.lineTo(29, -31); g.closePath(); g.fill();
    g.fillStyle = glassGrad; g.beginPath(); g.moveTo(-19, -44); g.lineTo(-12, -48); g.lineTo(-4, -48); g.lineTo(-5, -33); g.lineTo(-25, -33); g.closePath(); g.fill();
    g.fillStyle = '#34515e'; g.beginPath(); g.moveTo(-1, -48); g.lineTo(12, -48); g.lineTo(24, -32); g.lineTo(-2, -32); g.closePath(); g.fill();
    g.fillStyle = '#dff3f0'; g.globalAlpha = .42; g.beginPath(); g.moveTo(-17, -45); g.lineTo(-11, -47); g.lineTo(-7, -47); g.lineTo(-19, -35); g.closePath(); g.fill(); g.globalAlpha = 1;
    g.strokeStyle = '#10191d'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(-4, -49); g.lineTo(-2, -29); g.moveTo(13, -49); g.lineTo(25, -30); g.stroke();
    // Camın arkasında kasklı sürücü silueti.
    g.fillStyle = '#11191d'; g.beginPath(); g.ellipse(8, -36, 7, 9, -.12, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#5b665f'; g.beginPath(); g.arc(8, -43, 5.2, Math.PI, Math.PI * 2); g.fill();
    g.fillStyle = '#161f22'; g.fillRect(3, -43, 10, 3.4);
    g.fillStyle = '#c0d3d0'; g.globalAlpha = .7; g.fillRect(8, -42, 2, 1); g.globalAlpha = 1;
    g.fillStyle = '#1b292c'; g.beginPath(); g.ellipse(8, -28, 10, 5, -.12, Math.PI, Math.PI * 2); g.fill();
    g.fillStyle = '#222e32'; g.fillRect(-24, -30, 51, 3);
    // Roof and tactical rack, antenna and beacon.
    if (!car.detached.roof) {
      g.fillStyle = '#171f22'; g.fillRect(-12, -53, 39, 4);
      g.fillStyle = '#53605d'; g.fillRect(-7, -56, 28, 4);
      g.fillStyle = '#1a2427'; g.fillRect(-6, -60, 13, 5);
      g.fillStyle = '#4b5550'; g.fillRect(-3, -62, 7, 3);
      g.strokeStyle = '#303b3b'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-18, -51); g.lineTo(-20, -68); g.stroke();
      g.fillStyle = '#cb6a45'; g.beginPath(); g.arc(-20, -69, 1.5, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#d8b56d'; g.fillRect(20, -57, 8, 3);
      g.fillStyle = '#a8d3dc'; g.fillRect(21, -56.5, 3, 2);
      // Low-profile roof hatch and compact mounted gun.
      g.fillStyle = '#202a2c'; g.beginPath(); g.roundRect(0, -64, 17, 5, 2); g.fill();
      g.fillStyle = '#59635e'; g.fillRect(5, -67, 5, 4); g.fillStyle = '#171f22'; g.fillRect(8, -70, 3, 5);
      g.fillStyle = '#151d20'; g.fillRect(9, -70, 24, 2.2); g.fillRect(29, -71, 5, 1.4);
      g.strokeStyle = '#77827b'; g.lineWidth = .8; g.beginPath(); g.moveTo(13, -71); g.lineTo(25, -71); g.stroke();
      g.fillStyle = '#c0a46c'; g.fillRect(31, -70.5, 2, 1.3);
    }
    // Side doors with seams, handles, mirrors and layered armor inserts.
    if (!car.detached.doorL) {
      g.fillStyle = car.parts.doorL < 45 ? '#5a5149' : paint;
      g.beginPath(); g.roundRect(-23, -29, 19, 31, 2); g.fill();
      g.strokeStyle = '#263033'; g.lineWidth = 1.2; g.stroke();
      g.strokeStyle = '#d5d5c866'; g.beginPath(); g.moveTo(-21, -26); g.lineTo(-21, -5); g.stroke();
      g.fillStyle = '#151d20'; g.fillRect(-10, -19, 4, 1.7); g.fillRect(-26, -34, 5, 4);
      g.fillStyle = '#4e5c59'; g.fillRect(-20, -3, 14, 4);
      if (car.parts.doorL < 70) { g.strokeStyle = '#17191b'; g.beginPath(); g.moveTo(-20,-19); g.lineTo(-13,-11); g.lineTo(-18,-5); g.stroke(); }
    }
    if (!car.detached.doorR) {
      g.fillStyle = car.parts.doorR < 45 ? '#5a5149' : paint;
      g.beginPath(); g.roundRect(1, -29, 20, 31, 2); g.fill();
      g.strokeStyle = '#263033'; g.lineWidth = 1.2; g.stroke();
      g.strokeStyle = '#d5d5c866'; g.beginPath(); g.moveTo(18, -25); g.lineTo(18, -5); g.stroke();
      g.fillStyle = '#151d20'; g.fillRect(14, -19, 4, 1.7);
      g.fillStyle = '#4e5c59'; g.fillRect(3, -3, 14, 4);
      if (car.parts.doorR < 70) { g.strokeStyle = '#17191b'; g.beginPath(); g.moveTo(5,-20); g.lineTo(11,-12); g.lineTo(7,-5); g.stroke(); }
    }
    // Mirrors, running boards, grille, headlamps and armored bumpers.
    g.fillStyle = '#171f22'; g.fillRect(27, -32, 7, 3); g.fillRect(-29, -32, 7, 3);
    g.fillStyle = '#9dbac1'; g.fillRect(29, -32, 3, 1.3);
    g.fillStyle = '#161d20'; g.fillRect(48, -10, 8, 16);
    g.fillStyle = '#283336'; g.fillRect(49, -8, 5, 11);
    for (let i = 0; i < 4; i++) { g.fillStyle = '#65716f'; g.fillRect(49, -7 + i * 3, 5, 1); }
    g.fillStyle = '#dce7d9'; g.shadowColor = '#e6f7e3aa'; g.shadowBlur = 8; g.beginPath(); g.roundRect(43, -20, 9, 6, 2); g.fill();
    g.shadowBlur = 0; g.fillStyle = '#b7d7da'; g.fillRect(46, -19, 5, 3);
    g.fillStyle = '#b34c3d'; g.fillRect(-52, -16, 4, 7); g.fillStyle = '#ef9a68'; g.fillRect(-51, -15, 2, 4);
    if (!car.detached.bumper) {
      g.fillStyle = '#9da8a5'; g.beginPath(); g.roundRect(49, 5, 12, 6, 2); g.fill();
      g.fillStyle = '#303a3c'; g.fillRect(54, 7, 8, 5);
      g.fillStyle = '#c58d51'; g.fillRect(50, 10, 4, 1.3);
    }
    // Side armor bolts, fuel cap and identification stripe.
    g.fillStyle = '#1b2527'; g.beginPath(); g.arc(-35, -18, 2.2, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#c9c6ad'; g.lineWidth = .8; g.beginPath(); g.arc(-35, -18, 1, 0, Math.PI * 2); g.stroke();
    g.fillStyle = '#c6a66a'; g.fillRect(-5, -8, 10, 2);
    g.fillStyle = '#2b3434'; g.fillRect(-3, -8, 2, 2); g.fillRect(1, -8, 2, 2);
    g.fillStyle = '#c4b17e'; g.fillRect(34, -5, 4, 1.5);
    // Nitro exhaust flame, only at the rear.
    if (car.boosting) {
      const pulse = 12 + Math.sin(performance.now() / 35) * 3;
      const flame = g.createLinearGradient(-48, 0, -48 - pulse, 0);
      flame.addColorStop(0, '#e4f8ff'); flame.addColorStop(.3, '#75d8f1'); flame.addColorStop(1, '#e47b39');
      g.fillStyle = flame; g.shadowColor = '#62cbed'; g.shadowBlur = 13;
      g.beginPath(); g.moveTo(-48, -2); g.quadraticCurveTo(-48 - pulse * .6, -8, -48 - pulse, 0); g.quadraticCurveTo(-48 - pulse * .6, 5, -48, 3); g.closePath(); g.fill(); g.shadowBlur = 0;
    }
    // Door threat, scratches, panel damage and exhaust smoke.
    if (car.doorThreat > .1) {
      g.strokeStyle = '#ffb34f'; g.lineWidth = 2.2; g.beginPath(); g.arc(-6, -13, 22 + 5 * Math.sin(performance.now() / 100), -.7, .9); g.stroke();
    }
    if (car.health < 72) {
      g.strokeStyle = '#202728'; g.lineWidth = 1.8; g.beginPath(); g.moveTo(-14,-40); g.lineTo(-8,-32); g.lineTo(-15,-24); g.moveTo(20,-26); g.lineTo(13,-16); g.lineTo(21,-8); g.stroke();
      g.strokeStyle = '#b3a28a88'; g.lineWidth = .8; g.beginPath(); g.moveTo(7,-17); g.lineTo(13,-13); g.moveTo(-29,-8); g.lineTo(-22,-5); g.stroke();
    }
    if (car.health < 34) {
      g.fillStyle = '#87909355';
      for (let i = 0; i < 4; i++) { const f = (performance.now() / 180 + i * 7) % 15; g.beginPath(); g.arc(-39 - f, -34 - f * .55, 3 + f * .23, 0, Math.PI * 2); g.fill(); }
    }
    g.restore();
  }

  function drawDebris(d) {
    const m = partMeta[d.kind]; if (!m) return;
    g.save(); g.translate(d.x, d.y); g.rotate(d.a);
    g.fillStyle = d.kind.startsWith('wheel') ? '#17191b' : d.kind === 'roof' ? '#333b40' : '#73797a';
    if (d.kind.startsWith('wheel')) { g.beginPath(); g.arc(0, 0, 12, 0, 7); g.fill(); g.strokeStyle = '#999'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 6, 0, 7); g.stroke(); }
    else { g.fillRect(-m.w / 2, -m.h / 2, m.w, m.h); g.strokeStyle = '#333'; g.strokeRect(-m.w / 2, -m.h / 2, m.w, m.h); }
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
    const t = performance.now() * .001;
    if (zone.name === 'SANAYİ HATTI') {
      // Tall factory stacks, cross-pipes and slow drifting exhaust.
      for (let i = 0; i < 4; i++) {
        const x = ((i * 270 - cam.x * .18) % (VW + 260) + VW + 260) % (VW + 260);
        const top = VH * (.31 + (i % 2) * .035), h = VH * (.29 + (i % 3) * .035);
        const shaft = g.createLinearGradient(x, 0, x + 18, 0); shaft.addColorStop(0, '#252b30'); shaft.addColorStop(.48, '#73716a'); shaft.addColorStop(1, '#30363a');
        g.fillStyle = shaft; g.fillRect(x, top, 16, h); g.fillStyle = '#98918a'; g.fillRect(x - 3, top, 22, 5);
        g.strokeStyle = '#262f32'; g.lineWidth = 2; g.beginPath(); g.moveTo(x + 8, top + h * .48); g.lineTo(x + 55, top + h * .48); g.lineTo(x + 55, top + h * .66); g.stroke();
        for (let k = 0; k < 3; k++) {
          const drift = (t * 8 + k * 19 + i * 13) % 30;
          g.fillStyle = `rgba(178,183,181,${.09 - k * .018})`; g.beginPath(); g.arc(x + 8 - drift * .45, top - 8 - drift, 5 + drift * .18, 0, Math.PI * 2); g.fill();
        }
      }
    } else if (zone.name === 'KÖPRÜ YIKINTILARI') {
      g.strokeStyle = '#1f2b34'; g.lineWidth = 3;
      for (let i = 0; i < 5; i++) {
        const x = ((i * 220 - cam.x * .22) % (VW + 240) + VW + 240) % (VW + 240);
        g.beginPath(); g.moveTo(x, VH * .36); g.lineTo(x + 38, VH * .22); g.lineTo(x + 93, VH * .36); g.stroke();
        g.strokeStyle = '#81919a77'; g.lineWidth = 1; g.beginPath(); g.moveTo(x + 38, VH * .22); g.lineTo(x + 38, VH * .49); g.stroke();
        g.strokeStyle = '#1f2b34'; g.lineWidth = 3;
        g.fillStyle = '#d0a45f'; g.beginPath(); g.arc(x + 38, VH * .22, 3, 0, Math.PI * 2); g.fill();
      }
      g.strokeStyle = '#6b7a8277'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, VH * .39); g.lineTo(VW * .27, VH * .39); g.moveTo(VW * .73, VH * .39); g.lineTo(VW, VH * .39); g.stroke();
    } else if (zone.name === 'GECE TÜNELLERİ') {
      for (let x = -60; x < VW + 120; x += 155) {
        g.strokeStyle = '#101722'; g.lineWidth = 10; g.beginPath(); g.moveTo(x, VH * .54); g.lineTo(x, VH * .31); g.quadraticCurveTo(x + 75, VH * .05, x + 150, VH * .31); g.lineTo(x + 150, VH * .54); g.stroke();
        g.strokeStyle = '#7d8b9b77'; g.lineWidth = 2; g.beginPath(); g.moveTo(x + 9, VH * .5); g.quadraticCurveTo(x + 75, VH * .1, x + 141, VH * .5); g.stroke();
        const lamp = g.createRadialGradient(x + 75, VH * .3, 1, x + 75, VH * .3, 36); lamp.addColorStop(0, '#d8e8ed55'); lamp.addColorStop(1, '#d8e8ed00');
        g.fillStyle = lamp; g.fillRect(x + 39, VH * .17, 72, 72); g.fillStyle = '#c5d9dc'; g.fillRect(x + 69, VH * .28, 12, 2);
      }
    } else if (zone.name === 'LİMAN BÖLGESİ') {
      for (let i = 0; i < 5; i++) {
        const x = ((i * 190 - cam.x * .19) % (VW + 240) + VW + 240) % (VW + 240);
        const y = VH * (.48 + (i % 2) * .065), w = 84 + (i % 3) * 18, h = 34;
        g.fillStyle = i % 2 ? '#344c50' : '#665044'; g.fillRect(x, y, w, h);
        g.strokeStyle = '#a9a18a55'; g.lineWidth = 1;
        for (let k = 0; k <= 7; k++) { g.beginPath(); g.moveTo(x + k * w / 7, y + 2); g.lineTo(x + k * w / 7, y + h - 2); g.stroke(); }
        g.fillStyle = '#d4bd8c66'; g.fillRect(x + 7, y + 7, 16, 2);
        g.strokeStyle = '#2b3c41'; g.lineWidth = 3; g.beginPath(); g.moveTo(x + w - 7, y); g.lineTo(x + w - 7, y - 25); g.stroke();
      }
      g.strokeStyle = '#283b42'; g.lineWidth = 5;
      for (let i = 0; i < 3; i++) { const x = ((i * 330 - cam.x * .15) % (VW + 350) + VW + 350) % (VW + 350); g.beginPath(); g.moveTo(x, VH * .61); g.lineTo(x, VH * .14); g.lineTo(x + 118, VH * .14); g.lineTo(x + 166, VH * .33); g.moveTo(x + 118, VH * .14); g.lineTo(x + 118, VH * .61); g.stroke(); g.strokeStyle = '#87918b'; g.lineWidth = 1; g.beginPath(); g.moveTo(x + 118, VH * .14); g.lineTo(x + 165, VH * .57); g.stroke(); g.strokeStyle = '#283b42'; g.lineWidth = 5; }
    } else if (zone.name === 'KURAK OTOYOL') {
      // Desert ridges, utility lines and scrub silhouettes.
      g.fillStyle = '#59443d88'; g.beginPath(); g.moveTo(0, VH * .68); g.lineTo(VW * .16, VH * .46); g.lineTo(VW * .29, VH * .66); g.lineTo(VW * .47, VH * .43); g.lineTo(VW * .68, VH * .68); g.lineTo(VW, VH * .48); g.lineTo(VW, VH); g.lineTo(0, VH); g.closePath(); g.fill();
      g.strokeStyle = '#312e2b'; g.lineWidth = 2;
      for (let i = 0; i < 5; i++) { const x = ((i * 220 - cam.x * .11) % (VW + 240) + VW + 240) % (VW + 240); const y = VH * (.5 + (i % 2) * .07); g.beginPath(); g.moveTo(x, y + 44); g.lineTo(x, y); g.moveTo(x - 9, y + 11); g.lineTo(x + 9, y + 11); g.stroke(); g.fillStyle = '#bd8a5e'; g.beginPath(); g.arc(x, y, 2, 0, Math.PI * 2); g.fill(); }
      for (let i = 0; i < 5; i++) { const x = ((i * 175 - cam.x * .2) % (VW + 200) + VW + 200) % (VW + 200); const y = VH * (.68 + (i % 2) * .03); g.strokeStyle = '#594b3d'; g.lineWidth = 4; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - 17); g.moveTo(x, y - 9); g.lineTo(x - 7, y - 14); g.moveTo(x, y - 12); g.lineTo(x + 7, y - 18); g.stroke(); }
    } else {
      // Elevated metro deck, electric wires and platform signal lamps.
      g.fillStyle = '#252c3b'; g.fillRect(0, VH * .48, VW, VH * .1);
      g.strokeStyle = '#9a8e9a77'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, VH * .47); g.lineTo(VW, VH * .47); g.moveTo(0, VH * .59); g.lineTo(VW, VH * .59); g.stroke();
      for (let x = -30; x < VW + 100; x += 105) {
        g.fillStyle = '#353c4c'; g.fillRect(x, VH * .27, 7, VH * .32);
        g.strokeStyle = '#b2a4a177'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x + 3, VH * .28); g.lineTo(x + 52, VH * .18); g.lineTo(x + 98, VH * .28); g.stroke();
        g.fillStyle = '#d2a77b'; g.shadowColor = '#e7b97d'; g.shadowBlur = 8; g.beginPath(); g.arc(x + 52, VH * .18, 2, 0, Math.PI * 2); g.fill(); g.shadowBlur = 0;
      }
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
    const glow = zone.name === 'GECE TÜNELLERİ' ? '#9ab9dd' : zone.name === 'LİMAN BÖLGESİ' ? '#e9bf8b' : '#ffd28a';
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
    // Bölgeye göre uzak siluetler ve büyük yapılar
    if (zone.name === 'SANAYİ HATTI') {
      g.fillStyle = '#4a4648';
      for (let i = 0; i < 4; i++) { const x = ((i * 270 - cam.x * .18) % (VW + 200) + VW + 200) % (VW + 200); g.fillRect(x, VH * .38, 13, VH * .35); g.fillRect(x-7,VH*.38,27,5); }
    } else if (zone.name === 'KÖPRÜ YIKINTILARI') {
      g.strokeStyle='#242f38';g.lineWidth=5;g.beginPath();g.moveTo(0,VH*.37);g.lineTo(VW,VH*.37);g.stroke();
      for(let i=0;i<6;i++){const x=((i*160-cam.x*.22)%(VW+180)+VW+180)%(VW+180);g.fillStyle='#34414a';g.fillRect(x,VH*.34,12,VH*.44);g.strokeStyle='#53636b';g.lineWidth=2;g.beginPath();g.moveTo(x+6,VH*.35);g.lineTo(x+66,VH*.18);g.lineTo(x+130,VH*.35);g.stroke();}
    } else if (zone.name === 'GECE TÜNELLERİ') {
      g.fillStyle='#11172188';g.fillRect(0,VH*.25,VW,VH*.3);g.strokeStyle='#65717d';g.lineWidth=5;g.beginPath();g.moveTo(0,VH*.52);g.lineTo(0,VH*.27);g.lineTo(VW,VH*.27);g.lineTo(VW,VH*.52);g.stroke();
      for(let x=30;x<VW;x+=110){g.fillStyle='#d3c18b88';g.fillRect(x,VH*.29,18,3);}
    } else if (zone.name === 'LİMAN BÖLGESİ') {
      for(let i=0;i<4;i++){const x=((i*240-cam.x*.2)%(VW+260)+VW+260)%(VW+260);g.strokeStyle='#293d43';g.lineWidth=5;g.beginPath();g.moveTo(x,VH*.62);g.lineTo(x,VH*.2);g.lineTo(x+90,VH*.2);g.lineTo(x+122,VH*.34);g.moveTo(x+90,VH*.2);g.lineTo(x+90,VH*.62);g.stroke();g.fillStyle='#9c7557';g.fillRect(x+18,VH*.57,54,18);}
    } else if (zone.name === 'KURAK OTOYOL') {
      g.fillStyle='#7e5444';g.beginPath();g.moveTo(0,VH*.73);g.quadraticCurveTo(VW*.25,VH*.36,VW*.48,VH*.73);g.quadraticCurveTo(VW*.74,VH*.45,VW,VH*.7);g.lineTo(VW,VH);g.lineTo(0,VH);g.fill();
    } else {
      g.fillStyle='#303448';g.fillRect(0,VH*.49,VW,VH*.12);g.strokeStyle='#9b8080';g.lineWidth=3;g.beginPath();g.moveTo(0,VH*.47);g.lineTo(VW,VH*.47);g.stroke();
      for(let x=20;x<VW;x+=100){g.fillStyle='#44475a';g.fillRect(x,VH*.31,9,VH*.39);g.fillStyle='#d5a884';g.fillRect(x+20,VH*.38,32,3);}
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
      const y = T(p.x), col = p.kind==='repair'?'#7bd89b':p.kind==='nitro'?'#69cde5':p.kind==='ammo'?'#e6c47d':'#a4c77a';
      g.fillStyle = '#11191d'; g.fillRect(p.x - 11, y - 29, 22, 23); g.fillStyle = col; g.fillRect(p.x - 8, y - 26, 16, 17); g.fillStyle = '#27352b'; g.fillRect(p.x - 4, y - 22, 8, 9); g.fillStyle = '#f5e2bd'; g.fillRect(p.x - 3, y - 32, 6, 4);
    }
    soldiers.forEach(e => e.alive && drawSoldier(e)); agents.forEach(e => e.alive && drawAgent(e)); agents.forEach(e => e.alive && drawAgentAlert(e));
    for (const b of shots) { g.save(); g.strokeStyle = '#ffe7a8'; g.shadowColor = '#ffc76c'; g.shadowBlur = 9; g.lineWidth = 2.8; g.beginPath(); g.moveTo(b.x - 15, b.y); g.lineTo(b.x + 4, b.y); g.stroke(); g.restore(); }
    for (const b of enemyShots) { g.save(); const ag = b.kind === 'agent'; g.lineCap = 'round'; g.strokeStyle = ag ? '#ff9a62' : '#ffd88a'; g.shadowColor = ag ? '#ff6a3c' : '#f8d48a'; g.shadowBlur = 8; g.lineWidth = 2.3; g.beginPath(); g.moveTo(b.x - b.vx * .03, b.y - b.vy * .03); g.lineTo(b.x, b.y); g.stroke(); g.fillStyle = '#fff3d6'; g.beginPath(); g.arc(b.x, b.y, 1.7, 0, Math.PI * 2); g.fill(); g.restore(); }
    for (const p of pulses) {
      g.save(); g.translate(p.x, p.y); g.rotate(p.spin); g.shadowColor = '#51d7f5'; g.shadowBlur = 13; g.fillStyle = '#2d95b4'; g.beginPath(); g.arc(0, 0, 7, 0, Math.PI * 2); g.fill(); g.strokeStyle = '#c1f6ff'; g.lineWidth = 2; g.strokeRect(-5, -5, 10, 10); g.beginPath(); g.moveTo(-10,0); g.lineTo(10,0); g.moveTo(0,-10); g.lineTo(0,10); g.stroke(); g.restore();
    }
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
    if (soldiers.length || agents.length || shots.length || enemyShots.length || pulses.length || debris.length || fx.length || popups.length || pickups.length) { soldiers = []; agents = []; shots = []; enemyShots = []; pulses = []; debris = []; fx = []; popups = []; pickups = []; }
    attractX += 170 * dt; const x = attractX, sl = (T(x + 28) - T(x - 28)) / 56;
    car.x = x; car.y = T(x) - 29; car.a = Math.atan(sl) * .92; car.vx = 170; car.vy = 0; car.wr += 170 / 14 * dt; car.rpm = 1500;
    cam.x = car.x - .29 * VW / S; cam.y = car.y - .55 * VH / S; cam.shake = 0;
  }
  function loop(t) {
    const raw = t - last, dt = Math.min(.033, raw / 1000 || 0); last = t; clockT += dt;
    // Yavaş cihazlarda çözünürlük kademeli düşer; akıcılık görsel inceliğe tercih edilir.
    if (raw > 0 && raw < 120) {
      perfAvg = perfAvg * .94 + raw * .06;
      if (mode === 'run' && perfAvg > 27 && dprCap > 1.01) { if (++slowFrames > 75) { dprCap = Math.max(1, dprCap - .4); slowFrames = 0; perfAvg = 16.7; resize(); } } else slowFrames = 0;
    }
    if (mode === 'run' && !paused) update(dt);
    else if (mode === 'menu') attract(dt);
    draw(); requestAnimationFrame(loop);
  }
  if (window.AudioFX) AudioFX.setEnabled(sv.cfg.sound !== false);
  init(); show('menu'); requestAnimationFrame(loop);
})();
