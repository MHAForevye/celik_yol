# Çelik Yol: Zombi Teslimat — v7.1 yama notları

Bu arşiv, mevcut proje klasörünün tamamını içerir. ZIP'i ayrı bir klasöre çıkarıp mevcut proje dosyalarının üzerine kopyalayabilir veya doğrudan yeni proje olarak kullanabilirsin.

## Eklenen / yenilenenler

- ızgara tabanlı araç atölyesi: parça paleti, geçerlilik kuralları, sürükleyerek yerleştirme, silme, geri al/yinele ve bölüm bazlı tasarım kaydı
- tasarımdan hesaplanan kütle merkezi, atalet momenti, çoklu tekerlek konumları ve blok teması kullanan araç fiziği
- 11 yapı parçası, blok hasarı, kopma ve bağlantılı parçaların araçtan ayrılması
- üç dünyaya yayılmış 15 bölüm, bölüm haritası ve yıldız ilerlemesi
- beş zombi çeşidi ve Hayatta Kalma modu
- roket kontrol düğmesi ve `R` klavye kısayolu
- yeni oyun ikonu, uygulama simgeleri ve öne çıkan mağaza görseli
- yenilenmiş gizlilik, README ve Play Store rehberi
- kayıt verisi için güvenli varsayılanlar ve Service Worker önbellek sürümü `celik-yol-v7-1`

## Kurulum

1. ZIP'i çıkar.
2. İçindeki `celik_yol-main` klasöründeki dosyaları mevcut projenin kök dizinine kopyala ve üzerine yaz.
3. GitHub Pages veya mevcut barındırma alanına aynı klasör yapısını koruyarak yükle.
4. Tarayıcıda bir kez çevrimiçi aç. Service Worker yeni `celik-yol-v7-1` önbelleğini kurar; eski önbellek sürümü etkinleştirme sırasında temizlenir.
5. Test için tarayıcıda zorla yenileme yap. Mevcut `localStorage` anahtarı `zy` korunur ve yeni şemaya güvenli biçimde taşınır.

## Kontroller

`↑/W` gaz · `↓/S` fren · `←/A` ve `→/D` denge · `Shift/B` nitro · `R` roket · `Esc` duraklat.

## Doğrulama notu

Bütün JavaScript dosyaları `node --check` ile kontrol edildi. 15 bölümün tamamında varsayılan tasarım geçerli; tek tekerlekli ve ağır araç simülasyonlarında NaN/Infinity oluşmadı. Headless Chromium testinde menü, bölüm haritası, atölye, hücre yerleştirme, sürükleyerek çoklu yerleştirme, geri al/yinele, roket, garaj ve duraklatma akışları çalıştırıldı. 1-1 bölümü sürüş testinde tamamlandı ve üç yıldız alındı. Bozuk/eski kayıtların güvenli taşınması ve 844×390 yatay mobil atölye düzeni de doğrulandı.

Gerçek Android cihazda FPS/touch hissi ve Play Store TWA imzalama-yayın adımları bu ortamda fiziksel cihaz üzerinde test edilmedi. Service Worker `CORE` dosyalarının varlığı ve önbellek sürümü kontrol edildi; yayın adresinde çevrimdışı açılışın ayrıca denenmesi gerekir.
