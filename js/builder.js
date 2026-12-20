// Çelik Yol — ızgara tabanlı araç tasarımı ve rijit gövde modeli (v8: serbest tasarım).
(function (g) {
  'use strict';
  const CELL = 28, COLS = 12, ROWS = 8;
  // cat: paletteki grup. price (cost) yalnızca bilgi/tasarruf bonusu içindir; tasarımı kısıtlamaz.
  const BLOCKS = {
    wood:     { name: 'Ahşap çerçeve',    short: 'Ahşap',   cat: 'frame',  mass: 1,    hp: 48,  cost: 5,   material: 'wood',   desc: 'Hafif ve ucuz çerçeve. Sert darbede kırılır.' },
    iron:     { name: 'Demir çerçeve',    short: 'Demir',   cat: 'frame',  mass: 2.2,  hp: 125, cost: 14,  material: 'iron',   desc: 'Ağır ama çok dayanıklı.' },
    shield:   { name: 'Kafes / kalkan',   short: 'Kafes',   cat: 'frame',  mass: 1.5,  hp: 108, cost: 24,  material: 'iron',   shield: 1, desc: 'Zombilerin tutunmasını ve ısırmasını azaltır.' },
    plate:    { name: 'Zırh plakası',    short: 'Plaka',   cat: 'frame',  mass: 3.2,  hp: 230, cost: 40,  material: 'iron',   desc: 'Çok ağır ve çok sağlam. Mermi, ısırık ve patlamaya karşı en iyi koruma.' },
    wheel:    { name: 'Tekerlek',         short: 'Teker',   cat: 'wheel',  mass: 1.4,  hp: 56,  cost: 20,  material: 'rubber', wheel: 1, radius: 13, desc: 'Aracı zeminde taşır ve motordan gücü yola aktarır.' },
    bigwheel: { name: 'Büyük tekerlek',   short: 'Büyük',   cat: 'wheel',  mass: 2.1,  hp: 82,  cost: 32,  material: 'rubber', wheel: 1, radius: 17, desc: 'Engellerde daha iyi tutuş ve açıklık.' },
    engine:   { name: 'Motor',            short: 'Motor',   cat: 'power',  mass: 2.4,  hp: 76,  cost: 30,  material: 'engine', power: 1500, desc: 'Tekerlekleri döndürür. Tekerlek gerektirir. Kanal verirsen kendi düğmesiyle tek başına çalışır.' },
    plane:    { name: 'Uçak motoru',      short: 'Uçak',    cat: 'power',  mass: 3.1,  hp: 70,  cost: 120, material: 'engine', air: 1250, burn: .35, desc: 'Pervaneli uçak motoru: gazda ileri güçlü itki verir, tekerlek gerekmez.' },
    jet:      { name: 'Jet motoru',       short: 'Jet',     cat: 'power',  mass: 3.6,  hp: 64,  cost: 260, material: 'engine', air: 2500, burn: .9, desc: 'Çok güçlü itki; yakıtı hızlı yer.' },
    fan:      { name: 'Pervane',          short: 'Pervane', cat: 'power',  mass: .85,  hp: 42,  cost: 35,  material: 'engine', fan: 115, desc: 'Yakıt harcamadan hafif itki üretir. ANA kanalda sürekli çalışır; kanal verirsen düğmeyle açılır.' },
    rocket:   { name: 'Roket',            short: 'Roket',   cat: 'power',  mass: 1.25, hp: 34,  cost: 50,  material: 'engine', rocket: 1, desc: 'Tek kullanımlık güçlü itki. Her roket ayrı ateşlenir; konumuna göre aracı döndürür. Kanal verirsen kendi düğmesi olur.' },
    spike:    { name: 'Ön kazık',         short: 'Kazık',   cat: 'extra',  mass: .9,   hp: 68,  cost: 18,  material: 'iron',   crush: 1, desc: 'Ön tarafta zombileri ezmeyi kolaylaştırır.' },
    spring:   { name: 'Yay',              short: 'Yay',     cat: 'extra',  mass: 1.1,  hp: 58,  cost: 24,  material: 'iron',   spring: 1, desc: 'İniş darbelerini yumuşatır.' },
    balloon:  { name: 'Balon',            short: 'Balon',   cat: 'extra',  mass: .25,  hp: 10,  cost: 12,  material: 'cloth',  lift: 1, desc: 'Aracı yukarı çeker. Hasar alınca patlar.' },
    umbrella: { name: 'Şemsiye',          short: 'Şemsiye', cat: 'extra',  mass: .35,  hp: 22,  cost: 18,  material: 'cloth',  chute: 1, desc: 'Düşüşü yavaşlatır, inişi yumuşatır.' },
    repair:   { name: 'Tamir robotu',    short: 'Tamir',   cat: 'extra',  mass: 1.2,  hp: 50,  cost: 90,  material: 'engine', repair: 1, desc: 'Araç giderken en hasarlı parçayı yavaş yavaş onarır. Birden fazlası daha hızlı onarır.' },
    turret:   { name: 'Otomatik taret',   short: 'Taret',   cat: 'extra',  mass: 1.5,  hp: 62,  cost: 70,  material: 'iron',   turret: 1, desc: 'Menzildeki zombi, nişancı ve uzaktaki varilleri kendiliğinden vurur. Varilleri güvenli mesafeden patlatır.' },
    cargo:    { name: 'Teslimat kutusu',  short: 'Kargo',   cat: 'cargo',  mass: 1.05, hp: 78,  cost: 0,   material: 'cargo',  cargo: 1, desc: 'Zombi kuryenin bulunduğu kutu. Bitişe sağlam ulaşmalı.' },
  };
  // Palet sırası: çerçeveler → tekerlekler → güç → ekstralar → kargo.
  const ORDER = ['wood', 'iron', 'shield', 'plate', 'wheel', 'bigwheel', 'engine', 'plane', 'jet', 'fan', 'rocket', 'spike', 'spring', 'balloon', 'umbrella', 'repair', 'turret', 'cargo'];
  const CATS = { frame: 'Çerçeve', wheel: 'Tekerlek', power: 'Güç', extra: 'Ekstra', cargo: 'Kargo' };

  // v13: motor / roket / pervane kanalları. Kanal 0 = ANA (Gaz tuşu ve R); 1..6 = bağımsız kanal (klavye 1-6, ekranda kendi düğmesi).
  const CH_MAX = 6;
  const CHANNELS = [
    { id: 0, label: 'ANA', color: '#e3e9ec', ink: '#39424a', txt: '#39424a' },
    { id: 1, label: '1', color: '#ff5a4a', ink: '#6b1209', txt: '#ffffff' },
    { id: 2, label: '2', color: '#3da5ff', ink: '#0b3a73', txt: '#ffffff' },
    { id: 3, label: '3', color: '#4fd35a', ink: '#0f4a14', txt: '#0b3a10' },
    { id: 4, label: '4', color: '#ffc21a', ink: '#6b4605', txt: '#4a3003' },
    { id: 5, label: '5', color: '#b86cff', ink: '#3d1672', txt: '#ffffff' },
    { id: 6, label: '6', color: '#2fd6c8', ink: '#08463f', txt: '#06332e' },
  ];
  // Kanala bağlanabilen parçalar
  const isCtrl = id => id === 'engine' || id === 'plane' || id === 'jet' || id === 'fan' || id === 'rocket';
  const emptyChans = (cols = COLS, rows = ROWS) => Array.from({ length: rows }, () => new Array(cols).fill(0));
  const cloneChans = ch => (ch || []).map(row => (row || []).slice());
  // Kanal haritasını ızgaraya uydurur: yalnızca kanala bağlanabilen parçalarda 1..6 değeri kalır.
  function normalizeChans(chans, grid, cols = COLS, rows = ROWS) {
    const out = emptyChans(cols, rows);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const v = Math.floor(Number(chans?.[r]?.[c]));
      if (isCtrl(grid?.[r]?.[c]) && v >= 1 && v <= CH_MAX) out[r][c] = v;
    }
    return out;
  }

  // Eski (v7) küçük ızgaradaki varsayılan araç; yeni ızgarada ortalanarak yerleştirilir.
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
  function bounds(grid) {
    let r0 = 1e9, r1 = -1, c0 = 1e9, c1 = -1;
    (grid || []).forEach((row, r) => (row || []).forEach((id, c) => { if (BLOCKS[id]) { r0 = Math.min(r0, r); r1 = Math.max(r1, r); c0 = Math.min(c0, c); c1 = Math.max(c1, c); } }));
    return r1 < 0 ? null : { r0, r1, c0, c1, w: c1 - c0 + 1, h: r1 - r0 + 1 };
  }
  // Mevcut tasarımı hücre sınırına göre ortalar (eski küçük ızgaralı kayıtları yeni ızgaraya taşır).
  function recenter(grid, cols = COLS, rows = ROWS) {
    const b = bounds(grid);
    if (!b || b.w > cols || b.h > rows) return normalize(grid, cols, rows);
    const dc = Math.floor((cols - b.w) / 2) - b.c0, dr = Math.min(rows - b.h, Math.floor((rows - b.h) / 2) + 1) - b.r0;
    const out = normalize([], cols, rows);
    for (let r = b.r0; r <= b.r1; r++) for (let c = b.c0; c <= b.c1; c++) if (BLOCKS[grid[r]?.[c]]) out[r + dr][c + dc] = grid[r][c];
    return out;
  }
  const defaultGrid = (cols = COLS, rows = ROWS) => recenter(DEFAULT, cols, rows);
  // Izgara recenter ile kayarsa kanallar da aynı kaymayı alır.
  function recenterChans(chans, grid, cols = COLS, rows = ROWS) {
    const b = bounds(grid);
    if (!b || b.w > cols || b.h > rows) return normalizeChans(chans, normalize(grid, cols, rows), cols, rows);
    const dc = Math.floor((cols - b.w) / 2) - b.c0, dr = Math.min(rows - b.h, Math.floor((rows - b.h) / 2) + 1) - b.r0;
    const out = emptyChans(cols, rows);
    for (let r = b.r0; r <= b.r1; r++) for (let c = b.c0; c <= b.c1; c++) if (isCtrl(grid[r]?.[c])) out[r + dr][c + dc] = Math.max(0, Math.min(CH_MAX, Math.floor(Number(chans?.[r]?.[c])) || 0));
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
  // Araç olarak gidecek ana grup: kargoyu içeren, en güçlü / en büyük bağlı parça kümesi.
  function groupScore(group) {
    let s = group.length;
    for (const cell of group) { const b = BLOCKS[cell.id]; s += (b.power || 0) / 150 + (b.air || 0) / 120 + (b.fan || 0) / 40 + (b.wheel ? 2 : 0); }
    return s;
  }
  function pickMain(groups) {
    const withCargo = groups.filter(gr => gr.some(cell => cell.id === 'cargo'));
    if (!withCargo.length) return null;
    return withCargo.slice().sort((a, b) => groupScore(b) - groupScore(a))[0];
  }
  // Ana gruba bağlı olmayan parçalar araçla gitmez; ana grup dışındaki hücreler boşaltılır.
  function mainGrid(grid) {
    const main = pickMain(connectedComponents(grid));
    const out = grid.map(row => row.map(() => null));
    if (main) for (const cell of main) out[cell.r][cell.c] = cell.id;
    return out;
  }
  function compile(sourceGrid, options = {}) {
    const rows = Number.isInteger(options.rows) ? options.rows : ROWS;
    const cols = Number.isInteger(options.cols) ? options.cols : COLS;
    const cellSize = Number.isFinite(options.cellSize) ? options.cellSize : CELL;
    const grid = normalize(sourceGrid, cols, rows), raw = [];
    let mass = 0, rawX = 0, rawY = 0, power = 0, fan = 0, rocket = 0, crush = 0, shield = 0, spring = 0, cargo = 0, hp = 0, cost = 0;
    let air = 0, burn = 0, lift = 0, chute = 0, armorHp = 0, armorN = 0, turret = 0, repair = 0;
    const chans = normalizeChans(options.chans, grid, cols, rows), chInfo = {};
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const id = grid[r][c], spec = BLOCKS[id]; if (!spec) continue;
      const m = spec.mass, x = (c - (cols - 1) / 2) * cellSize, y = (r - (rows - 1) / 2) * cellSize;
      const ch = isCtrl(id) ? chans[r][c] : 0;
      const block = { key: r * cols + c, id, r, c, x, y, mass: m, hp: spec.hp, cost: spec.cost, spec, ch };
      if (isCtrl(id)) { const q = chInfo[ch] || (chInfo[ch] = { engine: 0, air: 0, fan: 0, rocket: 0 }); if (spec.power) q.engine++; else if (spec.air) q.air++; else if (spec.fan) q.fan++; else if (spec.rocket) q.rocket++; }
      raw.push(block); mass += m; rawX += x * m; rawY += y * m;
      hp += spec.hp; cost += spec.cost; power += spec.power || 0; fan += spec.fan || 0;
      rocket += spec.rocket || 0; crush += spec.crush || 0; shield += spec.shield || 0;
      spring += spec.spring || 0; cargo += spec.cargo || 0;
      turret += spec.turret || 0; repair += spec.repair || 0; air += spec.air || 0; burn += spec.burn || 0; lift += spec.lift || 0; chute += spec.chute || 0;
      if (spec.material !== 'cloth') { armorHp += spec.hp; armorN++; }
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
    const blockBottom = blocks.reduce((max, b) => Math.max(max, b.y + cellSize * .46), -Infinity);
    // Aracın en alçak noktası: tekerlekli tasarımda tekerlek tabanı, tekerleksiz tasarımda blok tabanı.
    const bottom = Math.max(Number.isFinite(wheelBottom) ? wheelBottom : -Infinity, Number.isFinite(blockBottom) ? blockBottom : -Infinity);
    const armorMul = Math.max(.55, Math.min(1.5, armorHp / Math.max(1, armorN * 68)));
    const chUsed = Object.keys(chInfo).map(Number).filter(k => k > 0).sort((a, b) => a - b);
    const stats = { blocks: blocks.length, mass, hp, power, wheels: wheels.length, cargo, crush, shield, fan, rocket, spring, cost, armorMul, air, burn, lift, chute, turret, repair, chUsed, chInfo };
    return { grid, chans, cols, rows, cellSize, blocks, wheels, center, mass, inertia: Math.max(3600, inertiaRaw * .36), inertiaRaw,
      wheelBottom: Number.isFinite(wheelBottom) ? wheelBottom : 0, bottom: Number.isFinite(bottom) ? bottom : 0, stats };
  }
  // Araç hareket edebilir mi? (tekerlek+motor, uçak/jet motoru, pervane veya roket)
  // Güç/kütle oranı: varsayılan araç ≈133. 60'ın altı ağır kalır.
  const powerRatio = s => s.mass > 0 ? ((s.power || 0) + (s.air || 0) * .8 + (s.fan || 0) * 2) / s.mass : 0;
  const canMove = s => (s.power > 0 && s.wheels > 0) || s.air > 0 || s.fan > 0 || s.rocket > 0;
  function stats(grid) {
    const model = compile(mainGrid(normalize(grid)));
    const s = { ...model.stats, inertia: model.inertia };
    s.valid = s.cargo >= 1 && canMove(s);
    s.powerMul = s.valid ? Math.max(.42, Math.min(1.7, (s.power + s.air * .6) / Math.max(1, s.mass) / 25)) : 1;
    return s;
  }
  // Serbest tasarım: yalnızca kargo ve hareket kabiliyeti zorunlu; kalan her şey uyarıdır.
  function validate(grid, rules = {}) {
    const cols = rules.cols || COLS, rows = rules.rows || ROWS;
    const normalized = normalize(grid, cols, rows), groups = connectedComponents(normalized);
    const main = pickMain(groups), kept = mainGrid(normalized);
    const model = compile(kept, { cols, rows, cellSize: rules.cellSize, chans: rules.chans }), s = model.stats;
    const total = normalized.reduce((n, row) => n + row.filter(Boolean).length, 0);
    const loose = new Set();
    const mainKeys = new Set((main || []).map(cell => cell.r * cols + cell.c));
    normalized.forEach((row, r) => row.forEach((id, c) => { if (id && !mainKeys.has(r * cols + c)) loose.add(r * cols + c); }));
    const errors = [], warnings = [];
    if (!total) errors.push('Önce bir teslimat kutusu yerleştir.');
    else if (!main) errors.push('Teslimat kutusu yerleştirilmemiş.');
    else if (!canMove(s)) {
      if (s.power > 0 && !s.wheels) errors.push('Motor tekerleksiz güç aktaramaz. Tekerlek ekle ya da uçak motoru kullan.');
      else errors.push('Aracı hareket ettirecek bir şey ekle: motor + tekerlek, uçak motoru, pervane veya roket.');
    }
    if (loose.size) warnings.push(loose.size + ' parça araca bağlı değil; yola çıkmayacak.');
    if (main && canMove(s) && s.power > 0 && !s.wheels && !s.air) warnings.push('Motorun gücü için tekerlek gerekli.');
    if (main && s.rocket > 0 && !(s.power > 0 || s.air > 0 || s.fan > 0)) warnings.push('Yalnızca roketle uzun yol gidilmez; sürekli bir güç kaynağı ekle.');
    if (main && canMove(s) && s.mass > 0 && powerRatio(s) < 60) warnings.push('Araç ağır kaldı; daha güçlü motor ekle ya da bazı parçaları çıkar.');
    // Kanal uyarıları: Gaz tuşuna bağlı bir sürücü yoksa oyuncu bunu bilmeli.
    if (main && canMove(s) && s.chUsed.length) {
      const main0 = s.chInfo[0] || { engine: 0, air: 0 };
      if (!(main0.engine || main0.air)) warnings.push('ANA kanalda (Gaz) motor yok: aracı ' + s.chUsed.join(' · ') + ' numaralı kanal düğmeleriyle sürmen gerekir.');
    }
    return { valid: errors.length === 0, errors, warnings, grid: normalized, mainGrid: kept, loose, model, stats: s, groups, main };
  }

  g.Builder = { CELL, COLS, ROWS, BLOCKS, ORDER, CATS, DEFAULT, CH_MAX, CHANNELS, isCtrl, emptyChans, cloneChans, normalizeChans, recenterChans, normalize, clone, bounds, recenter, defaultGrid, compile, stats, validate, connectedComponents, mainGrid, canMove, powerRatio, groupScore };
})(typeof window !== 'undefined' ? window : globalThis);
