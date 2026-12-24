// Çelik Yol — ızgaradan derlenen rijit gövde, çoklu tekerlek ve köşe teması fiziği.
(function (g) {
  'use strict';
  const G = 900, SPRING = 220, DAMP = 68;
  // v13: bağımsız aygıtlar. PITCH: itkinin kütle merkezine göre kolu ne kadar döndürme verir (düşük tutulur, denge bozulmasın).
  const PITCH = .045, ROCKET_F = 1300, ROCKET_BURN = 1, FUEL_FLOOR = .35;
  // v14: uçuş tavanı (araç tabanının yerden yüksekliği, px) ve geri vites.
  const CEIL = 200, CEIL_SOFT = 80, REV_SPEED = 230;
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
  // ---- v13: uçurumlar. level.chasm = { from, every, w:[min,max], depth } ----
  // Her uçurumun önünde yumuşak bir kalkış dudağı vardır; ortası çukurdur, karşı yaka normal yola döner.
  const EMPTY = [], chasmCache = new Map();
  function chasmList(level) {
    const ch = level && level.chasm; if (!ch) return EMPTY;
    const key = (level.seed || 0) + ':' + ch.from + ':' + ch.every + ':' + ch.w[0] + ':' + ch.w[1] + ':' + (ch.depth || 360);
    let list = chasmCache.get(key); if (list) return list;
    list = [];
    for (let k = 0; k < 32; k++) {
      const r1 = hz((level.seed || 0) * .13 + k * 6.1 + 2), r2 = hz((level.seed || 0) * .29 + k * 2.7 + 5);
      const q = { k, x: ch.from + k * ch.every + r1 * ch.every * .2, w: ch.w[0] + r2 * (ch.w[1] - ch.w[0]), depth: ch.depth || 360, lip: 24 + (ch.w[1] > 380 ? 8 : 0), run: 300, edge: 54, off: 0 };
      if (level.noChasm) for (const r of level.noChasm) if (q.x + q.w + q.edge > r[0] && q.x - q.run < r[1]) q.off = 1;
      list.push(q);
    }
    chasmCache.set(key, list); return list;
  }
  function chasmAt(x, level) {
    const ch = level && level.chasm; if (!ch || x < ch.from - 340) return null;
    const list = chasmList(level), k0 = Math.floor((x - ch.from) / ch.every);
    for (let k = Math.max(0, k0); k <= k0 + 1; k++) { const q = list[k]; if (q && !q.off && x >= q.x - q.run && x <= q.x + q.w + q.edge) return q; }
    return null;
  }
  function chasmOffset(x, level) {
    const q = chasmAt(x, level); if (!q) return 0;
    const u = x - q.x;
    const lip = u < 0 ? q.lip * sm(0, 1, (u + q.run) / q.run) : q.lip * (1 - sm(0, 1, u / q.edge));
    const pit = q.depth * sm(0, 1, u / q.edge) * (1 - sm(0, 1, (u - q.w) / q.edge));
    return pit - lip;
  }
  // Çukurun gerçekten boş olduğu aralık (yolun kenarından kenarına)
  const inPit = (x, level) => { const q = chasmAt(x, level); return !!q && x > q.x + q.edge * .35 && x < q.x + q.w + q.edge * .65; };
  // Varil, mayın, zombi, yuva gibi şeyleri koymaya uygun olmayan yerler: rampalar ve uçurum bölgesi
  function blocked(x, level, m = 0) {
    if (rampOffset(x, level) > 0) return true;
    return !!(chasmAt(x, level) || (m && (chasmAt(x - m, level) || chasmAt(x + m, level))));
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
    return y - rampOffset(x, level) + chasmOffset(x, level);
  }
  // ---- v13: aracı oluşturan aygıtlar (motor, uçak/jet, pervane, roket) ve kanalları ----
  function buildDevs(model, mult = 1) {
    const devs = []; let total = 0;
    for (const b of model.blocks) {
      const s = b.spec, ch = b.ch | 0, base = { key: b.key, ch, x: b.x, y: b.y, w: 0 };
      if (s.power) devs.push({ ...base, kind: 'engine', power: s.power * mult, w: s.power * mult });
      else if (s.air) devs.push({ ...base, kind: 'air', force: s.air * mult, burn: s.burn || 0, w: s.air * mult * .8 });
      else if (s.fan) devs.push({ ...base, kind: 'fan', force: s.fan });
      else if (s.rocket) devs.push({ ...base, kind: 'rocket' });
    }
    for (const d of devs) total += d.w;
    for (const d of devs) d.w = total > 0 ? d.w / total : 0;
    return devs;
  }
  // Kanaldaki sıradaki hazır roketi ateşler (her basış tek roket). Ateşlenen aygıtı döndürür.
  function fireRocket(c, ch) {
    const rk = c.rk || (c.rk = {});
    for (const d of (c.devs || [])) if (d.kind === 'rocket' && d.ch === ch && (c.blockHP?.[d.key] ?? 1) > 0 && !rk[d.key]) { rk[d.key] = { s: 1, t: ROCKET_BURN }; return d; }
    return null;
  }
  function rocketsLeft(c, ch) {
    const rk = c.rk || {}; let n = 0;
    for (const d of (c.devs || [])) if (d.kind === 'rocket' && (ch == null || d.ch === ch) && (c.blockHP?.[d.key] ?? 1) > 0 && !rk[d.key]) n++;
    return n;
  }
  function step(c, input, dt, P) {
    const model = c.model;
    if (!model) {
      c.vy = (c.vy || 0) + G * dt; c.y += c.vy * dt; return { hits: [] };
    }
    let ax = 0, ay = G, tq = 0, contacts = 0, wheelContacts = 0, landingImpulse = 0, hits = [];
    const co = Math.cos(c.a), si = Math.sin(c.a), mass = Math.max(2, model.mass || 8), inertia = Math.max(900, model.inertia || 2400);
    const ground = x => T(x, c.level);
    const gripMul = c.gripMul == null ? 1 : c.gripMul;
    const suspension = P.suspension || 1, traction = (P.traction || 1) * gripMul, steering = P.steering || 1;
    const liveWheels = model.wheels.filter(w => (c.blockHP?.[w.key] ?? 1) > 0);
    const driveCount = Math.max(1, liveWheels.length);
    // Tavan ölçüsü uçurum çukurunu saymaz (uçurum üstünde tavan aşağı inmez).
    const alt = ground(c.x) - chasmOffset(c.x, c.level) - (c.y + (model.bottom || 0));
    const stalled = c.stall > 0; // boss kapısına havada çarpınca: itki ve balon kaldırması kesilir
    if (stalled) c.stall = Math.max(0, c.stall - dt);
    // Aygıtlar: her motor / jet / pervane / roket kendi kanalına göre çalışır. Kanal 0 = Gaz tuşu.
    const devs = c.devs || (c.devs = buildDevs(model, 1)), rk = c.rk || (c.rk = {}), on = c.on || (c.on = {});
    const chIn = input.ch, fuelOk = c.fuel > 0;
    const thrust = (d, f) => { if (stalled) return; const rx = d.x * co - d.y * si, ry = d.x * si + d.y * co, fx = co * f, fy = si * f; ax += fx; ay += fy; tq += (rx * fy - ry * fx) * PITCH; };
    let drivePower = 0, share = 0, burnAdd = 0, anyDrive = false, fanSum = 0;
    for (const d of devs) {
      let active = false;
      if ((c.blockHP?.[d.key] ?? 1) > 0) {
        if (d.kind === 'engine') { active = fuelOk && (d.ch === 0 ? !!input.gas : !!(chIn && chIn[d.ch])); if (active) { drivePower += d.power; share += d.w; } }
        else if (d.kind === 'air') { active = fuelOk && (d.ch === 0 ? !!input.gas : !!(chIn && chIn[d.ch])); if (active) { share += d.w; burnAdd += d.burn; thrust(d, d.force); } }
        else if (d.kind === 'fan') { active = d.ch === 0 || !!(chIn && chIn[d.ch]); if (active) fanSum += d.force; }
        else if (d.kind === 'rocket') { const r = rk[d.key]; if (r && r.s === 1) { active = true; thrust(d, ROCKET_F); r.t -= dt; if (r.t <= 0) r.s = 2; } }
      }
      on[d.key] = active;
      if (active && (d.kind === 'engine' || d.kind === 'air')) anyDrive = true;
    }
    c.driving = anyDrive;
    // Geri vites: araç neredeyse durmuşken (ya da geri giderken) Fren basılı tutulur.
    const forward = c.vx * co + c.vy * si;
    const reversing = !!input.brake && !input.gas && forward < 25 && fuelOk;
    let revPower = 0;
    if (reversing && liveWheels.length) for (const d of devs) if (d.kind === 'engine' && (c.blockHP?.[d.key] ?? 1) > 0) revPower += d.power;
    const revRoom = clamp((REV_SPEED + forward) / 60, 0, 1);
    c.reversing = reversing;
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
      const drive = drivePower > 0 ? Math.min(drivePower / driveCount, Fn * grip * 1.15) : 0;
      const brake = (input.brake ? 2.25 : .16) * (.45 + .55 * gripMul);
      const Ft = reversing && revPower > 0 ? -Math.min(revPower * .65 / driveCount, Fn * grip) * revRoom - .16 * vt : drive - brake * vt;
      ax += Fn * nx + Ft * tx; ay += Fn * ny + Ft * ty;
      tq += rx * Fn * ny - ry * Fn * nx + .25 * (rx * Ft * ty - ry * Ft * tx);
      c.wr += vt / Math.max(8, w.radius) * dt;
      if (vn < -235) landingImpulse = Math.max(landingImpulse, -vn);
    }
    // Pervane: toplam itki (ANA kanalda sürekli, kanallıysa düğmeyle). Uçak/jet/roket itkisi yukarıdaki döngüde konumundan uygulanır.
    if (fanSum > 0 && !stalled && !reversing) { ax += co * fanSum * (fanSum > 200 ? .7 : 1); ay += si * fanSum * .28; }
    // Balonlar yukarı çeker; hızlı yükselişte hava direnci devreye girer. Şemsiye düşüşü yavaşlatır.
    const lift = model.stats.lift || 0, chute = model.stats.chute || 0;
    // Balon kaldırması tavana yaklaştıkça sıfıra iner.
    const air = clamp((CEIL - alt) / CEIL_SOFT, 0, 1);
    if (lift > 0 && !stalled) { ay -= lift * 260 * air; if (c.vy < 0) ay -= c.vy * lift * .8; }
    // Tekerleği/motoru çekmeyen (balon, jet, pervane) araçlar da hafifçe geri süzülebilir.
    if (reversing && !(revPower > 0 && wheelContacts) && forward > -REV_SPEED * .6) ax -= 700;
    if (chute > 0 && c.vy > 0) ay -= chute * 5 * c.vy;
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
    if (anyDrive) c.fuel = Math.max(0, c.fuel - dt * ((FUEL_FLOOR + (1 - FUEL_FLOOR) * Math.min(1, share)) + burnAdd));
    else if (reversing) c.fuel = Math.max(0, c.fuel - dt * FUEL_FLOOR);
    if (input.boost && c.boost > 0 && !stalled) { ax += co * (P.boost || 600); ay += si * (P.boost || 600); c.boost = Math.max(0, c.boost - dt); c.boosting = true; }
    else c.boosting = false;
    const steer = (input.tr ? 1 : 0) - (input.tl ? 1 : 0);
    tq += steer * (contacts ? 1700 : 4400) * steering;
    ax -= c.vx * Math.abs(c.vx) * .00023;
    ay += Math.min(180, Math.abs(c.vx) * .18);
    ay -= c.vy * Math.abs(c.vy) * .000035;
    c.vx += ax / mass * dt; c.vy += ay / mass * dt;
    // Sert tavan: yükselme hızı tavanda söner; tavanın üstünde araç aşağı bastırılır.
    c.ceilHit = false;
    if (alt > CEIL - 30 && c.vy < 0) { c.vy *= Math.max(0, 1 - 14 * dt); c.ceilHit = true; }
    if (alt > CEIL) { if (c.vy < 0) c.vy = 0; c.vy += Math.min(420, (alt - CEIL) * 9) * dt; c.ceilHit = true; }
    c.w += tq / inertia * dt;
    c.w *= 1 - (c.ground ? 2.8 : 1.25) * dt;
    c.x += c.vx * dt; c.y += c.vy * dt; c.a += c.w * dt;
    if (liveWheels.length === 1) c.w += Math.sign(c.vx || 1) * .15 * dt;
    if (!Number.isFinite(c.x + c.y + c.vx + c.vy + c.a + c.w)) return { hits: [], invalid: true };
    return { hits, contacts, landingImpulse };
  }
  g.Physics = { CEIL, T, step, rampOffset, rampList, chasmAt, chasmList, chasmOffset, inPit, blocked, buildDevs, fireRocket, rocketsLeft, ROCKET_BURN };
})(typeof window !== 'undefined' ? window : globalThis);
