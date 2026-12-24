# Çelik Yol — v14.0 yama notları

- **Uçuş tavanı:** araç yerden en fazla yaklaşık 200 px yükselir (`js/physics.js` → `CEIL`). Balon kaldırması tavana doğru azalır; jet ve roket de tavanı aşamaz.
- **Elle sökme:** oyun sırasında parçaya dokun. Balon patlar; şemsiye, roket, pervane, motorlar, kazık, yay, plaka, taret ve tamir robotu sökülür. Çerçeve, tekerlek ve kargo sökülemez. Kargoyu düşürecek ya da aracı hareketsiz bırakacak sökme engellenir. Klavyede `X` en üstteki balonu patlatır.
- **Boss kapısı:** kapıya havada takılırsan araç geri seker, itki ve balonlar 1,6 sn kesilir, yere düşersin.
- **Geri vites:** araç durmuşken Fren/Geri basılı tutulur. Boss arenasında geride ek alan vardır.

---

# Çelik Yol — v13.0 yama notları (v10 + v11 + v12 + v13 birleşik, tek yama)

Bu arşiv önceki yamaları da içerir; ayrıca eklemene gerek yok.

## v13'te yeni

### Bağımsız motor / roket kontrolü
- **Kanallar:** `ANA` (Gaz / `R`) + 1-6. Atölyedeki **Kanal** aracı ve kanal çipleriyle motor, uçak/jet motoru, pervane ve roketlere atanır. Parça yerleştirirken seçili kanal otomatik atanır; aynı parçaya başka kanalla dokunmak kanalı değiştirir.
- **Motorlar:** her motor yalnızca kendi kanalı basılıyken güç verir (basılı tut). Yakıt, çalışan motor payına göre azalır (tek küçük motor ≈ %67-70 yakıt, hepsi = eskisi gibi). ANA kanalda motor yoksa atölye uyarır.
- **Roketler:** artık her roket ayrı aygıt: kendi konumundan 1,0 sn itki verir (≈1300 kuvvet), torku aracı döndürür, ayrı ayrı tükenir. Her basış kanaldaki *sıradaki tek* roketi ateşler; düğmede kalan sayısı görünür. Parçalanan kullanılmamış roket patlar.
- **Pervane:** ANA kanalda eskisi gibi sürekli çalışır; kanallıysa düğmeyle açılır.
- Kısa dokunuşlar mandallanır (aynı karede basıp bırakma kaçmaz). Kayıt: `zy.chans[bölümId]` (eski kayıtlar etkilenmez).

### Yeni engeller ve hava
- **Uçurum:** `level.chasm = { from, every, w:[min,max], depth }`. Önünde yumuşak kalkış dudağı, tabela ve uyarı vardır. Gereken hız yaklaşık `genişlik/2 − 100` px/s (hafif araçta ölçüldü; ağır araçlar daha uzun süzülür). Düşünce "Uçuruma düştün". Boss arenalarında uçurum olmaz (`level.noChasm`).
- **Çivili bariyer** (`hazards.spikes`): tekerleği patlatır (can ≈ %62). **Kaygan zemin** (`hazards.slicks`): yağ lekesi / buz; yalnızca üstündeki tekerlekler tutuşunu kaybeder.
- **Hava olayları** (`level.weather`: `rain`, `storm`, `fog`, `night`, `snow`; `+` ile birleşir): yağmur/fırtına/kar tutuşu düşürür, sis ilerisini gizler, gecede far konisi görüş sağlar.
- **Kalkanlı zombi:** ilk çarpma/5 mermi kalkanı kırar, sonra normal ezilir.

### Boss'lar
Her boss `level.boss = { type, at, arena }`: araç `at × goalX` konumuna gelince arena kapanır (kapı), normal engeller temizlenir, boss başlar; boss ölünce kapı açılır, ödül FN + onarım/yakıt/nitro kasaları düşer.
- **iri zombi** (Kasap, Dev Mezarcı, Zombi Kral, Yeti, Buz Kralı): kürek/satır savurma, atılış, yer vurma (zıplayarak kaçılan şok dalgası), taş/kartopu atma, sürü çağırma, ateş/buz nefesi (kral aşama 3). Kral ve Buz Kralı 3 aşamalıdır.
- **Zırhlı otobüs** (kovalamaca): kaçarken arkadan makineli tüfek, varil/mayın bırakır; arka kapı zayıf noktadır.
- **Zombi tankı** (kuşatma): düşeceği yeri kırmızı halkayla gösteren top, mayın döşer — mayını vurmak tanka hasar verir.
- **Helikopter** (hava): makineli tüfek, bomba, alçalma hücumu; canı azalınca kamikaze dalışı.
- Hasar kaynakları: çarpma (hız + kütle + kazık), taret, patlama; geri tepme kütleye göre hesaplanır (bu fizikte ağır araçlar süzülür).

