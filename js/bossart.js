// Çelik Yol v13 — boss çizimleri (Canvas 2D, çizgi film stili). Mantık: bosses.js
(function (g) {
  'use strict';
  const A = g.Art, TAU = A.TAU, INK = A.INK, hash = A.hash, circ = A.circ, fillc = A.fillc, strk = A.strk, lg = A.lg, rr = A.rr, star = A.star, FONT = A.FONT;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
  const INKB = '#1d2a0c';

  const PAL = {
    butcher: { skin: ['#d6b596', '#8c6a52'], shirt: ['#ece8dc', '#a8a396'], pants: '#4a3d33', shoe: '#1f1812', eye: '#ff5a3a', glow: 'rgba(255,110,70,.4)', ink: '#3a2418' },
    titan:   { skin: ['#93a483', '#4c5a44'], shirt: ['#6a5238', '#2e241a'], pants: '#3b3024', shoe: '#14100c', eye: '#ff8a2a', glow: 'rgba(255,160,60,.4)', ink: INKB },
    king:    { skin: ['#9cc275', '#4b6d31'], shirt: ['#7a3a96', '#34143f'], pants: '#2d2238', shoe: '#120c18', eye: '#8dff4a', glow: 'rgba(150,255,80,.42)', ink: INKB },
    yeti:    { skin: ['#bcd9ec', '#7aa0bd'], shirt: ['#f4f9fc', '#a8c2d6'], pants: '#e6f1f8', shoe: '#8fb0c8', eye: '#4ad7ff', glow: 'rgba(90,220,255,.45)', ink: '#2a4b66' },
    iceking: { skin: ['#a9def0', '#4f93b5'], shirt: ['#3a7cae', '#16384f'], pants: '#1e405c', shoe: '#0c1d2b', eye: '#e6fbff', glow: 'rgba(190,245,255,.5)', ink: '#10304a' },
  };

  function limb(c, pts, w, col, ink) {
    c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.lineCap = 'round'; c.lineJoin = 'round';
    c.strokeStyle = ink; c.lineWidth = w + 2.4; c.stroke(); c.strokeStyle = col; c.lineWidth = w; c.stroke();
  }
  // İki kemikli kol: omuzdan ele; dirsek aşağı/öne bükülür.
  function arm(c, sx, sy, hx, hy, L1, L2, w, col, ink) {
    const dx = hx - sx, dy = hy - sy; let d = Math.hypot(dx, dy); const mx = L1 + L2 - .6;
    if (d > mx) { hx = sx + dx / d * mx; hy = sy + dy / d * mx; d = mx; } if (d < 4) d = 4;
    const a = Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1)), th = Math.atan2(hy - sy, hx - sx) + a;
    limb(c, [[sx, sy], [sx + Math.cos(th) * L1, sy + Math.sin(th) * L1], [hx, hy]], w, col, ink);
    return [hx, hy];
  }
  const ease = u => u * u * (3 - 2 * u);

  // ---------- Silahlar (kavrama noktası orijin, +x silahın ucu) ----------
  function weapon(c, kind, t) {
    if (kind === 'butcher') {
      c.beginPath(); rr(c, -9, -2.6, 22, 5.2, 2); fillc(c, '#7a4a22'); strk(c, INK.wood, 1.4);
      c.beginPath(); c.moveTo(12, -9); c.lineTo(36, -11); c.quadraticCurveTo(42, 0, 36, 10); c.lineTo(12, 8); c.closePath(); fillc(c, lg(c, 12, -11, 12, 10, '#f2f5f6', '#7d878e')); strk(c, INK.steel, 1.6);
      c.beginPath(); c.arc(20, -2, 2.2, 0, TAU); fillc(c, INK.steel); c.fillStyle = 'rgba(150,20,14,.7)'; c.beginPath(); c.moveTo(24, 2); c.quadraticCurveTo(30, 8, 36, 3); c.lineTo(38, 8); c.lineTo(26, 9); c.closePath(); c.fill();
    } else if (kind === 'titan') {
      c.beginPath(); rr(c, -14, -2.2, 62, 4.4, 2); fillc(c, '#9a6a38'); strk(c, INK.wood, 1.4);
      c.beginPath(); c.arc(-14, 0, 5, -1.2, 1.2); strk(c, INK.wood, 2.6);
      c.beginPath(); c.moveTo(46, -9.5); c.quadraticCurveTo(56, -12, 72, -6); c.lineTo(76, 0); c.lineTo(72, 6); c.quadraticCurveTo(56, 12, 46, 9.5); c.closePath(); fillc(c, lg(c, 46, -10, 46, 10, '#f1f3f4', '#6a727a', '#aab2b8')); strk(c, INK.steel, 1.6);
      c.fillStyle = 'rgba(110,70,30,.5)'; c.beginPath(); c.arc(60, 2, 4, 0, TAU); c.fill();
    } else if (kind === 'king') {
      c.beginPath(); rr(c, -12, -2.2, 56, 4.4, 2); fillc(c, '#d9c58a'); strk(c, '#4a3b16', 1.4);
      for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(34 + i * 2, -3 + (i % 2) * 6); c.lineTo(38 + i * 3, -9 + (i % 2) * 18); c.lineTo(41 + i * 2, -3 + (i % 2) * 6); c.closePath(); fillc(c, '#f3ecd0'); strk(c, '#4a3b16', .9); }
      const pulse = .85 + Math.sin(t * 5) * .15;
      circ(c, 52, 0, 15 * pulse); fillc(c, 'rgba(140,255,80,.28)'); circ(c, 52, 0, 9); fillc(c, lg(c, 46, -8, 58, 8, '#d6ffb0', '#2f9a1c')); strk(c, '#1c4a10', 1.4);
      c.fillStyle = '#143a0a'; c.beginPath(); c.ellipse(49.5, -1.6, 1.8, 2.4, 0, 0, TAU); c.ellipse(54.5, -1.6, 1.8, 2.4, 0, 0, TAU); c.fill(); c.fillRect(50.4, 2.6, 3.2, 2);
    } else if (kind === 'yeti') {
      c.beginPath(); c.moveTo(-10, -3); c.lineTo(32, -7); c.quadraticCurveTo(52, -16, 56, 0); c.quadraticCurveTo(52, 16, 32, 7); c.lineTo(-10, 3); c.closePath(); fillc(c, lg(c, -10, 0, 56, 0, '#8d6a4a', '#e8f7ff', '#b9d7e8')); strk(c, '#2a4b66', 1.6);
      c.fillStyle = '#e8fbff'; for (const [x, y, h] of [[40, -9, -9], [48, -11, -8], [44, 9, 9], [52, 11, 8]]) { c.beginPath(); c.moveTo(x - 3, y); c.lineTo(x + 1, y + h); c.lineTo(x + 3, y); c.closePath(); c.fill(); c.strokeStyle = '#2a4b66'; c.lineWidth = .9; c.stroke(); }
    } else { // iceking: kristal asa
      c.beginPath(); rr(c, -12, -2.2, 50, 4.4, 2); fillc(c, '#7fb6d6'); strk(c, '#10304a', 1.4);
      const pulse = .9 + Math.sin(t * 4) * .1;
      circ(c, 50, 0, 17 * pulse); fillc(c, 'rgba(180,245,255,.3)');
      for (const [a, h, w] of [[-.55, 22, 6], [0, 30, 8], [.55, 22, 6]]) { c.save(); c.translate(44, 0); c.rotate(a); c.beginPath(); c.moveTo(0, -w); c.lineTo(h, 0); c.lineTo(0, w); c.lineTo(-5, 0); c.closePath(); fillc(c, lg(c, 0, -w, h, w, '#effcff', '#4fb4de', '#a8e8fa')); strk(c, '#10304a', 1.3); c.restore(); }
    }
  }

  // ---------- Poz hesabı ----------
  function pose(b, t) {
    const sw = Math.sin(b.ph), idle = Math.sin(t * 2.3 + b.seed), moving = b.moving;
    const P = { fx: 18 + sw * 4 * (moving ? 1 : .2), fy: -27 + idle * 1.4, bx: 9 - sw * 4 * (moving ? 1 : .2), by: -29 + idle, wa: 1.05, lean: b.lean || 0, head: 0, mouth: 0, crouch: 0, dizzy: 0 };
    const u = b.windT ? clamp(1 - b.st / b.windT, 0, 1) : 0, e = ease(u);
    if (b.state === 'wind') {
      switch (b.move) {
        case 'swing': P.fx = lerp(P.fx, -12, e); P.fy = lerp(P.fy, -80, e); P.bx = lerp(P.bx, -4, e); P.by = lerp(P.by, -74, e); P.wa = lerp(1.05, -2.25, e); P.lean = -.25 * e; break;
        case 'charge': P.lean = .75 * e; P.crouch = 5 * e; P.fx = lerp(P.fx, -8, e); P.fy = lerp(P.fy, -30, e); P.bx = lerp(P.bx, -10, e); P.by = lerp(P.by, -26, e); P.wa = lerp(1.05, -.6, e); break;
        case 'slam': P.crouch = 7 * e; P.fx = lerp(P.fx, 6, e); P.fy = lerp(P.fy, -90, e); P.bx = lerp(P.bx, 0, e); P.by = lerp(P.by, -88, e); P.wa = lerp(1.05, -1.75, e); break;
        case 'rock': case 'snow': P.fx = lerp(P.fx, 4, e); P.fy = lerp(P.fy, -88, e); P.bx = lerp(P.bx, 12, e); P.by = lerp(P.by, -84, e); P.lean = -.12 * e; break;
        case 'summon': case 'shards': P.fx = lerp(P.fx, 14, e); P.fy = lerp(P.fy, -90, e); P.bx = lerp(P.bx, 2, e); P.by = lerp(P.by, -82, e); P.wa = lerp(1.05, -1.5, e); P.head = -.25 * e; break;
        case 'breath': P.head = -.38 * e; P.mouth = e; P.fx = lerp(P.fx, 28, e); P.fy = lerp(P.fy, -50, e); P.bx = lerp(P.bx, -24, e); P.by = lerp(P.by, -50, e); break;
        case 'spit': P.head = -.25 * e; P.mouth = e; break;
      }
    } else if (b.state === 'act') {
      if (b.move === 'swing') { const phi = lerp(-2.25, 1.15, b.swingU * b.swingU); P.fx = 3 + Math.cos(phi) * 38; P.fy = -52 + Math.sin(phi) * 38; P.bx = P.fx - 5; P.by = P.fy + 2; P.wa = phi + .08; P.lean = .3 * b.swingU; }
      else if (b.move === 'charge') { P.lean = 1; P.fx = -10; P.fy = -34 + sw * 3; P.bx = -14; P.by = -30; P.wa = -.5; P.crouch = 3; }
      else if (b.move === 'slam') { P.fx = 6; P.fy = -92; P.bx = 0; P.by = -90; P.wa = -1.75; }
      else if (b.move === 'breath') { P.head = -.3; P.mouth = 1; P.fx = 28; P.fy = -48; P.bx = -24; P.by = -48; }
    } else if (b.state === 'recover') {
      if (b.move === 'slam') { P.fx = 26; P.fy = -4; P.bx = 22; P.by = -6; P.wa = 1.4; P.crouch = 5; }
      else if (b.move === 'swing') { P.fx = 38; P.fy = -14; P.bx = 32; P.by = -16; P.wa = 1.22; P.lean = .3; }
      else if (b.move === 'rock' || b.move === 'snow') { P.fx = 30; P.fy = -64; P.wa = 0; }
      else if (b.move === 'summon' || b.move === 'shards') { P.fx = 12; P.fy = -86; P.wa = -1.5; }
    } else if (b.state === 'stun') { P.head = .35; P.lean = .25; P.fx = 14; P.fy = -14; P.bx = 8; P.by = -14; P.dizzy = 1; }
    else if (b.state === 'roar') { P.fx = 28; P.fy = -76; P.bx = -22; P.by = -76; P.head = -.38; P.mouth = 1; }
    return P;
  }

  // ---------- İri zombi ----------
  function brute(c, b, t) {
    const d = b.def, P = PAL[b.type] || PAL.titan, ink = P.ink, po = pose(b, t), sw = Math.sin(b.ph);
    const fat = b.type === 'butcher', fur = b.type === 'yeti', king = b.type === 'king', ice = b.type === 'iceking', tit = b.type === 'titan';
    const hipY = -26, shY = -52, bw = fat ? 20 : fur ? 19 : 15.5, headR = fat ? 12.5 : 11.2, headY = -64 + po.crouch * .2;
    c.save(); c.scale(b.dir < 0 ? -d.scale : d.scale, d.scale);
    if (b.hurt > 0) c.translate(Math.sin(t * 70) * b.hurt * 4, 0);
    const wob = (b.moving ? Math.abs(sw) * 1.8 : Math.sin(t * 2.3) * .5);
    c.translate(0, -wob + po.crouch * .4);
    // gölge
    // pelerin (arkada)
    if (king || ice) {
      const sway = Math.sin(t * 2 + b.seed) * 3 - (b.moving ? 4 : 0) - po.lean * 5;
      c.beginPath(); c.moveTo(-6, shY + 2); c.quadraticCurveTo(-26 + sway, shY + 20, -24 + sway, -3); c.lineTo(-17 + sway, -1); c.lineTo(-12 + sway * .6, -6); c.lineTo(-4, -4); c.lineTo(4, shY + 6); c.closePath();
      fillc(c, lg(c, -26, shY, 0, 0, king ? '#8a3fae' : '#5aaedc', king ? '#2a0f36' : '#17405e')); strk(c, ink, 1.6);
      c.strokeStyle = king ? '#ffd23a' : '#d6f6ff'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-17 + sway, -1); c.lineTo(-12 + sway * .6, -6); c.lineTo(-4, -4); c.stroke();
    }
    // arka kol
    arm(c, -2, shY + 2, po.bx, po.by, 18, 18, fat ? 9 : 8, P.skin[1], ink);
    // bacaklar
    for (const [hx, f] of [[-5.5, -1], [5.5, 1]]) {
      const amp = b.state === 'act' && b.move === 'charge' ? 12 : 8, fx = hx + sw * amp * f * (b.moving ? 1 : .12), fy = -Math.max(0, sw * f) * 5 * (b.moving ? 1 : 0);
      limb(c, [[hx, hipY], [(hx + fx) / 2, (hipY + fy) / 2 + 2], [fx, fy]], fat ? 10.5 : 9.5, P.pants, ink);
      c.beginPath(); c.ellipse(fx + 3, fy + .6, 9.6, 4.6, 0, 0, TAU); fillc(c, P.shoe); strk(c, ink, 1.3);
      if (fur) { c.fillStyle = '#fff'; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(fx - 5 + i * 5, fy - 1); c.lineTo(fx - 3 + i * 5, fy - 6); c.lineTo(fx - 1 + i * 5, fy - 1); c.fill(); } }
    }
    // üst gövde: kalça etrafında öne eğilir
    c.save(); c.translate(0, hipY); c.rotate(po.lean * .24); c.translate(0, -hipY);
    // gövde
    c.beginPath();
    if (fat) c.ellipse(1, (shY + hipY) / 2 - 2, bw, (hipY - shY) / 2 + 8, 0, 0, TAU); else rr(c, -bw, shY - 5, bw * 2, hipY - shY + 9, 8);
    fillc(c, lg(c, -bw, shY, bw, hipY, P.shirt[0], P.shirt[1])); strk(c, ink, 1.9);
    if (fat) { // önlük + kan lekeleri
      c.fillStyle = 'rgba(176,28,20,.72)'; for (const [x, y, r] of [[-6, -44, 3.4], [6, -36, 2.6], [-2, -30, 3.8], [9, -46, 2]]) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
      c.strokeStyle = '#8c8574'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(-9, shY - 2); c.lineTo(-4, shY + 14); c.moveTo(11, shY - 2); c.lineTo(6, shY + 14); c.stroke();
      c.beginPath(); c.moveTo(-bw + 2, -33); c.lineTo(bw - 2, -33); strk(c, '#5a3a22', 3);
    }
    if (tit) { // mont, kemer ve tokası
      c.beginPath(); c.moveTo(-bw, shY + 2); c.lineTo(-bw - 3, hipY + 6); c.lineTo(-bw + 7, hipY + 4); c.lineTo(-4, shY + 6); c.closePath(); fillc(c, '#3b2d1d'); strk(c, ink, 1.4);
      c.beginPath(); rr(c, -bw, -37, bw * 2, 5, 2); fillc(c, '#2a1d12'); strk(c, ink, 1.1); c.beginPath(); rr(c, -4.5, -38.4, 9, 8, 2); fillc(c, '#ffd23a'); strk(c, '#6a4c0c', 1.2);
      for (const y of [-50, -44]) { circ(c, 7, y, 1.6); fillc(c, '#ffd23a'); }
    }
    if (king) { // cüppe, altın kenar, kürk yaka
      c.strokeStyle = '#ffd23a'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(-4, shY - 4); c.lineTo(-4, hipY + 3); c.moveTo(6, shY - 4); c.lineTo(6, hipY + 3); c.stroke();
      c.beginPath(); c.ellipse(1, shY - 3, bw + 3, 6, 0, 0, TAU); fillc(c, '#f4f0e6'); strk(c, ink, 1.3); c.fillStyle = '#1b1b1b'; for (const x of [-9, -3, 4, 10]) { c.beginPath(); c.arc(x, shY - 3 + (x % 2), 1.3, 0, TAU); c.fill(); }
      circ(c, 1, -42, 3.2); fillc(c, '#7dff4a'); strk(c, '#2a6a10', 1);
    }
    if (fur) { // tüy püskülleri
      c.fillStyle = P.shirt[0]; for (let i = 0; i < 9; i++) { const y = shY + i * 3.4, s2 = i % 2 ? 1 : -1; c.beginPath(); c.moveTo(s2 * bw, y); c.lineTo(s2 * (bw + 6 + (i % 3) * 1.4), y + 3); c.lineTo(s2 * bw, y + 5); c.closePath(); c.fill(); c.strokeStyle = ink; c.lineWidth = .9; c.stroke(); }
      circ(c, 2, -42, 7); fillc(c, 'rgba(120,200,240,.45)');
    }
    if (ice) { // buz zırhı
      c.beginPath(); c.moveTo(-bw + 2, shY); c.lineTo(0, shY - 6); c.lineTo(bw - 2, shY); c.lineTo(bw - 5, -36); c.lineTo(0, -30); c.lineTo(-bw + 5, -36); c.closePath(); fillc(c, lg(c, -bw, shY, bw, -30, '#effcff', '#4fb4de', '#a8e8fa')); strk(c, ink, 1.4);
      const pulse = .6 + Math.sin(t * 4) * .3; circ(c, 0, -42, 5); fillc(c, 'rgba(255,255,255,' + pulse + ')');
      for (const sx of [-1, 1]) { c.beginPath(); c.moveTo(sx * (bw - 2), shY + 2); c.lineTo(sx * (bw + 9), shY - 8); c.lineTo(sx * (bw + 3), shY + 8); c.closePath(); fillc(c, '#bff2ff'); strk(c, ink, 1.2); }
    }
    // kafa
    c.save(); c.translate(5, headY); c.rotate(po.head);
    if (tit) { c.beginPath(); c.moveTo(-headR - 1.4, -1); c.quadraticCurveTo(-headR - 1, -headR * 1.8, 2, -headR * 1.75); c.quadraticCurveTo(headR + 3, -headR * 1.6, headR + 2.6, -1); c.closePath(); fillc(c, lg(c, 0, -headR * 1.8, 0, 0, '#f0d36a', '#8a6a18')); strk(c, ink, 1.6); }
    circ(c, -headR * .75, 1, 3.8); fillc(c, P.skin[1]); strk(c, ink, 1.3);
    c.beginPath(); c.ellipse(0, 0, headR * 1.05, headR, 0, 0, TAU); fillc(c, lg(c, -headR, -headR, headR, headR, P.skin[0], P.skin[1])); strk(c, ink, 1.9);
    if (fur) { c.fillStyle = P.shirt[0]; for (let i = 0; i < 6; i++) { const a = -2.6 + i * .5; c.beginPath(); c.moveTo(Math.cos(a) * headR, Math.sin(a) * headR); c.lineTo(Math.cos(a) * (headR + 6), Math.sin(a) * (headR + 6)); c.lineTo(Math.cos(a + .35) * headR, Math.sin(a + .35) * headR); c.closePath(); c.fill(); c.strokeStyle = ink; c.lineWidth = .9; c.stroke(); } }
    // gözler (parlayan)
    const ex = [[-1.2, -1.4], [headR * .52, -1.8]];
    for (const [x, y] of ex) { c.save(); c.globalCompositeOperation = 'lighter'; circ(c, x, y, 6.4); fillc(c, P.glow); c.restore(); c.beginPath(); c.ellipse(x, y, 3.6, 2.9, 0, 0, TAU); fillc(c, '#14100a'); circ(c, x + .6, y, 1.9); fillc(c, P.eye); }
    c.strokeStyle = ink; c.lineWidth = 2; c.lineCap = 'round'; c.beginPath(); c.moveTo(-6.4, -6.6); c.lineTo(2.4, -3.6); c.moveTo(3.6, -4); c.lineTo(10.6, -7.6); c.stroke();
    // ağız
    const open = Math.max(po.mouth, b.state === 'act' && b.move === 'charge' ? 1 : 0);
    if (open > .05) { c.beginPath(); c.ellipse(2.4, headR * .5, headR * .6, 2 + open * 5, 0, 0, TAU); fillc(c, '#3b0f0a'); strk(c, ink, 1.2); c.fillStyle = '#efe6c4'; c.fillRect(-1, headR * .5 - 3, 2.4, 3); c.fillRect(5.6, headR * .5 - 3, 2.4, 3); if (b.flame > .05) { c.fillStyle = ice ? 'rgba(190,245,255,.85)' : 'rgba(255,150,40,.9)'; c.beginPath(); c.moveTo(6, headR * .5); c.lineTo(34 + Math.sin(t * 40) * 5, headR * .5 - 8); c.lineTo(48, headR * .5 + 2); c.lineTo(34, headR * .5 + 10); c.closePath(); c.fill(); } }
    else { c.beginPath(); c.moveTo(-3, headR * .52); c.quadraticCurveTo(3, headR * .72, 9, headR * .46); strk(c, ink, 1.6); c.fillStyle = '#efe6c4'; c.fillRect(-.4, headR * .46, 2.2, 3.4); c.fillRect(5, headR * .42, 2.2, 3.4); }
    // başlık / taç
    if (fat) { c.beginPath(); rr(c, -9, -headR - 12, 20, 14, 3); fillc(c, '#f6f3ea'); strk(c, ink, 1.4); c.beginPath(); rr(c, -11, -headR - 1.6, 24, 4.6, 2); fillc(c, '#e9e5d8'); strk(c, ink, 1.2); c.fillStyle = 'rgba(176,28,20,.7)'; c.beginPath(); c.arc(-2, -headR - 7, 2.4, 0, TAU); c.arc(5, -headR - 5, 1.6, 0, TAU); c.fill(); }
    if (tit) { c.beginPath(); rr(c, -3, -headR - 4, 10, 6, 2); fillc(c, '#fff2a8'); strk(c, ink, 1.1); const bm = .6 + Math.sin(t * 3) * .1; c.save(); c.globalCompositeOperation = 'lighter'; c.beginPath(); c.moveTo(7, -headR - 1); c.lineTo(60, -headR - 24); c.lineTo(60, -headR + 18); c.closePath(); fillc(c, 'rgba(255,240,170,' + (.12 * bm) + ')'); c.restore(); }
    if (king) { c.beginPath(); c.moveTo(-9, -headR + 1); c.lineTo(-10, -headR - 11); c.lineTo(-5, -headR - 5); c.lineTo(0, -headR - 13); c.lineTo(5, -headR - 5); c.lineTo(10, -headR - 11); c.lineTo(10, -headR + 1); c.closePath(); fillc(c, lg(c, 0, -headR - 13, 0, -headR, '#fff0a0', '#d9a21a')); strk(c, '#5a3d06', 1.4); for (const x of [-5, 0, 5]) { circ(c, x, -headR - 3, 1.6); fillc(c, '#5cff3a'); } }
    if (ice) { for (const [x, h, w] of [[-8, 11, 3.4], [-2, 16, 4], [5, 12, 3.4]]) { c.beginPath(); c.moveTo(x - w, -headR + 1); c.lineTo(x, -headR - h); c.lineTo(x + w, -headR + 1); c.closePath(); fillc(c, lg(c, x, -headR - h, x, -headR, '#effcff', '#4fb4de')); strk(c, ink, 1.2); } }
    if (b.state === 'stun') { for (let i = 0; i < 3; i++) { const a = t * 6 + i * 2.1; star(c, Math.cos(a) * 14, -headR - 10 + Math.sin(a) * 3, 4, a, '#ffd23a', '#7a5a08', 1); } }
    c.restore();
    c.restore();
    // ön kol + silah (gövde dönüşünün dışında; el hedefleri zaten dünya konumunda)
    c.save(); c.translate(0, hipY); c.rotate(po.lean * .24); c.translate(0, -hipY);
    const hand = arm(c, 4, shY + 1, po.fx, po.fy, 19, 19, fat ? 9.4 : 8.6, P.skin[0], ink);
    c.save(); c.translate(hand[0], hand[1]); c.rotate(po.wa);
    if (b.state === 'wind' && (b.move === 'rock' || b.move === 'snow')) { c.rotate(-po.wa); c.translate(0, -16); if (b.move === 'rock') { c.beginPath(); c.moveTo(-8, 12); c.lineTo(-8, -6); c.quadraticCurveTo(-8, -15, 0, -15); c.quadraticCurveTo(8, -15, 8, -6); c.lineTo(8, 12); c.closePath(); fillc(c, lg(c, -8, -15, 8, 12, '#c2c8cc', '#6b737a')); strk(c, INK.steel, 1.5); c.strokeStyle = '#4a5258'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(0, -9); c.lineTo(0, 0); c.moveTo(-4, -5); c.lineTo(4, -5); c.stroke(); } else { circ(c, 0, 0, 12); fillc(c, lg(c, -9, -9, 9, 9, '#ffffff', '#9fc3dc')); strk(c, '#2a4b66', 1.5); } }
    else weapon(c, b.type, t);
    c.restore();
    c.fillStyle = P.skin[0]; circ(c, hand[0], hand[1], 5.2); fillc(c, P.skin[0]); strk(c, ink, 1.3);
    c.restore();
    c.restore();
  }

  // ---------- Zırhlı otobüs (yüzü sağa; zayıf nokta: soldaki arka kapı) ----------
  function bus(c, b, t) {
    const d = b.def, hp = b.hp / b.max, bob = b.vx > 30 ? Math.sin(t * 15) * 1.1 : 0, ink = '#1b1d1f';
    c.save(); c.translate(0, bob);
    // gövde
    c.beginPath(); c.moveTo(-112, -34); c.lineTo(-112, -82); c.quadraticCurveTo(-112, -90, -104, -90); c.lineTo(52, -90); c.quadraticCurveTo(58, -90, 60, -80); c.lineTo(62, -64); c.lineTo(100, -62); c.quadraticCurveTo(110, -60, 110, -50); c.lineTo(110, -34); c.closePath();
    fillc(c, lg(c, 0, -90, 0, -30, '#f0c43a', '#a87812', '#d9a420')); strk(c, ink, 3);
    c.save(); c.clip(); c.fillStyle = 'rgba(70,40,10,.28)'; for (let i = 0; i < 14; i++) { c.beginPath(); c.ellipse(-100 + hash(i * 3.1) * 200, -80 + hash(i * 1.7) * 44, 6 + hash(i) * 9, 3 + hash(i * 2) * 5, 0, 0, TAU); c.fill(); } c.fillStyle = '#17191b'; c.fillRect(-114, -60, 230, 4); c.restore();
    // zırh plakaları + perçinler
    for (const [x, w] of [[-60, 40], [-8, 40], [44, 12]]) { c.beginPath(); rr(c, x, -50, w, 16, 3); fillc(c, lg(c, 0, -50, 0, -34, '#7c858c', '#3a4146')); strk(c, ink, 1.8); for (const px of [x + 5, x + w - 5]) { circ(c, px, -42, 1.7); fillc(c, '#cfd6da'); } }
    // pencereler (parmaklıklı, içinde zombiler)
    for (let i = 0; i < 5; i++) {
      const wx = -98 + i * 31; c.beginPath(); rr(c, wx, -82, 24, 18, 3); fillc(c, '#15202a'); strk(c, ink, 2);
      if (i !== 2) { const by = Math.sin(t * 5 + i * 1.7) * 1.6; circ(c, wx + 12, -72 + by, 6.6); fillc(c, lg(c, wx + 6, -78, wx + 18, -66, '#a8c47a', '#587a3a')); strk(c, INKB, 1.2); circ(c, wx + 10, -73 + by, 1.3); circ(c, wx + 14.6, -73 + by, 1.3); fillc(c, '#ff4a2a'); }
      c.strokeStyle = '#9aa3a8'; c.lineWidth = 1.6; c.beginPath(); for (let k = 1; k < 4; k++) { c.moveTo(wx + k * 6, -82); c.lineTo(wx + k * 6, -64); } c.stroke();
    }
    // arka kapı: zayıf nokta
    const pulse = .5 + .5 * Math.sin(t * 6);
    c.beginPath(); rr(c, -112, -86, 16, 52, 3); fillc(c, lg(c, -112, -86, -96, -34, '#5b4a3a', '#2a2118')); strk(c, ink, 2.2);
    c.save(); c.globalCompositeOperation = 'lighter'; circ(c, -104, -60, 13 + pulse * 3); fillc(c, 'rgba(255,60,40,' + (.28 + pulse * .18) + ')'); c.restore();
    circ(c, -104, -60, 8); fillc(c, '#ff3b2f'); strk(c, '#fff', 1.8); circ(c, -104, -60, 3.2); fillc(c, '#fff');
    c.strokeStyle = '#fff'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(-104, -71); c.lineTo(-104, -49); c.moveTo(-115, -60); c.lineTo(-93, -60); c.stroke();
    // ön tampon / pulluk
    c.beginPath(); c.moveTo(108, -38); c.lineTo(128, -26); c.lineTo(126, -2); c.lineTo(106, -8); c.closePath(); fillc(c, lg(c, 108, -38, 126, -2, '#9aa3a8', '#3a4146')); strk(c, ink, 2.2);
    c.fillStyle = '#cfd6da'; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(126, -24 + i * 6); c.lineTo(140, -20 + i * 6); c.lineTo(126, -17 + i * 6); c.closePath(); c.fill(); c.strokeStyle = ink; c.lineWidth = 1; c.stroke(); }
    // far
    c.save(); c.globalCompositeOperation = 'lighter'; circ(c, 107, -52, 11); fillc(c, 'rgba(255,230,120,.35)'); c.restore(); circ(c, 107, -52, 5); fillc(c, '#fff3b0'); strk(c, ink, 1.4);
    // tavan: çuval siperleri, diken teli, namlu
    for (const x of [-20, -2, 16, 34]) { c.beginPath(); c.ellipse(x, -94, 9, 5.4, 0, 0, TAU); fillc(c, '#b49a6a'); strk(c, ink, 1.4); }
    c.strokeStyle = '#7a8288'; c.lineWidth = 1.5; c.beginPath(); for (let x = -108; x < 52; x += 10) { c.moveTo(x, -90); c.lineTo(x + 5, -98); c.lineTo(x + 10, -90); } c.stroke();
    // egzoz dumanı
    for (let i = 0; i < 3; i++) { const k = (t * .8 + i * .33) % 1; c.globalAlpha = (1 - k) * .55; circ(c, 40 + k * -26, -104 - k * 30, 4 + k * 9); fillc(c, '#6d6860'); } c.globalAlpha = 1;
    // M2: arkaya (sola) bakan taret + topçu
    c.save(); c.translate(-62, -96);
    c.beginPath(); rr(c, -13, -2, 26, 9, 3); fillc(c, lg(c, 0, -2, 0, 7, '#8c969c', '#3a4146')); strk(c, ink, 1.8);
    circ(c, 12, -9, 5.4); fillc(c, lg(c, 8, -14, 16, -4, '#b9d38a', '#5a7a3a')); strk(c, INKB, 1.2); circ(c, 14, -9.6, 1.2); fillc(c, '#ff4a2a');
    c.rotate(b.aimA); const rc = b.recoil > 0 ? -4 : 0; c.beginPath(); rr(c, -4 + rc, -3.2, 38, 6.4, 2); fillc(c, lg(c, 0, -3, 0, 3, '#aeb6bb', '#4c545a')); strk(c, ink, 1.6); c.beginPath(); rr(c, 30 + rc, -4.4, 8, 8.8, 2); fillc(c, '#2c3236'); strk(c, ink, 1.2);
    if (b.recoil > 0) { c.save(); c.globalCompositeOperation = 'lighter'; c.beginPath(); c.moveTo(40, 0); c.lineTo(56, -6); c.lineTo(50, 0); c.lineTo(56, 6); c.closePath(); fillc(c, 'rgba(255,210,100,.95)'); c.restore(); }
    c.restore();
    // tekerlekler
    for (const wx of [-74, 6, 82]) {
      c.save(); c.translate(wx, -21); c.beginPath(); c.arc(0, 0, 26, Math.PI, TAU); fillc(c, '#14161a');
      circ(c, 0, 0, 21); fillc(c, '#17181b'); strk(c, '#000', 2); circ(c, 0, 0, 12.5); fillc(c, lg(c, -10, -10, 10, 10, '#b5bdc2', '#4c545a')); strk(c, ink, 1.6);
      c.rotate(b.wr || 0); for (let i = 0; i < 5; i++) { const a = i * TAU / 5; c.beginPath(); c.moveTo(Math.cos(a) * 12.5, Math.sin(a) * 12.5); c.lineTo(Math.cos(a) * 21 + 0, Math.sin(a) * 21); c.lineTo(Math.cos(a + .13) * 21, Math.sin(a + .13) * 21); c.closePath(); fillc(c, '#2c3236'); circ(c, Math.cos(a) * 7, Math.sin(a) * 7, 1.5); fillc(c, '#d9dfe3'); }
      c.restore();
    }
    // hasar: kurşun delikleri ve alev
    if (hp < .66) { c.fillStyle = 'rgba(10,10,10,.8)'; for (const [x, y] of [[-30, -76], [20, -60], [-70, -48], [70, -70]]) { c.beginPath(); c.arc(x, y, 2.4, 0, TAU); c.fill(); } }
    if (hp < .34) for (let i = 0; i < 4; i++) { const k = (t * 2 + i * .27) % 1; c.fillStyle = i % 2 ? 'rgba(255,150,40,' + (1 - k) + ')' : 'rgba(255,220,90,' + (1 - k) + ')'; c.beginPath(); c.ellipse(78 + i * 7, -66 - k * 26, 5 * (1 - k * .5), 9 * (1 - k * .3), 0, 0, TAU); c.fill(); }
    c.restore();
  }

  // ---------- Tank (yüzü sola) ----------
  function tank(c, b, t) {
    const d = b.def, hp = b.hp / b.max, ink = '#1b1d1f', la = Math.PI - b.aimA;
    c.save(); c.scale(-1, 1);
    const shake = b.recoil > .6 ? (Math.random() - .5) * 2 : 0; c.translate(shake, 0);
    // paletler (yüzü sağa çiziliyor, scale ile sola döner)
    // paletler
    c.beginPath(); rr(c, -92, -26, 184, 26, 12); fillc(c, '#17181b'); strk(c, '#000', 2.4);
    c.save(); c.clip(); c.strokeStyle = '#2a2d31'; c.lineWidth = 3; const off = ((b.wr || 0) * 9) % 10; for (let x = -100 + off; x < 100; x += 10) { c.beginPath(); c.moveTo(x, -28); c.lineTo(x, 2); c.stroke(); } c.restore();
    for (const x of [-72, -36, 0, 36, 72]) { c.save(); c.translate(x, -13); circ(c, 0, 0, 10.5); fillc(c, lg(c, -8, -8, 8, 8, '#8a949a', '#3a4146')); strk(c, ink, 1.8); c.rotate(b.wr || 0); for (let i = 0; i < 3; i++) { circ(c, Math.cos(i * 2.1) * 5, Math.sin(i * 2.1) * 5, 1.5); fillc(c, '#d9dfe3'); } c.restore(); }
    // gövde
    c.beginPath(); c.moveTo(-88, -24); c.lineTo(-70, -50); c.lineTo(66, -50); c.lineTo(90, -34); c.lineTo(88, -24); c.closePath(); fillc(c, lg(c, 0, -50, 0, -24, '#6f7b55', '#3a4430')); strk(c, ink, 3);
    c.save(); c.clip(); c.fillStyle = 'rgba(30,20,10,.3)'; for (let i = 0; i < 10; i++) { c.beginPath(); c.ellipse(-80 + hash(i * 2.3) * 170, -46 + hash(i * 1.1) * 20, 5 + hash(i) * 8, 2 + hash(i * 3) * 3, 0, 0, TAU); c.fill(); } c.restore();
    for (const x of [-60, -30, 0, 30, 58]) { circ(c, x, -44, 1.8); fillc(c, '#cfd6da'); }
    c.beginPath(); rr(c, -80, -34, 150, 7, 3); fillc(c, '#2f3628'); strk(c, ink, 1.4); // yan etek
    // zombi kuru kafa amblemi
    c.save(); c.translate(36, -40); circ(c, 0, -1, 6); fillc(c, '#f1ecd8'); strk(c, ink, 1.2); c.fillStyle = '#1b1b1b'; c.beginPath(); c.arc(-2.2, -2, 1.7, 0, TAU); c.arc(2.2, -2, 1.7, 0, TAU); c.fill(); c.fillRect(-1.4, 2, 2.8, 2.2); c.restore();
    // egzoz
    c.beginPath(); rr(c, -76, -62, 6, 14, 2); fillc(c, '#3a4146'); strk(c, ink, 1.4);
    for (let i = 0; i < 3; i++) { const k = (t * .9 + i * .33) % 1; c.globalAlpha = (1 - k) * .5; circ(c, -73 - k * 20, -66 - k * 30, 3 + k * 8); fillc(c, '#6d6860'); } c.globalAlpha = 1;
    // kule
    c.save(); c.translate(4, -62);
    c.beginPath(); c.ellipse(0, 4, 38, 20, 0, Math.PI, TAU); c.lineTo(38, 8); c.lineTo(-38, 8); c.closePath(); fillc(c, lg(c, 0, -16, 0, 8, '#869168', '#3f4833')); strk(c, ink, 2.8);
    c.save(); c.rotate(la); const rc = b.recoil * 11;
    c.beginPath(); rr(c, 10 - rc, -4.6, 74, 9.2, 2); fillc(c, lg(c, 0, -5, 0, 5, '#a8b0b5', '#3c4348')); strk(c, ink, 1.8);
    c.beginPath(); rr(c, 74 - rc, -6.8, 12, 13.6, 3); fillc(c, '#2c3236'); strk(c, ink, 1.6);
    c.beginPath(); rr(c, 2, -9, 18, 18, 4); fillc(c, lg(c, 0, -9, 0, 9, '#7c8686', '#3a4146')); strk(c, ink, 1.8);
    if (b.recoil > .7) { c.save(); c.globalCompositeOperation = 'lighter'; c.beginPath(); c.moveTo(86 - rc, 0); c.lineTo(112, -12); c.lineTo(104, 0); c.lineTo(112, 12); c.closePath(); fillc(c, 'rgba(255,210,100,.95)'); c.restore(); }
    c.restore();
    // komutan kapağı
    c.beginPath(); rr(c, 14, -22, 18, 7, 3); fillc(c, '#4a5240'); strk(c, ink, 1.6);
    const by = Math.sin(t * 4) * 1.2; circ(c, 23, -26 + by, 7); fillc(c, lg(c, 17, -32, 29, -20, '#b9d38a', '#5a7a3a')); strk(c, INKB, 1.3); circ(c, 21, -27 + by, 1.4); circ(c, 26, -27 + by, 1.4); fillc(c, '#ff4a2a');
    c.beginPath(); c.moveTo(-14, -18); c.lineTo(-14, -34); strk(c, '#3a4146', 1.6); // anten
    c.restore();
    if (hp < .6) { c.fillStyle = 'rgba(10,10,10,.8)'; for (const [x, y] of [[-40, -42], [20, -44], [50, -34]]) { c.beginPath(); c.arc(x, y, 2.6, 0, TAU); c.fill(); } }
    if (hp < .34) for (let i = 0; i < 4; i++) { const k = (t * 2 + i * .27) % 1; c.fillStyle = i % 2 ? 'rgba(255,150,40,' + (1 - k) + ')' : 'rgba(255,220,90,' + (1 - k) + ')'; c.beginPath(); c.ellipse(-56 + i * 7, -52 - k * 26, 5 * (1 - k * .5), 9 * (1 - k * .3), 0, 0, TAU); c.fill(); }
    c.restore();
  }

  // ---------- Helikopter (yüzü sola) ----------
  function heli(c, b, t) {
    const hp = b.hp / b.max, ink = '#1b1d1f';
    c.save(); c.rotate(b.lean || 0);
    // kuyruk
    c.beginPath(); c.moveTo(34, -10); c.lineTo(104, -8); c.lineTo(108, -16); c.lineTo(116, -34); c.lineTo(104, -30); c.lineTo(100, -2); c.lineTo(34, 12); c.closePath(); fillc(c, lg(c, 34, -10, 110, 0, '#7f8a62', '#454c35')); strk(c, ink, 2.6);
    c.beginPath(); c.moveTo(100, -6); c.lineTo(118, -36); c.lineTo(122, -34); c.lineTo(108, -4); c.closePath(); fillc(c, '#5c6648'); strk(c, ink, 1.6);
    c.save(); c.translate(112, -22); c.rotate(b.rotor * 1.7); c.globalAlpha = .55; c.beginPath(); c.ellipse(0, 0, 3.4, 17, 0, 0, TAU); fillc(c, '#cfd6da'); c.globalAlpha = 1; circ(c, 0, 0, 3.2); fillc(c, '#2c3236'); c.restore();
    // gövde
    c.beginPath(); c.ellipse(0, 0, 46, 27, 0, 0, TAU); fillc(c, lg(c, 0, -27, 0, 27, '#97a373', '#454c35', '#6f7b55')); strk(c, ink, 3);
    c.save(); c.beginPath(); c.ellipse(0, 0, 46, 27, 0, 0, TAU); c.clip(); c.fillStyle = 'rgba(30,20,10,.28)'; for (let i = 0; i < 8; i++) { c.beginPath(); c.ellipse(-36 + hash(i * 2.9) * 76, -16 + hash(i * 1.3) * 34, 4 + hash(i) * 7, 2 + hash(i * 3) * 4, 0, 0, TAU); c.fill(); } c.restore();
    for (const x of [-10, 4, 18, 30]) { circ(c, x, 6, 1.6); fillc(c, '#cfd6da'); }
    // kokpit camı + pilot zombi
    c.beginPath(); c.moveTo(-8, -20); c.quadraticCurveTo(-44, -22, -45, -2); c.lineTo(-8, -2); c.closePath(); fillc(c, 'rgba(150,215,240,.6)'); strk(c, ink, 2);
    circ(c, -28, -11 + Math.sin(t * 6) * .8, 8); fillc(c, lg(c, -34, -18, -22, -4, '#b9d38a', '#5a7a3a')); strk(c, INKB, 1.3);
    circ(c, -31, -12, 1.6); circ(c, -25, -12, 1.6); fillc(c, '#ff4a2a'); c.beginPath(); c.arc(-28, -7, 3, .1, Math.PI - .1); strk(c, INKB, 1.2);
    c.beginPath(); c.moveTo(-8, -20); c.lineTo(-8, -2); strk(c, ink, 2);
    // burun makineli tüfeği
    c.save(); c.translate(-34, 16); c.rotate(b.aimA); c.beginPath(); rr(c, -4, -3, 30, 6, 2); fillc(c, '#3a4146'); strk(c, ink, 1.4); if (b.recoil > 0) { c.save(); c.globalCompositeOperation = 'lighter'; c.beginPath(); c.moveTo(26, 0); c.lineTo(40, -5); c.lineTo(34, 0); c.lineTo(40, 5); c.closePath(); fillc(c, 'rgba(255,210,100,.95)'); c.restore(); } c.restore();
    // bomba rafı
    for (const x of [4, 16]) { c.beginPath(); c.ellipse(x, 32, 6, 8, 0, 0, TAU); fillc(c, '#262a2e'); strk(c, ink, 1.4); circ(c, x, 28, 1.6); fillc(c, Math.sin(t * 8 + x) > 0 ? '#ff4a2a' : '#5a1a12'); }
    c.strokeStyle = '#3a4146'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, 26); c.lineTo(20, 26); c.stroke();
    // iniş kızakları
    c.beginPath(); c.moveTo(-32, 40); c.quadraticCurveTo(-46, 40, -52, 34); c.moveTo(-32, 40); c.lineTo(34, 40); strk(c, '#2c3236', 3.6); c.beginPath(); c.moveTo(-18, 24); c.lineTo(-20, 40); c.moveTo(20, 24); c.lineTo(22, 40); strk(c, '#2c3236', 2.6);
    // ana rotor
    c.beginPath(); c.moveTo(0, -27); c.lineTo(0, -38); strk(c, '#2c3236', 4); circ(c, 0, -39, 4.4); fillc(c, '#3a4146'); strk(c, ink, 1.2);
    const rs = Math.cos(b.rotor * .9);
    c.save(); c.translate(0, -40); c.globalAlpha = .28; c.beginPath(); c.ellipse(0, 0, 104, 5, 0, 0, TAU); fillc(c, '#dfe6ea'); c.globalAlpha = 1;
    c.beginPath(); c.moveTo(-100 * rs, 0); c.lineTo(100 * rs, 0); c.strokeStyle = ink; c.lineWidth = 5.2; c.lineCap = 'round'; c.stroke(); c.strokeStyle = '#7d868c'; c.lineWidth = 3; c.stroke(); c.restore();
    // hasar
    if (hp < .6) for (let i = 0; i < 3; i++) { const k = (t * 1.4 + i * .33) % 1; c.globalAlpha = (1 - k) * .7; circ(c, 18 + k * 46, -6 - k * 8 + Math.sin(k * 6) * 2, 5 + k * 10); fillc(c, '#35322e'); } c.globalAlpha = 1;
    if (b.flame > 0 || hp < .3) for (let i = 0; i < 4; i++) { const k = (t * 3 + i * .27) % 1; c.fillStyle = i % 2 ? 'rgba(255,150,40,' + (1 - k) + ')' : 'rgba(255,220,90,' + (1 - k) + ')'; c.beginPath(); c.ellipse(26 + i * 8, -6 - k * 22, 5 * (1 - k * .5), 9 * (1 - k * .3), 0, 0, TAU); c.fill(); }
    c.restore();
  }

  // ---------- Dalgalar, işaretçiler, mermiler ----------
  function wave(c, w, T, t) {
    const ice = w.kind === 'ice', col = ice ? ['#e8fbff', '#7fd3f0', '#2a6a8a'] : ['#d9c8a0', '#8a7448', '#4a3a1c'], k = clamp(w.l / w.max, 0, 1);
    c.save(); c.globalAlpha = clamp(k * 2.2, 0, 1);
    c.beginPath(); const x0 = w.x - 62, x1 = w.x + 34; let first = true;
    for (let x = x0; x <= x1; x += 6) { const u = (x - w.x) / 28, h = 26 * Math.exp(-u * u) + (ice ? Math.abs(Math.sin(x * .4)) * 4 : Math.sin(x * .5 + t * 20) * 1.6), y = T(x) - h; first ? c.moveTo(x, y + h) : 0; first = false; c.lineTo(x, y); }
    c.lineTo(x1, T(x1) + 4); c.lineTo(x0, T(x0) + 4); c.closePath(); fillc(c, lg(c, 0, T(w.x) - 30, 0, T(w.x) + 4, col[0], col[2], col[1])); strk(c, ice ? '#10304a' : '#3a2a10', 2);
    if (ice) { c.fillStyle = '#effcff'; for (let i = 0; i < 5; i++) { const x = w.x - 40 + i * 18, h = 12 + hash(i * 3.3 + Math.floor(t * 8)) * 18; c.beginPath(); c.moveTo(x - 5, T(x)); c.lineTo(x, T(x) - h); c.lineTo(x + 5, T(x)); c.closePath(); c.fill(); c.strokeStyle = '#10304a'; c.lineWidth = 1; c.stroke(); } }
    else { c.fillStyle = 'rgba(150,130,90,.55)'; for (let i = 0; i < 5; i++) { const x = w.x - 30 + i * 22 + Math.sin(t * 9 + i) * 4; c.beginPath(); c.arc(x, T(x) - 18 - (i % 2) * 8, 6 + (i % 3) * 2, 0, TAU); c.fill(); } }
    c.restore();
  }
  function marker(c, x, y, k, R) { // top mermisinin düşeceği yer
    const pulse = .5 + .5 * Math.sin(k * 40);
    c.save(); c.translate(x, y - 2); c.globalAlpha = .55 + pulse * .35;
    c.beginPath(); c.ellipse(0, 0, R, R * .2, 0, 0, TAU); fillc(c, 'rgba(255,60,40,.22)'); strk(c, '#ff3b2f', 2.4);
    c.beginPath(); c.ellipse(0, 0, R * (.35 + .65 * clamp(k, 0, 1)), R * .2 * (.35 + .65 * clamp(k, 0, 1)), 0, 0, TAU); strk(c, '#fff', 1.6);
    c.beginPath(); c.moveTo(-8, 0); c.lineTo(8, 0); c.moveTo(0, -3); c.lineTo(0, 3); strk(c, '#fff', 1.6);
    c.restore();
  }
  function proj(c, bl, t) {
    const a = Math.atan2(bl.vy, bl.vx);
    c.save(); c.translate(bl.x, bl.y);
    if (bl.big === 'rock') { c.rotate(t * 7); c.beginPath(); c.moveTo(-9, 12); c.lineTo(-9, -5); c.quadraticCurveTo(-9, -14, 0, -14); c.quadraticCurveTo(9, -14, 9, -5); c.lineTo(9, 12); c.closePath(); fillc(c, lg(c, -9, -14, 9, 12, '#cfd5d9', '#6b737a')); strk(c, INK.steel, 1.8); c.strokeStyle = '#4a5258'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(0, -8); c.lineTo(0, 1); c.moveTo(-4, -4); c.lineTo(4, -4); c.stroke(); }
    else if (bl.big === 'snow') { c.rotate(t * 5); circ(c, 0, 0, 12); fillc(c, lg(c, -9, -9, 9, 9, '#ffffff', '#9fc3dc')); strk(c, '#2a4b66', 1.8); c.fillStyle = 'rgba(120,170,205,.6)'; circ(c, 3, 2, 3); fillc(c, 'rgba(120,170,205,.55)'); }
    else if (bl.ice) { c.rotate(a); c.save(); c.globalCompositeOperation = 'lighter'; c.beginPath(); c.ellipse(0, 0, 18, 8, 0, 0, TAU); fillc(c, 'rgba(150,235,255,.35)'); c.restore(); c.beginPath(); c.moveTo(-12, 0); c.lineTo(-2, -5); c.lineTo(14, 0); c.lineTo(-2, 5); c.closePath(); fillc(c, lg(c, -12, 0, 14, 0, '#effcff', '#4fb4de')); strk(c, '#10304a', 1.4); }
    else if (bl.shell) { c.rotate(a); for (let i = 1; i <= 3; i++) { c.globalAlpha = .3 / i; circ(c, -10 - i * 9, 0, 5 + i * 2); fillc(c, '#8d8574'); } c.globalAlpha = 1; c.beginPath(); rr(c, -9, -5, 15, 10, 2); fillc(c, lg(c, 0, -5, 0, 5, '#e8c15a', '#9a7418')); strk(c, INK.steel, 1.5); c.beginPath(); c.moveTo(6, -5); c.quadraticCurveTo(15, -4, 16, 0); c.quadraticCurveTo(15, 4, 6, 5); c.closePath(); fillc(c, '#c9d0d4'); strk(c, INK.steel, 1.4); }
    else if (bl.bomb) { c.rotate(Math.sin(t * 4) * .2); c.beginPath(); c.ellipse(0, 0, 8, 11, 0, 0, TAU); fillc(c, lg(c, -7, -9, 7, 9, '#4a5258', '#14171a')); strk(c, INK.steel, 1.6); c.beginPath(); c.moveTo(-5, -9); c.lineTo(-9, -15); c.lineTo(-2, -11); c.moveTo(5, -9); c.lineTo(9, -15); c.lineTo(2, -11); strk(c, '#2c3236', 2); circ(c, 0, -3, 2); fillc(c, Math.sin(t * 16) > 0 ? '#ff4a2a' : '#5a1a12'); }
    c.restore();
  }
  // Uyarı işareti (hazırlık hamlesi)
  function warn(c, x, y, t) { c.save(); c.translate(x, y); const s = 1 + Math.sin(t * 18) * .08; c.scale(s, s); c.beginPath(); c.moveTo(0, -16); c.lineTo(15, 11); c.lineTo(-15, 11); c.closePath(); fillc(c, '#ff3b2f'); strk(c, '#fff', 3); c.fillStyle = '#fff'; c.font = '900 17px ' + FONT; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('!', 0, 3); c.restore(); }

  // b: boss durumu; T: arazi; t: saat. Ölüm: b.dieT (0..1)
  function draw(c, b, T, t) {
    const d = b.def, k = d.kind;
    c.save();
    if (k === 'air') c.translate(b.x, b.y); else c.translate(b.x, T(b.x) - (b.air || 0));
    // gölge
    if (k !== 'air') { c.fillStyle = 'rgba(20,30,10,.3)'; c.beginPath(); c.ellipse(0, (b.air || 0) + 1, d.hw * .9 * (1 - (b.air || 0) / 400), 6, 0, 0, TAU); c.fill(); }
    if (b.state === 'die') { const e = ease(clamp(b.dieT || 0, 0, 1)); if (k === 'brute') c.rotate(e * 1.5); else if (k === 'air') c.rotate(e * .9); if ((b.dieT || 0) > .3) c.globalAlpha = .55 + .45 * Math.abs(Math.sin(t * 24)); }
    if ('filter' in c && b.hurt > 0 && b.state !== 'die') c.filter = 'brightness(' + (1 + b.hurt * 4.5) + ')';
    if (k === 'brute') brute(c, b, t); else if (k === 'chase') bus(c, b, t); else if (k === 'siege') tank(c, b, t); else heli(c, b, t);
    if ('filter' in c) c.filter = 'none';
    c.globalAlpha = 1;
    if (b.tele && b.state === 'wind') warn(c, 0, (k === 'air' ? -70 : -d.h - 34), t);
    c.restore();
  }
  g.BossArt = { draw, wave, marker, proj, warn, PAL };
})(typeof window !== 'undefined' ? window : globalThis);
