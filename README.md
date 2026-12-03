# Çelik Yol — Saha Sürümü 4.0

Çelik Yol; bilgisayar ve telefonda çalışan, tek oyunculu, HTML5 Canvas tabanlı bir taktik sürüş ve hayatta kalma arcade oyunudur. Harici kütüphane, oyun motoru, derleme veya sunucu API'si kullanmaz. Oyun tamamen tarayıcıda çalışır; ilerleme ve garaj kayıtları cihazın `localStorage` alanında saklanır.

## Sürüm 4.0 (büyük kalite ve mağaza hazırlığı güncellemesi)
- **Ajanlar artık gerçekten ateş eder:** nişan alma pozu, elde silah, kırmızı lazer işaretleyici ve uyarı işareti, 2-3 mermilik seri atış, geri tepme, namlu alevi, kovan düşmesi ve izli mermiler. Ajan ateş ederken sağa sola koşmaz; nişan alma sırasında bitirilebilir.
- Askerlerin atışına da namlu parlaması, kovan ve ses eklendi.
- **Kombo sistemi:** ardışık düşürmeler çarpan kazandırır, yerde "+kredi" yazıları çıkar, rapor ekranında en iyi kombo görünür.
- **Hasar geri bildirimi:** ekran kenarı kırmızı parlaması, düşük canda nabız efekti, Android'de titreşim (Ayarlar'dan kapatılabilir).
- **Motor sesi düzeltildi** (önceki sürümde ses zinciri kurulmuyordu) ve dosyasız **prosedürel müzik** eklendi (menü ve oyun için ayrı sahneler). Uygulama arka plana alınınca ses tamamen durur.
- Tekerlek tozu, nitroda ve yüksek hızda hız çizgileri.
- Ana menüde araç yolda ilerler (canlı arka plan); yeni rapor ekranı: yıldız, yeni rekor bandı, ayrıntılı istatistik kutuları.
- Performans: yavaş cihazlarda çözünürlük otomatik kademeli düşer, HUD yalnızca değer değişince güncellenir.
- Mağaza hazırlığı: PNG ikonlar (maskable dahil), geliştirilmiş manifest, `privacy.html` gizlilik politikası, uygulama yükleme düğmesi, yatay ekran kilidi ve `PLAY_STORE_REHBERI.md`.

## Sürüm 3.1 (küçük kalite güncellemesi)
- Sekme gizlenince veya uygulama arka plana alınınca oyun otomatik duraklar; takılı kalan tuşlar temizlenir.
- Service Worker: sayfa ve kod dosyaları önce ağdan alınır, böylece güncellemeler eski önbellekte takılmaz; çevrimdışıyken önbellek kullanılır.
- Manifest simge amaçları ayrıldı, iOS tam ekran meta etiketleri ve `noscript` uyarısı eklendi.
- Klavye odak çerçevesi ve azaltılmış hareket tercihi desteği eklendi.

## Bu sürümde neler geliştirildi?

### Görsel kalite
- Canvas, yüksek yoğunluklu telefon ve masaüstü ekranlarında daha keskin çizim için cihaz piksel oranına göre render edilir.
- Askerler yeniden çizildi: kask, gözlük, yüz koruması, taktik yelek, çapraz kayışlar, şarjörler, sırt çantası, telsiz anteni, eldiven, dizlik, bot ve ayrıntılı tüfek modeli bulunur.
- Devriye askerlerinin üç farklı üniforma tonu ve seçkin birlik görünümü vardır. Ateş ederken namlu parlaması ve koşu hareketi çizilir.
- Gölge ajanlarının dört mevcut poz görseli korunup oyun içindeki boyutları ve kontrastları artırıldı. Sıçrama, koşu, iniş ve araca tutunma pozları devam eder.
- Oyuncu aracı daha ayrıntılı arazi aracına dönüştürüldü: zırhlı gövde, ayrı hasar alabilen kaput/kapılar/tampon/tavan, cam yansımaları, aynalar, farlar, ızgara, tavan ekipmanı, anten, çamurluklar, dişli lastikler ve alaşım jantlar.
- Hasar arttığında çizikler, duman, kıvılcım ve parça kopma görselleri belirginleşir. Nitroda egzoz alevi, gece tünellerinde far huzmesi görünür.
- Yol yüzeyine asfalt dokusu, çatlaklar, kesik şerit çizgileri, yol kenarı taşları ve reflektörler eklendi.
- Altı bölgenin arka planı daha derin ve ayrıntılı hâle getirildi: fabrika bacaları, köprü çelikleri, tünel kemerleri ve lambaları, liman konteynerleri ve vinçler, kurak bölge tepeleri ve enerji direkleri, metro platformu ve kablolar.
- Mermi parlamaları, EMP kapsülleri, parçacıklar ve ekran kenarı aydınlatması iyileştirildi.

