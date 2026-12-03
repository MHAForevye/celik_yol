// Çelik Yol — araç inşa temeli. Izgara üstüne ahşap/demir/tekerlek/motor/kargo bloğu dizilir.
// Henüz ekranı yok: oyun şu an Builder.stats(sv.build) ile araç değerlerini hesaplar. Bkz. README "Yapılacaklar".
(function (g) {
  const BLOCKS = {
    wood:   { name: 'Ahşap',    mass: 1,   hp: 30,  cost: 5  },
    iron:   { name: 'Demir',    mass: 2.4, hp: 90,  cost: 14 },
    wheel:  { name: 'Tekerlek', mass: 1.5, hp: 40,  cost: 20, wheel: 1 },
    engine: { name: 'Motor',    mass: 2,   hp: 50,  cost: 30, power: 420 },
    cargo:  { name: 'Teslimat kutusu', mass: 1, hp: 20, cost: 0, cargo: 1 },
    spike:  { name: 'Kazık (ön)',      mass: 1.2, hp: 60, cost: 18, crush: 1 },
  };
  const COLS = 8, ROWS = 5;
  // Varsayılan araç: 2 tekerlek, motor, ahşap taban, kargo ve ön kazık. null = boş hücre.
  const DEFAULT = [
    [null, null, 'cargo', null, null, null, null, null],
    [null, 'wood', 'wood', 'engine', 'spike', null, null, null],
    [null, 'wood', 'iron', 'iron', 'wood', null, null, null],
    [null, 'wheel', null, null, 'wheel', null, null, null],
    [null, null, null, null, null, null, null, null],
  ];
  function stats(grid) {
    grid = grid || DEFAULT;
    const s = { mass: 0, hp: 0, power: 0, wheels: 0, cargo: 0, crush: 0, cost: 0, blocks: 0 };
    for (const row of grid) for (const id of row) {
      const b = BLOCKS[id]; if (!b) continue;
      s.blocks++; s.mass += b.mass; s.hp += b.hp; s.cost += b.cost;
      s.power += b.power || 0; s.wheels += b.wheel || 0; s.cargo += b.cargo || 0; s.crush += b.crush || 0;
    }
    s.valid = s.wheels >= 1 && s.power > 0 && s.cargo >= 1;
    s.powerMul = s.valid ? Math.max(.5, Math.min(1.6, s.power / Math.max(1, s.mass) / 26)) : 1;
    s.armorMul = Math.max(.6, Math.min(1.4, s.hp / 450));
    return s;
  }
  g.Builder = { BLOCKS, COLS, ROWS, DEFAULT, stats };
})(typeof window !== 'undefined' ? window : globalThis);
