// Çelik Yol — hafif, tohumlu zombi türleri ve hareket parametreleri.
(function (g) {
  'use strict';
  const TYPES = {
    walker:      { name: 'Yürüyen', speed: [24, 46], threshold: 140, damage: 3.5, scale: 1, color: '#9ad94f', hp: 1 },
    runner:      { name: 'Koşucu',  speed: [78, 112], threshold: 165, damage: 4.5, scale: .96, color: '#a6e24f', hp: 1 },
    jumper:      { name: 'Sıçrayan',speed: [42, 66], threshold: 155, damage: 4, scale: 1.02, color: '#8fe06f', hp: 1, jump: 1 },
    fatty:       { name: 'Şişman',  speed: [18, 30], threshold: 255, damage: 8, scale: 1.42, color: '#8ccb4d', hp: 2 },
    bomber:      { name: 'Bombacı', speed: [74, 104], threshold: 120, damage: 2, scale: .98, color: '#d98a4f', hp: 1, bomber: 1 },
    spitter:     { name: 'Tükürükçü', speed: [38, 58], threshold: 150, damage: 3, scale: 1, color: '#9fd05a', hp: 1, spit: 1 },
    gravedigger: { name: 'Mezar bekçisi', speed: [28, 42], threshold: 310, damage: 11, scale: 1.72, color: '#7db760', hp: 3, boss: 1 },
    shielded:    { name: 'Kalkanlı', speed: [30, 48], threshold: 175, damage: 5, scale: 1.06, color: '#8fa6b8', hp: 2, shield: 5 },
  };
  Object.entries({ walker: 1.2, runner: .9, jumper: 1, bomber: 1, spitter: 1.1, fatty: 4.2, gravedigger: 7.5, shielded: 2.8 }).forEach(([k, m]) => { TYPES[k].mass = m; });
  const fract = n => n - Math.floor(n);
  const hash = n => fract(Math.sin(n * 127.1 + 311.7) * 43758.5453123);
  function create(x, seed, allowed = ['walker']) {
    const list = allowed.length ? allowed : ['walker'];
    const roll = hash(seed * 1.13 + x * .017), index = Math.min(list.length - 1, Math.floor(roll * list.length));
    const type = TYPES[list[index]] ? list[index] : 'walker', spec = TYPES[type], r = hash(seed + x * .031);
    return { x, type, alive: 1, phase: hash(x + seed) * 6.28, spd: spec.speed[0] + r * (spec.speed[1] - spec.speed[0]), bite: 0, hp: spec.hp, hitCD: 0, jump: 0, sh: spec.shield || 0, jumpClock: 1.8 + hash(seed * 2 + x) * 2.2, big: type === 'fatty' || type === 'gravedigger' };
  }
  function update(z, dt) {
    const spec = TYPES[z.type] || TYPES.walker;
    z.phase += dt * (z.type === 'runner' ? 8 : 5);
    z.bite = Math.max(0, z.bite - dt);
    z.hitCD = Math.max(0, (z.hitCD || 0) - dt);
    if (spec.jump) {
      z.jumpClock -= dt;
      if (z.jumpClock <= 0 && z.jump <= 0) { z.jump = 1; z.jumpClock = 2.1 + hash(z.x + z.phase) * 1.6; }
      if (z.jump > 0) z.jump = Math.max(0, z.jump - dt * 1.9);
    }
    return spec;
  }
  g.Zombies = { TYPES, create, update };
})(typeof window !== 'undefined' ? window : globalThis);
