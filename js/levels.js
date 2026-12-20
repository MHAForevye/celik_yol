// Çelik Yol — dört temalı dünya, tohumlu arazi, uçurumlar, hava olayları, boss'lar ve artan araç/zombi zorluğu.
(function (g) {
  'use strict';
  // v8: tasarım serbest — tüm parçalar her bölümde açık, blok sınırı yok. Bütçe yalnızca "tasarruf bonusu" hedefidir.
  const all = (g.Builder && g.Builder.ORDER) ? g.Builder.ORDER.slice() : ['wood','iron','shield','plate','wheel','bigwheel','engine','plane','jet','fan','rocket','spike','spring','balloon','umbrella','repair','turret','cargo'];
  const WORLD_NAMES = {
    1: { name: 'ÇİFTLİK VE ORMAN', subtitle: 'Kır yolları, ahırlar ve sık ağaçlar' },
    2: { name: 'TERK EDİLMİŞ ŞEHİR', subtitle: 'Yıkılmış caddeler, metro ve viyadükler' },
    3: { name: 'MEZARLIK VE TÜNEL', subtitle: 'Sisli geçitler ve son teslimat hattı' },
    4: { name: 'DONMUŞ GEÇİT', subtitle: 'Buzul yarıkları, kar fırtınaları ve zirve teslimatı' },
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

    // Dünya 4 — buz, kar ve yarıklar: kaygan zemin ve uzun atlayışlar.
    { id:'4-1', world:4, name:'Kar Patikası', area:'Karlı patika', grid:[12,8], budget:{coins:2000}, allowed:all, goal:600, goalX:24000, fuel:58, seed:1616, terrain:{hills:1.5,gaps:[]}, zombies:{density:.62,types:['runner','jumper','fatty','shielded'],safeStart:1200}, stars:{zombiesCrushed:18}, hint:'' },
    { id:'4-2', world:4, name:'Buzul Köprüsü', area:'Buzul yarıkları', grid:[12,8], budget:{coins:2150}, allowed:all, goal:650, goalX:26000, fuel:60, seed:1717, terrain:{hills:1.52,gaps:[]}, zombies:{density:.64,types:['runner','jumper','fatty','shielded'],safeStart:1250}, stars:{zombiesCrushed:19}, hint:'' },
    { id:'4-3', world:4, name:'Donmuş Vadi', area:'Buzlu vadi', grid:[12,8], budget:{coins:2300}, allowed:all, goal:700, goalX:28000, fuel:62, seed:1818, terrain:{hills:1.55,gaps:[]}, zombies:{density:.66,types:['runner','jumper','fatty','shielded','gravedigger'],safeStart:1250}, stars:{zombiesCrushed:20}, hint:'' },
    { id:'4-4', world:4, name:'Kar Fırtınası', area:'Fırtınalı geçit', grid:[12,8], budget:{coins:2450}, allowed:all, goal:750, goalX:30000, fuel:64, seed:1919, terrain:{hills:1.58,gaps:[]}, zombies:{density:.68,types:['runner','jumper','fatty','shielded','gravedigger'],safeStart:1300}, stars:{zombiesCrushed:21}, hint:'' },
    { id:'4-5', world:4, name:'Zirve Teslimatı', area:'Zirve yolu', grid:[12,8], budget:{coins:2700}, allowed:all, goal:812, goalX:32500, fuel:68, seed:2020, terrain:{hills:1.6,gaps:[]}, zombies:{density:.7,types:['runner','jumper','fatty','shielded','gravedigger'],safeStart:1300}, stars:{zombiesCrushed:22}, hint:'' },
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
  // v13: bölüme özel zorluklar. chasm = uçurum (genişlik px; ≈ gereken hız = genişlik/2 - 100 px/s), weather = hava olayı,
  // spikes/slicks = çivili bariyer / kaygan zemin yoğunluğu, add = ek zombi türleri, boss = { type, at: hedefe oranla tetik konumu }.
  const V13 = {
    '1-2': { chasm: { from: 4200, every: 4800, w: [300, 340] }, hint: 'Köprüde uçurumlar var! Kenara hızlı yaklaş; yetmezse nitro, roket ya da balon kullan. Atölyede Kanal aracıyla her roket ve motora ayrı düğme verebilirsin.' },
    '1-3': { chasm: { from: 5200, every: 5200, w: [320, 380] }, spikes: .5, boss: { type: 'butcher', at: .6 }, hint: 'Çivili bariyerler tekerleği patlatır: üstünden zıpla. Bölüm sonunda Kasap seni bekliyor; öfkelenince hızla üstüne gelir.' },
    '1-4': { chasm: { from: 5000, every: 4600, w: [340, 400] }, spikes: .5, weather: 'fog', add: ['shielded'], hint: 'Sis ilerideki tehlikeleri gizler. Kalkanlı zombinin kalkanını önce kır (taret ya da çarpma), sonra ez.' },
    '1-5': { chasm: { from: 5600, every: 5000, w: [360, 420] }, spikes: .6, slicks: .5, weather: 'night', add: ['shielded'], boss: { type: 'titan', at: .55 }, hint: 'Gece far ışığın kadarını görürsün. Sonda Dev Mezarcı var: yer sarsıntısı dalgasından zıplayarak kaç, kürek savurunca geri çekil.' },
    '2-1': { chasm: { from: 5400, every: 5200, w: [380, 440] }, spikes: .5, slicks: .7, add: ['shielded'], hint: 'Yağ lekeleri tutuşu düşürür; üstünde ani fren ve ani gazdan kaçın.' },
    '2-2': { chasm: { from: 5400, every: 4800, w: [400, 460] }, spikes: .7, slicks: .6, weather: 'night', add: ['shielded'], hint: 'Karanlık geçitte çivili bariyer ve yağ lekesi bir arada. Far ışığı sana yolu gösterir.' },
    '2-3': { chasm: { from: 5000, every: 3800, w: [440, 520] }, spikes: .5, boss: { type: 'heli', at: .6 }, hint: 'Viyadük yıkık: geniş uçurumlar var. Sonda zombi helikopteri bomba atar; alçalınca ona çarp ya da taretle vur.' },
    '2-4': { chasm: { from: 5400, every: 4400, w: [440, 520] }, spikes: .7, slicks: .9, weather: 'rain', add: ['shielded'], hint: 'Yağmurda tutuş azalır; kaygan zeminde ince gaz kullan.' },
    '2-5': { chasm: { from: 5800, every: 4600, w: [460, 540] }, spikes: .7, slicks: .7, weather: 'rain', add: ['shielded'], boss: { type: 'bus', at: .5 }, hint: 'Zırhlı otobüs kaçarken arkadan ateş eder ve varil bırakır. Arka kapıdaki zayıf noktaya çarp.' },
    '3-1': { chasm: { from: 5600, every: 4600, w: [480, 560] }, spikes: .8, slicks: .6, weather: 'night', add: ['shielded'], hint: 'Mezarlıkta gece sürüşü: kanal düğmelerini önceden planla, her roketi doğru anda kullan.' },
    '3-2': { chasm: { from: 5600, every: 4400, w: [480, 580] }, spikes: .9, slicks: .8, weather: 'fog+night', add: ['shielded'], hint: 'Sis ve karanlık birlikte: yavaş ama dengeli ilerle, uçurum tabelalarını kaçırma.' },
    '3-3': { chasm: { from: 5800, every: 4800, w: [500, 600] }, spikes: .8, slicks: .6, add: ['shielded'], boss: { type: 'tank', at: .55 }, hint: 'Zombi tankı top atar; mermi düşecek yeri kırmızı halka gösterir. Tankın arkasına çarp.' },
    '3-4': { chasm: { from: 5400, every: 3600, w: [520, 620] }, spikes: 1, slicks: 1, weather: 'storm', add: ['shielded'], hint: 'Fırtına: yağmur ve kaygan zemin bir arada. Geniş yarıklarda rokete güven.' },
    '3-5': { chasm: { from: 6000, every: 4400, w: [540, 640] }, spikes: .9, slicks: .8, weather: 'night', add: ['shielded'], boss: { type: 'king', at: .5 }, hint: 'Zombi Kral üç aşamalı: önce sürü çağırır, sonra yeri sarsar, en sonda ateş püskürtür.' },
    '4-1': { chasm: { from: 5600, every: 4600, w: [480, 560] }, slicks: 1, spikes: .4, weather: 'snow', hint: 'Buzlu zeminde tutuş çok düşük. Yumuşak gaz, yumuşak fren.' },
    '4-2': { chasm: { from: 5200, every: 3800, w: [520, 640] }, slicks: .8, spikes: .6, weather: 'snow', hint: 'Buzul yarıkları çok geniş: roket ve jetler burada işe yarar.' },
    '4-3': { chasm: { from: 5600, every: 4600, w: [520, 620] }, slicks: 1, spikes: .6, weather: 'snow', boss: { type: 'yeti', at: .55 }, hint: 'Yeti yeri sarsınca buz lekeleri çıkar; kaymadan çarpmak için hızını koru.' },
    '4-4': { chasm: { from: 5200, every: 3800, w: [540, 660] }, slicks: 1.2, spikes: .8, weather: 'snow+fog', hint: 'Kar fırtınasında görüş düşük. Yarıklara dikkat!' },
    '4-5': { chasm: { from: 5800, every: 4200, w: [560, 680] }, slicks: 1, spikes: .8, weather: 'snow+night', boss: { type: 'iceking', at: .5 }, hint: 'Buz Kralı: kristal mermiler, buz yağmuru ve yardımcı sürü. Zirveye ulaşınca teslimat tamam.' },
  };
  WORLD.forEach((l, i) => {
    const v = V13[l.id]; if (!v) return;
    if (v.chasm) l.chasm = { depth: 380, ...v.chasm };
    if (v.weather) l.weather = v.weather;
    if (v.spikes) l.hazards.spikes = v.spikes;
    if (v.slicks) l.hazards.slicks = v.slicks;
    if (v.add) l.zombies.types = l.zombies.types.concat(v.add.filter(t => l.zombies.types.indexOf(t) < 0));
    if (v.boss) { l.boss = { at: .55, arena: 2800, ...v.boss }; const trig = l.boss.at * l.goalX; l.noChasm = [[trig - 1000, trig + l.boss.arena + 700]]; } // boss arenasında uçurum olmaz
    if (v.hint) l.hint = v.hint;
    if (l.world === 4) { l.hazards.nests = Math.min(l.hazards.nests, 1.3); l.hazards.mines = Math.min(l.hazards.mines, .9); l.hazards.barrels = Math.min(l.hazards.barrels, 1.2); }
  });
  const byId = Object.fromEntries(WORLD.map(level => [level.id, level]));
  g.Levels = {
    WORLD, WORLD_NAMES, byId, first: WORLD[0].id,
    next(id) { const i = WORLD.findIndex(v => v.id === id); return i >= 0 ? WORLD[i + 1] || null : null; },
    previous(id) { const i = WORLD.findIndex(v => v.id === id); return i > 0 ? WORLD[i - 1] : null; },
  };
})(typeof window !== 'undefined' ? window : globalThis);
