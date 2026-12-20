// Çelik Yol — çizgi film dünyaları: gökyüzü, parallax katmanları ve çimen/kaya arazi (Canvas 2D).
(function (g) {
  'use strict';
  const A = g.Art, TAU = A.TAU, hash = A.hash, lg = A.lg, rr = A.rr, circ = A.circ, fillc = A.fillc, strk = A.strk;

  const THEMES = {
    jungle: {
      id: 'jungle', name: 'ÇİFTLİK VE ORMAN',
      sky: ['#76cbfb', '#c9f1d8', '#fff4a0'], far: '#a7dba3', mid: '#78c768', near: '#4aae45', tree: '#2c8a3a', tree2: '#23722f', cloud: '#ffffff', cloudShade: '#d4ecf8',
      grass: { hi: '#d6f87e', mid: '#93da3a', dark: '#5ca61d', edge: '#3d7b12' },
      rock: ['#43979f', '#34808a', '#28666f', '#1e4d59'], rockInk: '#143641', rockHi: 'rgba(170,235,235,.38)', deep: '#173f4b', fog: 'rgba(255,255,255,0)',
    },
    city: {
      id: 'city', name: 'TERK EDİLMİŞ ŞEHİR',
      sky: ['#6d5bd6', '#f08aa2', '#ffd57c'], far: '#a47ad0', mid: '#7a559f', near: '#533a80', tree: '#43306f', tree2: '#35265a', cloud: '#ffc3b0', cloudShade: '#e690a6',
      grass: { hi: '#ffe27a', mid: '#f4ac3c', dark: '#cc7a1e', edge: '#8c4c12' },
      rock: ['#a2658f', '#8a4e76', '#713f60', '#57304c'], rockInk: '#3b1f35', rockHi: 'rgba(255,200,230,.34)', deep: '#3d2038', fog: 'rgba(255,170,150,.0)',
    },
    grave: {
      id: 'grave', name: 'MEZARLIK',
      sky: ['#1f2466', '#4f3da0', '#b862b4'], far: '#40337f', mid: '#2e2565', near: '#1f194b', tree: '#150f35', tree2: '#0f0a28', cloud: '#7f6ccc', cloudShade: '#5a4aa8',
      grass: { hi: '#a3f0aa', mid: '#5fcb8e', dark: '#2f8f65', edge: '#1c5a47' },
      rock: ['#6050b0', '#4a3d93', '#392f78', '#282059'], rockInk: '#191340', rockHi: 'rgba(190,170,255,.3)', deep: '#1b1544', fog: 'rgba(160,140,240,.0)',
    },
    ice: {
      id: 'ice', name: 'DONMUŞ GEÇİT',
      sky: ['#3f78cc', '#9fd0f2', '#eef9ff'], far: '#cfe5f4', mid: '#a6cde6', near: '#8dbdd9', tree: '#2f6e63', tree2: '#245a52', cloud: '#ffffff', cloudShade: '#bcdaee',
      grass: { hi: '#ffffff', mid: '#e6f4fb', dark: '#aed2e7', edge: '#6f9fc0' },
      rock: ['#7fb6d8', '#5f9cc4', '#4a84ad', '#376a92'], rockInk: '#1d4262', rockHi: 'rgba(235,250,255,.5)', deep: '#10304a', fog: 'rgba(255,255,255,0)',
    },
  };
  const themeForWorld = w => w === 2 ? 'city' : w === 3 ? 'grave' : w === 4 ? 'ice' : 'jungle';

  // ---- genel çizimler ----
  function cloud(c, x, y, s, col, shade) {
    for (const [dy, k, cc] of [[s * .14, 1, shade], [0, 1, col]]) {
      c.fillStyle = cc; c.beginPath();
      c.moveTo(x + s * 1.1, y + dy + s * .3); c.arc(x + s * .7, y + dy + s * .3, s * .4, 0, TAU);
      c.moveTo(x + s * .55, y + dy + s * .1); c.arc(x + s * .3, y + dy + s * .1, s * .5, 0, TAU);
      c.moveTo(x - s * .1, y + dy + s * .3); c.arc(x - s * .3, y + dy + s * .3, s * .4, 0, TAU);
      c.moveTo(x + s * .62, y + dy - s * .2); c.arc(x + s * .62, y + dy - s * .02, s * .38, 0, TAU);
      c.rect(x - s * .35, y + dy + s * .3, s * 1.45, s * .4); c.fill();
    }
  }
  function hills(c, W, H, off, base, amps, col) {
    const bot = Math.min(H + 4, H * .9);
    c.beginPath(); c.moveTo(-8, bot);
    for (let x = -8; x <= W + 24; x += 18) { let y = base; const wx = x + off; for (const [a, f, p] of amps) y += Math.sin(wx * f + p) * a; c.lineTo(x, y); }
    c.lineTo(W + 24, bot); c.closePath(); fillc(c, col);
  }
  const hillY = (wx, base, amps) => { let y = base; for (const [a, f, p] of amps) y += Math.sin(wx * f + p) * a; return y; };

  function palm(c, x, y, h, lean, col, t, seed) {
    const tx = x + lean * h, ty = y - h, sway = Math.sin(t * 1.1 + seed) * h * .02;
    c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + lean * h * .15, y - h * .55, tx + sway, ty); strk(c, col, Math.max(2, h * .07));
    const L = h * .62;
    for (let i = 0; i < 8; i++) {
      const a = -Math.PI * 1.02 + i * (Math.PI * 1.04 / 7) + Math.sin(t * 1.4 + seed + i) * .04, ca = Math.cos(a), sa = Math.sin(a), ll = L * (.8 + hash(seed + i * 1.7) * .3);
      const ex = tx + sway + ca * ll, ey = ty + sa * ll + ll * .3;
      c.beginPath(); c.moveTo(tx + sway, ty); c.quadraticCurveTo(tx + sway + ca * ll * .55, ty + sa * ll * .55 - ll * .2, ex, ey);
      c.quadraticCurveTo(tx + sway + ca * ll * .5, ty + sa * ll * .5 + ll * .08, tx + sway, ty + 1); c.closePath(); fillc(c, col);
    }
  }
  function bush(c, x, y, r, col) {
    c.beginPath(); for (const [dx, dy, k] of [[0, 0, 1], [-.9, .25, .72], [.9, .2, .78], [.2, -.5, .74]]) { c.moveTo(x + dx * r + k * r, y + dy * r); c.arc(x + dx * r, y + dy * r, k * r, 0, TAU); } fillc(c, col);
  }
  function lamp(c, x, y, h, col, lit) {
    c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - h); c.lineTo(x + h * .22, y - h); strk(c, col, Math.max(2, h * .04));
    if (lit) { circ(c, x + h * .26, y - h + 3, h * .045); fillc(c, '#ffe58a'); }
  }

  // ---- Jungle ----
  function backJungle(c, th, v) {
    const { W, H, off, t, u } = v;
    const amps1 = [[H * .035, .0042, 1], [H * .018, .011, 2.3]], amps2 = [[H * .04, .0058, 4], [H * .02, .0145, .6]], amps3 = [[H * .05, .0072, 2.2], [H * .02, .019, 5]];
    const b1 = H * .38, b2 = H * .44, b3 = H * .5;
    hills(c, W, H, off * .1, b1, amps1, th.far);
    const o1 = off * .1, p1 = 210 * u; // uzak palmiyeler
    for (let i = Math.floor((o1 - 60) / p1); i * p1 - o1 < W + 60; i++) { if (hash(i * 3.3) < .3) continue; const x = i * p1 - o1 + hash(i) * 60, y = hillY(x + o1, b1, amps1); palm(c, x, y + 4, 70 * u * (.8 + hash(i * 5) * .5), (hash(i * 9) - .5) * .5, '#8cc98b', t, i); }
    hills(c, W, H, off * .2, b2, amps2, th.mid);
    const o2 = off * .2, p2 = 250 * u;
    for (let i = Math.floor((o2 - 80) / p2); i * p2 - o2 < W + 80; i++) { if (hash(i * 4.1 + 2) < .22) continue; const x = i * p2 - o2 + hash(i * 2) * 80, y = hillY(x + o2, b2, amps2); const h = (110 + hash(i * 7) * 70) * u; if (hash(i * 11) < .35) bush(c, x, y, 34 * u, th.tree2); else palm(c, x, y + 6, h, (hash(i * 9) - .5) * .7, th.tree, t, i + 3); }
    hills(c, W, H, off * .36, b3, amps3, th.near);
    const o3 = off * .36, p3 = 190 * u;
    for (let i = Math.floor((o3 - 60) / p3); i * p3 - o3 < W + 60; i++) { if (hash(i * 6.1 + 5) < .35) continue; const x = i * p3 - o3 + hash(i * 3) * 50, y = hillY(x + o3, b3, amps3); bush(c, x, y + 8, (20 + hash(i * 8) * 20) * u, '#3f9a3a'); }
  }
  function foreJungle(c, th, v) {
    const { W, H, t, u } = v;
    c.save(); c.globalAlpha = .45;
    for (const [x, y, s, r, k] of [[W + 10, -10, 190, 2.3, 0], [W - 70, -30, 160, 2.0, 1.3], [W - 10, 70, 120, 2.6, 2.1], [-10, -16, 170, .75, 3], [60, -34, 140, 1.1, 4.4]]) {
      const sway = Math.sin(t * 1.2 + k) * .04;
      c.save(); c.translate(x, y); c.rotate(r + sway); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(s * .5, -s * .2, s, 0); c.quadraticCurveTo(s * .5, s * .22, 0, 0); c.closePath(); fillc(c, '#1f7d34'); A.line(c, 0, 0, s * .94, 0, 'rgba(255,255,255,.25)', 2 * u); c.restore();
    }
    c.restore();
  }

  // ---- City ----
  function skyline(c, W, H, off, base, pitch, hMin, hMax, col, side, win, litP, seed, u) {
    const i0 = Math.floor(off / pitch) - 1, n = Math.ceil(W / pitch) + 3, lit = new Path2D();
    for (let k = 0; k < n; k++) {
      const i = i0 + k, r1 = hash(i * 3.7 + seed), r2 = hash(i * 5.3 + seed + 9), r3 = hash(i * 7.1 + seed + 3), r4 = hash(i * 2.9 + seed + 5);
      const w = pitch * (.66 + r1 * .3), h = hMin + (hMax - hMin) * r2, x = i * pitch - off + (pitch - w) * r3, y = base - h;
      c.beginPath(); rr(c, x, y, w, h + 60, 5 * u); fillc(c, col);
      c.fillStyle = side; c.fillRect(x + w * .8, y + 3 * u, w * .2, h + 60);
      c.fillStyle = side; c.fillRect(x - 2 * u, y - 4 * u, w + 4 * u, 6 * u);
      if (r4 < .33) { c.beginPath(); c.moveTo(x + w * .5, y - 4 * u); c.lineTo(x + w * .5, y - 30 * u); strk(c, col, 2 * u); circ(c, x + w * .5, y - 31 * u, 2.2 * u); fillc(c, '#ff5a4a'); }
      else if (r4 < .6) { c.beginPath(); rr(c, x + w * .18, y - 20 * u, w * .4, 17 * u, 3 * u); fillc(c, side); c.beginPath(); c.moveTo(x + w * .22, y - 3 * u); c.lineTo(x + w * .22, y - 8 * u); c.moveTo(x + w * .54, y - 3 * u); c.lineTo(x + w * .54, y - 8 * u); strk(c, side, 2 * u); }
      const cols = Math.max(2, Math.floor(w / (17 * u))), rows = Math.floor((h - 18 * u) / (24 * u)), ww = 7.5 * u, wh = 12 * u, gx = (w - cols * ww) / (cols + 1);
      for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) if (hash(i * 13 + r * 7.7 + q * 3.1 + seed) < litP) lit.rect(x + gx + q * (ww + gx), y + 12 * u + r * 24 * u, ww, wh);
    }
    c.fillStyle = win; c.fill(lit);
  }
  function backCity(c, th, v) {
    const { W, H, off, t, u } = v;
    for (let i = 0; i < 3; i++) cloud(c, (((i * .38 + t * .006) % 1.3) - .15) * W - off * .03, H * (.16 + i * .09), H * (.1 + i * .02), th.cloud, th.cloudShade);
    skyline(c, W, H, off * .1, H * .56, 90 * u, 70 * u, 190 * u, '#a47ad0', '#8e63ba', 'rgba(255,230,150,.55)', .25, 1.3, u);
    skyline(c, W, H, off * .22, H * .6, 110 * u, 90 * u, 250 * u, '#7a559f', '#664588', '#ffe27a', .32, 4.1, u);
    hills(c, W, H, off * .34, H * .63, [[H * .02, .006, 1], [H * .012, .017, 3]], '#533a80');
    const o = off * .34, p = 260 * u;
    for (let i = Math.floor(o / p) - 1; i * p - o < W + 60; i++) { if (hash(i * 5.3) < .3) continue; const x = i * p - o + hash(i) * 80, y = hillY(x + o, H * .63, [[H * .02, .006, 1], [H * .012, .017, 3]]); lamp(c, x, y + 4, 92 * u, '#3a2a62', true); if (hash(i * 2.1) < .5) bush(c, x + 56 * u, y + 6, 15 * u, '#43306f'); }
  }
  function foreCity() {}

  // ---- Graveyard ----
  function deadTree(c, x, y, h, col, seed) {
    c.lineCap = 'round'; c.strokeStyle = col;
    const br = (bx, by, len, ang, w, d) => { const ex = bx + Math.cos(ang) * len, ey = by + Math.sin(ang) * len; c.lineWidth = w; c.beginPath(); c.moveTo(bx, by); c.lineTo(ex, ey); c.stroke(); if (d > 0) { br(ex, ey, len * .68, ang - .5 - hash(seed + d) * .4, w * .65, d - 1); br(ex, ey, len * .66, ang + .5 + hash(seed + d + 4) * .4, w * .65, d - 1); } };
    br(x, y, h * .42, -Math.PI / 2 + (hash(seed) - .5) * .2, Math.max(3, h * .07), 3);
  }
  function stone(c, x, y, w, h, col, kind) {
    c.beginPath();
    if (kind === 0) { c.moveTo(x - w / 2, y); c.lineTo(x - w / 2, y - h + w / 2); c.arc(x, y - h + w / 2, w / 2, Math.PI, 0); c.lineTo(x + w / 2, y); c.closePath(); }
    else { c.rect(x - w * .12, y - h, w * .24, h); c.rect(x - w * .38, y - h * .72, w * .76, w * .2); }
    fillc(c, col);
  }
  function backGrave(c, th, v) {
    const { W, H, off, t, u } = v;
    for (let i = 0; i < 46; i++) { const x = hash(i * 3.1) * W, y = hash(i * 7.7) * H * .6, tw = .45 + .55 * Math.abs(Math.sin(t * 1.6 + i)); c.fillStyle = 'rgba(255,255,230,' + (tw * .85).toFixed(2) + ')'; c.fillRect(x, y, 1.6 * u + hash(i) * 1.4, 1.6 * u + hash(i) * 1.4); }
    for (let i = 0; i < 3; i++) cloud(c, (((i * .41 + t * .004) % 1.35) - .2) * W - off * .02, H * (.12 + i * .1), H * (.09 + i * .02), th.cloud, th.cloudShade);
    hills(c, W, H, off * .1, H * .47, [[H * .04, .0045, 2], [H * .02, .012, 1]], th.far);
    // uzak perili ev
    const ho = off * .1, hp = 900 * u;
    for (let i = Math.floor(ho / hp) - 1; i * hp - ho < W + 200; i++) { const x = i * hp - ho + 200 * u, y = hillY(x + ho, H * .47, [[H * .04, .0045, 2], [H * .02, .012, 1]]); c.beginPath(); c.rect(x, y - 70 * u, 90 * u, 80 * u); c.moveTo(x - 8 * u, y - 70 * u); c.lineTo(x + 45 * u, y - 118 * u); c.lineTo(x + 98 * u, y - 70 * u); c.rect(x + 60 * u, y - 130 * u, 14 * u, 40 * u); fillc(c, '#2a2066'); c.fillStyle = '#ffd86a'; c.fillRect(x + 14 * u, y - 52 * u, 10 * u, 14 * u); c.fillRect(x + 58 * u, y - 52 * u, 10 * u, 14 * u); }
    hills(c, W, H, off * .2, H * .53, [[H * .04, .0058, 4], [H * .018, .015, 0]], th.mid);
    const o2 = off * .2, p2 = 230 * u;
    for (let i = Math.floor(o2 / p2) - 1; i * p2 - o2 < W + 60; i++) { if (hash(i * 4.9) < .25) continue; const x = i * p2 - o2 + hash(i) * 70, y = hillY(x + o2, H * .53, [[H * .04, .0058, 4], [H * .018, .015, 0]]); deadTree(c, x, y + 6, (100 + hash(i * 7) * 70) * u, th.tree, i + 1); }
    hills(c, W, H, off * .36, H * .6, [[H * .035, .007, 1], [H * .015, .02, 2]], th.near);
    const o3 = off * .36, p3 = 120 * u; c.fillStyle = th.tree2;
    for (let i = Math.floor(o3 / p3) - 1; i * p3 - o3 < W + 40; i++) { if (hash(i * 3.3 + 1) < .35) continue; const x = i * p3 - o3 + hash(i * 2) * 40, y = hillY(x + o3, H * .6, [[H * .035, .007, 1], [H * .015, .02, 2]]); stone(c, x, y + 6, 20 * u, (28 + hash(i * 5) * 22) * u, th.tree2, hash(i * 9) < .55 ? 0 : 1); }
    // yarasalar
    for (let i = 0; i < 3; i++) { const bx = W * ((t * .045 + i * .37) % 1.2 - .1), by = H * (.2 + i * .07) + Math.sin(t * 2 + i) * 8 * u, fl = Math.sin(t * 14 + i * 2) * 5 * u; c.beginPath(); c.moveTo(bx, by); c.quadraticCurveTo(bx - 8 * u, by - 7 * u - fl, bx - 15 * u, by - 1 * u); c.quadraticCurveTo(bx - 8 * u, by + 1 * u, bx, by + 3 * u); c.quadraticCurveTo(bx + 8 * u, by + 1 * u, bx + 15 * u, by - 1 * u); c.quadraticCurveTo(bx + 8 * u, by - 7 * u - fl, bx, by); fillc(c, '#150f35'); }
  }
  function foreGrave(c, th, v) {
    const { W, H, t } = v;
    for (let i = 0; i < 3; i++) { const y = H * (.78 + i * .08), x = (((t * (6 + i * 3) + i * 300) % (W + 600)) - 300); const gr = c.createLinearGradient(0, y - 30, 0, y + 30); gr.addColorStop(0, 'rgba(180,160,255,0)'); gr.addColorStop(.5, 'rgba(180,160,255,.16)'); gr.addColorStop(1, 'rgba(180,160,255,0)'); c.fillStyle = gr; c.fillRect(x - 300, y - 30, W + 600, 60); }
  }

  // ---- Buz ----
  function peaks(c, W, H, off, base, pitch, hMin, hMax, col, shade, cap, seed, u) {
    const i0 = Math.floor(off / pitch) - 1, n = Math.ceil(W / pitch) + 3;
    for (let k = 0; k < n; k++) {
      const i = i0 + k, r1 = hash(i * 3.7 + seed), r2 = hash(i * 5.3 + seed + 9), r3 = hash(i * 7.1 + seed + 3);
      const w = pitch * (1.05 + r1 * .5), h = hMin + (hMax - hMin) * r2, x = i * pitch - off + pitch * r3 * .5, y = base - h;
      c.beginPath(); c.moveTo(x - w / 2, base + 40); c.lineTo(x - w * .08, y + h * .08); c.lineTo(x, y); c.lineTo(x + w * .14, y + h * .12); c.lineTo(x + w / 2, base + 40); c.closePath(); fillc(c, col);
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + w * .14, y + h * .12); c.lineTo(x + w / 2, base + 40); c.lineTo(x + w * .06, base + 40); c.lineTo(x + w * .02, y + h * .5); c.closePath(); fillc(c, shade);
      const ch = h * .36; c.beginPath(); c.moveTo(x, y); c.lineTo(x - w * .1, y + ch * .9); c.lineTo(x - w * .04, y + ch * .72); c.lineTo(x - w * .015, y + ch); c.lineTo(x + w * .035, y + ch * .74); c.lineTo(x + w * .075, y + ch * .98); c.lineTo(x + w * .14, y + h * .12); c.closePath(); fillc(c, cap);
    }
  }
  function pine(c, x, y, h, col, snow) {
    c.beginPath(); c.rect(x - h * .05, y - h * .16, h * .1, h * .18); fillc(c, '#4a3524');
    for (let k = 0; k < 3; k++) {
      const ty = y - h * (.12 + k * .27), w = h * (.36 - k * .07), th2 = h * .36;
      c.beginPath(); c.moveTo(x, ty - th2); c.lineTo(x + w, ty); c.lineTo(x - w, ty); c.closePath(); fillc(c, col);
      c.beginPath(); c.moveTo(x, ty - th2); c.lineTo(x + w * .52, ty - th2 * .44); c.lineTo(x + w * .2, ty - th2 * .52); c.lineTo(x, ty - th2 * .38); c.lineTo(x - w * .24, ty - th2 * .5); c.lineTo(x - w * .52, ty - th2 * .44); c.closePath(); fillc(c, snow);
    }
  }
  function backIce(c, th, v) {
    const { W, H, off, t, u } = v;
    for (let i = 0; i < 3; i++) cloud(c, (((i * .4 + t * .005) % 1.3) - .15) * W - off * .02, H * (.1 + i * .09), H * (.08 + i * .02), th.cloud, th.cloudShade);
    peaks(c, W, H, off * .08, H * .5, 300 * u, 120 * u, 250 * u, '#bcd8ec', '#93b9d4', '#ffffff', 1.7, u);
    peaks(c, W, H, off * .16, H * .56, 230 * u, 90 * u, 190 * u, '#8fbcd9', '#6b9cc0', '#f2faff', 6.3, u);
    const a2 = [[H * .03, .006, 1], [H * .012, .018, 3]], b2 = H * .62;
    hills(c, W, H, off * .3, b2, a2, '#dbedf8');
    const o2 = off * .3, p2 = 170 * u;
    for (let i = Math.floor(o2 / p2) - 1; i * p2 - o2 < W + 60; i++) { if (hash(i * 4.4) < .3) continue; const x = i * p2 - o2 + hash(i) * 60, y = hillY(x + o2, b2, a2); pine(c, x, y + 6, (60 + hash(i * 3) * 50) * u, th.tree, '#ffffff'); }
    const a3 = [[H * .035, .007, 2], [H * .014, .02, 4]], b3 = H * .68;
    hills(c, W, H, off * .46, b3, a3, '#f1f8fd');
  }

  // ---- Gökyüzü + katmanlar ----
  // Gökyüzü gradyanı, güneş/ay ışıması ve ışınlar hareket etmez: bir kez çizilip tek drawImage ile basılır.
  let skyCache = null;
  function paintStaticSky(c, th, W, H) {
    const g0 = c.createLinearGradient(0, 0, 0, H * .82); g0.addColorStop(0, th.sky[0]); g0.addColorStop(.55, th.sky[1]); g0.addColorStop(1, th.sky[2]); c.fillStyle = g0; c.fillRect(0, 0, W, H);
    if (th.id === 'jungle') {
      const sx = W * .8, sy = H * .22, sr = H * .1;
      const gr = c.createRadialGradient(sx, sy, sr * .3, sx, sy, sr * 5); gr.addColorStop(0, 'rgba(255,252,200,.95)'); gr.addColorStop(1, 'rgba(255,252,200,0)'); c.fillStyle = gr; c.fillRect(0, 0, W, H);
      circ(c, sx, sy, sr); fillc(c, '#fffbd0');
      c.save(); c.globalAlpha = .1; c.fillStyle = '#ffffff';
      for (let i = 0; i < 6; i++) { const a = Math.PI * .45 + i * .22; c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx + Math.cos(a) * W * 1.3 - 40, sy + Math.sin(a) * W * 1.3); c.lineTo(sx + Math.cos(a) * W * 1.3 + 40, sy + Math.sin(a) * W * 1.3); c.closePath(); c.fill(); }
      c.restore();
    } else if (th.id === 'city') {
      const sx = W * .72, sy = H * .56, sr = H * .13;
      const gr = c.createRadialGradient(sx, sy, sr * .4, sx, sy, sr * 3.2); gr.addColorStop(0, 'rgba(255,240,160,.85)'); gr.addColorStop(1, 'rgba(255,200,140,0)'); c.fillStyle = gr; c.fillRect(0, 0, W, H);
      circ(c, sx, sy, sr); fillc(c, '#fff0a0');
    } else if (th.id === 'ice') {
      const sx = W * .78, sy = H * .3, sr = H * .07;
      const gr = c.createRadialGradient(sx, sy, sr * .4, sx, sy, sr * 5); gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, W, H);
      circ(c, sx, sy, sr); fillc(c, '#ffffff');
      // kutup ışığı (aurora) bantları
      c.save(); c.globalAlpha = .26;
      for (const [y0, col, amp] of [[.16, '#6dffc6', .05], [.24, '#9d8cff', .04], [.31, '#6dd6ff', .035]]) {
        const gr2 = c.createLinearGradient(0, H * (y0 - .1), 0, H * (y0 + .1)); gr2.addColorStop(0, 'rgba(255,255,255,0)'); gr2.addColorStop(.5, col); gr2.addColorStop(1, 'rgba(255,255,255,0)');
        c.beginPath(); c.moveTo(0, H * y0); for (let x = 0; x <= W; x += 24) c.lineTo(x, H * y0 + Math.sin(x * .006 + y0 * 9) * H * amp); for (let x = W; x >= 0; x -= 24) c.lineTo(x, H * (y0 + .12) + Math.sin(x * .005 + y0 * 7) * H * amp * .8); c.closePath(); c.fillStyle = gr2; c.fill();
      }
      c.restore();
    } else {
      const mx = W * .74, my = H * .24, mr = H * .15;
      const gr = c.createRadialGradient(mx, my, mr * .6, mx, my, mr * 3.6); gr.addColorStop(0, 'rgba(255,245,190,.5)'); gr.addColorStop(1, 'rgba(255,245,190,0)'); c.fillStyle = gr; c.fillRect(0, 0, W, H);
      circ(c, mx, my, mr); fillc(c, '#fff3b8');
      for (const [dx, dy, r] of [[-.35, -.2, .2], [.3, .15, .26], [-.1, .4, .13], [.42, -.3, .1]]) { circ(c, mx + dx * mr, my + dy * mr, r * mr); fillc(c, 'rgba(230,200,120,.6)'); }
    }
  }
  function drawBackdrop(c, th, v) {
    const { W, H, t } = v, dpr = v.dpr || 1, key = th.id + '|' + W + '|' + H + '|' + dpr;
    if (!skyCache || skyCache.key !== key) {
      if (typeof document === 'undefined') { paintStaticSky(c, th, W, H); skyCache = null; }
      else {
        const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(W * dpr)); cv.height = Math.max(1, Math.round(H * dpr));
        const k = cv.getContext('2d'); k.scale(dpr, dpr); paintStaticSky(k, th, W, H); skyCache = { key, cv };
      }
    }
    if (skyCache) c.drawImage(skyCache.cv, 0, 0, W, H);
    if (th.id === 'jungle') {
      for (let i = 0; i < 5; i++) cloud(c, (((i * .27 + t * (.004 + i * .0008)) % 1.4) - .2) * W - v.off * (.02 + i * .004), H * (.1 + (i % 3) * .1), H * (.07 + (i % 2) * .03), th.cloud, th.cloudShade);
      backJungle(c, th, v);
    } else if (th.id === 'city') backCity(c, th, v);
    else if (th.id === 'ice') backIce(c, th, v);
    else backGrave(c, th, v);
  }
  function drawForeground(c, th, v) { if (th.id === 'jungle') foreJungle(c, th, v); else if (th.id === 'grave') foreGrave(c, th, v); }

  // ---- Arazi: kaya + çimen bandı (dünya koordinatlarında) ----
  function stonePath(c, cx, cy, rx, ry, seed) {
    c.beginPath();
    for (let k = 0; k < 8; k++) { const a = k * TAU / 8 + .2, rad = 1 + (hash(seed + k * 1.3) - .5) * .3, x = cx + Math.cos(a) * rx * rad, y = cy + Math.sin(a) * ry * rad; k ? c.lineTo(x, y) : c.moveTo(x, y); }
    c.closePath();
  }
  // Kaldırım taşı dokusu bir kez çizilip desen (pattern) olarak önbelleğe alınır: her karede yüzlerce taş çizmek yerine tek dolgu.
  const rockPats = {};
  function rockPattern(c, th) {
    if (rockPats[th.id]) return rockPats[th.id];
    const cw = 76, rowH = 36, rows = 8, PW = cw * 8, PH = rowH * rows;
    const RES = (typeof CanvasPattern !== 'undefined' && CanvasPattern.prototype.setTransform) ? 2 : 1;
    const o = document.createElement('canvas'); o.width = PW * RES; o.height = PH * RES;
    const k = o.getContext('2d'); k.scale(RES, RES); k.fillStyle = th.rock[2]; k.fillRect(0, 0, PW, PH);
    for (let d = 0; d < rows; d++) {
      const off = (d % 2) * cw * .5;
      for (let i = -1; i <= PW / cw; i++) {
        const seed = (((i % 8) + 8) % 8) * 7.31 + d * 13.17, cx = i * cw + off + (hash(seed) - .5) * 14, cy = d * rowH + rowH * .5 + (hash(seed + 2) - .5) * 8;
        const rx = cw * (.5 + hash(seed + 4) * .1), ry = rowH * (.52 + hash(seed + 6) * .12), col = th.rock[Math.floor(hash(seed + 8) * 3)];
        for (const [ox, oy] of [[0, 0], [PW, 0], [-PW, 0], [0, PH], [0, -PH], [PW, PH], [-PW, -PH], [PW, -PH], [-PW, PH]]) {
          const x = cx + ox, y = cy + oy;
          if (x + rx * 1.3 < 0 || x - rx * 1.3 > PW || y + ry * 1.3 < 0 || y - ry * 1.3 > PH) continue;
          stonePath(k, x, y, rx, ry, seed); k.fillStyle = col; k.fill(); strk(k, th.rockInk, 2.4);
          k.beginPath(); k.arc(x - rx * .06, y - ry * .1, ry * .66, Math.PI * 1.08, Math.PI * 1.58); strk(k, th.rockHi, 2.6);
        }
      }
    }
    const pat = c.createPattern(o, 'repeat');
    if (RES === 2) pat.setTransform(new DOMMatrix([.5, 0, 0, .5, 0, 0]));
    return (rockPats[th.id] = pat);
  }
  const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')'; };
  function terrain(c, th, T, x0, x1, yb) {
    const step = 10, pts = [];
    for (let x = x0 - step; x <= x1 + step * 2; x += step) pts.push([x, T(x)]);
    c.beginPath(); c.moveTo(pts[0][0], yb); pts.forEach(([x, y]) => c.lineTo(x, y + 4)); c.lineTo(pts[pts.length - 1][0], yb); c.closePath();
    c.fillStyle = (typeof document !== 'undefined') ? rockPattern(c, th) : th.rock[1]; c.fill();
    // derinlik gölgesi (dünya koordinatına sabit, titremez)
    const dg = c.createLinearGradient(0, 430, 0, 800); dg.addColorStop(0, rgba(th.deep, 0)); dg.addColorStop(1, rgba(th.deep, .82)); c.fillStyle = dg; c.fill();
    // çimen bandı
    const band = (w, col, dy) => { c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y + dy) : c.moveTo(x, y + dy)); strk(c, col, w); };
    band(23, th.grass.edge, 8); band(18, th.grass.dark, 4); band(13.5, th.grass.mid, 1.6); band(5, th.grass.hi, -2);
    // çimen püskülleri ve çiçekler
    const gp = 44, gi0 = Math.floor(x0 / gp) - 1;
    for (let i = gi0; i * gp < x1 + gp; i++) {
      const x = i * gp + hash(i * 1.7) * 30, y = T(x) - 2, h = 6 + hash(i * 3.3) * 6, lean = (hash(i * 5.1) - .5) * 5;
      c.beginPath(); c.moveTo(x - 3, y + 2); c.lineTo(x - 2 + lean, y - h); c.lineTo(x, y + 1); c.lineTo(x + 2 + lean * 1.4, y - h * 1.15); c.lineTo(x + 3.4, y + 2); c.closePath(); fillc(c, th.grass.mid); strk(c, th.grass.dark, 1);
      const fr = hash(i * 9.7);
      if (th.id === 'ice') { if (fr > .84) { const fx = x + 10, fy = T(fx) - 3, hh = 7 + hash(i * 2.1) * 8; c.beginPath(); c.moveTo(fx - 3.4, fy + 1); c.lineTo(fx - 1, fy - hh); c.lineTo(fx + 1.2, fy - hh * .55); c.lineTo(fx + 3.6, fy - hh * .8); c.lineTo(fx + 4, fy + 1); c.closePath(); fillc(c, lg(c, fx - 3, fy - hh, fx + 4, fy, '#effcff', '#69b9e0')); strk(c, '#2a6a8a', 1); } }
      else if (fr > .86) { const fx = x + 10, fy = T(fx) - 2; A.line(c, fx, fy + 1, fx, fy - 9, th.grass.dark, 1.4); circ(c, fx, fy - 10, 2.8); fillc(c, th.id === 'grave' ? '#ffd6ff' : th.id === 'city' ? '#fff3c0' : '#ffffff'); circ(c, fx, fy - 10, 1.2); fillc(c, '#ffc928'); }
      else if (fr < .08 && th.id !== 'ice') { const fx = x + 12, fy = T(fx) - 2; c.beginPath(); c.arc(fx, fy, 5, Math.PI, 0); c.closePath(); fillc(c, '#ff5a4a'); strk(c, '#7a1410', 1); circ(c, fx - 1.6, fy - 2.4, .9); fillc(c, '#fff'); }
    }
  }

  g.Scenery = { THEMES, themeForWorld, drawBackdrop, drawForeground, terrain, cloud };
})(typeof window !== 'undefined' ? window : globalThis);
