// Çelik Yol v10 — tehlike çizimleri: patlayıcı varil, makineli tüfek yuvası, mermi, rampa, şok dalgası ve kırılan parça kıymıkları.
(function (g) {
  'use strict';
  const A = g.Art, TAU = A.TAU, clamp = A.clamp, hash = A.hash, rr = A.rr, lg = A.lg, strk = A.strk, fillc = A.fillc;
  const poly = (c, pts, fill, ink, lw) => {
    c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath();
    c.fillStyle = fill; c.fill(); if (ink) strk(c, ink, lw || 1.2);
  };

  // ---------- Kırılan parçalar (fiziksel kıymıklar) ----------
  // k: {x,y,a,s,kind,c1,c2,mat}. Yerde kalır, sonunda silinir.
  function chunk(c, k, alpha) {
    c.save(); c.globalAlpha = alpha; c.translate(k.x, k.y); c.rotate(k.a);
    const s = k.s, c1 = k.c1, c2 = k.c2, ink = k.mat === 'wood' ? 'rgba(60,30,10,.85)' : 'rgba(25,30,34,.85)';
    switch (k.kind) {
      case 'plank':
        c.beginPath(); c.moveTo(-s * 1.2, -s * .38); c.lineTo(s * 1.1, -s * .3); c.lineTo(s * 1.25, s * .1); c.lineTo(s * .9, s * .4); c.lineTo(-s * 1.2, s * .36); c.closePath();
        fillc(c, c1); strk(c, ink, 1); c.beginPath(); c.moveTo(-s * .9, 0); c.lineTo(s * .7, -s * .05); strk(c, c2, .8); break;
      case 'splint':
        poly(c, [[-s * 1.3, -s * .12], [s * 1.3, 0], [-s * 1.3, s * .14]], c1, ink, .8); break;
      case 'plate':
        poly(c, [[-s, -s * .7], [s * .8, -s * .85], [s * 1.05, s * .3], [-s * .2, s * .8], [-s * .95, s * .4]], c1, ink, 1.1);
        c.beginPath(); c.arc(-s * .35, -s * .1, s * .16, 0, TAU); fillc(c, c2); break;
      case 'bolt':
        c.beginPath(); for (let i = 0; i < 6; i++) { const q = i / 6 * TAU; c.lineTo(Math.cos(q) * s * .8, Math.sin(q) * s * .8); } c.closePath(); fillc(c, c1); strk(c, ink, .9);
        c.beginPath(); c.arc(0, 0, s * .26, 0, TAU); fillc(c, c2); break;
      case 'gear':
        c.beginPath(); for (let i = 0; i < 8; i++) { const q = i / 8 * TAU, r = i % 2 ? s * .65 : s; c.lineTo(Math.cos(q) * r, Math.sin(q) * r); } c.closePath(); fillc(c, c1); strk(c, ink, .9);
        c.beginPath(); c.arc(0, 0, s * .3, 0, TAU); fillc(c, c2); break;
      case 'half':
        poly(c, [[-s, -s * .85], [s * .9, -s * .45], [s * .35, s * .9], [-s * .75, s * .55]], c1, ink, 1.4);
        if (k.mat === 'wood') { c.beginPath(); c.moveTo(-s * .7, -s * .3); c.lineTo(s * .55, -s * .1); c.moveTo(-s * .55, s * .2); c.lineTo(s * .2, s * .35); strk(c, c2, 1); }
        else { c.beginPath(); c.arc(-s * .4, -s * .35, s * .13, 0, TAU); c.arc(s * .3, -s * .1, s * .13, 0, TAU); fillc(c, c2); }
        break;
      case 'cone':
        poly(c, [[-s * .9, -s * .62], [s * 1.35, 0], [-s * .9, s * .62]], '#e0402d', '#4a0f0a', 1.2);
        c.beginPath(); c.moveTo(-s * .2, -s * .35); c.lineTo(-s * .2, s * .35); strk(c, '#fff', 1.6); break;
      case 'fin':
        poly(c, [[-s * .8, -s * .8], [s * .9, s * .4], [-s * .8, s * .55]], '#a82418', '#3a0a06', 1.2); break;
      case 'tube':
        c.beginPath(); rr(c, -s, -s * .55, s * 2, s * 1.1, s * .25); fillc(c, '#f2efe6'); strk(c, '#3a3a3a', 1);
        c.fillStyle = '#e0402d'; c.fillRect(-s * .3, -s * .55, s * .5, s * 1.1); break;
      case 'rubber':
        c.beginPath(); c.arc(0, 0, s, .3, Math.PI * 1.05); c.arc(0, 0, s * .55, Math.PI * 1.05, .3, true); c.closePath(); fillc(c, '#1d2024'); strk(c, '#050607', 1); break;
      case 'brick':
        c.beginPath(); rr(c, -s, -s * .55, s * 2, s * 1.1, 1.5); fillc(c, c1); strk(c, ink, 1);
        c.beginPath(); c.moveTo(0, -s * .55); c.lineTo(0, s * .55); strk(c, c2, .8); break;
      case 'shell':
        c.fillStyle = '#e8b84a'; c.fillRect(-s * .8, -s * .3, s * 1.6, s * .6); break;
      default:
        c.beginPath(); c.arc(0, 0, s * .6, 0, TAU); fillc(c, c1);
    }
    c.restore();
  }

  // ---------- Şok dalgası ----------
  function ring(c, f) {
    const k = clamp(f.l / f.max, 0, 1), r = f.s * (1 - k * k) + 6;
    c.save(); c.globalAlpha = k * .85;
    const gr = c.createRadialGradient(f.x, f.y, r * .15, f.x, f.y, r);
    gr.addColorStop(0, 'rgba(255,240,170,' + (k * .55).toFixed(3) + ')'); gr.addColorStop(.75, 'rgba(255,150,50,' + (k * .3).toFixed(3) + ')'); gr.addColorStop(1, 'rgba(255,90,20,0)');
    c.fillStyle = gr; c.beginPath(); c.arc(f.x, f.y, r, 0, TAU); c.fill();
    c.beginPath(); c.arc(f.x, f.y, r, 0, TAU); strk(c, '#fff3c4', 2 + 5 * k); c.restore();
  }

  // ---------- Patlayıcı varil (taban yerde: y = gy) ----------
  function barrel(c, b, gy, t) {
    c.save(); c.translate(b.x, gy);
    c.fillStyle = 'rgba(20,40,10,.3)'; c.beginPath(); c.ellipse(0, 2, 17, 4.2, 0, 0, TAU); c.fill();
    const w = 13, h = 34, lean = b.lean || 0;
    c.rotate(lean);
    const tox = b.kind === 'toxic', fire = b.kind === 'fire', P = tox ? ['#3c8a1c', '#245a0e', '#7ee04a', '#0e2a05', '#c8ff9a'] : fire ? ['#e8831f', '#a8530c', '#ffc15a', '#4a2205', '#fff3c4'] : ['#a82418', '#7a150e', '#ee5a40', '#3a0a06', '#fff3c4'];
    c.beginPath(); rr(c, -w, -h, w * 2, h, 5); fillc(c, lg(c, -w, 0, w, 0, P[0], P[1], P[2])); strk(c, P[3], 2);
    for (const y of [-h + 8, -7]) { c.beginPath(); c.moveTo(-w, y); c.lineTo(w, y); strk(c, 'rgba(55,6,3,.75)', 2.4); }
    // sarı-siyah tehlike bandı
    c.save(); c.beginPath(); c.rect(-w, -h * .66, w * 2, h * .32); c.clip();
    c.fillStyle = '#ffd23a'; c.fillRect(-w, -h * .66, w * 2, h * .32);
    c.fillStyle = '#2b2118';
    for (let i = -2; i < 5; i++) { const x = -w + i * 9; c.beginPath(); c.moveTo(x, -h * .34); c.lineTo(x + 5, -h * .34); c.lineTo(x + 14, -h * .66); c.lineTo(x + 9, -h * .66); c.closePath(); c.fill(); }
    c.restore();
    c.beginPath(); c.moveTo(-w, -h * .66); c.lineTo(w, -h * .66); c.moveTo(-w, -h * .34); c.lineTo(w, -h * .34); strk(c, '#3a0a06', 1.6);
    // alev işareti
    if (tox) { for (const [px, py] of [[0, -h * .27], [-4.6, -h * .1], [4.6, -h * .1]]) { c.beginPath(); c.arc(px, py, 3.2, 0, TAU); fillc(c, P[4]); strk(c, P[3], 1); } }
    else { c.beginPath(); c.moveTo(0, -h * .3); c.bezierCurveTo(6, -h * .22, 6, -h * .1, 0, -h * .05); c.bezierCurveTo(-6, -h * .1, -6, -h * .22, 0, -h * .3); fillc(c, P[4]); strk(c, P[3], 1); }
    // kapak
    c.beginPath(); c.ellipse(0, -h, w, 3.6, 0, 0, TAU); fillc(c, tox ? '#1d4a0b' : fire ? '#5a2a08' : '#5a1a12'); strk(c, '#2a0603', 1.6);
    c.beginPath(); c.arc(-5, -h, 1.6, 0, TAU); fillc(c, '#ffd23a');
    c.fillStyle = 'rgba(255,255,255,.3)'; c.beginPath(); rr(c, -w + 3.2, -h + 6, 3.6, h - 14, 1.8); c.fill();
    if (b.fuse > 0 && Math.sin(t * 70) > 0) { c.globalAlpha = .6; c.fillStyle = '#fff'; c.beginPath(); rr(c, -w, -h, w * 2, h, 5); c.fill(); }
    c.restore();
  }

  // ---------- Sıçrama yastığı ----------
  function pad(c, b, gy, t) {
    const sq = clamp(b.sq || 0, 0, .3) / .3, h = 15 - 8 * sq;
    c.save(); c.translate(b.x, gy);
    c.beginPath(); c.ellipse(0, 1, 24, 4.4, 0, 0, TAU); fillc(c, 'rgba(20,40,10,.3)');
    c.beginPath(); rr(c, -19, -4, 38, 5, 2); fillc(c, '#4a545b'); strk(c, '#14181b', 1.6);
    c.beginPath(); for (let i = 0; i <= 6; i++) { const y = -4 - h * i / 6, x = (i % 2 ? 11 : -11); i ? c.lineTo(x, y) : c.moveTo(0, -4); c.lineTo(x, y); } strk(c, '#14181b', 5); 
    c.beginPath(); for (let i = 0; i <= 6; i++) { const y = -4 - h * i / 6, x = (i % 2 ? 11 : -11); c.lineTo(x, y); } strk(c, '#c3cbd2', 2.6);
    c.beginPath(); rr(c, -22, -4 - h - 5, 44, 6, 3); fillc(c, lg(c, 0, -4 - h - 5, 0, -4 - h + 1, '#7fe05a', '#3a9b22')); strk(c, '#1c4a0e', 1.8);
    c.fillStyle = 'rgba(255,255,255,.8)'; for (let i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(i * 12 - 3, -4 - h - 1); c.lineTo(i * 12, -4 - h - 4); c.lineTo(i * 12 + 3, -4 - h - 1); c.closePath(); c.fill(); }
    c.restore();
  }
  // ---------- Kara mayını ----------
  function mine(c, b, gy, t) {
    c.save(); c.translate(b.x, gy);
    c.beginPath(); c.ellipse(0, 1, 15, 3.4, 0, 0, TAU); fillc(c, 'rgba(20,40,10,.3)');
    c.beginPath(); c.moveTo(-13, 0); c.quadraticCurveTo(-12, -9, 0, -9.5); c.quadraticCurveTo(12, -9, 13, 0); c.closePath(); fillc(c, lg(c, 0, -9, 0, 0, '#6b7480', '#2c3237')); strk(c, '#14181b', 1.8);
    for (const x of [-7, 7]) { c.beginPath(); c.moveTo(x - 2, -8); c.lineTo(x, -13); c.lineTo(x + 2, -8); fillc(c, '#aab4ba'); strk(c, '#14181b', 1); }
    c.beginPath(); c.arc(0, -8.5, 2.6, 0, TAU); fillc(c, Math.sin(t * 6 + b.x) > .2 ? '#ff4d3a' : '#5a1a12'); c.restore();
  }
  // Bombacı zombinin göğsündeki dinamit yeleği (zombi çiziminin üstüne)
  function vest(c, x, y, dir, t, urgent) {
    c.save(); c.translate(x, y);
    c.beginPath(); rr(c, -9, -34, 18, 17, 3); fillc(c, '#5a4a30'); strk(c, '#2a2014', 1.4);
    for (const dx of [-5.4, 0, 5.4]) { c.beginPath(); rr(c, dx - 1.9, -32, 3.8, 12, 1.2); fillc(c, '#d83a2a'); strk(c, '#4a0f0a', .9); }
    c.beginPath(); c.moveTo(0, -33); c.quadraticCurveTo(3 * dir, -40, 6 * dir, -39); strk(c, '#2a2014', 1.2);
    if (Math.sin(t * (urgent ? 30 : 9)) > 0) { c.beginPath(); c.arc(6 * dir, -39.5, 2.2, 0, TAU); fillc(c, '#ffd23a'); }
    c.restore();
  }

  // ---------- Mermi izi ----------
  function bullet(c, b) {
    const L = .035;
    c.save(); c.lineCap = 'round';
    if (b.acid) { c.beginPath(); c.arc(b.x, b.y, 4.6, 0, TAU); fillc(c, '#9cf04a'); strk(c, '#2f6a0b', 1.6); c.beginPath(); c.arc(b.x - 1.4, b.y - 1.4, 1.4, 0, TAU); fillc(c, '#e6ffb8'); c.restore(); return; }
    c.beginPath(); c.moveTo(b.x - b.vx * L, b.y - b.vy * L); c.lineTo(b.x, b.y); c.strokeStyle = b.own ? 'rgba(90,210,255,.6)' : 'rgba(255,170,40,.55)'; c.lineWidth = 4.2; c.stroke();
    c.strokeStyle = b.own ? '#e6fbff' : '#fff6c0'; c.lineWidth = 1.7; c.stroke(); c.restore();
  }

  // ---------- Tahta rampa: arazinin üstüne iskele + güverte çizer ----------
  function ramp(c, T, off, r) {
    const x0 = r.x, xe = r.x + r.len, x1 = r.x + r.len + r.drop, step = 8, top = [], base = [];
    for (let x = x0; x < x1 + step; x += step) { const xx = Math.min(x, x1); top.push([xx, T(xx)]); base.push([xx, T(xx) + off(xx) + 8]); }
    c.save();
    c.beginPath(); top.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); for (let i = base.length - 1; i >= 0; i--) c.lineTo(base[i][0], base[i][1]); c.closePath();
    c.fillStyle = lg(c, 0, T(xe) - 6, 0, T(xe) + off(xe), '#8a5426', '#4a2a12'); c.fill(); strk(c, '#2e1608', 2.2);
    // dikmeler ve çapraz destekler
    c.lineCap = 'round';
    for (let x = x0 + 22; x < xe - 6; x += 36) {
      const ya = T(x) + 5, yb = T(x) + off(x) + 8, xn = x + 36, yan = T(xn) + 5, ybn = T(xn) + off(xn) + 8;
      c.beginPath(); c.moveTo(x, ya); c.lineTo(x, yb); strk(c, '#3a1f0c', 4);
      if (xn < xe - 6) { c.beginPath(); c.moveTo(x, ya); c.lineTo(xn, ybn); c.moveTo(x, yb); c.lineTo(xn, yan); strk(c, '#5c3418', 2.6); }
    }
    // güverte (tahta yüzey)
    c.beginPath(); top.forEach(([x, y], i) => i ? c.lineTo(x, y - 1) : c.moveTo(x, y - 1)); strk(c, '#3b200c', 10.5);
    c.beginPath(); top.forEach(([x, y], i) => i ? c.lineTo(x, y - 2) : c.moveTo(x, y - 2)); strk(c, '#e7ad5e', 7);
    c.beginPath(); top.forEach(([x, y], i) => i ? c.lineTo(x, y - 4) : c.moveTo(x, y - 4)); strk(c, '#f6cf8a', 1.8);
    // tahta araları
    c.strokeStyle = 'rgba(70,36,12,.75)'; c.lineWidth = 1.3; c.beginPath();
    for (let x = x0 + 14; x < xe; x += 26) { const y = T(x), sl = (T(x + 2) - T(x - 2)) / 4, l = Math.hypot(1, sl); c.moveTo(x + sl / l * 5, y - 2 - 5 / l); c.lineTo(x - sl / l * 3, y - 2 + 3 / l); }
    c.stroke();
    // dudak: sarı-siyah uyarı şeridi
    const lipA = xe - 38; c.beginPath(); let started = false;
    for (let x = lipA; x <= xe; x += 4) { const y = T(x) - 4; if (!started) { c.moveTo(x, y); started = true; } else c.lineTo(x, y); }
    strk(c, '#ffd23a', 6); c.setLineDash([7, 7]); c.beginPath(); started = false;
    for (let x = lipA; x <= xe; x += 4) { const y = T(x) - 4; if (!started) { c.moveTo(x, y); started = true; } else c.lineTo(x, y); }
    strk(c, '#2b2118', 6); c.setLineDash([]);
    // ok işaretleri
    c.lineWidth = 2.6; c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineCap = 'round'; c.lineJoin = 'round';
    for (let x = x0 + 30; x < lipA - 14; x += 46) {
      const y = T(x) - 5, sl = (T(x + 3) - T(x - 3)) / 6, a = Math.atan(sl);
      c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.moveTo(-5, -5); c.lineTo(2, 0); c.lineTo(-5, 5); c.stroke(); c.restore();
    }
    c.restore();
  }

  // ---------- Makineli tüfek yuvası (bina + çatıya sabit tüfek + zombi nişancı) ----------
  const KIND = {
    hut:   { w: 120, h: 104, wall: ['#cf9456', '#8e5c2c'], roof: '#6b4423', trim: '#3d2410', rub: '#8e5c2c' },
    shop:  { w: 134, h: 122, wall: ['#dcb9cd', '#9c7b95'], roof: '#6d5570', trim: '#3a293d', rub: '#9c7b95' },
    crypt: { w: 126, h: 112, wall: ['#b4b0d2', '#706c9a'], roof: '#58547e', trim: '#272446', rub: '#706c9a' },
  };
  const kindOf = world => world === 2 ? 'shop' : world === 3 ? 'crypt' : 'hut';
  function sandbag(c, x, y) { c.beginPath(); rr(c, x - 8.5, y - 4.5, 17, 9, 4); fillc(c, '#cdb98e'); strk(c, '#6b5a3a', 1.2); c.beginPath(); c.moveTo(x - 3, y - 2); c.lineTo(x + 3, y + 1); strk(c, 'rgba(107,90,58,.6)', .9); }
  function nestPivot(n) { const K = KIND[n.kind] || KIND.hut; return { x: n.dir * K.w * .12, y: -K.h - 26 }; }
  function nest(c, n, t) {
    const K = KIND[n.kind] || KIND.hut, w = K.w, h = K.h, dir = n.dir || 1;
    c.save(); c.translate(n.x, n.gy);
    c.fillStyle = 'rgba(20,40,10,.3)'; c.beginPath(); c.ellipse(0, 3, w * .6, 6, 0, 0, TAU); c.fill();
    if (!n.alive) { rubble(c, n, K); c.restore(); return; }
    // gövde
    c.beginPath(); rr(c, -w / 2, -h, w, h, 3); fillc(c, lg(c, 0, -h, 0, 0, K.wall[0], K.wall[1])); strk(c, K.trim, 2.6);
    const hurt = n.hurt > 0;
    if (n.kind === 'hut') {
      c.strokeStyle = 'rgba(60,32,12,.55)'; c.lineWidth = 1.4; c.beginPath(); for (let x = -w / 2 + 14; x < w / 2; x += 14) { c.moveTo(x, -h + 4); c.lineTo(x, -3); } c.stroke();
      c.beginPath(); c.moveTo(-w / 2 + 6, -h + 8); c.lineTo(w / 2 - 6, -8); c.moveTo(w / 2 - 6, -h + 8); c.lineTo(-w / 2 + 6, -8); strk(c, 'rgba(60,32,12,.7)', 3);
      c.beginPath(); rr(c, -13, -44, 26, 44, 3); fillc(c, '#2a1608'); strk(c, K.trim, 2);
      c.beginPath(); rr(c, w * .22, -h + 22, 18, 12, 2); fillc(c, '#1e1208'); strk(c, K.trim, 1.6);
    } else if (n.kind === 'shop') {
      for (const [wx, wy] of [[-w * .32, -h + 26], [w * .32, -h + 26], [-w * .32, -h + 70], [w * .32, -h + 70]]) { c.beginPath(); rr(c, wx - 13, wy - 11, 26, 24, 2); fillc(c, '#2b2a3f'); strk(c, K.trim, 2); c.beginPath(); c.moveTo(wx - 5, wy - 11); c.lineTo(wx + 2, wy - 2); c.lineTo(wx - 3, wy + 13); strk(c, 'rgba(255,255,255,.35)', 1); }
      c.beginPath(); rr(c, -14, -42, 28, 42, 2); fillc(c, '#2a1d2e'); strk(c, K.trim, 2);
      c.save(); c.beginPath(); c.rect(-22, -52, 44, 10); c.clip(); for (let i = 0; i < 6; i++) { c.fillStyle = i % 2 ? '#fff' : '#e0402d'; c.fillRect(-22 + i * 7.4, -52, 7.4, 10); } c.restore();
      c.beginPath(); c.rect(-22, -52, 44, 10); strk(c, K.trim, 1.6);
    } else {
      for (const px of [-w * .36, w * .36]) { c.beginPath(); rr(c, px - 8, -h + 8, 16, h - 8, 2); fillc(c, lg(c, px - 8, 0, px + 8, 0, '#d2cfe8', '#8b87b4')); strk(c, K.trim, 1.8); }
      c.beginPath(); c.moveTo(-15, 0); c.lineTo(-15, -34); c.quadraticCurveTo(0, -56, 15, -34); c.lineTo(15, 0); c.closePath(); fillc(c, '#171533'); strk(c, K.trim, 2);
      c.beginPath(); c.moveTo(0, -h + 30); c.lineTo(0, -h + 12); c.moveTo(-6, -h + 22); c.lineTo(6, -h + 22); strk(c, K.trim, 3);
    }
    if (hurt) { c.globalAlpha = .45; c.fillStyle = '#fff'; c.beginPath(); rr(c, -w / 2, -h, w, h, 3); c.fill(); c.globalAlpha = 1; }
    // çatı levhası
    c.beginPath(); rr(c, -w / 2 - 7, -h - 10, w + 14, 12, 3); fillc(c, K.roof); strk(c, K.trim, 2.4);
    const roofY = -h - 10, p = nestPivot(n), zx = p.x - dir * 18;
    // nişancı zombi (çatıda, tüfeğin arkasında)
    const spec = { scale: .8 }, z = { type: n.zt || 'runner', phase: t * 2.4, bite: n.windup > 0 || n.burst > 0 ? .5 : 0, hitCD: 0, jump: 0, x: n.x };
    A.zombie(c, z, spec, { x: zx, y: roofY, dir, t, air: 0, shadow: false });
    c.beginPath(); c.arc(zx + dir * 2, roofY - 41, 10.4, Math.PI, 0); c.closePath(); fillc(c, '#5d6b3a'); strk(c, '#2b3318', 1.6);
    c.beginPath(); c.moveTo(zx + dir * 2 - 12, roofY - 41); c.lineTo(zx + dir * 2 + 12, roofY - 41); strk(c, '#2b3318', 2.2);
    // kum torbaları (tüfeğin önünde)
    for (const [bx, by] of [[0, 0], [1, 0], [2, 0], [.5, -1], [1.5, -1]]) sandbag(c, p.x + dir * (22 + bx * 15), roofY - 4.5 + by * 9);
    // tripod
    c.beginPath(); c.moveTo(p.x, p.y + 4); c.lineTo(p.x - 11, roofY); c.moveTo(p.x, p.y + 4); c.lineTo(p.x + 11, roofY); c.moveTo(p.x, p.y + 4); c.lineTo(p.x + dir * 4, roofY); strk(c, '#2a2f33', 3);
    // tüfek
    c.save(); c.translate(p.x, p.y); c.rotate(n.ang || 0);
    c.beginPath(); rr(c, -11, -5.5, 20, 11, 2.5); fillc(c, '#59636a'); strk(c, '#1e2327', 1.6);
    c.beginPath(); rr(c, 8, -3, 34, 6, 1.5); fillc(c, '#2c3237'); strk(c, '#14181b', 1.3);
    c.fillStyle = '#14181b'; for (let i = 0; i < 4; i++) c.fillRect(13 + i * 6, -3, 2, 6);
    c.beginPath(); rr(c, -6, 5, 10, 8, 1.5); fillc(c, '#d9a431'); strk(c, '#5a3d0a', 1.1);
    if (n.windup > 0 && Math.sin(t * 40) > 0) { c.beginPath(); c.arc(43, 0, 3.4, 0, TAU); fillc(c, '#ff4d3a'); }
    if (n.flash > 0) {
      c.beginPath(); c.moveTo(42, 0); for (let i = 0; i < 8; i++) { const q = -1.2 + i * .34, r = i % 2 ? 11 : 20; c.lineTo(42 + Math.cos(q) * r, Math.sin(q) * r); } c.closePath(); fillc(c, '#ffe27a'); strk(c, '#ff8a1e', 1.4);
    }
    c.restore();
    c.restore();
  }
  function rubble(c, n, K) {
    const w = K.w;
    c.beginPath(); c.moveTo(-w * .55, 2); c.lineTo(-w * .46, -16); c.lineTo(-w * .3, -9); c.lineTo(-w * .16, -30); c.lineTo(0, -18); c.lineTo(w * .14, -34); c.lineTo(w * .3, -14); c.lineTo(w * .5, -20); c.lineTo(w * .58, 2); c.closePath();
    fillc(c, K.rub); strk(c, K.trim, 2.2);
    c.beginPath(); c.moveTo(-w * .16, -30); c.lineTo(0, -18); c.lineTo(w * .14, -34); c.lineTo(w * .3, -14); c.lineTo(w * .02, 2); c.lineTo(-w * .2, 2); c.closePath(); c.fillStyle = 'rgba(0,0,0,.28)'; c.fill();
    c.fillStyle = K.roof; c.save(); c.translate(-w * .08, -37); c.rotate(-.2); c.fillRect(-26, -4, 52, 8); c.restore();
    c.beginPath(); c.moveTo(w * .18, -6); c.lineTo(w * .4, -9); strk(c, '#14181b', 4);
    for (let i = 0; i < 5; i++) { const q = hash(i * 3.7 + n.x * .01); c.beginPath(); c.arc(-w * .4 + q * w * .8, -3, 3 + q * 3, 0, TAU); fillc(c, 'rgba(25,20,18,.55)'); }
  }

  g.Hazards = { chunk, ring, barrel, pad, mine, vest, bullet, ramp, nest, nestPivot, kindOf, KIND };
})(typeof window !== 'undefined' ? window : globalThis);
