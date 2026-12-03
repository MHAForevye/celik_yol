// Çelik Yol — üç temalı dünya, tohumlu arazi ve artan araç/zombi zorluğu.
(function (g) {
  'use strict';
  const base = ['wood', 'wheel', 'engine', 'cargo'];
  const metal = [...base, 'iron'];
  const reinforced = [...metal, 'bigwheel', 'spike'];
  const utility = [...reinforced, 'fan', 'spring', 'shield'];
  const all = [...utility, 'rocket'];
  const WORLD_NAMES = {
    1: { name: 'ÇİFTLİK VE ORMAN', subtitle: 'Kır yolları, ahırlar ve sık ağaçlar' },
    2: { name: 'TERK EDİLMİŞ ŞEHİR', subtitle: 'Yıkılmış caddeler, metro ve viyadükler' },
    3: { name: 'MEZARLIK VE TÜNEL', subtitle: 'Sisli geçitler ve son teslimat hattı' },
  };
  const WORLD = [
    // Dünya 1 — temel sürüş ve araç parçalarını öğrenme.
    { id:'1-1', world:1, name:'İlk Teslimat', area:'Çiftlik yolu', grid:[8,5], budget:{blocks:10,coins:150}, allowed:base, goal:150, goalX:6000, fuel:18, seed:101, terrain:{hills:.55,gaps:[]}, zombies:{density:.34,types:['walker'],safeStart:650}, stars:{zombiesCrushed:2}, hint:'Kargoyu gövdeye bağla; iki tekerlek ve bir motorla yola çık.' },
    { id:'1-2', world:1, name:'Çatlak Köprü', area:'Orman geçidi', grid:[8,5], budget:{blocks:13,coins:220}, allowed:metal, goal:180, goalX:7200, fuel:21, seed:202, terrain:{hills:.7,gaps:[]}, zombies:{density:.4,types:['walker','runner'],safeStart:720}, stars:{zombiesCrushed:4}, hint:'Demir bloklar ağırdır ama darbelerde ahşaptan daha uzun dayanır.' },
    { id:'1-3', world:1, name:'Dikenli Sırt', area:'Terk edilmiş yol', grid:[8,5], budget:{blocks:16,coins:300}, allowed:reinforced, goal:213, goalX:8500, fuel:24, seed:303, terrain:{hills:.82,gaps:[]}, zombies:{density:.47,types:['walker','runner','fatty'],safeStart:760}, stars:{zombiesCrushed:5}, hint:'Ön kazık, zombileri ezmeyi kolaylaştırır; büyük tekerlek engelleri aşar.' },
    { id:'1-4', world:1, name:'Sisli Orman', area:'Sık orman', grid:[9,5], budget:{blocks:19,coins:390}, allowed:utility, goal:250, goalX:10000, fuel:27, seed:404, terrain:{hills:.96,gaps:[]}, zombies:{density:.53,types:['walker','runner','jumper','fatty'],safeStart:820}, stars:{zombiesCrushed:7}, hint:'Kalkan zombilerin tutunmasını azaltır; yay sert inişleri yumuşatır.' },
    { id:'1-5', world:1, name:'Mezarlık Çıkışı', area:'Mezarlık tüneli', grid:[9,5], budget:{blocks:22,coins:520}, allowed:all, goal:313, goalX:12500, fuel:30, seed:505, terrain:{hills:1.05,gaps:[]}, zombies:{density:.6,types:['runner','jumper','fatty','gravedigger'],safeStart:900}, stars:{zombiesCrushed:9}, hint:'Roketi zor anlarda tetikle; teslimat kutusunu korumayı unutma.' },

    // Dünya 2 — daha ağır araçlar ve daha kalabalık sürüler.
    { id:'2-1', world:2, name:'Sessiz Meydan', area:'Terk edilmiş şehir', grid:[9,5], budget:{blocks:23,coins:610}, allowed:all, goal:350, goalX:14000, fuel:33, seed:606, terrain:{hills:1.05,gaps:[]}, zombies:{density:.56,types:['walker','runner','jumper'],safeStart:850}, stars:{zombiesCrushed:9}, hint:'Motoru ağırlık merkezine yakın tut; kalkanı kargo çevresinde kullan.' },
    { id:'2-2', world:2, name:'Metro Girişi', area:'Yeraltı hattı', grid:[9,5], budget:{blocks:25,coins:720}, allowed:all, goal:388, goalX:15500, fuel:36, seed:707, terrain:{hills:1.12,gaps:[]}, zombies:{density:.59,types:['runner','jumper','fatty'],safeStart:900}, stars:{zombiesCrushed:10}, hint:'Uzun sıçramalarda aracın burnunu dengede tut; roketi inişten önce kullanma.' },
    { id:'2-3', world:2, name:'Kırık Viyadük', area:'Yüksek geçit', grid:[10,5], budget:{blocks:27,coins:840}, allowed:all, goal:425, goalX:17000, fuel:39, seed:808, terrain:{hills:1.18,gaps:[]}, zombies:{density:.61,types:['walker','runner','jumper','fatty'],safeStart:940}, stars:{zombiesCrushed:11}, hint:'Demir şasi ve büyük tekerleklerle ağır darbelerde kargoyu koru.' },
    { id:'2-4', world:2, name:'Paslı İstasyon', area:'Tren yolu', grid:[10,6], budget:{blocks:29,coins:980}, allowed:all, goal:463, goalX:18500, fuel:42, seed:909, terrain:{hills:1.22,gaps:[]}, zombies:{density:.64,types:['runner','jumper','fatty','gravedigger'],safeStart:980}, stars:{zombiesCrushed:12}, hint:'Çok fazla blok eklemek aracı ağırlaştırır; güç/kütle dengesini koru.' },
    { id:'2-5', world:2, name:'Şehirden Kaçış', area:'Çevre otoyolu', grid:[10,6], budget:{blocks:31,coins:1120}, allowed:all, goal:500, goalX:20000, fuel:45, seed:1010, terrain:{hills:1.28,gaps:[]}, zombies:{density:.66,types:['runner','jumper','fatty','gravedigger'],safeStart:1050}, stars:{zombiesCrushed:14}, hint:'Son düzlüğe yakıt bırak; roket tek kullanımlık olduğunu unutma.' },

    // Dünya 3 — uzun etaplar, yüksek yoğunluk ve son boss karşılaşmaları.
    { id:'3-1', world:3, name:'Mezar Taşları', area:'Eski mezarlık', grid:[10,6], budget:{blocks:31,coins:1250}, allowed:all, goal:538, goalX:21500, fuel:47, seed:1111, terrain:{hills:1.28,gaps:[]}, zombies:{density:.65,types:['walker','runner','jumper','fatty','gravedigger'],safeStart:1050}, stars:{zombiesCrushed:14}, hint:'Mezar bekçileri ağırdır; yüksek hız ve sağlam bir ön bölüm gerekir.' },
    { id:'3-2', world:3, name:'Sisli Tünel', area:'Yeraltı geçidi', grid:[10,6], budget:{blocks:33,coins:1380}, allowed:all, goal:575, goalX:23000, fuel:49, seed:1212, terrain:{hills:1.32,gaps:[]}, zombies:{density:.67,types:['runner','jumper','fatty','gravedigger'],safeStart:1100}, stars:{zombiesCrushed:15}, hint:'Kargo bloğuna doğrudan darbe gelmesini önle; bağlantıları sağlamlaştır.' },
    { id:'3-3', world:3, name:'Son Geçit', area:'Dağ yolu', grid:[10,6], budget:{blocks:35,coins:1500}, allowed:all, goal:625, goalX:25000, fuel:52, seed:1313, terrain:{hills:1.38,gaps:[]}, zombies:{density:.69,types:['runner','jumper','fatty','gravedigger'],safeStart:1150}, stars:{zombiesCrushed:16}, hint:'Daha fazla motor güç kazandırır ama kütleyi artırır; iki tarafı dengeli kur.' },
    { id:'3-4', world:3, name:'Kapanan Yol', area:'Çökmüş otoyol', grid:[10,6], budget:{blocks:37,coins:1660}, allowed:all, goal:675, goalX:27000, fuel:55, seed:1414, terrain:{hills:1.42,gaps:[]}, zombies:{density:.71,types:['runner','jumper','fatty','gravedigger'],safeStart:1200}, stars:{zombiesCrushed:17}, hint:'Kopma zincirini azaltmak için kargo ve motoru aynı sağlam gövdeye bağla.' },
    { id:'3-5', world:3, name:'Son Teslimat', area:'Kurtuluş yolu', grid:[10,6], budget:{blocks:40,coins:1850}, allowed:all, goal:725, goalX:29000, fuel:58, seed:1515, terrain:{hills:1.46,gaps:[]}, zombies:{density:.74,types:['runner','jumper','fatty','gravedigger'],safeStart:1250}, stars:{zombiesCrushed:18}, hint:'Son etaptasın. Dengeli araç, sağlam kargo ve doğru roket zamanı zaferi getirir.' },
  ];
  const byId = Object.fromEntries(WORLD.map(level => [level.id, level]));
  g.Levels = {
    WORLD, WORLD_NAMES, byId, first: WORLD[0].id,
    next(id) { const i = WORLD.findIndex(v => v.id === id); return i >= 0 ? WORLD[i + 1] || null : null; },
    previous(id) { const i = WORLD.findIndex(v => v.id === id); return i > 0 ? WORLD[i - 1] : null; },
  };
})(typeof window !== 'undefined' ? window : globalThis);