### Dünya 4
`Scenery` buz teması; bölümler 4-1 … 4-5. Bölüm seçimi artık dünya sayısını `Levels.WORLD_NAMES`'ten okur.

### Teknik / temizlik
Yeni: `js/weather.js`, `js/bosses.js`, `js/bossart.js`. Service Worker önbelleği `celik-yol-v13-0`. Kullanılmayan `js/fx.js` ve `js/three.min.js` (hiçbir yerden yüklenmiyordu, ≈630 KB) pakete alınmadı.

## v12'de yeni
- **Zırh plakası (40 FN):** çok ağır, çok sağlam çerçeve (230 can).
- **Tamir robotu (90 FN):** giderken en hasarlı bloğu yavaşça onarır, araç sağlığını bir miktar yeniler; birden fazlası daha hızlıdır.
- **Tükürükçü zombi (2-2'den itibaren):** uzakta durup yay çizen asit atar; asit bloklara hasar verir.
- **Sıçrama yastığı:** yeşil yaylı platform; üstünden geçince aracı havaya fırlatır (patlamaz, hiçbir şey ona zarar vermez).
- **Ateş varili (turuncu):** patlayıp yangın alanı bırakır; zombileri hızla yakar, araca hasar verir.
- **Sonuç ekranı:** etkisiz nişancı, takla ve patlama sayıları eklendi.
- **Düzeltmeler:** yastık ve varil itişleri bu fiziğin düşük yerçekimine göre sınırlandı; sonuç ekranı yatay telefonda taşmaz (5 sütun).

## v11'den
Otomatik taret, bombacı zombi, zehirli varil, kara mayını, takla/atlayış bonusu.

## v10'dan
FN para birimi, parça parça fiziksel kırılma, makineli tüfekli nişancı yuvaları, patlayıcı variller, tahta rampalar.

## Teknik
`builder.js` (plate, repair, turret), `art.js` (yeni parçalar), `zombies.js`/`actors.js` (bombacı, tükürükçü), `hazards.js` (çizimler), `game.js` (tüm mantık), `levels.js` (bölüm başına hazards), `audio.js`, `physics.js` (rampalar). Service Worker önbelleği `celik-yol-v12-0`; yeni dosya: `js/hazards.js`.

## Test
`node --check` temiz. Başsız Chromium'da hayatta kalma, 1-2 ve 2-5 bölümleri taret + tamir robotu + plaka ile sürüldü; yuva yıkımı, patlamalar, gaz, yastık, mayın, rampa, sonuç ekranı görüldü; konsol hatası yok. Gerçek telefonda FPS/denge denenmedi.

---

# Çelik Yol — v11.0 yama notları

## Yenilikler
- **Otomatik taret (yeni parça, 70 FN):** aracına bağla; menzildeki zombileri, makineli tüfek nişancılarını (7 isabet) ve ileride duran varilleri kendiliğinden vurur. Hedefi önceden kestirir, namlusu döner, ateş ederken parlar. Varilleri 230+ px mesafeden patlatarak güvenli çıkış sağlar. Birden çok taret kullanılabilir.
- **Bombacı zombi:** göğsünde yanıp sönen dinamit yeleği var; yaklaşınca kendini patlatır, vurulunca da patlar (diğer zombileri zincirleme öldürür). 1-5'ten itibaren görünür.
- **Zehirli (yeşil) varil:** patlamaz, 6.5 sn'lik zehir bulutu bırakır: zombileri yavaş yavaş öldürür, araçta hasar yapıp yavaşlatır.
- **Kara mayını:** 2-1'den itibaren yolda 2-3'lü sıralar; küçük ama sert patlar.
- **Hava hileleri:** havada tam takla atınca +25 FN (her takla için), uzun atlayışlarda süreye göre bonus.
- Nişancı yuvaları artık beyaz parlama ile hasar aldığını gösterir.

## Teknik
- `builder.js`: `turret` parçası ve istatistiği; `art.js`: taret çizimi (nişan açısı, namlu parlaması); `zombies.js`/`actors.js`: bombacı; `hazards.js`: zehirli varil, mayın, yelek; `game.js`: `updateTurrets`, `boomAt` (ortak patlama), gaz bulutları, sahipli mermiler, takla takibi; `levels.js`: bölüm başına `mines`.
- Service Worker önbelleği `celik-yol-v11-0`.

## Test
`node --check` temiz. Başsız Chromium'da taretli araçla 2-2 bölümü sürüldü: taret ateşi, kombo, yuva yıkımı, bombacı patlaması, gaz bulutu, rampa ve mayın görüldü; konsol hatası yok. Gerçek cihazda FPS/denge denenmedi.

---

# Çelik Yol: Zombi Teslimat — v10.0 yama notları

## Yenilikler
- **Para birimi FN:** ₡ simgesi her yerde kaldırıldı; atölye, garaj, sonuç ekranı ve kazanç pop-up'ları "FN" gösterir. Kayıtlı bakiye aynen korunur.
- **Parça parça kırılma:** ahşap, demir, motor, roket ve kargo bloklarının her darbesi gerçek, fizikli kıymık koparır (tahta, levha, cıvata, dişli, roket burnu/kanadı/gövdesi). %66 ve %33 hasar eşiklerinde iri parçalar düşer; parçalar zıplar, yerde kalır, sonra kaybolur. %50'nin altındaki bloklar sallanır ve eğilir. Zombi ısırığı artık yalnızca en dıştaki bloğa değil, dıştaki 3 bloğa dağılır. Kullanılmamış roket parçalanırsa patlar ve komşu bloklara zarar verir.
- **Makineli tüfek yuvaları:** çatısında sabit tüfek ve zombi nişancı olan bina (çiftlik kulübesi / şehir dükkânı / mezarlık türbesi). Aracı öndeki hedefe göre tahmin ederek, ısınma süresi sonra seri atar; mermiler bloklara tek tek isabet eder. Kafes/kalkan hasarı azaltır. 1-1'de yuva yoktur, bölüm ilerledikçe sıklaşır.
- **Patlayıcı variller:** yolda, sürülerin ortasında ve yuvaların dibinde. Dokunan ya da kurşunla vurulan varil patlar; zincirleme patlar; zombileri öldürür, yuvaları çökertir (+25 FN), aracı hasarlar ve hafifçe zıplatır.
- **Tahta rampalar:** arazinin parçasıdır; iskele + sarı-siyah dudaklı güverte olarak çizilir. Fizik, zombiler ve çizim aynı yüksekliği görür. Yükseklik bölüm zorluğuyla artar.

## Teknik
- Yeni dosya `js/hazards.js` (çizimler). `physics.js`: `rampList`, `rampOffset`. `game.js`: `shed`, `explode`, `updateHazards`, nest/bullet/barrel mantığı. `levels.js`: bölüm başına `hazards`. `audio.js`: `boom`, `gun`, `crack`.
- Bu fizikte yerçekimi kütleye bölünür (etkin ≈ 80 px/s²); itiş/patlama değerleri buna göre ayarlandı.
- Service Worker önbelleği `celik-yol-v10-0`.

## Test
`node --check` tüm dosyalarda geçti. Başsız Chromium'da hayatta kalma ve 1-2 bölümü sürüldü: konsol hatası yok; varil patlaması, zincir, rampa, nişancı ateşi, yuva çökmesi ve kıymıklar görüldü. Gerçek telefonda FPS ve denge hissi denenmedi.

---

# Çelik Yol: Zombi Teslimat — v8.0 yama notları (çizgi film yenilemesi + serbest tasarım)

Bu arşiv, mevcut proje klasörünün tamamını içerir. ZIP'i ayrı bir klasöre çıkarıp mevcut proje dosyalarının üzerine kopyalayabilir veya doğrudan yeni proje olarak kullanabilirsin.

## Görsel yenileme

- yeni çizim kütüphanesi: `js/art.js` (parçalar, araç, kurye yüzü, ikonlar), `js/actors.js` (5 zombi türü, pickup kasaları, bulut/yıldız/alev efektleri), `js/scenery.js` (3 dünya teması: gökyüzü, parallax katmanlar, çimen + kaldırım taşı arazi)
- tamamen yeni `style.css` ve `index.html`: yeşil yuvarlak duraklat/yeniden başlat, zombi sayacı, mavi ikon kareli köpüklü kontrol çubuğu, krem paneller, ahşap tabelalar, yıldız animasyonlu sonuç ekranı
- atölye artık canvas tabanlı: parçalar gerçek çizimleriyle görünür, alt barda renkli palet, ağırlık merkezi işareti, kopuk parça uyarısı
- bölüm teması dünyaya göre belirlenir (önceden tüm bölümler şehirdeydi); Hayatta Kalma modunda mesafeye göre değişir
- yeni uygulama ikonları, `icon.svg`, Play Store ikonu ve 1024×500 öne çıkan görsel; gizlilik sayfası yeni stile uyduruldu

## Serbest tasarım

- parça kilidi, blok sınırı ve bütçe engeli kaldırıldı; tüm bölümlerde 12×8 ızgara
- zorunlu olan yalnızca teslimat kutusu ve hareket kaynağı (motor+tekerlek, uçak/jet motoru, pervane ya da roket); tekerleksiz kızaklar çalışır
- araca bağlı olmayan parçalar yola çıkmaz (atölyede kırmızı çizgiyle işaretlenir), hata değil uyarıdır
- yeni parçalar: **uçak motoru** (₡120), **jet motoru** (₡260), **balon**, **şemsiye** (yakıt tüketimi uçak/jette daha yüksek)
- fiyat artık sınır değil: araç maliyeti bölüm bütçesinin altında kalırsa **+40 ₡ tasarruf bonusu**
- eski (8×5, 10×6) kayıtlı tasarımlar yeni ızgaraya ortalanarak taşınır; `zy` kaydı korunur

## Teknik notlar

- `physics.js`: tekerleksiz araç zemini görür, motor yokken sürüş gücü 0 (eski kod 500'e düşüyordu), hava motoru itkisi, balon kaldırması, şemsiye freni, yakıt yakma çarpanı
- `builder.js`: yeni parçalar, `validate` serbest kurallar, `mainGrid`, `recenter`, `powerRatio`
- performans: gökyüzü bir kez önbelleğe alınır, kaya dokusu tek desen dolgusudur; CPU kısıtlı testte eski sürümden hafiftir
- Service Worker önbellek sürümü `celik-yol-v8-0`

## Kurulum

1. ZIP'i çıkar.
2. İçindeki `celik_yol-main` klasöründeki dosyaları mevcut projenin kök dizinine kopyala ve üzerine yaz.
3. GitHub Pages veya mevcut barındırma alanına aynı klasör yapısını koruyarak yükle.
4. Tarayıcıda bir kez çevrimiçi aç; Service Worker yeni önbelleği kurar, eskisi silinir. Test için zorla yenileme yap.

## Kontroller

`↑/W` gaz · `↓/S` fren · `←/A` ve `→/D` denge · `Shift/B` nitro · `R` roket · `Esc` duraklat.

## Doğrulama notu

Tüm JS dosyaları `node --check` ile kontrol edildi. Başsız fizik simülasyonunda varsayılan araç 15 bölümü bitirdi; uçak, jet, balon, şemsiye ve tekerleksiz tasarımlarda NaN oluşmadı. Headless Chromium'da menü, bölüm haritası, 3 dünya, atölye (sürükleyerek boyama, silgi, geri al/yinele, kopuk parça, kargosuz ve tekerleksiz tasarım), sürüş, nitro, roket, duraklat→düzenle→devam, yeniden başlat, hayatta kalma, garaj, harita, ayarlar, sonuç ekranı ve kayıt kalıcılığı otomatik testlerle çalıştırıldı; 844×390, 390×844 ve 1280×720 ekranlarda konsol hatası yok.

Gerçek telefonda FPS/dokunma hissi ve Play Store TWA adımları fiziksel cihazda denenmedi. Çok yüksek DPI'lı eski telefonlarda oyun çözünürlüğü otomatik düşürür; yine de gerçek cihazda bir deneme önerilir. Not: arayüz yazı tipi cihazın sistem yazı tipidir (internetten font indirilmez); bu yüzden başlıkların harf şekli cihaza göre biraz değişebilir.
