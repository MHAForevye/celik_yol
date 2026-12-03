// Çelik Yol — ızgara tabanlı araç tasarımı ve rijit gövde modeli.
(function (g) {
  'use strict';
  const CELL = 28, COLS = 8, ROWS = 5;
  const BLOCKS = {
    wood:     { name: 'Ahşap',            short: 'AHŞAP',   mass: 1,   hp: 48,  cost: 5,  material: 'wood',   desc: 'Hafif ve ucuz; sert darbede kırılır.' },
    iron:     { name: 'Demir',            short: 'DEMİR',   mass: 2.2, hp: 125, cost: 14, material: 'iron',   desc: 'Ağır ama çok dayanıklı.' },
    wheel:    { name: 'Tekerlek',         short: 'TEKER',   mass: 1.4, hp: 56,  cost: 20, material: 'rubber', wheel: 1, radius: 13, desc: 'Aracı zeminde taşır ve sürüş sağlar.' },
    bigwheel: { name: 'Büyük tekerlek',   short: 'BÜYÜK',   mass: 2.1, hp: 82,  cost: 32, material: 'rubber', wheel: 1, radius: 17, desc: 'Engellerde daha iyi tutuş ve açıklık.' },
    engine:   { name: 'Motor',            short: 'MOTOR',   mass: 2.4, hp: 76,  cost: 30, material: 'engine',  power: 1500, desc: 'Araca sürüş gücü verir.' },
    fan:      { name: 'Pervane',          short: 'PERVANE', mass: .85,hp: 42,  cost: 35, material: 'engine',  fan: 115, desc: 'Sürekli hafif itki üretir.' },
    rocket:   { name: 'Roket',            short: 'ROKET',   mass: 1.25,hp: 34,  cost: 50, material: 'engine',  rocket: 1, desc: 'Tek kullanımlık güçlü itki.' },
    spike:    { name: 'Ön kazık',         short: 'KAZIK',   mass: .9, hp: 68,  cost: 18, material: 'iron',   crush: 1, desc: 'Ön tarafta zombileri ezmeyi kolaylaştırır.' },
    cargo:    { name: 'Teslimat kutusu',  short: 'KARGO',   mass: 1.05,hp: 78, cost: 0,  material: 'cargo',  cargo: 1, desc: 'Bitişe sağlam ulaşması gereken yük.' },
    spring:   { name: 'Yay',             short: 'YAY',     mass: 1.1, hp: 58,  cost: 24, material: 'iron',   spring: 1, desc: 'İniş darbelerini yumuşatır.' },
    shield:   { name: 'Kafes / kalkan',   short: 'KALKAN', mass: 1.5, hp: 108, cost: 24, material: 'iron',   shield: 1, desc: 'Zombilerin tutunmasını ve ısırmasını azaltır.' },
  };
  const DEFAULT = [
    [null, null, 'cargo', null, null, null, null, null],
    [null, 'wood', 'engine', 'wood', null, null, null, null],
    [null, 'wood', 'wood', 'wood', null, null, null, null],
    [null, 'wheel', null, 'wheel', null, null, null, null],
    [null, null, null, null, null, null, null, null],
  ];

  const clone = grid => grid.map(row => row.slice());
  function normalize(grid, cols = COLS, rows = ROWS) {
    const out = [];
    for (let r = 0; r < rows; r++) {
      const source = Array.isArray(grid?.[r]) ? grid[r] : [];
      out.push(Array.from({ length: cols }, (_, c) => BLOCKS[source[c]] ? source[c] : null));
    }
    return out;
  }
  function connectedComponents(grid) {
    const cells = [];
    for (let r = 0; r < grid.length; r++) for (let c = 0; c < (grid[r] || []).length; c++) {
      if (BLOCKS[grid[r][c]]) cells.push({ r, c, id: grid[r][c] });
    }
    const key = (r, c) => r + ':' + c, remaining = new Map(cells.map(cell => [key(cell.r, cell.c), cell]));
    const groups = [];
    while (remaining.size) {
      const first = remaining.values().next().value, stack = [first], group = [];
      remaining.delete(key(first.r, first.c));
      while (stack.length) {
        const cell = stack.pop(); group.push(cell);
        for (const [dr, dc] of [[1,0],[-1,0],[0,1],[0,-1]]) {
          const k = key(cell.r + dr, cell.c + dc), next = remaining.get(k);
          if (next) { remaining.delete(k); stack.push(next); }
        }
      }
      groups.push(group);
    }
    return groups;
  }
  function compile(sourceGrid, options = {}) {
    const rows = Number.isInteger(options.rows) ? options.rows : ROWS;
    const cols = Number.isInteger(options.cols) ? options.cols : COLS;
    const cellSize = Number.isFinite(options.cellSize) ? options.cellSize : CELL;
    const grid = normalize(sourceGrid, cols, rows), raw = [];
    let mass = 0, rawX = 0, rawY = 0, power = 0, fan = 0, rocket = 0, crush = 0, shield = 0, spring = 0, cargo = 0, hp = 0, cost = 0;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const id = grid[r][c], spec = BLOCKS[id]; if (!spec) continue;
      const m = spec.mass, x = (c - (cols - 1) / 2) * cellSize, y = (r - (rows - 1) / 2) * cellSize;
      const block = { key: r * cols + c, id, r, c, x, y, mass: m, hp: spec.hp, cost: spec.cost, spec };
      raw.push(block); mass += m; rawX += x * m; rawY += y * m;
      hp += spec.hp; cost += spec.cost; power += spec.power || 0; fan += spec.fan || 0;
      rocket += spec.rocket || 0; crush += spec.crush || 0; shield += spec.shield || 0;
      spring += spec.spring || 0; cargo += spec.cargo || 0;
    }
    const center = { x: mass ? rawX / mass : 0, y: mass ? rawY / mass : 0 };
    let inertiaRaw = 0;
    const blocks = raw.map(b => {
      const x = b.x - center.x, y = b.y - center.y;
      inertiaRaw += b.mass * (x * x + y * y + cellSize * cellSize / 6);
      return { ...b, x, y };
    });
    const wheels = blocks.filter(b => b.spec.wheel).map(b => ({ key: b.key, id: b.id, x: b.x, y: b.y, radius: b.spec.radius || 13, mass: b.mass }));
    const wheelBottom = wheels.reduce((max, w) => Math.max(max, w.y + w.radius), -Infinity);
    const armorMul = Math.max(.55, Math.min(1.5, hp / Math.max(1, blocks.length * 68)));
    const stats = { blocks: blocks.length, mass, hp, power, wheels: wheels.length, cargo, crush, shield, fan, rocket, spring, cost, armorMul };
    return { grid, cols, rows, cellSize, blocks, wheels, center, mass, inertia: Math.max(3600, inertiaRaw * .36), inertiaRaw, wheelBottom: Number.isFinite(wheelBottom) ? wheelBottom : 0, stats };
  }
  function stats(grid) {
    const model = compile(grid), s = { ...model.stats, inertia: model.inertia };
    s.valid = s.wheels >= 1 && s.power > 0 && s.cargo >= 1;
    s.powerMul = s.valid ? Math.max(.42, Math.min(1.7, s.power / Math.max(1, s.mass) / 25)) : 1;
    return s;
  }
  function validate(grid, rules = {}) {
    const normalized = normalize(grid, rules.cols || COLS, rules.rows || ROWS), model = compile(normalized, rules), s = model.stats;
    const errors = [], occupied = model.blocks;
    if (!s.cargo) errors.push('En az bir teslimat kutusu yerleştir.');
    if (!s.power) errors.push('Aracı hareket ettirmek için en az bir motor gerekli.');
    if (!s.wheels) errors.push('Araca en az bir tekerlek tak.');
    const groups = connectedComponents(normalized);
    if (groups.length > 1) errors.push('Bütün parçalar 4 yönden birbirine bağlı tek bir araç oluşturmalı.');
    const weakWheels = model.blocks.filter(b => b.spec.wheel).filter(b => {
      const adjacent = [[b.r-1,b.c],[b.r+1,b.c],[b.r,b.c-1],[b.r,b.c+1]];
      return !adjacent.some(([r,c]) => BLOCKS[normalized[r]?.[c]] && !BLOCKS[normalized[r][c]].wheel);
    });
    if (weakWheels.length) errors.push('Her tekerlek şasiye üstten veya yandan bağlı olmalı.');
    const unsupported = model.blocks.filter(b => b.spec.wheel).filter(b => BLOCKS[normalized[b.r+1]?.[b.c]]);
    if (unsupported.length) errors.push('Tekerleklerin altında başka blok olmamalı; tekerlekleri en alt sıraya yerleştir.');
    if (rules.allowed) {
      const notAllowed = occupied.filter(b => !rules.allowed.includes(b.id));
      if (notAllowed.length) errors.push('Bu bölümde henüz açılmamış parçalar var: ' + [...new Set(notAllowed.map(b => BLOCKS[b.id].name))].join(', ') + '.');
    }
    if (Number.isFinite(rules.maxBlocks) && s.blocks > rules.maxBlocks) errors.push('Blok sınırı aşıldı: ' + s.blocks + '/' + rules.maxBlocks + '.');
    if (Number.isFinite(rules.maxCost) && s.cost > rules.maxCost) errors.push('Parça bütçesi aşıldı: ' + s.cost + '/' + rules.maxCost + ' kredi.');
    return { valid: errors.length === 0, errors, grid: normalized, model, stats: s, groups };
  }

  g.Builder = { CELL, COLS, ROWS, BLOCKS, DEFAULT, normalize, clone, compile, stats, validate, connectedComponents };
})(typeof window !== 'undefined' ? window : globalThis);
