# Çelik Yol: Zombi Teslimat — v12.0

**Araç kur, zombilerle dolu yoldan geç ve teslimat kutusunu bitişe ulaştır.** Çelik Yol; Bad Piggies tarzı ızgara tabanlı araç tasarımı, fizik tabanlı sürüş ve çizgi-film tarzı zombi aksiyonunu birleştiren çevrimdışı oynanabilen bir HTML5 Canvas oyunudur.

## Bu sürümde

- **v12:** zırh plakası, tamir robotu, tükürükçü zombi, sıçrama yastığı, ateş varili.
- **v11:** otomatik taret parçası, bombacı zombi, zehirli varil, mayın, takla bonusu.
- **v10:** para birimi FN; parça parça fiziksel kırılma; makineli tüfekli zombi yuvaları; patlayıcı variller; tahta rampalar (ayrıntı: `YAMA_NOTLARI.md`, fikirler: `FIKIRLER.md`).

- **Çizgi film görünümü (Bad Piggies esintili):** parlak çimen şeritli, kaldırım taşı dokulu araziler; palmiyeli orman, gün batımlı şehir ve dolunaylı mezarlık dünyaları; yeşil yuvarlak butonlar, mavi ikon kareleri, köpüklü alt bar, krem paneller ve ahşap tabelalar. Görsel dosya yok: her şey Canvas 2D ve SVG ile çizilir.
- **Serbest araç tasarımı:** parça kilidi, blok sınırı ve bütçe engeli yok. Her bölümde 12×8 ızgara ve tüm parçalar açık. Yalnızca teslimat kutusu ve aracı hareket ettirecek bir güç kaynağı gerekir; araca bağlı olmayan parçalar kırmızı çizgiyle gösterilir ve yola çıkmaz. Tekerleksiz kızaklar da çalışır.
- **15 parça:** ahşap çerçeve, demir çerçeve, kafes, tekerlek, büyük tekerlek, motor, **uçak motoru**, **jet motoru**, pervane, roket, ön kazık, yay, **balon**, **şemsiye** ve teslimat kutusu. Fiyat bilgidir; bütçenin altında kalan araçlar "tasarruf bonusu" kazanır.
- **Yeni atölye:** canvas ızgara, parçaların gerçek çizimleri, ağırlık merkezi işareti, sürükleyerek boya, silgi, geri al/yinele, "araç ağır" uyarısı ve bölüm bazında kayıt.
- **Zombiler:** yürüyen (3 görünüm), koşucu, sıçrayan, şişman ve mezar bekçisi; ezilince yıldız ve bulutlarla havaya fırlar. Teslimat kutusundaki zombi kurye duruma göre yüz ifadesini değiştirir.
- **Blok tabanlı fizik, hasar ve kopma**, 3 dünya / 15 bölüm, Hayatta Kalma modu, garaj yükseltmeleri, prosedürel ses/müzik, titreşim ve dokunmatik kontroller.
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
| Fren | `↓` veya `S` | FREN |
| Burnu kaldır / indir | `←` / `→` veya `A` / `D` | ↶ / ↷ |
| Nitro | `Shift` veya `B` | NİTRO |
| Tek kullanımlık roket | `R` | Tasarımda roket varsa ROKET |
| Duraklat | `Esc` | Ⅱ |

## Kayıt ve uyumluluk

Oyun kayıtları yalnızca tarayıcı `localStorage` alanında, `zy` anahtarında tutulur. Bölüm yıldızları, her bölümün son araç tasarımı, kredi, garaj yükseltmeleri ve ayarlar burada saklanır. Eski veya bozuk kayıtlar güvenli varsayılanlarla açılır; var olan alanlar korunarak v7 şemasına taşınır. Site verilerini silmek kayıtları da siler.

## Teknik yapı

- Saf HTML5 Canvas ve vanilla JavaScript; derleme adımı yok.
- `js/builder.js`: parça verileri, ızgara, doğrulama ve araç modeline derleme.
- `js/physics.js`: çoklu tekerlekli rijit gövde fiziği ve tohumlu arazi.
- `js/levels.js`: 15 bölümün tanımları ve ilerleme sırası.
- `js/zombies.js`: zombi türleri ve davranış parametreleri.
- `js/audio.js`: WebAudio ile prosedürel ses/müzik.
- `js/game.js`: ekran durumları, oyun döngüsü, hasar, çizim ve HUD.
- `sw.js`: çevrimdışı dosya listesi ve önbellek sürümü.

## Test durumu

Bu yama hazırlanırken bütün JavaScript dosyaları `node --check` ile kontrol edildi. 15 bölümün tamamında varsayılan tasarımın geçerliliği; tek tekerlekli ve ağır araçların fizik simülasyonu; geçersiz tasarım kuralları test edildi. Headless Chromium üzerinde menü, bölüm seçimi, hücreye parça koyma, sürükleyerek çoklu yerleştirme, geri al/yinele, roket kontrolü, garaj ve duraklatma akışı çalıştırıldı. 1-1 bölümü test sürüşünde tamamlandı ve üç yıldızlı sonuç üretildi. Bozuk/eski kayıt verisinin güvenli taşınması ve 844×390 yatay mobil görünümünün taşmaması da doğrulandı.

Gerçek Android cihazlarında FPS, fizik hissi, dokunmatik ergonomi ve Play Store TWA paketlemesi bu geliştirme ortamında fiziksel cihaz üzerinde doğrulanmadı. Service Worker dosya listesi ve önbellek sürümü kontrol edildi; yayın alanında gerçek çevrimdışı açılış ayrıca denenmelidir.
