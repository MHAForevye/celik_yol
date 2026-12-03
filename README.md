# Çelik Yol — Zombi Teslimat (v5.0 temel)

Bad Piggies tarzı bir oyun: **ahşap ve demir bloklardan araç kur**, zombilerle dolu yoldan **teslimatı ulaştır**. Zombilere bulaşma — hızlıysan ezersin, yavaşlarsan sana tutunup aracı yerler. HTML5 Canvas, kütüphanesiz, çevrimdışı çalışır (PWA). Kayıtlar `localStorage`'da.

## Şu an çalışanlar (bu temel sürüm)
- Asker ve ajanlar tamamen silindi (kod, ayarlar, görseller, ses çağrıları).
- **Zombiler:** yoldan sürekli doğar, araca doğru yürür. Araç hızı > 150 ise ezilir (+kredi, kombo), büyük zombi için hız > 260 gerekir. Yavaşken yaklaşırsa araca tutunur ve hasar verir.
- **Teslimat hedefi:** 600 m'ye ulaşınca teslimat tamam (+300 kredi). Yakıt/araç biterse başarısız.
- **`js/builder.js`:** blok tipleri (ahşap, demir, tekerlek, motor, teslimat kutusu, ön kazık), 8×5 ızgara, `Builder.stats(grid)` ile kütle/can/güç hesabı. Oyun bu değerleri araç gücüne ve hasar azaltmaya bağlar. **Henüz inşa ekranı yok** (varsayılan araç kullanılır).
- Eski altyapı: arazi fiziği, süspansiyon, nitro, yakıt, parça kopması, garaj/yükseltme, müzik/ses, PWA.

## Resimdeki oyuna benzemesi için yapılacaklar (öncelik sırasıyla)
1. **İnşa ekranı (en önemli):** oyun başlamadan önce ızgara + alttaki blok paleti (ahşap, demir, tekerlek, motor, pervane…). Bloğa dokun → hücreye koy; çöp kutusu ile sil; ✔ ile oyuna başla; "valid" değilse (tekerlek/motor/kutu yok) başlatma. Seçilen ızgara `sv.build` içine kaydedilsin.
2. **Gerçek blok fiziği:** araç şu an tek gövde + 2 tekerlek. Hedef: her blok kendi konumunda çizilsin (Bad Piggies gibi), kütle merkezi ızgaradan hesaplansın, tekerlek sayısı/konumu ızgaradan gelsin (`physics.js` içinde `lx/ly` sabit 32/16 değerleri bloklara bağlanmalı).
3. **Bağlantı / kırılma:** bloklar birbirine bağlı olsun; sert çarpışmada zayıf bağ (ahşap) kopsun, demir dayansın. Kopan blok `debris` olarak düşsün. Kargo kutusu kopar/devrilirse teslimat başarısız olsun.
4. **Parçalar:** motor (güç), pervane/fan, itici/nitro, ek tekerlek, kazık/bıçak (ezme bonusu), ağırlık. Her parçanın maliyeti ve kütlesi `BLOCKS` tablosunda.
5. **Seviyeler:** her bölümün sabit hedefi (bitiş bayrağı/teslimat noktası), yıldız şartları (kargo sağlam, süre, zombi ezme), 3 yıldızlı bölüm haritası. Şu an sonsuz yol + 600 m hedef var.
6. **Görsel stil:** çizgi film tarzı, kalın koyu kontur, parlak yeşil çim ve kaya zemin (resimlerdeki gibi); ahşap kasalar ve çivi/cıvata detayı; üstte duraklat / tekrar başlat / ipucu düğmeleri; altta blok araç çubuğu; üstte "00/20" tarzı sayaç (ezilen zombi/hedef).
7. **Zombi çeşitleri:** yavaş, hızlı koşan, zıplayan, büyük (demir araç ister); mezar/çit gibi engeller; güvenli teslimat bölgesi.
8. **Ses ve his:** ezme sesi, tahta çatırtısı, zombi inlemesi; ekran sarsıntısı.
9. **Mağaza hazırlığı:** `PLAY_STORE_REHBERI.md` ve `privacy.html` yeni oyun adı/açıklamasına göre güncellenmeli, ikonlar yenilenmeli.

## Çalıştırma
ZIP'i çıkar, `index.html`'i tarayıcıda aç (PWA/çevrimdışı için HTTPS veya yerel sunucu: `python3 -m http.server`).
Klavye: ↑ gaz · ↓ fren · ←/→ denge · Shift nitro.

## Dosyalar
`index.html` arayüz · `js/game.js` oyun döngüsü, zombiler, çizim · `js/physics.js` fizik · `js/builder.js` inşa verisi · `js/audio.js` ses · `sw.js` önbellek.
