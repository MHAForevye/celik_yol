// Çelik Yol v13 — boss verisi ve yapay zekâsı. Çizimi bossart.js yapar.
// Dört davranış modeli: brute (iri zombi), chase (kaçarken ateş eden otobüs), siege (top atan tank), air (helikopter).
// Oyun durumuyla yalnızca game.js'in verdiği bağlam nesnesi (C) üzerinden konuşur; bu dosya DOM'a dokunmaz.
(function (g) {
  'use strict';
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = a => a[Math.floor(Math.random() * a.length)];

  // hp: "hasar puanı". Mermi 1, çarpma ≈ 6-14, büyük patlama ≈ 9. bullet: taret mermisinin çarpanı, ram: çarpma çarpanı, boom: patlama çarpanı.
  const TYPES = {
    butcher: { name: 'KASAP', kind: 'brute', hp: 36, hw: 40, h: 118, scale: 1.55, speed: 64, gap: 150, reward: 160, bullet: 1, ram: 1, boom: 1, touch: 4,
      moves: ['swing', 'charge'], swing: { range: 150, wind: .55, dmg: 9, reach: 150 }, charge: { wind: .8, spd: 380, dur: 1.45, dmg: 13 }, cd: [1, 1.8] },
    titan: { name: 'DEV MEZARCI', kind: 'brute', hp: 105, hw: 56, h: 170, scale: 2.4, speed: 44, gap: 260, reward: 330, bullet: 1, ram: .8, boom: 1, touch: 6,
      moves: ['swing', 'slam', 'rock'], swing: { range: 260, wind: .95, dmg: 14, reach: 270 }, slam: { wind: .85, dmg: 11, spd: 400, h: 120, cd: 5.2 }, rock: { wind: .85, dmg: 12, cd: 4.6 }, cd: [1.2, 2.1] },
    king: { name: 'ZOMBİ KRAL', kind: 'brute', hp: 175, hw: 54, h: 166, scale: 2.3, speed: 52, gap: 250, reward: 640, bullet: .9, ram: .75, boom: 1, touch: 6, phases: 3,
      moves: ['swing', 'spit', 'summon', 'slam', 'breath'], minPhase: { slam: 2, breath: 3 }, swing: { range: 250, wind: .8, dmg: 13, reach: 260 }, slam: { wind: .8, dmg: 12, spd: 420, h: 110, cd: 5.5 }, summon: { wind: 1, cd: 8 }, breath: { wind: 1.1, dmg: 6, cd: 7 }, spit: { wind: .6, dmg: 7 }, cd: [1.1, 1.9] },
    yeti: { name: 'YETİ', kind: 'brute', hp: 135, hw: 56, h: 158, scale: 2.2, speed: 58, gap: 240, reward: 440, bullet: 1, ram: .85, boom: 1, touch: 6,
      moves: ['charge', 'slam', 'snow', 'swing'], swing: { range: 220, wind: .7, dmg: 12, reach: 235 }, charge: { wind: .8, spd: 400, dur: 1.6, dmg: 14 }, slam: { wind: .85, dmg: 10, spd: 360, h: 110, cd: 6, ice: 1 }, snow: { wind: .8, dmg: 8, cd: 4 }, cd: [1, 1.8] },
    iceking: { name: 'BUZ KRALI', kind: 'brute', hp: 205, hw: 54, h: 168, scale: 2.35, speed: 54, gap: 260, reward: 720, bullet: .85, ram: .7, boom: 1, touch: 7, phases: 3,
      moves: ['swing', 'shards', 'summon', 'slam', 'breath'], minPhase: { slam: 2, breath: 3 }, swing: { range: 250, wind: .8, dmg: 13, reach: 260 }, slam: { wind: .8, dmg: 11, spd: 420, h: 110, cd: 5.5, ice: 1 }, summon: { wind: 1, cd: 8 }, breath: { wind: 1.1, dmg: 6, cd: 7, ice: 1 }, shards: { wind: .7, dmg: 7 }, cd: [1, 1.7] },
    heli: { name: 'ZOMBİ HELİKOPTERİ', kind: 'air', hp: 112, hw: 64, h: 54, reward: 360, bullet: 1.1, ram: 1.15, boom: 1.2, touch: 8 },
    bus: { name: 'ZIRHLI OTOBÜS', kind: 'chase', hp: 104, hw: 112, h: 92, reward: 420, bullet: .45, ram: 1, boom: 1, touch: 5, maxSpeed: 330, gap: 560 },
    tank: { name: 'ZOMBİ TANKI', kind: 'siege', hp: 135, hw: 92, h: 82, reward: 540, bullet: .25, ram: .72, boom: 1.4, touch: 6 },
  };
  const WIND_DEFAULT = { swing: .7, charge: .8, slam: .85, rock: .85, snow: .8, spit: .6, summon: 1, breath: 1.1, shards: .7 };

  function create(type, x) {
    const d = TYPES[type];
    return { type, def: d, x, vx: 0, y: 0, vy: 0, air: 0, hp: d.hp, max: d.hp, dir: -1, state: 'enter', st: 0, cd: 1.6, t: 0, hurt: 0, ph: 0, wr: 0, move: null, tele: null,
      phase: 1, alive: 1, hitDone: 0, burst: 0, shot: 0, drop: 2.6, mark: null, recoil: 0, lean: 0, flame: 0, seed: Math.random() * 100,
      slamCD: 2.5, rockCD: 1.5, snowCD: 1.5, sumCD: 3, breathCD: 4, stunMul: 1, moving: false, swingU: 0, breathT: 0, mineCD: 3, mgCD: 2.4, dive: 0, diveCD: 9, kami: 0, aimA: Math.PI, rotor: 0 };
  }
  // Çarpışma kutusu (dünya koordinatı). T: arazi fonksiyonu.
  function rect(b, T) {
    const d = b.def;
    if (d.kind === 'air') return { x0: b.x - d.hw, x1: b.x + d.hw, y0: b.y - d.h * .5, y1: b.y + d.h * .5, cx: b.x, cy: b.y };
    const y1 = T(b.x) - b.air, y0 = y1 - d.h;
    return { x0: b.x - d.hw, x1: b.x + d.hw, y0, y1, cx: b.x, cy: (y0 + y1) / 2 };
  }
  const aimShot = (sx, sy, tx, ty, t, gy) => ({ vx: (tx - sx) / t, vy: (ty - sy) / t - .5 * gy * t });
  const leadCar = (car, t) => ({ x: car.x + car.vx * t * .85, y: car.y + car.vy * t * .4 });

  // ---------------- İri zombi (brute) ----------------
  function startMove(b, m, C) {
    const d = b.def, spec = d[m] || {}, f = b.phase >= 3 ? .8 : b.phase >= 2 ? .9 : 1;
    b.move = m; b.state = 'wind'; b.st = (spec.wind || WIND_DEFAULT[m] || .7) * f; b.windT = b.st; b.tele = m; b.hitDone = 0;
    if (m === 'slam') b.slamCD = (spec.cd || 5.5) * f; if (m === 'rock') b.rockCD = (spec.cd || 4.6) * f; if (m === 'snow') b.snowCD = (spec.cd || 4) * f;
    if (m === 'summon') b.sumCD = (spec.cd || 8) * f; if (m === 'breath') b.breathCD = (spec.cd || 7) * f;
    C.sfx(m === 'charge' ? 'warning' : 'roar');
  }
  function pickMove(b, C) {
    const d = b.def, dx = b.x - C.car.x, c = [], has = m => d.moves.indexOf(m) >= 0 && b.phase >= ((d.minPhase && d.minPhase[m]) || 1);
    if (has('swing') && dx < d.swing.range + 30) c.push('swing', 'swing');
    if (has('charge') && dx > 280) c.push('charge', 'charge');
    if (has('slam') && b.slamCD <= 0) c.push('slam', 'slam');
    if (has('rock') && dx > 360 && b.rockCD <= 0) c.push('rock', 'rock');
    if (has('snow') && dx > 320 && b.snowCD <= 0) c.push('snow', 'snow');
    if (has('spit') && dx > 220 && dx < 720) c.push('spit');
    if (has('summon') && b.sumCD <= 0 && C.zCount() < 6) c.push('summon', 'summon');
    if (has('breath') && b.breathCD <= 0 && dx < 560) c.push('breath', 'breath');
    if (has('shards') && dx > 220) c.push('shards');
    if (!c.length) { b.cd = .45; return; }
    startMove(b, pick(c), C);
  }
  function execMove(b, C) {
    const d = b.def, car = C.car, T = C.T, gy = T(b.x), m = b.move; b.tele = null;
    const dmgMul = b.phase >= 3 ? 1.2 : 1;
    if (m === 'swing') { b.state = 'act'; b.st = .34; b.hitDone = 0; }
    else if (m === 'charge') { b.state = 'act'; b.st = d.charge.dur; b.chargeHit = 0; C.sfx('roar'); }
    else if (m === 'slam') { b.state = 'act'; b.st = .66; b.landed = 0; }
    else if (m === 'breath') { b.state = 'act'; b.st = 1.9; b.breathT = 0; C.sfx('roar'); }
    else if (m === 'rock' || m === 'snow') {
      const t = clamp(Math.abs(car.x - b.x) / 520, .7, 1.25), P = leadCar(car, t), sx = b.x - 24, sy = gy - d.h * .95, v = aimShot(sx, sy, P.x, P.y, t, 700);
      C.proj({ x: sx, y: sy, vx: v.vx, vy: v.vy, g: 700, l: t + .6, dmg: d[m].dmg * dmgMul, big: m === 'rock' ? 'rock' : 'snow', freeze: m === 'snow' ? 1 : 0 });
      C.sfx('slam'); b.state = 'recover'; b.st = .75;
    } else if (m === 'spit') {
      for (const off of [-.12, .12]) { const t = clamp(Math.abs(car.x - b.x) / 380, .6, 1.1), P = leadCar(car, t), sx = b.x - 20, sy = gy - d.h * .8, v = aimShot(sx, sy, P.x + off * 260, P.y, t, 520); C.proj({ x: sx, y: sy, vx: v.vx, vy: v.vy, g: 520, l: 2.4, acid: 1, dmg: d.spit.dmg * dmgMul }); }
      C.puffs(b.x - 20, gy - d.h * .8, 3, 8, 50, '#9cf04a'); C.sfx('splat'); b.state = 'recover'; b.st = .7;
    } else if (m === 'shards') {
      for (const off of [-.28, 0, .28]) { const sx = b.x - 30, sy = gy - d.h * .8, a = Math.atan2(car.y - sy, car.x - sx) + off; C.proj({ x: sx, y: sy, vx: Math.cos(a) * 520, vy: Math.sin(a) * 520, g: 0, l: 1.8, ice: 1, freeze: 1, dmg: d.shards.dmg * dmgMul }); }
      C.spark(b.x - 30, gy - d.h * .8, 10, '#bff2ff', 220); C.sfx('crack'); b.state = 'recover'; b.st = .85;
    } else if (m === 'summon') {
      const n = 2 + b.phase, kinds = b.type === 'iceking' ? ['runner', 'shielded', 'jumper', 'bomber'] : ['walker', 'runner', 'jumper', 'bomber'];
      for (let i = 0; i < n; i++) C.spawnZ(i === n - 1 && b.phase >= 3 ? 'bomber' : pick(kinds.slice(0, 3)), b.x + 60 + i * 46);
      C.puffs(b.x + 90, gy - 10, 5, 14, 90, b.type === 'iceking' ? '#bff2ff' : '#9cf04a'); C.stars(b.x + 90, gy - 40, 6, 200); C.sfx('splat'); b.state = 'recover'; b.st = 1;
    }
    b.cd = rand(d.cd[0], d.cd[1]) * (b.phase >= 3 ? .72 : b.phase >= 2 ? .86 : 1);
  }
  function landSlam(b, C) {
    const d = b.def, gy = C.T(b.x), sp = d.slam;
    C.shake(11); C.sfx('slam'); C.puffs(b.x, gy - 4, 6, 18, 160, '#cbb98a'); C.stars(b.x - 30, gy - 20, 4, 220);
    C.wave(b.x - 36, -1, sp.spd, sp.dmg * (b.phase >= 3 ? 1.2 : 1), sp.ice ? 'ice' : 'quake', 1.7);
    if (b.phase >= 3 || (b.type === 'titan' && b.hp / b.max < .4)) C.wave(b.x - 36, -1, sp.spd * .62, sp.dmg, sp.ice ? 'ice' : 'quake', 2.2);
    if (sp.ice) C.slick(b.x - 150, 240, true);
  }
  function swingHit(b, C) {
    const d = b.def, car = C.car, T = C.T, gy = T(b.x), reach = d.swing.reach, x0 = b.x - reach, x1 = b.x - 8;
    let hit = false;
    for (const blk of car.model.blocks) { const w = C.blockWorld(blk); if (w.x > x0 && w.x < x1 && w.y > gy - d.h * 1.05 && w.y < gy + 16) { hit = true; break; } }
    C.shake(8); C.sfx('slam'); C.puffs(b.x - reach * .78, gy - 6, 4, 14, 140, '#cbb98a'); C.stars(b.x - reach * .78, gy - 24, 3, 200);
    if (hit && C.hitCar(d.swing.dmg * (b.phase >= 3 ? 1.2 : 1), b.x - reach * .5, 'boss')) C.knock(-190, 48, -1.2);
  }
  function updateBrute(b, dt, C) {
    const d = b.def, car = C.car, T = C.T, dx = b.x - car.x, A = C.arena, spd = d.speed * (b.phase >= 3 ? 1.3 : b.phase >= 2 ? 1.12 : 1);
    b.moving = false; b.cd -= dt; b.slamCD -= dt; b.rockCD -= dt; b.snowCD -= dt; b.sumCD -= dt; b.breathCD -= dt;
    const hpf = b.hp / b.max;
    if (d.phases && b.state !== 'die') {
      const ph = hpf > .66 ? 1 : hpf > .33 ? 2 : 3;
      if (ph > b.phase) { b.phase = ph; b.state = 'roar'; b.st = 1.25; b.tele = null; b.cd = .5; C.sfx('roar'); C.shake(9); C.warn(ph === 2 ? 'ÖFKELENDİ!' : 'SON AŞAMA!'); C.puffs(b.x, C.T(b.x) - 60, 6, 18, 180, b.type === 'iceking' ? '#bff2ff' : '#9cf04a'); if (ph >= 2) C.reward(ph); }
    }
    switch (b.state) {
      case 'enter':
        b.x -= spd * 1.6 * dt; b.moving = true;
        if (dx < 640) { b.state = 'fight'; b.cd = 1.2; b.shown = 1; }
        break;
      case 'roar': b.st -= dt; if (b.st <= 0) b.state = 'fight'; break;
      case 'fight': {
        const want = d.gap;
        if (dx > want) { b.x -= spd * dt; b.moving = true; }
        else if (dx < want - 90) { b.x = Math.min(b.x + spd * .6 * dt, A.gx - d.hw - 20); b.moving = true; }
        if (b.cd <= 0) pickMove(b, C);
        break;
      }
      case 'wind':
        b.st -= dt; b.lean = Math.min(1, b.lean + dt * 5);
        if (b.move === 'charge') b.ph += dt * 6;
        if (b.st <= 0) execMove(b, C);
        break;
      case 'act':
        b.st -= dt;
        if (b.move === 'swing') {
          b.swingU = 1 - b.st / .34;
          if (!b.hitDone && b.swingU > .5) { b.hitDone = 1; swingHit(b, C); }
          if (b.st <= 0) { b.state = 'recover'; b.st = .95; }
        } else if (b.move === 'charge') {
          b.x -= d.charge.spd * dt; b.moving = true; b.lean = 1;
          if (b.ov && !b.chargeHit) {
            b.chargeHit = 1;
            if (C.hitCar(d.charge.dmg, b.x - 20, 'boss')) C.knock(-260, 56, -1.8);
            C.shake(12); C.sfx('slam'); C.stars(b.x - d.hw, C.T(b.x) - 60, 6, 240);
            b.state = 'stun'; b.st = 1.5; b.stunMul = 1.6; b.tele = null;
          } else if (b.st <= 0 || b.x < car.x - 140 || b.x < A.x0 + 60) { b.state = 'recover'; b.st = 1.15; b.stunMul = 1.35; }
        } else if (b.move === 'slam') {
          const u = 1 - b.st / .66; b.air = d.slam.h * 4 * u * (1 - u);
          if (b.st <= 0) { b.air = 0; landSlam(b, C); b.state = 'recover'; b.st = .85; b.stunMul = 1.25; }
        } else if (b.move === 'breath') {
          b.breathT += dt; b.flame = Math.min(1, b.flame + dt * 4);
          while (b.breathT > .1) {
            b.breathT -= .1; const k = 1 - Math.abs(1 - (1 - b.st / 1.9) * 2), len = 150 + 400 * k;
            C.gas(b.x - 80 - rand(0, len), 1.05, 70, d.breath.ice ? 'ice' : 'fire');
          }
          if (b.st <= 0) { b.state = 'recover'; b.st = 1; b.stunMul = 1.3; }
        }
        break;
      case 'recover':
        b.st -= dt; b.lean = Math.max(0, b.lean - dt * 4); b.flame = Math.max(0, b.flame - dt * 3);
        if (b.st <= 0) { b.state = 'fight'; b.stunMul = 1; b.move = null; }
        break;
      case 'stun': b.st -= dt; b.lean = Math.max(0, b.lean - dt * 3); if (b.st <= 0) { b.state = 'fight'; b.stunMul = 1; b.move = null; b.cd = .7; } break;
    }
    b.x = clamp(b.x, A.x0 + 120, A.gx - d.hw - 10);
    b.ph += dt * (b.state === 'act' && b.move === 'charge' ? 15 : 5.2) * (b.moving ? 1 : .35);
    if (b.state !== 'act' || b.move !== 'slam') b.air = Math.max(0, b.air - 400 * dt);
  }

  // ---------------- Zırhlı otobüs (chase) ----------------
  function updateChase(b, dt, C) {
    const d = b.def, car = C.car, A = C.arena, gap = b.x - car.x, gy = C.T(b.x);
    if (b.state === 'enter') { b.state = 'chase'; b.shown = 1; }
    const cornered = b.x >= A.gx - d.hw - 70;
    // hız: oyuncuyla mesafeyi korur; oyuncu hızlıysa yakalanır
    const target = clamp(car.vx + (d.gap - gap) * .9, 70, d.maxSpeed);
    b.vx += (cornered ? -b.vx : target - b.vx) * Math.min(1, dt * 1.7);
    b.x = Math.min(b.x + b.vx * dt, A.gx - d.hw - 30);
    b.wr += b.vx / 20 * dt; b.ph += dt * 6; b.moving = true;
    // arka makineli tüfek
    const dxm = gap + d.hw * .7;
    if (dxm > -80 && dxm < 820 && b.state !== 'die') {
      if (b.burst > 0) { b.shot -= dt; if (b.shot <= 0) { const mx = b.x - d.hw * .5, my = gy - d.h - 18, a = Math.atan2(car.y - my, car.x - mx) + rand(-.05, .05); C.proj({ x: mx - 22, y: my, vx: Math.cos(a) * 760 + b.vx * .2, vy: Math.sin(a) * 760, l: 1.4 }); b.aimA = a; C.spark(mx - 22, my, 2, '#ffd27a', 120); C.sfx('gun'); b.burst--; b.shot = .085; b.recoil = .05; if (b.burst <= 0) b.mgCD = rand(1.6, 2.6) * (b.hp / b.max < .5 ? .75 : 1); } }
      else { b.mgCD -= dt; b.aimA = Math.atan2(car.y - (gy - d.h - 18), car.x - (b.x - d.hw * .5)); if (b.mgCD <= 0) { b.burst = b.hp / b.max < .5 ? 9 : 7; b.shot = .3; C.sfx('warning'); } }
    }
    b.recoil = Math.max(0, b.recoil - dt);
    // varil / mayın bırak
    b.drop -= dt;
    if (b.drop <= 0 && gap > -60 && gap < 900) {
      b.drop = rand(2.7, 3.8) * (b.hp / b.max < .5 ? .72 : 1); const r = Math.random();
      if (r < .22) C.mine(b.x - d.hw - 30); else C.dropBarrel(b.x - d.hw - 24, r < .45 ? 'fire' : r < .6 ? 'toxic' : 'red');
      C.puffs(b.x - d.hw, gy - 20, 2, 8, 50, '#c9c2b0');
    }
    b.flame = Math.max(0, b.flame - dt);
  }

  // ---------------- Tank (siege) ----------------
  function updateSiege(b, dt, C) {
    const d = b.def, car = C.car, A = C.arena, dx = b.x - car.x, gy = C.T(b.x);
    b.recoil = Math.max(0, b.recoil - dt * 3); b.wr += (b.moving ? 1 : 0) * dt * 4;
    if (b.state === 'enter') { b.x = Math.min(A.gx - d.hw - 40, car.x + 780); b.state = 'fight'; b.shown = 1; b.cd = 1.8; }
    // yavaşça yaklaşır, ama kapıdan uzaklaşmaz
    b.moving = false;
    if (dx > 520) { b.x = Math.max(b.x - 26 * dt, car.x + 520); b.moving = true; }
    b.x = clamp(b.x, A.x0 + 200, A.gx - d.hw - 40);
    b.aimA = Math.atan2(car.y - (gy - d.h - 14), car.x - b.x);
    b.cd -= dt; b.mgCD -= dt; b.mineCD -= dt;
    const hpf = b.hp / b.max, rage = hpf < .5 ? .72 : 1;
    if (b.cd <= 0 && dx < 860 && dx > -40) {
      // top: gideceği yeri yerde kırmızı halka olarak işaretler
      const t = clamp(Math.abs(dx) / 560, .75, 1.35), P = leadCar(car, t), sx = b.x - d.hw * .85, sy = gy - d.h - 18, v = aimShot(sx, sy, P.x, T0(C, P.x) - 4, t, 560);
      C.proj({ x: sx, y: sy, vx: v.vx, vy: v.vy, g: 560, l: t + .5, boom: 112, dmg: 0, shell: 1 });
      b.mark = { x: P.x, t: t + .15, max: t + .15 }; b.recoil = 1; C.spark(sx - 14, sy, 8, '#ffd27a', 260); C.puffs(sx - 20, sy, 3, 12, 60, '#8d8574'); C.shake(4); C.sfx('cannon');
      b.cd = rand(3.2, 4.4) * rage;
    }
    if (b.mark) { b.mark.t -= dt; if (b.mark.t <= 0) b.mark = null; }
    // makineli tüfek patlaması
    if (b.burst > 0) { b.shot -= dt; if (b.shot <= 0) { const mx = b.x - d.hw * .55, my = gy - d.h * .55, a = Math.atan2(car.y - my, car.x - mx) + rand(-.06, .06); C.proj({ x: mx - 26, y: my, vx: Math.cos(a) * 760, vy: Math.sin(a) * 760, l: 1.4 }); C.spark(mx - 26, my, 2, '#ffd27a', 120); C.sfx('gun'); b.burst--; b.shot = .09; } }
    else if (b.mgCD <= 0 && dx < 700) { b.burst = 6; b.shot = .3; b.mgCD = rand(4, 6) * rage; C.sfx('warning'); }
    // önüne mayın döşer; oyuncu mayını vurursa tank hasar alır
    if (b.mineCD <= 0 && dx < 900) { b.mineCD = rand(4.2, 5.8) * rage; C.mine(b.x - d.hw - 110 - rand(0, 140)); }
  }
  const T0 = (C, x) => C.T(x);

  // ---------------- Helikopter (air) ----------------
  function updateAir(b, dt, C) {
    const d = b.def, car = C.car, A = C.arena, T = C.T, hpf = b.hp / b.max;
    b.rotor += dt * 28; b.hurt = Math.max(0, b.hurt - dt); b.recoil = Math.max(0, b.recoil - dt);
    if (b.state === 'enter') { b.x = car.x + 820; b.y = T(b.x) - 250; b.state = 'strafe'; b.shown = 1; b.cd = 2.2; b.drop = 3; }
    const gx = A.gx - 120;
    if (b.state === 'strafe' || b.state === 'dive') {
      let tx, ty;
      if (b.state === 'dive') { tx = car.x + 40; ty = T(car.x) - 132; b.dive -= dt; if (b.dive <= 0 || b.x < car.x - 120) { b.state = 'strafe'; b.diveCD = rand(10, 14); } }
      else { tx = car.x + 330 + Math.sin(b.t * .6) * 150; ty = T(tx) - 186 + Math.sin(b.t * 1.1) * 26; b.diveCD -= dt; if (b.diveCD <= 0 && hpf > .3) { b.state = 'dive'; b.dive = 2.6; C.warn('ALÇALIYOR!'); C.sfx('warning'); } }
      tx = Math.min(tx, gx);
      const k = b.state === 'dive' ? 3.2 : 2.1;
      b.vx += (tx - b.x) * k * dt; b.vy += (ty - b.y) * k * dt; b.vx *= 1 - dt * (b.state === 'dive' ? 1.3 : 1.7); b.vy *= 1 - dt * 2;
      b.x += b.vx * dt; b.y += b.vy * dt; b.lean = clamp(b.vx / 260, -.35, .35);
      if (hpf < .22 && b.state !== 'kami') { b.state = 'kami'; b.kami = 2.2; C.warn('DÜŞÜYOR!'); C.sfx('roar'); }
      // makineli tüfek
      const dx = car.x - b.x;
      if (b.burst > 0) { b.shot -= dt; if (b.shot <= 0) { const mx = b.x - 54, my = b.y + 16, a = Math.atan2(car.y - my, car.x - mx) + rand(-.05, .05); C.proj({ x: mx, y: my, vx: Math.cos(a) * 740, vy: Math.sin(a) * 740, l: 1.5 }); b.aimA = a; C.spark(mx, my, 2, '#ffd27a', 120); C.sfx('gun'); b.burst--; b.shot = .09; if (b.burst <= 0) b.cd = rand(1.7, 2.7) * (hpf < .5 ? .75 : 1); } }
      else { b.cd -= dt; b.aimA = Math.atan2(car.y - (b.y + 16), car.x - (b.x - 54)); if (b.cd <= 0 && Math.abs(dx) < 760 && b.state === 'strafe') { b.burst = 6; b.shot = .35; C.sfx('warning'); } }
      // bomba
      b.drop -= dt;
      if (b.drop <= 0 && b.state === 'strafe' && b.x > car.x - 40 && b.x < car.x + 640) { b.drop = rand(3.2, 4.4) * (hpf < .5 ? .75 : 1); C.proj({ x: b.x, y: b.y + 24, vx: b.vx * .85 - 40, vy: 30, g: 520, l: 3, boom: 128, bomb: 1, dmg: 0 }); C.sfx('chop'); }
    } else if (b.state === 'kami') {
      b.kami -= dt; b.flame = 1;
      if (b.kami > 0) { b.vx += (car.x + 220 - b.x) * 1.4 * dt; b.vy += (T(b.x) - 250 - b.y) * 1.4 * dt; b.vx *= 1 - dt; b.vy *= 1 - dt * 2; }
      else { const a = Math.atan2(car.y - b.y, car.x - b.x); b.vx += Math.cos(a) * 900 * dt; b.vy += Math.sin(a) * 900 * dt + 300 * dt; b.vx = clamp(b.vx, -520, 520); b.vy = clamp(b.vy, -300, 520); b.lean = clamp(b.vx / 300, -.5, .5) + .3; }
      b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.y > T(b.x) - 26) b.crash = 'ground';
    }
    b.x = clamp(b.x, A.x0 + 100, gx + 60);
    if (b.state !== 'kami' && b.y > T(b.x) - 70) b.y = T(b.x) - 70;
  }

  function update(b, dt, C) {
    b.t += dt; b.hurt = Math.max(0, b.hurt - dt);
    if (b.state === 'die') return;
    const k = b.def.kind;
    if (k === 'brute') updateBrute(b, dt, C); else if (k === 'chase') updateChase(b, dt, C); else if (k === 'siege') updateSiege(b, dt, C); else updateAir(b, dt, C);
  }
  g.Bosses = { TYPES, create, update, rect, startMove, leadCar };
})(typeof window !== 'undefined' ? window : globalThis);
