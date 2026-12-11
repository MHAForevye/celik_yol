// Çelik Yol — üç temalı dünya, tohumlu arazi ve artan araç/zombi zorluğu.
(function (g) {
  'use strict';
  // v8: tasarım serbest — tüm parçalar her bölümde açık, blok sınırı yok. Bütçe yalnızca "tasarruf bonusu" hedefidir.
  const all = (g.Builder && g.Builder.ORDER) ? g.Builder.ORDER.slice() : ['wood','iron','shield','plate','wheel','bigwheel','engine','plane','jet','fan','rocket','spike','spring','balloon','umbrella','repair','turret','cargo'];
  const WORLD_NAMES = {
    1: { name: 'ÇİFTLİK VE ORMAN', subtitle: 'Kır yolları, ahırlar ve sık ağaçlar' },
    2: { name: 'TERK EDİLMİŞ ŞEHİR', subtitle: 'Yıkılmış caddeler, metro ve viyadükler' },
    3: { name: 'MEZARLIK VE TÜNEL', subtitle: 'Sisli geçitler ve son teslimat hattı' },
  };
  const WORLD = [
    // Dünya 1 — temel sürüş ve araç parçalarını öğrenme.
    { id:'1-1', world:1, name:'İlk Teslimat', area:'Çiftlik yolu', grid:[12,8], budget:{coins:150}, allowed:all, goal:150, goalX:6000, fuel:18, seed:101, terrain:{hills:.55,gaps:[]}, zombies:{density:.34,types:['walker'],safeStart:650}, stars:{zombiesCrushed:2}, hint:'Teslimat kutusunu araca bağla. Yolda kırmızı varillere dikkat: çarparsan patlar. Tahta rampalar seni havaya fırlatır.' },
    { id:'1-2', world:1, name:'Çatlak Köprü', area:'Orman geçidi', grid:[12,8], budget:{coins:220}, allowed:all, goal:180, goalX:7200, fuel:21, seed:202, terrain:{hills:.7,gaps:[]}, zombies:{density:.4,types:['walker','runner'],safeStart:720}, stars:{zombiesCrushed:4}, hint:'Çatıdaki makineli tüfek zombisi seni vurur. Önünde varil varsa patlayıp yuvayı çökertebilir.' },
    { id:'1-3', world:1, name:'Dikenli Sırt', area:'Terk edilmiş yol', grid:[12,8], budget:{coins:300}, allowed:all, goal:213, goalX:8500, fuel:24, seed:303, terrain:{hills:.82,gaps:[]}, zombies:{density:.47,types:['walker','runner','fatty'],safeStart:760}, stars:{zombiesCrushed:5}, hint:'Otomatik taret kendiliğinden ateş eder: zombileri, nişancıları ve uzaktaki varilleri vurur. Ön kazık da zombileri ezer.' },
    { id:'1-4', world:1, name:'Sisli Orman', area:'Sık orman', grid:[12,8], budget:{coins:390}, allowed:all, goal:250, goalX:10000, fuel:27, seed:404, terrain:{hills:.96,gaps:[]}, zombies:{density:.53,types:['walker','runner','jumper','fatty'],safeStart:820}, stars:{zombiesCrushed:7}, hint:'Kalkan zombilerin tutunmasını azaltır; yay sert inişleri yumuşatır.' },
    { id:'1-5', world:1, name:'Mezarlık Çıkışı', area:'Mezarlık tüneli', grid:[12,8], budget:{coins:520}, allowed:all, goal:313, goalX:12500, fuel:30, seed:505, terrain:{hills:1.05,gaps:[]}, zombies:{density:.6,types:['runner','jumper','fatty','gravedigger'],safeStart:900}, stars:{zombiesCrushed:9}, hint:'Roketi zor anlarda tetikle. Balon ve şemsiye de uçuşlu tasarımlar için hazır.' },

    // Dünya 2 — daha ağır araçlar ve daha kalabalık sürüler.
    { id:'2-1', world:2, name:'Sessiz Meydan', area:'Terk edilmiş şehir', grid:[12,8], budget:{coins:610}, allowed:all, goal:350, goalX:14000, fuel:33, seed:606, terrain:{hills:1.05,gaps:[]}, zombies:{density:.56,types:['walker','runner','jumper'],safeStart:850}, stars:{zombiesCrushed:9}, hint:'Motoru ağırlık merkezine yakın tut; kalkanı kargo çevresinde kullan.' },
    { id:'2-2', world:2, name:'Metro Girişi', area:'Yeraltı hattı', grid:[12,8], budget:{coins:720}, allowed:all, goal:388, goalX:15500, fuel:36, seed:707, terrain:{hills:1.12,gaps:[]}, zombies:{density:.59,types:['runner','jumper','fatty'],safeStart:900}, stars:{zombiesCrushed:10}, hint:'Uzun sıçramalarda aracın burnunu dengede tut; roketi inişten önce kullanma.' },
    { id:'2-3', world:2, name:'Kırık Viyadük', area:'Yüksek geçit', grid:[12,8], budget:{coins:840}, allowed:all, goal:425, goalX:17000, fuel:39, seed:808, terrain:{hills:1.18,gaps:[]}, zombies:{density:.61,types:['walker','runner','jumper','fatty'],safeStart:940}, stars:{zombiesCrushed:11}, hint:'Demir şasi ve büyük tekerleklerle ağır darbelerde kargoyu koru.' },
    { id:'2-4', world:2, name:'Paslı İstasyon', area:'Tren yolu', grid:[12,8], budget:{coins:980}, allowed:all, goal:463, goalX:18500, fuel:42, seed:909, terrain:{hills:1.22,gaps:[]}, zombies:{density:.64,types:['runner','jumper','fatty','gravedigger'],safeStart:980}, stars:{zombiesCrushed:12}, hint:'Çok fazla blok eklemek aracı ağırlaştırır; güç/kütle dengesini koru.' },
    { id:'2-5', world:2, name:'Şehirden Kaçış', area:'Çevre otoyolu', grid:[12,8], budget:{coins:1120}, allowed:all, goal:500, goalX:20000, fuel:45, seed:1010, terrain:{hills:1.28,gaps:[]}, zombies:{density:.66,types:['runner','jumper','fatty','gravedigger'],safeStart:1050}, stars:{zombiesCrushed:14}, hint:'Son düzlüğe yakıt bırak; roket tek kullanımlık olduğunu unutma.' },

    // Dünya 3 — uzun etaplar, yüksek yoğunluk ve son boss karşılaşmaları.
    { id:'3-1', world:3, name:'Mezar Taşları', area:'Eski mezarlık', grid:[12,8], budget:{coins:1250}, allowed:all, goal:538, goalX:21500, fuel:47, seed:1111, terrain:{hills:1.28,gaps:[]}, zombies:{density:.65,types:['walker','runner','jumper','fatty','gravedigger'],safeStart:1050}, stars:{zombiesCrushed:14}, hint:'Mezar bekçileri ağırdır; yüksek hız ve sağlam bir ön bölüm gerekir.' },
    { id:'3-2', world:3, name:'Sisli Tünel', area:'Yeraltı geçidi', grid:[12,8], budget:{coins:1380}, allowed:all, goal:575, goalX:23000, fuel:49, seed:1212, terrain:{hills:1.32,gaps:[]}, zombies:{density:.67,types:['runner','jumper','fatty','gravedigger'],safeStart:1100}, stars:{zombiesCrushed:15}, hint:'Kargo bloğuna doğrudan darbe gelmesini önle; bağlantıları sağlamlaştır.' },
    { id:'3-3', world:3, name:'Son Geçit', area:'Dağ yolu', grid:[12,8], budget:{coins:1500}, allowed:all, goal:625, goalX:25000, fuel:52, seed:1313, terrain:{hills:1.38,gaps:[]}, zombies:{density:.69,types:['runner','jumper','fatty','gravedigger'],safeStart:1150}, stars:{zombiesCrushed:16}, hint:'Daha fazla motor güç kazandırır ama kütleyi artırır; iki tarafı dengeli kur.' },
    { id:'3-4', world:3, name:'Kapanan Yol', area:'Çökmüş otoyol', grid:[12,8], budget:{coins:1660}, allowed:all, goal:675, goalX:27000, fuel:55, seed:1414, terrain:{hills:1.42,gaps:[]}, zombies:{density:.71,types:['runner','jumper','fatty','gravedigger'],safeStart:1200}, stars:{zombiesCrushed:17}, hint:'Kopma zincirini azaltmak için kargo ve motoru aynı sağlam gövdeye bağla.' },
    { id:'3-5', world:3, name:'Son Teslimat', area:'Kurtuluş yolu', grid:[12,8], budget:{coins:1850}, allowed:all, goal:725, goalX:29000, fuel:58, seed:1515, terrain:{hills:1.46,gaps:[]}, zombies:{density:.74,types:['runner','jumper','fatty','gravedigger'],safeStart:1250}, stars:{zombiesCrushed:18}, hint:'Son etaptasın. Dengeli araç, sağlam kargo ve doğru roket zamanı zaferi getirir.' },
  ];
  // v9: etaplar iki kat uzun, sürüler yoğun, arazi daha sert.
  WORLD.forEach((l, i) => {
    // v10: patlayıcı varil sıklığı ve makineli tüfek yuvası yoğunluğu bölümle artar (1-1'de yuva yok).
    l.hazards = { barrels: +(.8 + i * .04).toFixed(2), nests: i === 0 ? 0 : +(.5 + i * .07).toFixed(2), mines: i < 5 ? 0 : +(.4 + (i - 5) * .06).toFixed(2), pads: i === 0 ? 0 : .6 };
    if (i >= 4) l.zombies.types = l.zombies.types.concat('bomber');
    if (i >= 6) l.zombies.types = l.zombies.types.concat('spitter');
    l.goal *= 2; l.goalX *= 2; l.fuel = Math.round(l.fuel * 2.4);
    l.terrain.hills *= 1.1;
    l.zombies.density = Math.min(.95, l.zombies.density + .14);
    l.stars.zombiesCrushed = Math.round(l.stars.zombiesCrushed * 2.2);
  });
  const byId = Object.fromEntries(WORLD.map(level => [level.id, level]));
  g.Levels = {
    WORLD, WORLD_NAMES, byId, first: WORLD[0].id,
    next(id) { const i = WORLD.findIndex(v => v.id === id); return i >= 0 ? WORLD[i + 1] || null : null; },
    previous(id) { const i = WORLD.findIndex(v => v.id === id); return i > 0 ? WORLD[i - 1] : null; },
  };
})(typeof window !== 'undefined' ? window : globalThis);
