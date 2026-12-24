# Çelik Yol: Zombi Teslimat — v13.0

**Araç kur, zombilerle dolu yoldan geç ve teslimat kutusunu bitişe ulaştır.** Çelik Yol; Bad Piggies tarzı ızgara tabanlı araç tasarımı, fizik tabanlı sürüş ve çizgi-film tarzı zombi aksiyonunu birleştiren çevrimdışı oynanabilen bir HTML5 Canvas oyunudur.

## Bu sürümde

- **v13 — bağımsız motor/roket kontrolü, 8 boss, yeni engeller, 4. dünya:**
  - **Kanallar:** atölyede *Kanal* aracıyla her motor, jet/uçak motoru, pervane ve roketi ANA (Gaz / `R`) ya da 1-6 numaralı bağımsız kanala bağla. Her kanalın oyunda kendi düğmesi (klavye `1`-`6`) olur; motorlar basılı tutulunca çalışır, roketler her basışta kanaldaki sıradaki tek roketi ateşler. Roketler ve hava motorları itkiyi bulundukları konumdan uygular; yüksekteki roket burnu aşağı, alçaktaki yukarı çevirir.
  - **Boss'lar (8):** Kasap (1-3), Dev Mezarcı (1-5), Zombi Helikopteri (2-3), Zırhlı Otobüs (2-5), Zombi Tankı (3-3), Zombi Kral (3-5, üç aşamalı), Yeti (4-3), Buz Kralı (4-5, üç aşamalı). Boss yenilene kadar arena kapısı yolu kapatır.
  - **Yeni engeller:** uçurumlar (kalkış dudaklı, genişlik bölümle artar), çivili bariyer (tekerlek patlatır), kaygan zemin (yağ / buz), kalkanlı zombi; hava olayları: yağmur, fırtına, sis, gece (far konisi), kar.
  - **Dünya 4 — Donmuş Geçit:** 5 yeni bölüm (toplam 20 bölüm / 60 yıldız), karlı dağ ve kutup ışığı teması.
  - **Cila:** bölüm ipuçları artık başlangıç tabelasında görünür; kısa dokunuşlar kaçmaz; boss arenasında hareketsizlik yenilgi sayılmaz.
- **v12:** zırh plakası, tamir robotu, tükürükçü zombi, sıçrama yastığı, ateş varili.
- **v11:** otomatik taret parçası, bombacı zombi, zehirli varil, mayın, takla bonusu.
- **v10:** para birimi FN; parça parça fiziksel kırılma; makineli tüfekli zombi yuvaları; patlayıcı variller; tahta rampalar (ayrıntı: `YAMA_NOTLARI.md`, fikirler: `FIKIRLER.md`).

- **Çizgi film görünümü (Bad Piggies esintili):** parlak çimen şeritli, kaldırım taşı dokulu araziler; palmiyeli orman, gün batımlı şehir ve dolunaylı mezarlık dünyaları; yeşil yuvarlak butonlar, mavi ikon kareleri, köpüklü alt bar, krem paneller ve ahşap tabelalar. Görsel dosya yok: her şey Canvas 2D ve SVG ile çizilir.
- **Serbest araç tasarımı:** parça kilidi, blok sınırı ve bütçe engeli yok. Her bölümde 12×8 ızgara ve tüm parçalar açık. Yalnızca teslimat kutusu ve aracı hareket ettirecek bir güç kaynağı gerekir; araca bağlı olmayan parçalar kırmızı çizgiyle gösterilir ve yola çıkmaz. Tekerleksiz kızaklar da çalışır.
- **18 parça:** ahşap çerçeve, demir çerçeve, kafes, zırh plakası, tekerlek, büyük tekerlek, motor, **uçak motoru**, **jet motoru**, pervane, roket, ön kazık, yay, **balon**, **şemsiye**, tamir robotu, otomatik taret ve teslimat kutusu. Fiyat bilgidir; bütçenin altında kalan araçlar "tasarruf bonusu" kazanır.
- **Yeni atölye:** canvas ızgara, parçaların gerçek çizimleri, ağırlık merkezi işareti, sürükleyerek boya, silgi, geri al/yinele, "araç ağır" uyarısı ve bölüm bazında kayıt.
- **Zombiler:** yürüyen (3 görünüm), koşucu, sıçrayan, şişman ve mezar bekçisi; ezilince yıldız ve bulutlarla havaya fırlar. Teslimat kutusundaki zombi kurye duruma göre yüz ifadesini değiştirir.
- **Blok tabanlı fizik, hasar ve kopma**, 4 dünya / 20 bölüm, Hayatta Kalma modu, garaj yükseltmeleri, prosedürel ses/müzik, titreşim ve dokunmatik kontroller.
- **PWA / çevrimdışı önbellek:** harici kütüphane, CDN, reklam, analiz veya oyun sunucusu yok.

## Nasıl çalıştırılır?

