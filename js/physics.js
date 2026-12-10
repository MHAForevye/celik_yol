// Çelik Yol — ızgaradan derlenen rijit gövde, çoklu tekerlek ve köşe teması fiziği.
(function (g) {
  'use strict';
  const G = 900, SPRING = 220, DAMP = 68;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const sm = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  // ---- v10: tahta atlama rampaları (arazinin parçasıdır; fizik, çizim ve zombiler aynı yüksekliği görür) ----
  const RAMP0 = 1500, RAMP_GAP = 2300, RAMP_N = 260, rampCache = new Map();
  const hz = n => { n = Math.sin(n * 127.1 + 311.7) * 43758.5453123; return n - Math.floor(n); };
  function rampList(level) {
    const seed = level?.seed || 0, hills = level?.terrain?.hills || 1, key = seed + ':' + hills.toFixed(2);
    let list = rampCache.get(key); if (list) return list;
    list = [];
    for (let k = 0; k < RAMP_N; k++) {
      const r1 = hz(seed * .31 + k * 7.7), r2 = hz(seed * .17 + k * 3.3 + 9), r3 = hz(seed * .05 + k * 1.9 + 4);
      list.push({ x: RAMP0 + k * RAMP_GAP + r1 * 380, len: 230 + r2 * 120, h: (20 + 9 * Math.min(1.6, hills)) * (.8 + r3 * .5), drop: 70 });
    }
    rampCache.set(key, list); return list;
  }
  function rampOffset(x, level) {
    if (x < RAMP0 - 10) return 0;
    const list = rampList(level), k = Math.floor((x - RAMP0) / RAMP_GAP);
    let off = 0;
    for (let i = k - 1; i <= k; i++) {
      const r = list[i]; if (!r) continue;
      const u = x - r.x; if (u < 0 || u > r.len + r.drop) continue;
      off = Math.max(off, u <= r.len ? r.h * Math.pow(u / r.len, 1.05) : r.h * (1 - sm(0, 1, (u - r.len) / r.drop)));
    }
    return off;
  }
  function T(x, level) {
    // Tohumlu ama sürüşü cezalandırmayan arazi: yumuşak tepeler, uzun rampalar ve kısa tümsekler.
    const seed = level?.seed || 0, hills = level?.terrain?.hills || 1;
    const phase = seed * .00017;
    let y = 420
      + Math.sin(x * .0028 + phase) * 25 * hills
      + Math.sin(x * .0062 + 1 + phase) * 10 * hills
      + Math.sin(x * .0125 + phase * 2) * 3.5 * hills;
    const d = ((x - 300) % 2100 + 2100) % 2100;
    y -= 34 * sm(400, 700, d) * (1 - sm(900, 1200, d));
    y += 13 * sm(1350, 1420, d) * (1 - sm(1500, 1570, d));
    // v9: atlama rampaları (zorlukla büyür)
    const r = ((x - 900) % 1900 + 1900) % 1900;
    if (x > 900) y -= Math.max(0, hills - .8) * 26 * sm(0, 220, r) * (1 - sm(235, 310, r));
    return y - rampOffset(x, level);
  }
  function step(c, input, dt, P) {
    const model = c.model;
    if (!model) {
      c.vy = (c.vy || 0) + G * dt; c.y += c.vy * dt; return { hits: [] };
    }
    let ax = 0, ay = G, tq = 0, contacts = 0, wheelContacts = 0, landingImpulse = 0, hits = [];
    const co = Math.cos(c.a), si = Math.sin(c.a), mass = Math.max(2, model.mass || 8), inertia = Math.max(900, model.inertia || 2400);
    const ground = x => T(x, c.level);
    const gas = !!input.gas && c.fuel > 0;
    const suspension = P.suspension || 1, traction = P.traction || 1, steering = P.steering || 1;
    const liveWheels = model.wheels.filter(w => (c.blockHP?.[w.key] ?? 1) > 0);
    const driveCount = Math.max(1, liveWheels.length);
    for (const w of liveWheels) {
      const rx = w.x * co - w.y * si, ry = w.x * si + w.y * co;
      const wx = c.x + rx, wy = c.y + ry, pen = wy + w.radius - ground(wx);
      if (pen <= 0) continue;
      contacts++; wheelContacts++;
      const slope = (ground(wx + 2) - ground(wx - 2)) / 4, len = Math.hypot(1, slope);
      const nx = slope / len, ny = -1 / len, tx = 1 / len, ty = slope / len;
      const vx = c.vx - c.w * ry, vy = c.vy + c.w * rx;
      const vn = vx * nx + vy * ny, vt = vx * tx + vy * ty;
      const spring = SPRING * (0.9 + .08 * suspension + .06 * (model.stats.spring || 0));
      const damp = DAMP * (0.9 + .08 * suspension);
      const Fn = Math.max(0, spring * Math.min(pen, 24) - damp * vn);
      const wear = clamp((c.blockHP?.[w.key] ?? 1) / (model.blocks.find(b => b.key === w.key)?.hp || 56), .18, 1);
      const grip = traction * (.48 + .62 * wear) * (w.id === 'bigwheel' ? 1.22 : 1);
      const drivePower = Number.isFinite(P.power) ? P.power : (model.stats.power || 0);
      const drive = gas ? Math.min(drivePower / driveCount, Fn * grip * 1.15) : 0;
      const brake = input.brake ? 2.25 : .16;
      const Ft = drive - brake * vt;
      ax += Fn * nx + Ft * tx; ay += Fn * ny + Ft * ty;
      tq += rx * Fn * ny - ry * Fn * nx + .25 * (rx * Ft * ty - ry * Ft * tx);
      c.wr += vt / Math.max(8, w.radius) * dt;
      if (vn < -235) landingImpulse = Math.max(landingImpulse, -vn);
    }
    // Pervane bloğu hafif sürekli itki üretir; roket yalnızca tek sefer tetiklenir.
    if ((model.stats.fan || 0) > 0) { ax += co * model.stats.fan * (model.stats.fan > 200 ? .7 : 1); ay += si * model.stats.fan * .28; }
    // Uçak ve jet motorları gazda, aracın baktığı yönde itki verir (tekerlek gerekmez).
    const air = Number.isFinite(P.air) ? P.air : (model.stats.air || 0);
    if (gas && air > 0) { ax += co * air; ay += si * air; }
    // Balonlar yukarı çeker; hızlı yükselişte hava direnci devreye girer. Şemsiye düşüşü yavaşlatır.
    const lift = model.stats.lift || 0, chute = model.stats.chute || 0;
    if (lift > 0) { ay -= lift * 260; if (c.vy < 0) ay -= c.vy * lift * .8; }
    if (chute > 0 && c.vy > 0) ay -= chute * 5 * c.vy;
    if (input.rocket && c.rocketReady && (model.stats.rocket || 0) > 0) {
      ax += co * 1650; ay += si * 1650; c.rocketReady = false; c.rocketBurn = .75;
    }
    if (c.rocketBurn > 0) { c.rocketBurn = Math.max(0, c.rocketBurn - dt); ax += co * 850; ay += si * 850; }
    // Her gövde bloğunun dört köşesi zemine karşı kontrol edilir. Teker blokları kendi temasını yapar.
    for (const b of model.blocks) {
      if (b.id === 'wheel' || b.id === 'bigwheel' || (c.blockHP?.[b.key] ?? 1) <= 0) continue;
      const half = model.cellSize * .46;
      let blockHit = 0;
      for (const [lx, ly] of [[-half,-half],[half,-half],[half,half],[-half,half]]) {
        const bx = b.x + lx, by = b.y + ly;
        const rx = bx * co - by * si, ry = bx * si + by * co;
        const px = c.x + rx, py = c.y + ry, pen = py - (ground(px) - 1);
        if (pen <= 0) continue;
        contacts++;
        const slope = (ground(px + 2) - ground(px - 2)) / 4, len = Math.hypot(1, slope);
        const nx = slope / len, ny = -1 / len, tx = 1 / len, ty = slope / len;
        const vx = c.vx - c.w * ry, vy = c.vy + c.w * rx;
        const vn = vx * nx + vy * ny, vt = vx * tx + vy * ty;
        const Fn = Math.max(0, 125 * Math.min(pen, 10) - 28 * vn);
        const Ft = -(input.brake ? 2.8 : .95) * vt;
        ax += Fn * nx + Ft * tx; ay += Fn * ny + Ft * ty;
        tq += rx * Fn * ny - ry * Fn * nx + .25 * (rx * Ft * ty - ry * Ft * tx);
        if (vn < -190) blockHit = Math.max(blockHit, -vn);
      }
      if (blockHit > 245) hits.push({ key: b.key, amount: clamp((blockHit - 220) * .055, 1.5, 18), impact: blockHit });
    }
    // İki tekerlek temas ediyorsa gövde zeminin eğimine oturur. Tek tekerlekte güçlü dengeleme yoktur;
    // böylece dar veya yanlış tasarlanmış araçların devrilme riski korunur.
    if (wheelContacts >= 2) {
      const wheelXs = liveWheels.map(w => c.x + w.x * co - w.y * si).sort((a, b) => a - b);
      const span = Math.max(12, wheelXs[wheelXs.length - 1] - wheelXs[0]);
      const targetAngle = Math.atan((ground(wheelXs[wheelXs.length - 1]) - ground(wheelXs[0])) / span);
      const error = Math.atan2(Math.sin(targetAngle - c.a), Math.cos(targetAngle - c.a));
      tq += error * inertia * 5 - c.w * inertia * 3.8;
    } else if (wheelContacts === 1) {
      tq -= c.w * inertia * 1.15;
    } else {
      tq -= c.w * inertia * .65;
    }
    // Kuvvetler kütleye; açısal kuvvet kütle merkezinden hesaplanan atalet momentine bölünür.
    c.ground = contacts > 0;
    if (landingImpulse > 0) c.impact = Math.max(c.impact || 0, landingImpulse);
    if (gas) c.fuel = Math.max(0, c.fuel - dt * (1 + (model.stats.burn || 0)));
    if (input.boost && c.boost > 0) { ax += co * (P.boost || 600); ay += si * (P.boost || 600); c.boost = Math.max(0, c.boost - dt); c.boosting = true; }
    else c.boosting = false;
    const steer = (input.tr ? 1 : 0) - (input.tl ? 1 : 0);
    tq += steer * (contacts ? 1700 : 4400) * steering;
    ax -= c.vx * Math.abs(c.vx) * .00023;
    ay += Math.min(180, Math.abs(c.vx) * .18);
    ay -= c.vy * Math.abs(c.vy) * .000035;
    c.vx += ax / mass * dt; c.vy += ay / mass * dt;
    c.w += tq / inertia * dt;
    c.w *= 1 - (c.ground ? 2.8 : 1.25) * dt;
    c.x += c.vx * dt; c.y += c.vy * dt; c.a += c.w * dt;
    if (liveWheels.length === 1) c.w += Math.sign(c.vx || 1) * .15 * dt;
    if (!Number.isFinite(c.x + c.y + c.vx + c.vy + c.a + c.w)) return { hits: [], invalid: true };
    return { hits, contacts, landingImpulse };
  }
  g.Physics = { T, step, rampOffset, rampList };
})(typeof window !== 'undefined' ? window : globalThis);
