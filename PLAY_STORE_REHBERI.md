# Çelik Yol: Zombi Teslimat — Google Play Yayın Rehberi

Oyun çevrimdışı çalışabilen bir PWA'dır. Play Store dağıtımı için site, Trusted Web Activity (TWA) olarak Android App Bundle (AAB) içine paketlenebilir.

## 1. Yayın öncesi

1. Projeyi HTTPS destekleyen bir adreste yayınla.
2. `privacy.html` içinde iletişim e-postası yer tutucularını kendi destek adresinle değiştir.
3. Android Chrome'da yayın adresini aç; yatay görünümü, atölyeyi, bölüm haritasını ve çevrimdışı açılışı dene.
4. `manifest.webmanifest` içindeki ad, başlangıç adresi, ekran yönü ve ikon yollarını kontrol et.

## 2. Android paketi

- **PWABuilder:** Yayın adresini gir, Android / Google Play paketi oluşturma akışını kullan.
- **Bubblewrap:** Geliştirici ortamı hazırsa `@bubblewrap/cli` ile manifest üzerinden TWA projesi başlatılabilir.
- Paket kimliğini (ör. `com.ornek.celikyol`) kendi benzersiz kimliğinle belirle. İmzalama anahtarını güvenli biçimde yedekle.
- Google Play'e yüklemeden önce oluşturulan AAB'yi gerçek cihazlarda kontrol et.

## 3. Digital Asset Links

TWA'nın tarayıcı çubuğu olmadan açılabilmesi için Play Console'daki uygulama imzalama SHA-256 parmak iziyle `/.well-known/assetlinks.json` dosyasını oluştur. Örnek şablon:

```json
[
  {
    "relation": ["delegate_permission/common.handle_all_urls"],
    "target": {
      "namespace": "android_app",
      "package_name": "PAKET.KIMLIGIN.BURAYA",
      "sha256_cert_fingerprints": ["SHA256:PARMAK:IZI"]
    }
  }
]
```

Örnek değerleri gerçek paket kimliği ve imza parmak iziyle değiştir. `.nojekyll` dosyası kök dizinde bulunur.

## 4. Mağaza görselleri ve metinleri

Hazır varlıklar `play-store/` içindedir:
- `uygulama-ikonu-512.png` — 512×512 uygulama ikonu.
- `one-cikan-gorsel-1024x500.png` — 1024×500 öne çıkan görsel.

Mağaza ekran görüntülerini gerçek cihazda, oyunun mevcut sürümünden al. Atölye, bölüm haritası, sürüş ve sonuç ekranlarını yatay formatta göstermek iyi bir kapsam sağlar.

**Kısa açıklama:**

Ahşap ve demirden aracını kur, zombileri aş ve teslimatı ulaştır!

**Uzun açıklama:**

Çelik Yol: Zombi Teslimat'ta önce kendi aracını tasarla, sonra zombilerle dolu yollarda teslimatını koru. Ahşap ve demir blokları ızgaraya yerleştir; motorunu, tekerleklerini ve özel parçalarını seç. Tasarımın kütlesi ve tekerlek konumları sürüş davranışını değiştirir.

- 3 dünyada 15 teslimat bölümü
- 11 farklı yapı ve yardımcı parça
- Tasarımdan hesaplanan kütle merkezi ve çoklu tekerlek fiziği
- Hasar alan, kopabilen bloklar ve korunması gereken teslimat kutusu
- Yürüyen, koşan, sıçrayan ve büyük zombi türleri
- Bölüm yıldızları, garaj yükseltmeleri ve Hayatta Kalma modu
- Çevrimdışı oynanış; reklam, hesap ve oyun sunucusu yok

## 5. Play Console kontrolü

- İçerik derecelendirmesi sorularını oyundaki çizgi-film tarzı zombi ezme ve hasar davranışına göre dürüstçe yanıtla. Kan veya gerçekçi parçalanma yoktur; nihai derecelendirmeyi mağaza anketi belirler.
- Veri güvenliği beyanını `privacy.html` ile tutarlı doldur. Oyun ilerlemesi cihazdaki `localStorage` alanında tutulur.
- Reklam ve veri toplama seçeneklerini uygulamanın gerçek davranışına göre işaretle.
- Üretim yayını öncesi Play Console hesabına özel test şartlarını ve güncel politika maddelerini kontrol et.

## 6. Son cihaz kontrol listesi

- [ ] Düşük ve yüksek seviye iki Android cihazda en az 5 dakika oyna.
- [ ] Yatay ve dikey yön değişimini ve güvenli alanları kontrol et.
- [ ] Atölyede tek dokunuş, sürükleyerek yerleştirme, silme ve geri al/yinele dene.
- [ ] Tek ve çoklu tekerlekli tasarımları test et; tekerlek, motor veya kargo kopması davranışını doğrula.
- [ ] Zombi türlerini, hasarı ve bölüm yıldızlarını kontrol et.
- [ ] Uygulamayı arka plana alıp geri getir; oyun duraklamalıdır.
- [ ] Uçak modunda yeniden aç ve Service Worker önbelleğinin çalıştığını doğrula.
- [ ] TWA adres doğrulamasını `assetlinks.json` ile test et.