### Ses ve oynanış
- Dış ses dosyası indirmeyen WebAudio motoru eklendi. Motor devri ve nitro durumuna göre değişen düşük seviyeli motor sesi; atış, darbe, EMP, ikmal, uyarı, hızlanma ve görev sonu efektleri bulunur.
- Ses efektleri Ayarlar ekranından kapatılabilir. Tarayıcı ses kısıtlamaları nedeniyle ses ilk kullanıcı etkileşiminden sonra başlar.
- Darbe, EMP ve sert inişlerde hafif kamera sarsıntısı; hız arttıkça daha ileri kamera takibi uygulanır.
- Görsel parçacık sayısı sınırlandırıldı; efektler uzun oynanışta sınırsız birikmez.
- Kayıt verileri güvenli aralıklara alınır. Bozuk veya eski kayıtlar oyunun açılmasını engellememelidir.

### Telefon ve çevrimdışı kullanım
- Dokunmatik tuşlar çoklu dokunmayı ve pointer yakalamayı destekler.
- HUD ve kontroller telefon ekranına daha uygun, kontrastlı ve yarı saydam bir görünüme kavuştu.
- PWA manifesti ve yerel Service Worker eklendi. HTTPS üzerinden ilk kez açıldıktan sonra temel oyun dosyaları önbelleğe alınır; sonraki açılışlarda çevrimdışı oynanabilir.
- Harici font, CDN, reklam, analitik, uzak görsel veya oyun sunucusu çağrısı yoktur. Bu güncelleme ek sunucu yükü oluşturmaz.

## Oyunu çalıştırma

1. ZIP'i çıkar.
2. `celik-yol` klasörünün içindeki `index.html` dosyasını modern bir tarayıcıda aç.
3. Telefon ekranında alttaki dokunmatik tuşları kullan. Bilgisayarda `↑` gaz, `↓` fren, `← / →` denge, `Shift` nitro, `Boşluk` atış ve `Esc` duraklatma.

## GitHub Pages'e yükleme

1. ZIP içindeki `celik-yol` klasörünü aç.
2. **Klasörün içindeki bütün dosya ve klasörleri** GitHub deposunun köküne yükle. `index.html` kök dizinde olmalı; `js`, `assets`, `style.css`, `sw.js`, `manifest.webmanifest` ve `icon.svg` yolları aynı yapıda kalmalı.
3. Repository → Settings → Pages → Branch `main` / `(root)` → Save.
4. HTTPS adresini telefonda aç. PWA/çevrimdışı önbellek ilk açılışın ardından hazırlanır.

## Dosya yapısı

- `index.html` — menüler, HUD, dokunmatik kontroller ve PWA kaydı
- `style.css` — oyun arayüzü, garaj, harita, HUD ve telefon kontrolleri
- `js/game.js` — çizimler, oyun döngüsü, askerler, ajanlar, araç, yükseltmeler, hasar ve kayıtlar
- `js/physics.js` — arazi, süspansiyon, lastik tutuşu ve araç dinamiği
- `js/audio.js` — harici ses dosyası kullanmayan WebAudio efekt ve motor sesi
- `assets/agent-*.png` — ajan poz görselleri
- `manifest.webmanifest`, `sw.js`, `icon.svg` — yüklenebilir uygulama ve çevrimdışı önbellek desteği

## Kayıtlar

Mevcut `zy` kayıt anahtarı korunur. Eski seviye, kredi, boya ve hasar kayıtları okunmaya devam eder; değerler geçerli aralıklara sıkıştırılır. Kayıtlar buluta veya sunucuya gönderilmez.
