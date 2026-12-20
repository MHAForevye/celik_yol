// Çelik Yol — çizgi film tarzı (Bad Piggies esintili) çizim kütüphanesi.
// Harici görsel yok: parçalar, zombiler, patlama efektleri ve ikonlar Canvas 2D ile çizilir.
(function (g) {
  'use strict';
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const fract = n => n - Math.floor(n);
  const hash = n => fract(Math.sin(n * 127.1 + 311.7) * 43758.5453123);
  const INK = { wood: '#4a2a10', steel: '#252b30', rubber: '#101215', zomb: '#27440f', paper: '#6b4217' };
  const FONT = '"Arial Rounded MT Bold","Trebuchet MS","Segoe UI",system-ui,sans-serif';

  // ---- Küçük çizim yardımcıları ----
  function rr(c, x, y, w, h, r) {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }
  function lg(c, x0, y0, x1, y1, a, b, mid) {
    const gr = c.createLinearGradient(x0, y0, x1, y1);
    gr.addColorStop(0, a); if (mid) gr.addColorStop(.5, mid); gr.addColorStop(1, b); return gr;
  }
  function circ(c, x, y, r) { c.beginPath(); c.arc(x, y, r, 0, TAU); }
  function fillc(c, col) { c.fillStyle = col; c.fill(); }
  function strk(c, col, w) { c.strokeStyle = col; c.lineWidth = w; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke(); }
  function line(c, x0, y0, x1, y1, col, w) { c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); strk(c, col, w); }
  function nail(c, x, y, r, base, hi, ink) {
    circ(c, x, y, r); fillc(c, base); strk(c, ink, .7);
    circ(c, x - r * .3, y - r * .32, r * .38); fillc(c, hi);
  }
  function hexBolt(c, x, y, r, base, hi, ink) {
    c.beginPath();
    for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + .3; i ? c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r) : c.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); }
    c.closePath(); fillc(c, base); strk(c, ink, .8);
    circ(c, x - r * .22, y - r * .25, r * .34); fillc(c, hi);
  }
  function gear(c, r, teeth, col, edge) {
    const R = r + 2.4, w = TAU / teeth; c.beginPath();
    for (let i = 0; i < teeth; i++) {
      const a = i * w;
      [[a - w * .24, r], [a - w * .14, R], [a + w * .14, R], [a + w * .24, r]].forEach(([ang, rad], k) => {
        const x = Math.cos(ang) * rad, y = Math.sin(ang) * rad; (i === 0 && k === 0) ? c.moveTo(x, y) : c.lineTo(x, y);
      });
    }
    c.closePath(); fillc(c, col); strk(c, edge, 1);
  }
  function star(c, x, y, r, rot, col, edge, w) {
    c.beginPath();
    for (let i = 0; i < 10; i++) { const a = rot + i * Math.PI / 5 - Math.PI / 2, rad = i % 2 ? r * .46 : r; i ? c.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad) : c.moveTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad); }
    c.closePath(); fillc(c, col); if (edge) strk(c, edge, w || 1);
  }
  function cracks(c, f, ink) {
    if (f > .66) return;
    c.save(); c.strokeStyle = ink; c.lineWidth = 1.1; c.lineCap = 'round'; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(-3, -14); c.lineTo(-1, -10.4); c.lineTo(-4.2, -8); c.lineTo(-2.4, -4.8); c.stroke();
    if (f < .33) {
      c.beginPath(); c.moveTo(14, 3); c.lineTo(10.6, 4.4); c.lineTo(11.8, 8); c.lineTo(8.4, 10); c.moveTo(-14, 5); c.lineTo(-10.2, 6.4); c.lineTo(-11.4, 9.6); c.stroke();
      c.fillStyle = 'rgba(30,14,4,.6)'; c.beginPath(); c.moveTo(14, -14); c.lineTo(7.5, -14); c.lineTo(14, -7.5); c.closePath(); c.fill();
    }
    c.restore();
  }
  function frame(c, t, rad, a, b, m, ink, miter) {
    c.beginPath(); rr(c, -14, -14, 28, 28, rad); rr(c, -14 + t, -14 + t, 28 - 2 * t, 28 - 2 * t, 1);
    c.fillStyle = lg(c, -14, -14, 12, 14, a, b, m); c.fill('evenodd'); strk(c, ink, 1.7);
    const i = 14 - t, o = 13 - rad * .22; c.beginPath();
    c.moveTo(-o, -o); c.lineTo(-i, -i); c.moveTo(o, -o); c.lineTo(i, -i); c.moveTo(-o, o); c.lineTo(-i, i); c.moveTo(o, o); c.lineTo(i, i);
    strk(c, miter, .9);
  }

  // ---- Parçalar: hücre uzayı (28×28 birim), merkez (0,0). o: {t, hp(0..1), on, wr, burn, spent, face, look, hue, counter} ----
  const PART = {};

  PART.wood = (c, o) => {
    frame(c, 4.7, 3.2, '#f2cb7e', '#a96d2c', '#d89f4d', INK.wood, 'rgba(74,42,16,.5)');
    c.strokeStyle = 'rgba(255,242,196,.7)'; c.lineWidth = 1; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-9, -12.5); c.lineTo(9, -12.5); c.moveTo(-12.5, -8); c.lineTo(-12.5, 9); c.stroke();
    c.globalAlpha = .5; c.strokeStyle = '#8a5421'; c.lineWidth = .9; c.beginPath();
    c.moveTo(-8.6, -9.8); c.quadraticCurveTo(-4.8, -11, -1.2, -10); c.moveTo(3.4, -9.4); c.lineTo(9, -10.4);
    c.moveTo(-9, 10.4); c.quadraticCurveTo(-4, 9.4, 1.2, 10.4); c.moveTo(4.6, 9.8); c.lineTo(9.6, 10.6);
    c.moveTo(-10.6, -3.4); c.lineTo(-9.9, 3.6); c.moveTo(10.2, -2.6); c.lineTo(10.6, 5.2); c.stroke(); c.globalAlpha = 1;
    c.strokeStyle = 'rgba(40,20,5,.3)'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(-9.3, 9.3); c.lineTo(-9.3, -9.3); c.lineTo(9.3, -9.3); c.stroke();
    for (const [x, y] of [[-11.5, -11.5], [11.5, -11.5], [-11.5, 11.5], [11.5, 11.5]]) nail(c, x, y, 1.45, '#5a3a1d', '#f0d9a3', INK.wood);
    cracks(c, o.hp, INK.wood);
  };

  PART.iron = (c, o) => {
    c.beginPath(); c.moveTo(-9.6, -9.6); c.lineTo(9.6, 9.6); strk(c, INK.steel, 4.6); c.beginPath(); c.moveTo(-9.6, -9.6); c.lineTo(9.6, 9.6); strk(c, '#aab1b6', 2.6);
    c.beginPath(); c.moveTo(-9.6, -10.6); c.lineTo(9.6, 8.6); strk(c, 'rgba(255,255,255,.55)', .8);
    frame(c, 4.4, 2.8, '#f1f3ec', '#767d86', '#b9bfbe', INK.steel, 'rgba(37,43,48,.55)');
    c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 1; c.beginPath(); c.moveTo(-9, -12.4); c.lineTo(9, -12.4); c.moveTo(-12.4, -8); c.lineTo(-12.4, 8); c.stroke();
    for (const [x, y] of [[-11.4, -11.4], [11.4, -11.4], [-11.4, 11.4], [11.4, 11.4]]) hexBolt(c, x, y, 1.9, '#5b636b', '#e5e9ea', INK.steel);
    cracks(c, o.hp, INK.steel);
  };

  PART.shield = (c, o) => {
    frame(c, 4, 2.6, '#cfd5d8', '#59616a', '#8d959c', INK.steel, 'rgba(37,43,48,.55)');
    for (const x of [-6.6, -2.2, 2.2, 6.6]) { c.beginPath(); rr(c, x - 1.1, -10, 2.2, 20, 1); fillc(c, lg(c, x - 1, 0, x + 1, 0, '#eef1f0', '#6f7780')); strk(c, INK.steel, .8); }
    c.beginPath(); rr(c, -10, -1.1, 20, 2.2, 1); fillc(c, '#aab2b8'); strk(c, INK.steel, .8);
    // sarı-siyah uyarı şeridi
    c.save(); c.beginPath(); rr(c, -9.8, 8.1, 19.6, 3.8, 1); c.clip(); c.fillStyle = '#ffd23a'; c.fillRect(-10, 8, 20, 4);
    c.fillStyle = '#2b2b2b'; for (let x = -12; x < 12; x += 5) { c.beginPath(); c.moveTo(x, 12); c.lineTo(x + 2.5, 12); c.lineTo(x + 5.5, 8); c.lineTo(x + 3, 8); c.closePath(); c.fill(); } c.restore();
    for (const [x, y] of [[-11.5, -11.5], [11.5, -11.5], [-11.5, 11.5], [11.5, 11.5]]) hexBolt(c, x, y, 1.7, '#5b636b', '#e5e9ea', INK.steel);
    cracks(c, o.hp, INK.steel);
  };

  function wheelArt(c, o, r, big) {
    c.save(); c.rotate(o.wr || 0);
    circ(c, 0, 0, r); fillc(c, lg(c, 0, -r, 0, r, '#4a4e57', '#1b1d21')); strk(c, INK.rubber, 1.9);
    const n = big ? 14 : 11;
    for (let i = 0; i < n; i++) { c.save(); c.rotate(i * TAU / n); c.beginPath(); rr(c, -1.5, -r + .5, 3, big ? 3.6 : 3, 1); fillc(c, i % 2 ? '#2a2d33' : '#5a5f69'); c.restore(); }
    const hr = r * (big ? .66 : .62);
    circ(c, 0, 0, hr); fillc(c, big ? lg(c, -hr, -hr, hr, hr, '#ffd98a', '#c47f2e') : lg(c, -hr, -hr, hr, hr, '#f4f6ee', '#9aa0a2')); strk(c, INK.rubber, 1.3);
    c.strokeStyle = big ? '#8d5518' : '#6b7278'; c.lineWidth = big ? 2.2 : 1.6; c.lineCap = 'round'; c.beginPath();
    for (let i = 0; i < (big ? 4 : 5); i++) { const a = i * TAU / (big ? 4 : 5); c.moveTo(0, 0); c.lineTo(Math.cos(a) * hr * .86, Math.sin(a) * hr * .86); } c.stroke();
    circ(c, 0, 0, r * .22); fillc(c, big ? '#e44b34' : '#ff9a2c'); strk(c, '#4b2205', 1);
    circ(c, hr * .74, 0, 1.1); fillc(c, '#2b2e33');
    c.restore();
    // sabit ışık yansıması
    c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = 1.5; c.lineCap = 'round'; c.beginPath(); c.arc(0, 0, r - 2.2, Math.PI * 1.08, Math.PI * 1.42); c.stroke();
  }
  PART.wheel = (c, o) => wheelArt(c, o, 13, false);
  PART.bigwheel = (c, o) => wheelArt(c, o, 17, true);

  PART.engine = (c, o) => {
    const on = o.on, t = o.t || 0;
    c.beginPath(); rr(c, -18.5, -2.8, 8, 6.4, 2.2); fillc(c, lg(c, 0, -3, 0, 4, '#8c939a', '#4b5259')); strk(c, INK.steel, 1.3);
    c.beginPath(); rr(c, -13.6, -12.6, 27.2, 25.2, 4.6); fillc(c, lg(c, -13, -12, 13, 13, '#eceee6', '#838a92', '#b9bfc0')); strk(c, INK.steel, 1.8);
    c.beginPath(); rr(c, -6.4, -16.4, 12.8, 5.8, 2); fillc(c, lg(c, 0, -16, 0, -10.6, '#ff7a56', '#c4301b')); strk(c, '#5b1409', 1.2);
    c.save(); c.translate(0, 1.2); c.rotate(on ? t * 9 : .3); gear(c, 6.6, 8, '#454c54', INK.steel); c.restore();
    circ(c, 0, 1.2, 3.4); fillc(c, '#ffc53a'); strk(c, '#6b4605', 1); circ(c, -.6, .5, 1); fillc(c, '#fff3b0');
    for (const [x, y] of [[-10.6, -9.6], [10.6, -9.6], [-10.6, 10.4], [10.6, 10.4]]) hexBolt(c, x, y, 1.5, '#59616a', '#e5e9ea', INK.steel);
    c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 1; c.lineCap = 'round'; c.beginPath(); c.moveTo(-9, -11.4); c.lineTo(8, -11.4); c.stroke();
    if (o.hp < .5) cracks(c, o.hp, INK.steel);
  };

  PART.plane = (c, o) => {
    const on = o.on, t = o.t || 0;
    // egzoz boruları
    for (const x of [-8, -3.5]) { c.beginPath(); rr(c, x - 1.4, -15.3, 2.8, 5, 1.2); fillc(c, '#8d949b'); strk(c, INK.steel, .9); }
    // kaput (kırmızı)
    c.beginPath(); c.moveTo(-13.4, -7.5); c.quadraticCurveTo(-13.8, -11.8, -9.6, -11.8); c.lineTo(5.4, -11.8); c.quadraticCurveTo(9.2, -11.8, 9.2, -6); c.lineTo(9.2, 6); c.quadraticCurveTo(9.2, 11.8, 5.4, 11.8);
    c.lineTo(-9.6, 11.8); c.quadraticCurveTo(-13.8, 11.8, -13.4, 7.5); c.closePath(); fillc(c, lg(c, 0, -12, 0, 12, '#ff6a47', '#b92a18', '#e5432b')); strk(c, '#561a10', 1.8);
    c.strokeStyle = 'rgba(86,26,16,.45)'; c.lineWidth = 1; c.beginPath(); for (const x of [-8, -4, 0]) { c.moveTo(x, -9.4); c.lineTo(x, 9.4); } c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1.1; c.beginPath(); c.moveTo(-10, -9.6); c.lineTo(4, -9.6); c.stroke();
    // ön halka
    c.beginPath(); rr(c, 6.6, -11.9, 4.2, 23.8, 2); fillc(c, lg(c, 6, 0, 11, 0, '#f1f3f4', '#8b939a')); strk(c, INK.steel, 1.2);
    // pervane
    const px = 13.2;
    const ph = on ? t * 40 : .45, bl = Math.abs(Math.cos(ph)) * .55 + .45;
    if (on) { c.beginPath(); c.ellipse(px, 0, 2.4, 17.2, 0, 0, TAU); fillc(c, 'rgba(255,255,255,.26)'); }
    for (const s of [-1, 1]) {
      c.beginPath(); c.moveTo(px - 1, 0); c.quadraticCurveTo(px - 3.6 * bl, s * 9, px - 1.6 * bl, s * 16.6); c.quadraticCurveTo(px + 2.8 * bl, s * 15.2, px + 2.2, s * 2);
      c.closePath(); fillc(c, lg(c, px - 3, 0, px + 3, 0, '#f6d28a', '#b97b36')); strk(c, INK.wood, 1.1);
    }
    c.beginPath(); c.ellipse(px - .4, 0, 3.2, 4.6, 0, 0, TAU); fillc(c, lg(c, px - 3, -4, px + 3, 4, '#fff1a8', '#d9902a')); strk(c, '#6b4605', 1.1);
    if (o.hp < .5) cracks(c, o.hp, '#561a10');
  };

  PART.jet = (c, o) => {
    const on = o.on, t = o.t || 0;
    if (on) { const f = 1 + Math.sin(t * 58) * .16 + Math.sin(t * 33) * .1; c.beginPath(); c.moveTo(-17, -6.4); c.quadraticCurveTo(-30 * f, -7, -46 * f, 0); c.quadraticCurveTo(-30 * f, 7, -17, 6.4); c.closePath(); fillc(c, lg(c, -46, 0, -16, 0, '#ff6a1f', '#ffe27a')); c.beginPath(); c.moveTo(-17, -3.2); c.quadraticCurveTo(-26 * f, -3.4, -34 * f, 0); c.quadraticCurveTo(-26 * f, 3.4, -17, 3.2); c.closePath(); fillc(c, '#fffbe0'); }
    // meme
    c.beginPath(); c.moveTo(-12.6, -7.4); c.lineTo(-18, -9); c.lineTo(-18, 9); c.lineTo(-12.6, 7.4); c.closePath(); fillc(c, lg(c, -18, 0, -12, 0, '#ff9a2e', '#7c3a14')); strk(c, '#3b1b08', 1.4);
    // gövde
    c.beginPath(); rr(c, -13.6, -10.2, 26.2, 20.4, 8); fillc(c, lg(c, 0, -10, 0, 10, '#f4f6f6', '#7b838b', '#b5bcc0')); strk(c, INK.steel, 1.8);
    c.beginPath(); rr(c, -6.4, -10, 3.2, 20, 1); fillc(c, '#e5432b'); c.beginPath(); rr(c, -1.8, -10, 1.8, 20, .8); fillc(c, '#ffd23a');
    c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 1; c.beginPath(); c.moveTo(-10, -8); c.lineTo(8, -8); c.stroke();
    // emiş ağzı
    c.beginPath(); c.ellipse(11.4, 0, 3.6, 9.4, 0, 0, TAU); fillc(c, '#32373d'); strk(c, INK.steel, 1.4);
    c.beginPath(); c.ellipse(11.8, 0, 2.2, 6.4, 0, 0, TAU); fillc(c, '#15181c');
    c.save(); c.translate(11.8, 0); c.rotate(on ? t * 30 : 0); c.strokeStyle = '#8c949b'; c.lineWidth = 1; c.beginPath(); for (let i = 0; i < 3; i++) { c.moveTo(0, -5.6); c.lineTo(0, 5.6); c.rotate(1.047); } c.stroke(); c.restore();
    if (o.hp < .5) cracks(c, o.hp, INK.steel);
  };

  PART.fan = (c, o) => {
    const t = o.t || 0;
    c.beginPath(); rr(c, -13.4, -13.4, 26.8, 26.8, 5.2); fillc(c, lg(c, -13, -13, 13, 13, '#56d2e0', '#1b7f91', '#33aebf')); strk(c, '#0d3a44', 1.8);
    circ(c, 0, 0, 10.6); fillc(c, '#0f5b69'); strk(c, '#0d3a44', 1.3);
    c.save(); c.rotate(t * 16); for (let i = 0; i < 4; i++) { c.save(); c.rotate(i * Math.PI / 2); c.beginPath(); c.moveTo(0, -1); c.quadraticCurveTo(5.8, -3, 3.2, -9.2); c.quadraticCurveTo(-2.4, -8.6, -1.4, -1); c.closePath(); fillc(c, lg(c, -3, -9, 5, -1, '#fffbe0', '#e6d890')); strk(c, '#0d3a44', .8); c.restore(); } c.restore();
    circ(c, 0, 0, 9); fillc(c, 'rgba(255,255,255,.14)');
    circ(c, 0, 0, 2.3); fillc(c, '#ffb62e'); strk(c, '#6b4605', .8);
    for (const [x, y] of [[-11.2, -11.2], [11.2, -11.2], [-11.2, 11.2], [11.2, 11.2]]) hexBolt(c, x, y, 1.3, '#c8d4d6', '#ffffff', '#0d3a44');
    if (o.hp < .5) cracks(c, o.hp, '#0d3a44');
  };

  PART.rocket = (c, o) => {
    const spent = o.spent, red = spent ? ['#9a8f86', '#5d554e'] : ['#ff6a4a', '#c42a16'];
    if (o.burn) { const f = 1 + Math.sin((o.t || 0) * 60) * .18; c.beginPath(); c.moveTo(-11, -4); c.quadraticCurveTo(-24 * f, -5, -34 * f, 0); c.quadraticCurveTo(-24 * f, 5, -11, 4); c.closePath(); fillc(c, lg(c, -34, 0, -10, 0, '#ff8a1f', '#fff6b8')); }
    c.beginPath(); c.moveTo(-10, -4); c.lineTo(-14, -11.6); c.lineTo(-5.6, -7); c.closePath(); fillc(c, spent ? '#6b625b' : '#8f1f12'); strk(c, '#3f0d06', 1.2);
    c.beginPath(); c.moveTo(-10, 4); c.lineTo(-14, 11.6); c.lineTo(-5.6, 7); c.closePath(); fillc(c, spent ? '#6b625b' : '#8f1f12'); strk(c, '#3f0d06', 1.2);
    c.beginPath(); c.moveTo(-11.6, -6.4); c.lineTo(5.6, -6.4); c.quadraticCurveTo(13.4, -6.4, 17.2, 0); c.quadraticCurveTo(13.4, 6.4, 5.6, 6.4); c.lineTo(-11.6, 6.4); c.closePath();
    fillc(c, lg(c, 0, -6.4, 0, 6.4, red[0], red[1], spent ? '#827870' : '#e8412a')); strk(c, '#3f0d06', 1.8);
    c.save(); c.beginPath(); c.moveTo(7.2, -6.4); c.quadraticCurveTo(13.4, -6.4, 17.2, 0); c.quadraticCurveTo(13.4, 6.4, 7.2, 6.4); c.closePath(); c.clip();
    c.fillStyle = spent ? '#d9d2c8' : '#fff7e4'; c.fillRect(7.2, -7, 11, 14); c.restore();
    c.beginPath(); c.moveTo(7.2, -6.2); c.quadraticCurveTo(8.6, 0, 7.2, 6.2); strk(c, '#3f0d06', 1.1);
    c.fillStyle = 'rgba(255,255,255,.85)'; c.fillRect(-5.4, -6.2, 2.6, 12.4);
    circ(c, 1.6, 0, 2.5); fillc(c, '#6bd0ff'); strk(c, '#3f0d06', 1); circ(c, .9, -.8, .8); fillc(c, '#ffffff');
    c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1; c.beginPath(); c.moveTo(-9, -4.6); c.lineTo(4, -4.6); c.stroke();
  };

  PART.spike = (c, o) => {
    c.beginPath(); rr(c, -13.6, -9, 17, 18, 3); fillc(c, lg(c, 0, -9, 0, 9, '#f2cb7e', '#a96d2c')); strk(c, INK.wood, 1.7);
    c.strokeStyle = 'rgba(74,42,16,.5)'; c.lineWidth = .9; c.beginPath(); c.moveTo(-11, -3); c.lineTo(1, -3); c.moveTo(-11, 3.4); c.lineTo(1, 3.4); c.stroke();
    nail(c, -10.8, -6, 1.3, '#5a3a1d', '#f0d9a3', INK.wood); nail(c, -10.8, 6, 1.3, '#5a3a1d', '#f0d9a3', INK.wood);
    c.beginPath(); rr(c, 2.4, -7, 3.6, 14, 1.4); fillc(c, lg(c, 2, 0, 6, 0, '#eef1f2', '#7a828a')); strk(c, INK.steel, 1.2);
    c.beginPath(); c.moveTo(5.6, -6); c.lineTo(17.6, 0); c.lineTo(5.6, 6); c.closePath(); fillc(c, lg(c, 0, -6, 0, 6, '#ffffff', '#8c949b', '#d6dadd')); strk(c, INK.steel, 1.5);
    c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 1; c.beginPath(); c.moveTo(7, -3.6); c.lineTo(14, -.4); c.stroke();
    if (o.hp < .4) cracks(c, o.hp, INK.wood);
  };

  PART.plate = (c, o) => {
    c.beginPath(); rr(c, -13.6, -13.6, 27.2, 27.2, 3.4); fillc(c, lg(c, -13, -13, 13, 13, '#9aa5ad', '#3d474e', '#6b767e')); strk(c, INK.steel, 2);
    c.beginPath(); rr(c, -10, -10, 20, 20, 2); strk(c, 'rgba(20,26,30,.55)', 1.2);
    for (const [x, y] of [[-9.6, -9.6], [9.6, -9.6], [-9.6, 9.6], [9.6, 9.6]]) nail(c, x, y, 1.6, '#262d33', '#dfe6ea', INK.steel);
    c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 1.2; c.lineCap = 'round'; c.beginPath(); c.moveTo(-7, -2); c.lineTo(-1, -8); c.moveTo(-8, 4); c.lineTo(4, -8); c.stroke();
    c.fillStyle = 'rgba(255,210,58,.85)'; c.beginPath(); c.moveTo(-4, 11); c.lineTo(0, 5); c.lineTo(4, 11); c.closePath(); c.fill();
    if (o.hp < .5) cracks(c, o.hp, INK.steel);
  };
  PART.repair = (c, o) => {
    c.beginPath(); rr(c, -12, -11, 24, 22, 4); fillc(c, lg(c, 0, -11, 0, 11, '#f4f6f6', '#9aa5ab')); strk(c, INK.steel, 1.8);
    c.beginPath(); rr(c, -3, -8, 6, 16, 1.4); fillc(c, '#3fbf4a'); c.beginPath(); rr(c, -8, -3, 16, 6, 1.4); fillc(c, '#3fbf4a');
    c.beginPath(); rr(c, -3, -8, 6, 16, 1.4); strk(c, '#1c6a24', 1); c.beginPath(); rr(c, -8, -3, 16, 6, 1.4); strk(c, '#1c6a24', 1);
    c.save(); c.translate(9, -9); c.rotate((o.t || 0) * 3); c.beginPath(); for (let i = 0; i < 6; i++) { const q = i / 6 * TAU, r = i % 2 ? 2.4 : 3.6; c.lineTo(Math.cos(q) * r, Math.sin(q) * r); } c.closePath(); fillc(c, '#ffd23a'); strk(c, INK.steel, .8); c.restore();
    if (o.hp < .4) cracks(c, o.hp, INK.steel);
  };
  PART.turret = (c, o) => {
    c.beginPath(); rr(c, -12, 3.5, 24, 9.5, 3); fillc(c, lg(c, 0, 3, 0, 13, '#9aa5ad', '#4a545b')); strk(c, INK.steel, 1.5);
    nail(c, -8, 8.4, 1.2, '#2c3237', '#dfe6ea', INK.steel); nail(c, 8, 8.4, 1.2, '#2c3237', '#dfe6ea', INK.steel);
    c.save(); c.translate(0, 1); c.rotate(o.aim || 0);
    c.beginPath(); rr(c, 3, -2.8, 17, 5.6, 1.6); fillc(c, lg(c, 0, -3, 0, 3, '#7b868e', '#2d343a')); strk(c, INK.steel, 1.3);
    c.fillStyle = '#14181b'; c.fillRect(17.5, -3.4, 3.2, 6.8);
    if (o.flash) { c.beginPath(); c.moveTo(20.5, 0); for (let i = 0; i < 8; i++) { const q = -1.2 + i * .34, r = i % 2 ? 6 : 11; c.lineTo(20.5 + Math.cos(q) * r, Math.sin(q) * r); } c.closePath(); fillc(c, '#ffe27a'); strk(c, '#ff8a1e', 1); }
    c.restore();
    c.beginPath(); c.arc(0, 3.5, 9, Math.PI, 0); c.closePath(); fillc(c, lg(c, -9, -6, 9, 4, '#dfe6ea', '#5d6870', '#a7b2b9')); strk(c, INK.steel, 1.6);
    c.beginPath(); c.arc(-2.6, -.6, 2.2, Math.PI * 1.1, Math.PI * 1.7); strk(c, 'rgba(255,255,255,.8)', 1.3);
    if (o.hp < .4) cracks(c, o.hp, INK.steel);
  };

  PART.spring = (c, o) => {
    c.beginPath(); rr(c, -12.4, -13.6, 24.8, 4.6, 2); fillc(c, lg(c, 0, -13, 0, -9, '#eef1f2', '#7a828a')); strk(c, INK.steel, 1.3);
    c.beginPath(); rr(c, -12.4, 9, 24.8, 4.6, 2); fillc(c, lg(c, 0, 9, 0, 13.6, '#eef1f2', '#7a828a')); strk(c, INK.steel, 1.3);
    const pts = [[-7.4, -8.4], [7.4, -5.6], [-7.4, -2.8], [7.4, 0], [-7.4, 2.8], [7.4, 5.6], [-7.4, 8.4]];
    c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); strk(c, INK.steel, 4.2);
    c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); strk(c, '#c3cbd2', 2.4);
    c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y - .6) : c.moveTo(x, y - .6)); strk(c, 'rgba(255,255,255,.7)', .8);
    if (o.hp < .4) cracks(c, o.hp, INK.steel);
  };

  const BALLOON_COLS = [['#ff6b5e', '#c92a20'], ['#ffd23a', '#d99a0a'], ['#4db8ff', '#1f78c8'], ['#7fe05a', '#3a9b22'], ['#ff7ac0', '#c93a86']];
  PART.balloon = (c, o) => {
    const col = BALLOON_COLS[(o.hue || 0) % BALLOON_COLS.length], t = o.t || 0;
    // taban (kanca)
    c.beginPath(); rr(c, -7.5, 3.4, 15, 8.6, 2.4); fillc(c, lg(c, 0, 3, 0, 12, '#f2cb7e', '#a96d2c')); strk(c, INK.wood, 1.5);
    circ(c, 0, 3.2, 2.2); fillc(c, '#c3cbd2'); strk(c, INK.steel, 1);
    c.save(); c.translate(0, 3); c.rotate((o.counter || 0) * .6 + Math.sin(t * 2.2 + (o.hue || 0)) * .05);
    c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(2.6, -14, 0, -24); strk(c, 'rgba(60,40,20,.85)', .9);
    c.translate(0, -24);
    c.beginPath(); c.moveTo(0, 1.4); c.bezierCurveTo(-13, -3, -12, -23, 0, -23); c.bezierCurveTo(12, -23, 13, -3, 0, 1.4); c.closePath();
    fillc(c, lg(c, -10, -20, 10, 0, col[0], col[1])); strk(c, 'rgba(40,20,10,.85)', 1.5);
    c.beginPath(); c.moveTo(-2, 1.4); c.lineTo(0, 4.6); c.lineTo(2, 1.4); c.closePath(); fillc(c, col[1]); strk(c, 'rgba(40,20,10,.85)', 1);
    c.beginPath(); c.ellipse(-4.4, -15.4, 2.2, 4.4, -.5, 0, TAU); fillc(c, 'rgba(255,255,255,.65)');
    c.restore();
  };

  const CANOPY = [['#ffd23a', '#d99a0a'], ['#ff7a3d', '#c94a14']];
  PART.umbrella = (c, o) => {
    c.beginPath(); rr(c, -6.5, 5.4, 13, 7, 2.2); fillc(c, lg(c, 0, 5, 0, 12, '#eef1f2', '#7a828a')); strk(c, INK.steel, 1.3);
    c.save(); c.translate(0, 5); c.rotate((o.counter || 0) * .5);
    c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -15); strk(c, '#4a3a2a', 1.8);
    c.beginPath(); c.moveTo(0, -15); c.lineTo(0, -17); strk(c, '#4a3a2a', 1.4);
    // gövde
    const w = 17, top = -29, base = -15;
    c.beginPath(); c.moveTo(-w, base); c.bezierCurveTo(-w, top + 1, w, top + 1, w, base);
    // tırtıklı alt kenar
    const n = 4; for (let i = n; i >= 0; i--) { const x = -w + (i / n) * 2 * w, xm = x - w / n; c.quadraticCurveTo(x - w / n * .0 - w / n * .5, base + 3.2, xm, base); }
    c.closePath(); fillc(c, lg(c, -w, top, w, base, '#ffe47a', '#e0a10c')); strk(c, INK.wood, 1.5);
    c.save(); c.clip(); c.fillStyle = 'rgba(255,122,61,.9)';
    for (const [a, b] of [[-w * .5, -w * .1], [w * .1, w * .5]]) { c.beginPath(); c.moveTo(a, base + 4); c.quadraticCurveTo((a + b) / 2, top, b, base + 4); c.lineTo(b, base + 4); c.closePath(); c.fill(); }
    c.restore();
    c.strokeStyle = 'rgba(74,42,16,.55)'; c.lineWidth = .9; c.beginPath(); for (const x of [-w * .5, -w * .1, w * .1, w * .5]) { c.moveTo(0, top + 2.4); c.quadraticCurveTo(x * .9, (top + base) / 2, x, base + .6); } c.stroke();
    c.restore();
  };

  // Teslimat kutusu: kasanın yuvarlak penceresinde zombi kurye görünür; yüz ifadesi duruma göre değişir.
  function courierFace(c, o) {
    const f = o.face || 'ok', t = o.t || 0, look = clamp(o.look || 0, -1, 1);
    const bob = f === 'happy' ? Math.sin(t * 9) * .6 : Math.sin(t * 3) * .25;
    c.save(); c.translate(0, 1.4 + bob);
    // kafa
    c.beginPath(); c.ellipse(0, 0, 7.6, 7.2, 0, 0, TAU); fillc(c, lg(c, -6, -6, 6, 7, '#b7ea62', '#6fb534')); strk(c, INK.zomb, 1.3);
    // kep (teslimat şapkası)
    c.beginPath(); c.moveTo(-7.3, -2.4); c.quadraticCurveTo(-7, -9.2, 0, -9.4); c.quadraticCurveTo(7, -9.2, 7.3, -2.4); c.quadraticCurveTo(0, -4.6, -7.3, -2.4); c.closePath(); fillc(c, '#3a8cf0'); strk(c, '#143f7a', 1.1);
    c.beginPath(); c.moveTo(1.5, -3.6); c.quadraticCurveTo(7, -3.4, 10.2, -1.2); c.quadraticCurveTo(6, -2.2, 1.5, -2.4); c.closePath(); fillc(c, '#2a6fcb'); strk(c, '#143f7a', 1);
    // gözler
    const ex = [-3.1, 3.2], ey = -.4, er = f === 'scared' ? [3.2, 3.5] : [2.8, 3.1];
    for (let i = 0; i < 2; i++) {
      c.beginPath(); c.ellipse(ex[i], ey, er[i], er[i] * 1.12, 0, 0, TAU); fillc(c, '#ffffff'); strk(c, INK.zomb, .9);
      if (f === 'hurt') { c.strokeStyle = '#27440f'; c.lineWidth = 1.1; c.beginPath(); c.moveTo(ex[i] - 1.5, ey - 1.5); c.lineTo(ex[i] + 1.5, ey + 1.5); c.moveTo(ex[i] + 1.5, ey - 1.5); c.lineTo(ex[i] - 1.5, ey + 1.5); c.stroke(); }
      else { circ(c, ex[i] + look * 1.1, ey + (f === 'scared' ? -.2 : .3), f === 'scared' ? 1 : 1.5); fillc(c, '#1d2d0b'); circ(c, ex[i] + look * 1.1 - .45, ey - .6, .45); fillc(c, '#fff'); }
    }
    // ağız
    c.strokeStyle = '#27440f'; c.lineWidth = 1.1; c.lineCap = 'round';
    if (f === 'scared') { c.beginPath(); c.ellipse(0, 4.4, 1.9, 2.4, 0, 0, TAU); fillc(c, '#3a1a10'); strk(c, '#27440f', .9); }
    else if (f === 'hurt') { c.beginPath(); c.moveTo(-2.6, 4.8); c.quadraticCurveTo(0, 3.2, 2.6, 4.8); c.stroke(); }
    else { c.beginPath(); c.moveTo(-3, 3.4); c.quadraticCurveTo(0, f === 'happy' ? 7.6 : 5.8, 3, 3.4); c.stroke(); if (f === 'happy') { c.fillStyle = '#fff'; c.fillRect(-1.1, 4.6, 2.2, 1.4); } }
    if (f === 'scared') { c.beginPath(); c.moveTo(6.6, -5); c.quadraticCurveTo(8.4, -2.4, 6.6, -1.4); c.quadraticCurveTo(5, -2.6, 6.6, -5); c.closePath(); fillc(c, '#8fdcff'); }
    c.restore();
  }
  PART.cargo = (c, o) => {
    c.beginPath(); rr(c, -13.8, -13.8, 27.6, 27.6, 4.2); fillc(c, lg(c, -13, -13, 13, 13, '#ffb85c', '#b3692a', '#e28f3a')); strk(c, INK.wood, 1.9);
    c.strokeStyle = 'rgba(74,42,16,.45)'; c.lineWidth = 1; c.beginPath(); c.moveTo(-12, 8.2); c.lineTo(12, 8.2); c.moveTo(-12, 11.2); c.lineTo(12, 11.2); c.stroke();
    // yuvarlak pencere
    circ(c, 0, -1.2, 9.6); fillc(c, '#f1c556'); strk(c, INK.wood, 1.4);
    circ(c, 0, -1.2, 8.2); fillc(c, lg(c, 0, -9, 0, 7, '#d4f3ff', '#8fd3ee')); strk(c, '#7a5410', 1);
    c.save(); circ(c, 0, -1.2, 8.1); c.clip(); c.translate(0, -1.2); courierFace(c, o); c.restore();
    c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 1.1; c.lineCap = 'round'; c.beginPath(); c.arc(0, -1.2, 6.6, Math.PI * 1.08, Math.PI * 1.4); c.stroke();
    // köşe demirleri ve çivi
    for (const [x, y, sx, sy] of [[-13.8, -13.8, 1, 1], [13.8, -13.8, -1, 1], [-13.8, 13.8, 1, -1], [13.8, 13.8, -1, -1]]) {
      c.beginPath(); c.moveTo(x, y + sy * 6); c.lineTo(x, y); c.lineTo(x + sx * 6, y); c.lineTo(x + sx * 6, y + sy * 2.2); c.lineTo(x + sx * 2.2, y + sy * 2.2); c.lineTo(x + sx * 2.2, y + sy * 6); c.closePath(); fillc(c, lg(c, x, y, x + sx * 6, y + sy * 6, '#eef1f2', '#7a828a')); strk(c, INK.steel, .9);
    }
    star(c, 8.8, 9.8, 2.9, 0, '#ffd23a', '#7a5410', .8);
    if (o.hp < .5) cracks(c, o.hp, INK.wood);
  };

  // Katman sırası: tekerlekler arkada, çerçeveler, makineler, kargo, süs/kanatlar önde.
  const LAYERS = [['wheel', 'bigwheel'], ['wood', 'iron', 'shield', 'plate', 'spring'], ['engine', 'plane', 'jet', 'fan', 'rocket', 'spike', 'repair', 'turret'], ['cargo'], ['balloon', 'umbrella']];
  const LAYER_OF = {}; LAYERS.forEach((ids, i) => ids.forEach(id => LAYER_OF[id] = i));

  // Kanal rozeti (v13): motor/roket/pervane üzerinde hangi kanala bağlı olduğunu gösterir; kanal basılıyken parlar.
  function chBadge(c, ch, lit) {
    const C = (g.Builder && g.Builder.CHANNELS[ch]) || { color: '#fff', ink: '#222', txt: '#222' };
    c.save(); c.translate(8.6, -9);
    if (lit) { circ(c, 0, 0, 8); fillc(c, 'rgba(255,255,255,.45)'); }
    circ(c, 0, 0, 5.2); fillc(c, lit ? '#ffffff' : C.color); strk(c, C.ink, 1.3);
    c.fillStyle = lit ? C.ink : C.txt; c.font = '900 7.4px ' + FONT; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(ch), 0, .5);
    c.restore();
  }
  // Araç çizimi: oyun, garaj önizlemesi ve ana menü aynı fonksiyonu kullanır.
  // st: { hp:{key:hp}, wr, t, on:{key:bool}, rk:{key:{s}}, badges, press:[bool], face, look, a }
  // (eski) st.gas / st.rocketBurn / st.rocketSpent: on/rk verilmezse tüm parçalar için kullanılır.
  function vehicle(c, model, st) {
    st = st || {};
    const t = st.t || 0, hp = st.hp || null, onMap = st.on || null, rkMap = st.rk || null;
    const blocks = model.blocks;
    for (let layer = 0; layer < LAYERS.length; layer++) {
      for (const b of blocks) {
        if (LAYER_OF[b.id] !== layer) continue;
        const cur = hp ? (hp[b.key] == null ? b.hp : hp[b.key]) : b.hp;
        if (cur <= 0) continue;
        const draw = PART[b.id]; if (!draw) continue;
        const rs = rkMap ? rkMap[b.key] : null;
        const o = { t, hp: clamp(cur / b.hp, 0, 1), on: onMap ? !!onMap[b.key] : !!st.gas, wr: st.wr || 0, burn: rkMap ? !!(rs && rs.s === 1) : st.rocketBurn > 0, spent: rkMap ? !!(rs && rs.s === 2) : !!st.rocketSpent, face: st.face, look: st.look,
          hue: (b.r * 3 + b.c) | 0, counter: -(st.a || 0), aim: st.aim ? st.aim[b.key] : undefined, flash: !!(st.flash && st.flash[b.key] > 0) };
        if (b.id === 'fan') o.on = b.ch ? (onMap ? !!onMap[b.key] : false) : true;
        c.save(); c.translate(b.x, b.y);
        // Hasarlı parça sallanır ve hafif eğilir (yalnızca gerçek sürüşte, tekerlekler hariç).
        const hpR = o.hp;
        if (hp && hpR < .5 && !b.spec.wheel) { const k = (.5 - hpR) / .5, ph = (b.r * 5 + b.c * 3) % 6.28; c.rotate(Math.sin(t * 22 + ph) * .035 * k + Math.sin(ph) * .09 * k); c.translate(0, k * 1.6); }
        draw(c, o);
        if (st.badges && b.ch > 0) chBadge(c, b.ch, !!(st.press && st.press[b.ch]) || (b.id === 'rocket' && !!(rs && rs.s === 1)));
        c.restore();
      }
    }
  }

  // ---- Palet/atölye ikonları (data URL, önbellekli) ----
  const ICONVIEW = { balloon: { s: .56, y: 15 }, umbrella: { s: .82, y: 8 }, wheel: { s: 1.12 }, bigwheel: { s: .92 }, plane: { s: .9, x: -1 }, rocket: { s: .9, x: -2 }, spike: { s: .94, x: -2 }, jet: { s: .96 }, engine: { s: .96 }, cargo: { s: 1.12 }, wood: { s: 1.14 }, iron: { s: 1.14 }, shield: { s: 1.14 }, spring: { s: 1.1 }, fan: { s: 1.08 }, turret: { s: .96, x: -2 }, plate: { s: 1.14 }, repair: { s: 1.04 } };
  const iconCache = new Map();
  function icon(id, px, extra) {
    if (typeof document === 'undefined' || !PART[id]) return '';
    const dpr = Math.min(3, Math.max(1, g.devicePixelRatio || 1)), S = Math.round(px * dpr), key = id + ':' + S + ':' + (extra && extra.face || '');
    if (iconCache.has(key)) return iconCache.get(key);
    const cv = document.createElement('canvas'); cv.width = cv.height = S;
    const c = cv.getContext('2d'), v = ICONVIEW[id] || {}, k = S / 34 * (v.s || 1);
    c.translate(S / 2 + (v.x || 0) * k, S / 2 + (v.y || 0) * k); c.scale(k, k);
    PART[id](c, { t: 0, hp: 1, on: false, wr: .25, face: extra && extra.face || 'ok', hue: 0 });
    const url = cv.toDataURL('image/png'); iconCache.set(key, url); return url;
  }
  // Hücre içine (px ölçeğinde) tek parça çizimi — atölye ızgarası için.
  function drawPart(c, id, o) { const f = PART[id]; if (f) f(c, o || { t: 0, hp: 1, on: false, wr: 0, face: 'ok' }); }

  g.Art = { PART, LAYERS, INK, FONT, TAU, clamp, lerp, hash, fract, rr, lg, circ, fillc, strk, line, nail, hexBolt, gear, star, vehicle, icon, drawPart, courierFace, chBadge };
})(typeof window !== 'undefined' ? window : globalThis);
