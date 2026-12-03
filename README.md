# Çelik Yol: Zombi Teslimat — v7.1

**Araç kur, zombilerle dolu yoldan geç ve teslimat kutusunu bitişe ulaştır.** Çelik Yol; Bad Piggies tarzı ızgara tabanlı araç tasarımı, fizik tabanlı sürüş ve çizgi-film tarzı zombi aksiyonunu birleştiren çevrimdışı oynanabilen bir HTML5 Canvas oyunudur.

## Bu sürümde

- **İnşa atölyesi:** ızgaraya parça yerleştir, sürükleyerek boya, sil, geri al/yinele, tasarımı bölüm bazında kaydet. Geçersiz tasarımın neden başlatılamadığı açıkça gösterilir.
- **Blok tabanlı araç fiziği:** kütle merkezi ve atalet momenti tasarımdan hesaplanır. Her tekerlek kendi konumunda süspansiyon ve sürüş kuvveti üretir; blok köşeleri de zemin teması ve hasar hesabına katılır.
- **11 parça:** ahşap, demir, tekerlek, büyük tekerlek, motor, pervane, roket, ön kazık, teslimat kutusu, yay ve kalkan.
- **Hasar ve kopma:** blokların ayrı canı vardır. Bağlantısı kopan parçalar araçtan ayrılır; kargo koparsa teslimat başarısız olur.
- **3 dünya / 15 bölüm:** çiftlik-orman, terk edilmiş şehir ve mezarlık-tünel temaları; bölüm başına tasarım kısıtı, hedef mesafe, yakıt, zombi grupları ve yıldız koşulları.
- **5 zombi türü:** yürüyen, koşucu, sıçrayan, şişman ve mezar bekçisi. Hız, ağırlık ve ön kazık ezme gücünü etkiler; yavaş kalırsan zombiler araca tutunup hasar verir.
- **Hayatta Kalma modu**, garaj yükseltmeleri, kayıtlı ilerleme, prosedürel ses/müzik, titreşim ve mobil dokunmatik kontroller.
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
