# Çelik Yol — Google Play Yayın Rehberi

Oyun bir PWA (HTML5). Play Store'a **TWA (Trusted Web Activity)** olarak paketlenir: tam ekran, tarayıcı çubuğu olmadan, normal bir Android uygulaması gibi görünür.

## 1) Hazırlık (bir kez)
1. Yamayı depoya yükle, GitHub Pages ile **HTTPS** adresinde yayınla (örn. `https://kullanici.github.io/celik_yol/`).
2. `privacy.html` içindeki **[E-POSTA ADRESİNİ BURAYA YAZ]** ve **[WRITE YOUR EMAIL HERE]** yerlerini kendi e-postanla değiştir.
3. Telefonda Chrome ile adresi aç; "Uygulamayı yükle" çıkıyor ve oyun çevrimdışı açılıyorsa PWA hazırdır.

## 2) AAB oluşturma
- **En kolay yol:** https://www.pwabuilder.com → adresi gir → *Package for stores* → *Android (Google Play)*. Paket adı örn. `com.lll.celikyol`. Yön: *landscape*, görüntü: *fullscreen*. İmzalama anahtarını (keystore) **mutlaka yedekle**.
- **Alternatif:** `npm i -g @bubblewrap/cli` → `bubblewrap init --manifest=https://.../manifest.webmanifest` → `bubblewrap build`.
- Çıkan `.aab` dosyasını Play Console'a yükle. Play App Signing'i açık bırak.

## 3) Digital Asset Links (adres çubuğunu gizlemek için şart)
Play Console → Uygulama bütünlüğü → *Uygulama imzalama* bölümündeki **SHA-256 parmak izini** kopyala. Sitenin kökünde `/.well-known/assetlinks.json` oluştur:

```json
[{
  "relation": ["delegate_permission/common.handle_all_urls"],
  "target": {
    "namespace": "android_app",
    "package_name": "com.lll.celikyol",
    "sha256_cert_fingerprints": ["BURAYA:SHA256:PARMAK:IZI"]
  }
}]
```
Not: GitHub Pages `.well-known` klasörünü varsayılan olarak yayınlamaz; kökteki `.nojekyll` dosyası bunu çözer (projede zaten var).

## 4) Mağaza sayfası
**Dosyalar (`play-store/` klasöründe hazır):** uygulama ikonu 512×512, öne çıkan görsel 1024×500.
**Ekran görüntüleri:** Cihazda oyunu açıp 4–8 yatay ekran görüntüsü al (ajan nişan alırken, kombo, garaj, rapor ekranı). Bunlar gerçek arayüzü gösterdiği için mağaza onayında sorun çıkarmaz.

**Kısa açıklama (80 karakter):**
Zırhlı araçla yolu aş, devriyeleri ve silahlı ajanları geçip hayatta kal.

**Uzun açıklama (taslak):**
Çelik Yol, tek elle oynanan taktik sürüş ve hayatta kalma arcade oyunudur. Zırhlı arazi aracınla bozuk yollarda ilerle, devriye askerlerini ve silahlı gölge ajanlarını aş.

• Silahlı ajanlar nişan alır, lazerle seni işaretler, seri ateş eder; kapına tutunanları temizle
• Kombo sistemi: ardışık düşürmeler çarpan kazandırır
• Parça bazlı hasar: kaput, kapılar, tampon, tavan ve tekerler ayrı ayrı hasar alır ve kopar
• 8 yükseltme: motor, yakıt, nitro, zırh, silah, süspansiyon, lastik, şanzıman
• 6 farklı bölge: sanayi hattı, köprü yıkıntıları, gece tünelleri, liman, kurak otoyol, metro
• İnternet gerekmez, reklam yok, hesap yok

## 5) Play Console formları
- **İçerik derecelendirmesi (IARC):** Silah kullanımı ve çizgi-film/arcade tarzı şiddet var; kanlı/gerçekçi şiddet yok. Soruları dürüstçe yanıtla; sonuç genelde 12+/Teen çıkar.
- **Veri güvenliği:** "Veri toplanmıyor / paylaşılmıyor" seçeneği doğrudur (bkz. `privacy.html`).
- **Gizlilik politikası URL'si:** `https://.../privacy.html`
- **Reklam:** "Reklam içermiyor".
- **Hedef kitle:** 13+ veya 18+ seç (çocuk odaklı değil; silah teması).
- Yeni kişisel geliştirici hesaplarında üretim yayını öncesi kapalı test (test kullanıcılarıyla belirli gün) şartı olabilir; Play Console'daki güncel şartı kontrol et.

## 6) Gelir modeli notu
Şu an oyun ücretsiz ve gelirsizdir. İstersen ücretli uygulama (Play Console'dan fiyat) veya uygulama içi satın alma (TWA + Play Billing / Digital Goods API) eklenebilir; bu ayrı bir geliştirme adımıdır.

## 7) Yayın öncesi kontrol listesi
- [ ] İki farklı telefonda (düşük ve üst seviye) 5+ dakika oyna; takılma var mı?
- [ ] Yatay ve dikey çevirme, uygulamayı arka plana alıp geri getirme (oyun duraklamalı, ses kesilmeli)
- [ ] Uçak modunda aç (çevrimdışı çalışmalı)
- [ ] Ayarlar'dan ses/müzik/titreşim aç-kapat
- [ ] `assetlinks.json` doğru: adres çubuğu görünmüyor