1. ZIP'i çıkar.
2. `index.html` dosyasını bir tarayıcıda açarak oyunu deneyebilirsin.
3. PWA yükleme ve Service Worker çevrimdışı önbelleği için klasörü HTTPS üzerinden veya yerel bir statik sunucuyla yayınla. Örneğin Python kuruluysa proje klasöründe `python -m http.server 8000` komutunu çalıştırıp `http://localhost:8000` adresini aç.
4. Telefonda en iyi deneyim yatay ekrandadır. Kontrol düğmeleri ekrana göre ölçeklenir.

## Kontroller

| Eylem | Klavye | Dokunmatik |
|---|---|---|
| Gaz | `↑` veya `W` | GAZ |
| Fren / geri (durunca basılı tut) | `↓` veya `S` | FREN/GERİ |
| Balon patlat / parça sök | `X` (balon) veya tıkla | Parçaya dokun |
| Burnu kaldır / indir | `←` / `→` veya `A` / `D` | ↶ / ↷ |
| Nitro | `Shift` veya `B` | NİTRO |
| Roket (ANA kanal; her basış tek roket) | `R` | Tasarımda roket varsa ROKET |
| Bağımsız motor / roket kanalları | `1` … `6` | Kanal düğmeleri (gaz üstündeki renkli düğmeler) |
| Duraklat | `Esc` | Ⅱ |

## Kayıt ve uyumluluk

Oyun kayıtları yalnızca tarayıcı `localStorage` alanında, `zy` anahtarında tutulur. Bölüm yıldızları, her bölümün son araç tasarımı, kredi, garaj yükseltmeleri ve ayarlar burada saklanır. Eski veya bozuk kayıtlar güvenli varsayılanlarla açılır; var olan alanlar korunarak v7 şemasına taşınır. Site verilerini silmek kayıtları da siler.

## Teknik yapı

- Saf HTML5 Canvas ve vanilla JavaScript; derleme adımı yok.
- `js/builder.js`: parça verileri, ızgara, doğrulama ve araç modeline derleme.
- `js/physics.js`: çoklu tekerlekli rijit gövde fiziği, tohumlu arazi, uçurumlar ve kanal başına bağımsız aygıt (motor/jet/pervane/roket) itkisi.
- `js/levels.js`: 20 bölümün tanımları, uçurum/hava/boss atamaları ve ilerleme sırası.
- `js/weather.js`: yağmur, fırtına, sis, gece ve kar katmanları; tutuş çarpanları.
- `js/bosses.js` / `js/bossart.js`: boss verisi + yapay zekâ (iri zombi, kovalamaca, kuşatma, hava) ve çizimleri.
- `js/zombies.js`: zombi türleri ve davranış parametreleri.
- `js/audio.js`: WebAudio ile prosedürel ses/müzik.
- `js/game.js`: ekran durumları, oyun döngüsü, hasar, çizim ve HUD.
- `sw.js`: çevrimdışı dosya listesi ve önbellek sürümü.

## Test durumu (v13)

Bu sürümde headless Chromium + sahte saat ile şunlar çalıştırıldı: 20 bölümün hepsi yeni engel/hava/boss tetikleriyle sürüldü (konsol hatası yok); 8 boss'un tamamı doğal tetikle başlatılıp otomatik sürücüyle savaştırıldı, tüm hamle türleri ve aşama geçişleri görüldü; boss → kapı açılır → teslimat akışı uçtan uca doğrulandı; kanal düğmeleri hem klavye hem fare/dokunuşla denendi; 740×340 ve 667×375 yatay görünümde 6 kanallı araç ve atölye ekranı kontrol edildi; ağır sahnelerde (boss + gece, fırtına, kar+sis) 60 FPS ölçüldü. Fizik, eski sürümle aynı varsayılan araçta birebir aynı sonucu verir (regresyon testi).

**Doğrulanmadı:** gerçek telefon/tablet dokunmatik hissi ve FPS'i, boss zorluk dengesinin gerçek oyuncularla ayarı (sayılar `js/bosses.js` başındaki `TYPES` tablosundadır), Play Store TWA paketi. Adres sonuna `?debug` eklenirse `window.__cy` test kancası açılır (normal oyunda yoktur).

## Test durumu (v12)

Bu yama hazırlanırken bütün JavaScript dosyaları `node --check` ile kontrol edildi. 15 bölümün tamamında varsayılan tasarımın geçerliliği; tek tekerlekli ve ağır araçların fizik simülasyonu; geçersiz tasarım kuralları test edildi. Headless Chromium üzerinde menü, bölüm seçimi, hücreye parça koyma, sürükleyerek çoklu yerleştirme, geri al/yinele, roket kontrolü, garaj ve duraklatma akışı çalıştırıldı. 1-1 bölümü test sürüşünde tamamlandı ve üç yıldızlı sonuç üretildi. Bozuk/eski kayıt verisinin güvenli taşınması ve 844×390 yatay mobil görünümünün taşmaması da doğrulandı.

Gerçek Android cihazlarında FPS, fizik hissi, dokunmatik ergonomi ve Play Store TWA paketlemesi bu geliştirme ortamında fiziksel cihaz üzerinde doğrulanmadı. Service Worker dosya listesi ve önbellek sürümü kontrol edildi; yayın alanında gerçek çevrimdışı açılış ayrıca denenmelidir.
