// Çelik Yol v13 — hava olayları: yağmur, fırtına, sis, gece ve kar. Ekran uzayında hafif katmanlar; sürüş tutuşunu da etkiler.
(function (g) {
  'use strict';
  const A = g.Art, TAU = A.TAU, hash = A.hash;
  const LABEL = { rain: 'YAĞMUR', storm: 'FIRTINA', fog: 'SİS', night: 'GECE', snow: 'KAR' };
  const GRIP = { rain: .82, storm: .74, snow: .9, fog: 1, night: 1 };
  const kinds = w => (w ? String(w).split('+') : []);
  const gripOf = w => kinds(w).reduce((m, k) => Math.min(m, GRIP[k] || 1), 1);
  const labelOf = w => kinds(w).map(k => LABEL[k]).filter(Boolean).join(' · ');
  // Sis rengi temaya uyar
  const FOG = { jungle: '222,232,238', city: '236,206,206', grave: '176,160,232', ice: '226,240,252' };

  function rain(c, W, H, t, heavy) {
    const n = heavy ? 150 : 96, sp = heavy ? 920 : 720, slant = heavy ? .36 : .22;
    c.save(); c.fillStyle = heavy ? 'rgba(14,22,52,.3)' : 'rgba(26,44,86,.14)'; c.fillRect(0, 0, W, H);
    c.strokeStyle = heavy ? 'rgba(220,236,255,.7)' : 'rgba(220,236,255,.62)'; c.lineWidth = heavy ? 1.8 : 1.5; c.lineCap = 'round'; c.beginPath();
    for (let i = 0; i < n; i++) {
      const r1 = hash(i * 7.31), r2 = hash(i * 3.17 + 5), r3 = hash(i * 1.93 + 2), len = 12 + r1 * 15, vy = sp * (.75 + r1 * .5);
      const py = (r2 * (H + 60) + t * vy) % (H + 60) - 30, px = (((r3 * (W + 260) - t * vy * slant) % (W + 260)) + (W + 260)) % (W + 260) - 130;
      c.moveTo(px, py); c.lineTo(px - len * slant, py + len);
    }
    c.stroke(); c.restore();
  }
  function lightning(c, W, H, t) {
    const cyc = 8.6, ph = t % cyc, idx = Math.floor(t / cyc);
    if (ph > .55) return;
    const flash = ph < .12 ? 1 : ph < .24 ? .25 : ph < .34 ? .75 * (1 - (ph - .24) / .1) : 0;
    c.save();
    if (flash > 0) { c.fillStyle = 'rgba(226,236,255,' + (flash * .5).toFixed(3) + ')'; c.fillRect(0, 0, W, H); }
    if (ph < .2) {
      let x = W * (.15 + hash(idx * 4.7) * .7), y = 0; c.beginPath(); c.moveTo(x, y);
      for (let i = 1; i <= 7; i++) { x += (hash(idx * 9.1 + i) - .5) * 70; y = H * .6 * i / 7; c.lineTo(x, y); }
      c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 3; c.lineJoin = 'round'; c.stroke(); c.strokeStyle = 'rgba(170,200,255,.5)'; c.lineWidth = 8; c.stroke();
    }
    c.restore();
  }
  function fog(c, W, H, t, v, car) {
    const col = FOG[v.theme] || FOG.jungle, cx = car ? clampX(car.sx, W) : W * .3;
    c.save();
    const gr = c.createLinearGradient(cx, 0, W, 0);
    gr.addColorStop(0, 'rgba(' + col + ',0)'); gr.addColorStop(.3, 'rgba(' + col + ',.4)'); gr.addColorStop(1, 'rgba(' + col + ',.9)');
    c.fillStyle = gr; c.fillRect(cx, 0, W - cx, H);
    const g2 = c.createLinearGradient(0, 0, cx, 0); g2.addColorStop(0, 'rgba(' + col + ',.32)'); g2.addColorStop(1, 'rgba(' + col + ',0)'); c.fillStyle = g2; c.fillRect(0, 0, cx, H);
    // yavaş kayan sis kümeleri
    c.fillStyle = 'rgba(' + col + ',.16)';
    for (let i = 0; i < 6; i++) { const x = (((hash(i * 5.3) * (W + 400) + t * (10 + i * 4)) % (W + 400)) - 200), y = H * (.46 + hash(i * 2.1) * .4); c.beginPath(); c.ellipse(x, y, 150 + hash(i) * 110, 22 + hash(i * 3) * 22, 0, 0, TAU); c.fill(); }
    c.restore();
  }
  const clampX = (x, W) => Math.max(W * .12, Math.min(W * .6, x));
  function night(c, W, H, car) {
    const cx = car ? car.sx : W * .3, cy = car ? car.sy : H * .6, R = Math.max(W, H) * .8;
    c.save();
    const gr = c.createRadialGradient(cx + 50, cy, 38, cx + 50, cy, R); gr.addColorStop(0, 'rgba(6,10,40,.16)'); gr.addColorStop(.36, 'rgba(6,10,40,.58)'); gr.addColorStop(1, 'rgba(3,5,24,.88)');
    c.fillStyle = gr; c.fillRect(0, 0, W, H);
    // far ışığı
    c.globalCompositeOperation = 'lighter'; c.translate(cx, cy); c.rotate(car ? car.a * .8 : 0);
    const len = W * .62, sp = .27, lgc = c.createLinearGradient(18, 0, len, 0); lgc.addColorStop(0, 'rgba(255,238,170,.36)'); lgc.addColorStop(1, 'rgba(255,238,170,0)');
    c.fillStyle = lgc; c.beginPath(); c.moveTo(20, -5); c.lineTo(len, -len * sp); c.lineTo(len, len * sp * .72); c.lineTo(20, 9); c.closePath(); c.fill();
    c.restore();
  }
  function snow(c, W, H, t, heavy) {
    const n = heavy ? 170 : 105;
    c.save(); c.fillStyle = 'rgba(226,240,255,' + (heavy ? .14 : .07) + ')'; c.fillRect(0, 0, W, H);
    c.fillStyle = 'rgba(255,255,255,.9)'; c.beginPath();
    for (let i = 0; i < n; i++) {
      const r1 = hash(i * 5.7), r2 = hash(i * 2.9 + 1), r3 = hash(i * 8.3 + 3), r = .9 + r1 * 2;
      const y = (r2 * H + t * (34 + r1 * 62)) % H, x = (((r3 * (W + 80) - t * (14 + r1 * 24) + Math.sin(t * 1.2 + i) * 14) % (W + 80)) + (W + 80)) % (W + 80) - 40;
      c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU);
    }
    c.fill(); c.restore();
  }
  // weather: "rain", "night+fog" gibi. v: { W, H, theme }, car: { sx, sy, a } (ekran koordinatı)
  function draw(c, weather, v, t, car) {
    for (const k of kinds(weather)) {
      if (k === 'rain') rain(c, v.W, v.H, t, false);
      else if (k === 'storm') { rain(c, v.W, v.H, t, true); lightning(c, v.W, v.H, t); }
      else if (k === 'fog') fog(c, v.W, v.H, t, v, car);
      else if (k === 'night') night(c, v.W, v.H, car);
      else if (k === 'snow') snow(c, v.W, v.H, t, kinds(weather).indexOf('fog') >= 0);
    }
  }
  g.Weather = { draw, gripOf, labelOf, kinds, LABEL };
})(typeof window !== 'undefined' ? window : globalThis);
