// Çelik Yol — çizgi film zombileri, toplanabilir kasalar ve efekt sprite'ları (Art'ı genişletir).
(function (g) {
  'use strict';
  const A = g.Art, TAU = A.TAU, INK = A.INK, hash = A.hash, circ = A.circ, fillc = A.fillc, strk = A.strk, lg = A.lg, rr = A.rr, star = A.star;

  // ---------- Zombiler ----------
  const ZS = {
    walker:      { skin: ['#9ca384', '#596046'], shirt: ['#52636d', '#2b363d'], pants: '#3d352c', shoe: '#1d1915' },
    runner:      { skin: ['#a8a58a', '#656048'], shirt: ['#7d4535', '#43211a'], pants: '#282d36', shoe: '#8b877c' },
    bomber:      { skin: ['#b3a07a', '#6e5a3a'], shirt: ['#8c3a2a', '#4a1b12'], pants: '#2d2a24', shoe: '#1a1612' },
    spitter:     { skin: ['#a8d868', '#5f8f2c'], shirt: ['#4a6b2a', '#26391a'], pants: '#2a3326', shoe: '#17200f' },
    jumper:      { skin: ['#8f9f8a', '#4e5d4d'], shirt: ['#494252', '#26212d'], pants: '#2c2933', shoe: '#1b1b1b' },
    fatty:       { skin: ['#99996f', '#59593a'], shirt: ['#7c6d46', '#473c22'], pants: '#343b46', shoe: '#1f1711' },
    gravedigger: { skin: ['#7f8c76', '#414c3c'], shirt: ['#51402f', '#2a2017'], pants: '#2e2821', shoe: '#14100c' },
    shielded:    { skin: ['#8f9a86', '#4d5848'], shirt: ['#3d5a78', '#1b2c3d'], pants: '#222a35', shoe: '#101418' },
  };
  function limb(c, pts, w, col, ink) {
    c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y));
    c.lineCap = 'round'; c.lineJoin = 'round';
    c.strokeStyle = ink; c.lineWidth = w + 2.6; c.stroke(); c.strokeStyle = col; c.lineWidth = w; c.stroke();
  }
  function eye(c, x, y, r, look, dead) {
    c.beginPath(); c.ellipse(x, y, r * .95, r * .75, 0, 0, TAU); fillc(c, '#17130d');
    if (!dead) { circ(c, x + look * r * .25, y, r * .27); fillc(c, '#e8962c'); }
  }
  function mouth(c, x, y, w, open, dead, ink) {
    if (open || dead) {
      c.beginPath(); c.ellipse(x + w / 2, y + 1.2, w * .52, dead ? 3.4 : 2.4 + open * 3.2, 0, 0, TAU); fillc(c, '#3b120e'); strk(c, ink, 1.1);
      c.fillStyle = '#c4b78c'; c.fillRect(x + w * .14, y - 1.8, 2.1, 2.2); c.fillRect(x + w * .55, y - 1.8, 2.1, 2.2);
      
    } else {
      c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + w / 2, y + 3, x + w, y - .6); strk(c, ink, 1.4);
      c.strokeStyle = ink; c.lineWidth = .9; c.beginPath(); for (const k of [.22, .5, .78]) { const px = x + w * k; c.moveTo(px, y - 1.2 + k); c.lineTo(px, y + 2.4 + k); } c.stroke();
      c.fillStyle = '#fff'; c.fillRect(x + w * .3, y + .9, 2, 2.4); c.strokeStyle = ink; c.lineWidth = .6; c.strokeRect(x + w * .3, y + .9, 2, 2.4);
    }
  }

  // z: zombi durumu, spec: tür özellikleri, o: {x,y,dir,t,air,dead,rot,shadow}
  function zombie(c, z, spec, o) {
    const type = z.type || 'walker', S = ZS[type] || ZS.walker, scale = spec.scale || 1, dir = o.dir || 1, dead = !!o.dead;
    const ph = z.phase || 0, sw = Math.sin(ph), run = type === 'runner', fat = type === 'fatty', boss = type === 'gravedigger', jmp = type === 'jumper';
    const biting = !dead && z.bite > 0, hit = !dead && (z.hitCD || 0) > .2;
    const variant = Math.floor(hash((z.x || 0) * .13 + 1.7) * 3);
    const bob = dead || jmp ? 0 : Math.abs(sw) * (run ? 2.8 : 1.8);
    const ink = INK.zomb, skin = S.skin, jumpP = z.jump > 0 ? Math.sin((1 - z.jump) * Math.PI) : 0;
    const look = dead ? 0 : 1;
    c.save();
    c.translate(o.x, o.y - (o.air || 0));
    if (o.shadow !== false) { c.fillStyle = 'rgba(20,50,10,.28)'; c.beginPath(); c.ellipse(0, 1, 13 * scale * (1 - jumpP * .35), 3.6 * scale, 0, 0, TAU); c.fill(); }
    if (o.rot) { c.translate(0, -26 * scale); c.rotate(o.rot * dir); c.translate(0, 26 * scale); }
    c.scale(dir * scale * (hit ? 1.13 : 1), scale * (hit ? .87 : 1));
    if (run && !dead) c.rotate(-.13);
    if (biting) c.rotate(.07);
    const hipY = fat ? -13 : -17, shY = fat ? -34 : boss ? -38 : -37, headY = fat ? -49 : boss ? -54 : -51, headR = fat ? 10.4 : boss ? 12.2 : 11.4;
    c.translate(0, -bob);

    // arka kol
    const handY = dead ? -52 : (-33 + Math.sin(ph * 2 + 1) * (run ? 6 : 2.6));
    limb(c, [[-4, shY + 1], [dead ? -10 : 8, dead ? -45 : shY + 1], [dead ? -12 : 21, handY + 1]], 4.4, skin[1], ink);

    // bacaklar
    {
      const amp = run ? 9 : 6;
      for (const [hx, f, col] of [[-3.4, -1, S.pants], [3.4, 1, S.pants]]) {
        const fx = hx + sw * amp * f * (dead ? 0 : 1) + (dead ? hx * 2.6 : 0), fy = dead ? -4 : -2 - Math.max(0, sw * f) * 3.6;
        limb(c, [[hx, hipY], [(hx + fx) / 2, (hipY + fy) / 2 + 1], [fx, fy]], fat ? 6.6 : 5.4, col, ink);
        c.beginPath(); c.ellipse(fx + 1.4, fy + 1.2, 5.6, 3.1, 0, 0, TAU); fillc(c, S.shoe); strk(c, ink, 1.2);
      }
    }

    // gövde
    const bw = fat ? 19 : boss ? 21 : 17, top = shY - 5, bot = hipY + 3;
    c.beginPath();
    if (fat) { c.ellipse(1, (top + bot) / 2 - 1, bw, (bot - top) / 2 + 3, 0, 0, TAU); }
    else {
      c.moveTo(-bw / 2, top + 5); c.quadraticCurveTo(-bw / 2, top, -bw / 2 + 5, top); c.lineTo(bw / 2 - 5, top); c.quadraticCurveTo(bw / 2, top, bw / 2, top + 5); c.lineTo(bw / 2 + 1, bot);
      for (let i = 0; i < 5; i++) c.lineTo(bw / 2 + 1 - (i + .5) * (bw + 2) / 5, bot + (i % 2 ? -1.4 : 2.6)); c.lineTo(-bw / 2 - 1, bot); c.closePath();
    }
    fillc(c, lg(c, -bw / 2, top, bw / 2, bot, S.shirt[0], S.shirt[1])); strk(c, ink, 1.7);
    if (type === 'walker') { c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-bw / 2 + 1, shY + 3); c.lineTo(bw / 2 - 1, shY + 3); c.moveTo(-bw / 2 + 1, shY + 8); c.lineTo(bw / 2 - 1, shY + 8); c.stroke(); }
    if (run) { c.fillStyle = '#fff'; c.fillRect(-bw / 2 + 1, shY + 5, bw - 2, 2.6); }
    if (jmp) { c.beginPath(); c.arc(-5, top + 1, 6.4, Math.PI * .95, Math.PI * 2.05); fillc(c, S.shirt[1]); strk(c, ink, 1.3); }
    if (fat) { circ(c, 3, -23, 1.6); fillc(c, 'rgba(90,50,10,.5)'); c.strokeStyle = 'rgba(90,50,10,.35)'; c.lineWidth = 1.2; c.beginPath(); c.arc(1, -25, 10, .5, 2.2); c.stroke(); }
    if (boss) { c.strokeStyle = '#d9a441'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(-5, top + 1); c.lineTo(-5, bot - 1); c.moveTo(6, top + 1); c.lineTo(6, bot - 1); c.stroke(); circ(c, -5, top + 4, 1.4); fillc(c, '#ffd23a'); circ(c, 6, top + 4, 1.4); fillc(c, '#ffd23a'); }

    // kafa
    c.save(); c.translate(3, headY);
    if (type === 'jumper') { c.beginPath(); c.arc(-1.6, 0, headR + 2.8, Math.PI * .62, Math.PI * 1.78); c.closePath(); fillc(c, S.shirt[1]); strk(c, ink, 1.4); }
    circ(c, -headR * .72, 1, 3.6); fillc(c, skin[1]); strk(c, ink, 1.2); // kulak
    c.beginPath(); c.ellipse(0, 0, headR * 1.04, headR, 0, 0, TAU); fillc(c, lg(c, -headR, -headR, headR, headR, skin[0], skin[1])); strk(c, ink, 1.7);
    // aksesuar (arka katman: saç)
    if (type === 'walker' && variant === 0) { c.fillStyle = '#3b6a1f'; for (const [x, h] of [[-5.6, 5.4], [-1.6, 7.2], [3, 5.6]]) { c.beginPath(); c.moveTo(x - 2.2, -headR + 1.6); c.lineTo(x, -headR - h); c.lineTo(x + 2.2, -headR + 1.6); c.closePath(); c.fill(); strk(c, ink, 1); } }
    const e1 = [-1.4, -headR * .12, headR * .36], e2 = [headR * .5, -headR * .16, headR * .29];
    eye(c, e1[0], e1[1], e1[2], look, dead, type === 'walker' && !dead, skin[0]);
    eye(c, e2[0], e2[1], e2[2], look, dead, false, skin[0]);
    // kaşlar
    if (!dead) { c.strokeStyle = ink; c.lineWidth = 1.5; c.lineCap = 'round'; c.beginPath(); c.moveTo(-5.4, e1[1] - e1[2] - 1.2); c.lineTo(2.2, e1[1] - e1[2] + .6); c.moveTo(3.4, e2[1] - e2[2] + .4); c.lineTo(9.4, e2[1] - e2[2] - 1.8); c.stroke(); }
    mouth(c, -2.4, headR * .38, headR * .92, dead ? 1 : biting ? 1 : 0, dead, ink);
    if (z.hp < (spec.hp || 1) && !dead) { c.fillStyle = '#fff'; c.beginPath(); rr(c, 3.4, -headR - 1.4, 8, 4.2, 1.2); c.fill(); strk(c, ink, 1); c.strokeStyle = '#e5322d'; c.lineWidth = 1; c.beginPath(); c.moveTo(7.4, -headR - .8); c.lineTo(7.4, -headR + 2); c.moveTo(5.6, -headR + .6); c.lineTo(9.2, -headR + .6); c.stroke(); }
    // aksesuar (ön katman)
    if (type === 'walker' && variant === 2) { c.beginPath(); rr(c, -7, -headR - 1.2, 17, 4.6, 2); fillc(c, '#e8e1c8'); strk(c, ink, 1); c.strokeStyle = '#c9bf9a'; c.lineWidth = .9; c.beginPath(); c.moveTo(-3, -headR - 1); c.lineTo(-3, -headR + 3.2); c.moveTo(3, -headR - 1); c.lineTo(3, -headR + 3.2); c.stroke(); }
    if (run) { c.beginPath(); c.moveTo(-headR - 1, -headR * .52); c.lineTo(headR + 1, -headR * .5); strk(c, '#7a1410', 5.2); c.beginPath(); c.moveTo(-headR - 1, -headR * .52); c.lineTo(headR + 1, -headR * .5); strk(c, '#ee3b33', 3.4); c.beginPath(); c.moveTo(-headR - 1, -headR * .5); c.lineTo(-headR - 7, -headR * .1 + Math.sin(ph * 2) * 2); c.lineTo(-headR - 5, -headR * .9); strk(c, '#ee3b33', 2); }
    if (fat) { c.beginPath(); c.moveTo(-headR - .4, -headR * .38); c.quadraticCurveTo(0, -headR * 1.95, headR + .4, -headR * .38); c.lineTo(headR + 2, -headR * .22); c.lineTo(-headR - 2, -headR * .22); c.closePath(); fillc(c, lg(c, -headR, -headR * 1.6, headR, -headR * .2, '#f4f6f6', '#8a929a')); strk(c, INK.steel, 1.5); c.beginPath(); rr(c, -2.4, -headR * 1.9, 5.2, 3, 1.2); fillc(c, '#6b727a'); strk(c, INK.steel, 1); }
    if (type === 'shielded') { c.beginPath(); c.moveTo(-headR - 1, -headR * .1); c.quadraticCurveTo(-headR - 1, -headR * 1.75, 2, -headR * 1.8); c.quadraticCurveTo(headR + 2, -headR * 1.7, headR + 2.4, -headR * .1); c.closePath(); fillc(c, lg(c, 0, -headR * 1.8, 0, 0, '#5d7da0', '#22364b')); strk(c, ink, 1.5); c.beginPath(); rr(c, 1.5, -headR * .72, headR + 1.4, 4.2, 1.8); fillc(c, 'rgba(160,220,255,.7)'); strk(c, ink, 1); }
    if (boss) { c.beginPath(); c.moveTo(-headR - .8, -headR * .3); c.quadraticCurveTo(0, -headR * 2, headR + .8, -headR * .3); c.lineTo(headR + 3, -headR * .12); c.lineTo(-headR - 3, -headR * .12); c.closePath(); fillc(c, lg(c, 0, -headR * 1.8, 0, 0, '#ffe45a', '#e0a010')); strk(c, '#6b4605', 1.5); c.beginPath(); rr(c, 3.4, -headR * 1.3, 6, 4.6, 1.6); fillc(c, '#fff7c2'); strk(c, '#6b4605', 1); c.save(); c.globalAlpha = .32 + .1 * Math.sin((o.t || 0) * 6); c.beginPath(); c.moveTo(9, -headR * 1.1); c.lineTo(30, -headR * 1.8); c.lineTo(30, -headR * .3); c.closePath(); fillc(c, '#fff7b0'); c.restore(); }
    c.restore();

    // ön kol
    const sx = dead ? 6 : 8;
    limb(c, [[5, shY + 1], [dead ? 12 : 16, dead ? -47 : shY + 1 + Math.sin(ph * 2) * 1.4], [dead ? 15 : 26, dead ? -56 : handY - 1]], 4.6, skin[0], ink);
    circ(c, dead ? 15 : 26.4, dead ? -57 : handY - 1, 3.5); fillc(c, skin[0]); strk(c, ink, 1.2);
    if (!dead) { c.beginPath(); c.moveTo(5, shY - 1.2); c.lineTo(sx + 6, shY - 1); c.lineTo(sx + 6, shY + 4.6); c.lineTo(5, shY + 4.2); c.closePath(); fillc(c, S.shirt[0]); strk(c, ink, 1.1); }
    if (type === 'shielded' && !dead && (z.sh || 0) > 0) { // çevik kuvvet kalkanı
      const dmg = Math.max(0, Math.min(4, 5 - z.sh));
      c.save(); c.translate(29, -27); c.beginPath(); rr(c, -6.8, -24, 13.6, 42, 5.4); fillc(c, lg(c, -6, 0, 7, 0, '#c1d3e2', '#566b80', '#eaf3fa')); strk(c, INK.steel, 1.8);
      c.beginPath(); rr(c, -3.4, -18, 6.8, 8, 2.4); fillc(c, 'rgba(24,52,84,.82)'); strk(c, INK.steel, 1);
      c.fillStyle = '#ffd23a'; for (let i = 0; i < 2; i++) c.fillRect(-5.6, 2 + i * 6.4, 11.2, 3);
      for (const py of [-21, 14]) { circ(c, 0, py, 1.3); fillc(c, '#eef3f6'); }
      if (dmg > 0) { c.strokeStyle = 'rgba(16,26,38,.85)'; c.lineWidth = 1.1; c.lineCap = 'round'; c.beginPath(); c.moveTo(-5, -4); c.lineTo(-1, 0); c.lineTo(-3, 6); if (dmg > 1) { c.moveTo(4, -14); c.lineTo(1, -8); c.lineTo(5, -3); } if (dmg > 2) { c.moveTo(-4, 11); c.lineTo(1, 8); c.lineTo(5, 13); } c.stroke(); }
      c.restore();
    }
    if (boss) { // omuzdaki kürek
      c.save(); c.translate(-6, shY - 2); c.rotate(-.42); limb(c, [[-4, 22], [8, -30]], 3.2, '#9a6a38', INK.wood);
      c.beginPath(); rr(c, 2, -46, 11, 17, 3); fillc(c, lg(c, 2, -46, 13, -29, '#f1f3f4', '#7a828a')); strk(c, INK.steel, 1.5); c.restore();
    }
    c.restore();
  }

  // ---------- Toplanabilir kasalar ----------
  const PK = { repair: ['#6fd45a', '#2f8f26'], fuel: ['#ffd23a', '#d18a08'], nitro: ['#54bcff', '#1c6fc9'] };
  function pickup(c, kind, x, groundY, t) {
    const col = PK[kind] || PK.repair, bob = Math.sin(t * 3 + x * .013) * 3.2, pulse = 1 + Math.sin(t * 4 + x * .01) * .05;
    c.save(); c.translate(x, groundY - 36 + bob);
    c.fillStyle = 'rgba(0,0,0,.18)'; c.beginPath(); c.ellipse(0, 36 - bob, 11, 3, 0, 0, TAU); c.fill();
    c.scale(pulse, pulse);
    circ(c, 0, 0, 23); fillc(c, 'rgba(255,255,255,.28)');
    c.beginPath(); rr(c, -14, -14, 28, 28, 7); fillc(c, lg(c, 0, -14, 0, 14, '#ffffff', '#e8dcb8')); strk(c, col[1], 2.6);
    circ(c, 0, 0, 9.6); fillc(c, lg(c, 0, -10, 0, 10, col[0], col[1])); strk(c, 'rgba(0,0,0,.28)', 1);
    c.fillStyle = '#fff'; c.strokeStyle = '#fff'; c.lineCap = 'round'; c.lineJoin = 'round';
    if (kind === 'fuel') { c.beginPath(); c.moveTo(0, -6.4); c.quadraticCurveTo(6.4, 1, 4.6, 3.6); c.quadraticCurveTo(0, 8, -4.6, 3.6); c.quadraticCurveTo(-6.4, 1, 0, -6.4); c.closePath(); c.fill(); }
    else if (kind === 'nitro') { c.beginPath(); c.moveTo(1.6, -7); c.lineTo(-4.6, 1.2); c.lineTo(-.4, 1.2); c.lineTo(-1.6, 7); c.lineTo(4.8, -1.4); c.lineTo(.6, -1.4); c.closePath(); c.fill(); }
    else { c.lineWidth = 2.6; c.beginPath(); c.moveTo(-4.4, 4.4); c.lineTo(2.4, -2.4); c.stroke(); c.beginPath(); c.arc(3.8, -3.8, 3.4, 0, TAU); c.lineWidth = 2.2; c.stroke(); }
    star(c, 12, -13, 3.2, t * 2, '#ffe66a', '#a56b00', .7);
    c.restore();
  }

  // ---------- Efektler ----------
  function puff(c, x, y, r, a, tone) {
    c.save(); c.globalAlpha = a;
    const arcs = (dx, dy, k) => { c.beginPath(); for (const [ax, ay, ar] of [[0, 0, 1], [-.72, .22, .72], [.74, .16, .68], [.08, -.56, .7]]) { c.moveTo(x + dx + (ax + ar) * r, y + dy + ay * r); c.arc(x + dx + ax * r, y + dy + ay * r, ar * r * k, 0, TAU); } };
    arcs(r * .1, r * .16, 1); c.fillStyle = 'rgba(140,170,190,.8)'; c.fill();
    arcs(0, 0, 1); c.fillStyle = tone || '#ffffff'; c.fill();
    c.restore();
  }
  function flame(c, len, w, t) {
    const f = 1 + Math.sin(t * 55) * .15 + Math.sin(t * 37) * .1;
    c.beginPath(); c.moveTo(0, -w); c.quadraticCurveTo(-len * .5 * f, -w * 1.15, -len * f, 0); c.quadraticCurveTo(-len * .5 * f, w * 1.15, 0, w); c.closePath(); fillc(c, lg(c, -len, 0, 0, 0, '#ff5a1f', '#ffc83a'));
    c.beginPath(); c.moveTo(0, -w * .5); c.quadraticCurveTo(-len * .32 * f, -w * .55, -len * .62 * f, 0); c.quadraticCurveTo(-len * .32 * f, w * .55, 0, w * .5); c.closePath(); fillc(c, '#fffbe0');
  }
  function leaf(c, x, y, r, rot, col) {
    c.save(); c.translate(x, y); c.rotate(rot); c.beginPath(); c.moveTo(-r, 0); c.quadraticCurveTo(0, -r * .9, r, 0); c.quadraticCurveTo(0, r * .9, -r, 0); c.closePath(); fillc(c, col); c.restore();
  }

  Object.assign(A, { zombie, pickup, puff, flame, leaf, ZS });
})(typeof window !== 'undefined' ? window : globalThis);
