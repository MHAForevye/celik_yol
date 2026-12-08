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
