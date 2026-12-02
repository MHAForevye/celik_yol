// Çelik Yol — süspansiyonlu arazi fiziği. Birimler piksel, y aşağı doğru.
(function (g) {
  const G = 900, R = 14, K = 82, C = 9, I = 1550;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const sm = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };

  // Bölge aralarında inişli çıkışlı yol, belirgin rampalar ve iniş cepleri.
  function T(x) {
    const f = sm(300, 3000, x);
    let y = 420 + f * (Math.sin(x * 0.004) * 55 + Math.sin(x * 0.0113 + 1) * 22 + Math.sin(x * .021) * 7);
    const k = Math.round((x - 2600) / 2100);
    if (k >= 0) {
      const d = x - (2600 + k * 2100);
      y -= 60 * sm(-300, -30, d) * (1 - sm(-30, 30, d));
    }
    if (x > 350) {
      const d = ((x - 350) % 1800 + 1800) % 1800;
      // Rampa çıkışı ve yumuşak iniş.
      y -= 72 * sm(620, 780, d) * (1 - sm(930, 1090, d));
      // Rampanın sonundaki alçak iniş cebi.
      y += 23 * sm(1120, 1190, d) * (1 - sm(1320, 1400, d));
    }
    return y;
  }

  function step(c, i, dt, P) {
    let ax = 0, ay = G, tq = 0, gr = 0;
    const co = Math.cos(c.a), si = Math.sin(c.a);
    const gas = !!i.gas && c.fuel > 0;
    const suspension = P.suspension || 1, traction = P.traction || 1, steering = P.steering || 1;
    let landingImpulse = 0;
    const aliveWheels = c.parts ? (c.parts.wheelL > 0 ? 1 : 0) + (c.parts.wheelR > 0 ? 1 : 0) : 2;
    for (let k = 0; k < 2; k++) {
      const wheelKey = k ? 'wheelR' : 'wheelL';
      if (c.parts && c.parts[wheelKey] <= 0) continue;
      const lx = k ? 32 : -32, ly = 16;
      const rx = lx * co - ly * si, ry = lx * si + ly * co;
      const wx = c.x + rx, wy = c.y + ry, pen = wy + R - T(wx);
      if (pen <= 0) continue;
      gr++;
      const slope = (T(wx + 2) - T(wx - 2)) / 4, len = Math.hypot(1, slope);
      const nx = slope / len, ny = -1 / len, tx = 1 / len, ty = slope / len;
      const vx = c.vx - c.w * ry, vy = c.vy + c.w * rx;
      const vn = vx * nx + vy * ny, vt = vx * tx + vy * ty;
      const spring = K * (0.88 + .12 * suspension);
      const damp = C * (0.85 + .16 * suspension);
      const Fn = Math.max(0, spring * Math.min(pen, 25) - damp * vn);
      const wheelWear = c.parts ? clamp(c.parts[wheelKey] / 100, .12, 1) : 1;
      const grip = traction * (.45 + .65 * wheelWear);
      const drive = gas ? Math.min(P.power / Math.max(1, aliveWheels), Fn * grip * 1.35) : 0;
      const brake = i.brake ? 2.25 : .18;
      const Ft = drive - brake * vt;
      ax += Fn * nx + Ft * tx;
      ay += Fn * ny + Ft * ty;
      tq += rx * Fn * ny - ry * Fn * nx + .25 * (rx * Ft * ty - ry * Ft * tx);
      c.wr += vt / R * dt;
      if (vn < -245) landingImpulse = Math.max(landingImpulse, -vn);
    }
    // Kopan tekerin aks yuvası zemine sürter; tekerlek yokken de şasi zeminde kalır.
    if (c.parts && aliveWheels < 2) {
      for (let k = 0; k < 2; k++) {
        const wheelKey = k ? 'wheelR' : 'wheelL';
        if (c.parts[wheelKey] > 0) continue;
        const lx = k ? 32 : -32, ly = 14;
        const rx = lx * co - ly * si, ry = lx * si + ly * co;
        const wx = c.x + rx, wy = c.y + ry, pen = wy + 5 - T(wx);
        if (pen <= 0) continue;
        gr++;
        const slope = (T(wx + 2) - T(wx - 2)) / 4, len = Math.hypot(1, slope);
        const nx = slope / len, ny = -1 / len, tx = 1 / len, ty = slope / len;
        const vx = c.vx - c.w * ry, vy = c.vy + c.w * rx;
        const vn = vx * nx + vy * ny, vt = vx * tx + vy * ty;
        const Fn = Math.max(0, 92 * Math.min(pen, 14) - 11 * vn);
        const Ft = -(i.brake ? 3.1 : 1.25) * vt;
        ax += Fn * nx + Ft * tx; ay += Fn * ny + Ft * ty;
        tq += rx * Fn * ny - ry * Fn * nx + .2 * (rx * Ft * ty - ry * Ft * tx);
        if (vn < -245) landingImpulse = Math.max(landingImpulse, -vn);
      }
    }
    c.ground = gr > 0;
    if (landingImpulse > 0) c.impact = Math.max(c.impact || 0, landingImpulse);
    if (gas) c.fuel = Math.max(0, c.fuel - dt);
    if (i.boost && c.boost > 0) {
      ax += co * P.boost; ay += si * P.boost;
      c.boost = Math.max(0, c.boost - dt); c.boosting = true;
    } else c.boosting = false;

    const steeringInput = (i.tr ? 1 : 0) - (i.tl ? 1 : 0);
    tq += steeringInput * (gr ? 2500 : 6200) * steering;
    // Araç hızı arttıkça hava direnci ve bastırma kuvveti artar.
    ax -= c.vx * Math.abs(c.vx) * .00023;
    ay += Math.min(360, Math.abs(c.vx) * .28);
    ay -= c.vy * Math.abs(c.vy) * .000035;
    c.vx += ax * dt; c.vy += ay * dt;
    c.w += tq / I * dt;
    c.w *= 1 - (c.ground ? 2.2 : .62) * dt;
    c.x += c.vx * dt; c.y += c.vy * dt; c.a += c.w * dt;

    // Tekerlerden biri yoksa araç yalpalar; iki teker de kopmuşsa sürüş kontrolü zayıflar.
    if (aliveWheels === 1) c.w += Math.sign(c.vx || 1) * .12 * dt;
    if (aliveWheels === 0) { c.vx *= 1 - .35 * dt; c.w *= 1 - .4 * dt; }

    // Üst gövde zemine sert temas ederse kaza olarak işaretle.
    for (const [lx, ly] of [[-34, -28], [26, -30]]) {
      const px = c.x + lx * co - ly * si, py = c.y + lx * si + ly * co;
      if (py > T(px) - 2) {
        const penetration = py - (T(px) - 2);
        c.y -= Math.min(7, penetration * .55);
        if (Math.abs(c.vy) > 380 || Math.abs(c.w) > 3.1) c.crash = true;
      }
    }
  }

  g.Physics = { T, step };
})(typeof window !== 'undefined' ? window : globalThis);
