# Çelik Yol — Fikir Defteri

Yapılanlar v10'da (✅), sıradakiler öneridir.

## ✅ v13
- Bağımsız motor/roket kanalları (1-6), roket başına itki ve tork, kanal düğmeleri
- 8 boss: Kasap, Dev Mezarcı, Zombi Helikopteri, Zırhlı Otobüs, Zombi Tankı, Zombi Kral, Yeti, Buz Kralı
- Uçurumlar, çivili bariyer, kaygan zemin (yağ/buz), kalkanlı zombi
- Yağmur, fırtına, sis, gece, kar; 4. dünya (Donmuş Geçit)

## Sıradaki öneriler (v14)
- **Roket/pervane yönü:** parçayı döndürüp yukarı/geri/ileri bakan roket (fren roketi, zıplama roketi).
- **Tırmanıcı zombi** (araca zıplayıp parça söker), **doktor zombi**, boss'lar için "ikinci can" aşaması.
- **Kanal ön ayarları:** "hepsi aynı anda" makrosu, kanal başına tuş atama, kanal adı etiketleri.
- **Konvoy modu**, günlük görev, atölye paylaşım kodu (kanal haritası dahil).
- Boss ödüllerinden açılan özel parçalar (ör. boss kürekten yapılma zırh).

## ✅ v12
- Zırh plakası, tamir robotu, tükürükçü zombi, sıçrama yastığı, ateş varili, sonuç sayaçları

## ✅ v11
- Otomatik taret, bombacı zombi, zehirli varil, mayın, takla/atlayış bonusu

## ✅ v10
- FN para birimi
- Parça parça kırılan ahşap/demir/roket (kıymık fiziği, sallanan hasarlı bloklar)
- Çatıda sabit makineli tüfekli zombi nişancı binaları
- Patlayıcı variller (zincirleme patlama, yuva çökertme)
- Tahta atlama rampaları

## Yakın vadeli
- **Kırılan bina:** nişancı yuvasını araç gövdesiyle (yüksek hızda kazık takılıyken) de yıkabilmek.
- **Gaz variller / yağ variller:** yeşil = zehir bulutu (zombi yavaşlar), mavi = yağ (tekerlek kayar), turuncu = yangın.
- **Rampa çeşitleri:** çift rampa, spiral kule, kırılgan tahta rampa (ikinci geçişte çöker), sıçrama yastığı.
- **Havada hareket:** havadayken takla bonusu (+FN), rampadan uzun atlayışta "MESAFE BONUSU".
- **Mayın tarlası, ~~çivili bariyer~~ ✅, dikenli tel:** tekerlek hasarı verir.
- **Parça kırığı geri dönüşümü:** yerdeki metal kıymıkları toplayınca küçük onarım.

## Zombi çeşitleri
- Bomba yüklü zombi (yaklaşınca patlar), ~~kalkanlı zombi~~ ✅, tırmanıcı (araca zıplayıp parça söker), tükürükçü zombi (menzilli asit), doktor zombi (diğerlerini iyileştirir).
- ~~Dev boss: mezar bekçisi; zırhlı otobüs~~ ✅ · ~~Helikopter zombi~~ ✅ (drone hâlâ açık).

## Araç ve parça fikirleri
- Taret parçası (otomatik ateş eden kendi makineli tüfeğin), alev makinesi, testere tekerlek, mıknatıs, bomba bırakıcı.
- Zırh plakası (mermiye dayanıklı ama ağır), lastik yedek (tekerlek hasarında otomatik değişir).
- Parça yükseltme: ahşap → güçlendirilmiş ahşap → demir.
- Tamir robotu bloğu: yavaşça en hasarlı parçayı onarır.

## Dünya ve oyun modları
- ~~Gece/yağmur/sis olayları, yağmurda kayganlık~~ ✅
- Konvoy modu: AI aracı korumak.
- Günlük görev: "3 nişancı etkisiz hale getir", "5 varille 10 zombi öldür".
- Atölye paylaşım kodu (tasarımı metin olarak kopyala/yapıştır).
- Başarımlar ve FN ile açılan boya/çıkartma.

## Denge notları
- Bu fizik motorunda yerçekimi *kuvvet* olarak uygulanır: ivme = 900 ÷ kütle (hafif araçta ≈80, 26 kütlelik araçta ≈34 px/s²). Sabit bir "yukarı hız" ağır araçta çok uzun süzülmeye yol açar; geri tepmeleri sıçrama yüksekliğinden hesapla (`hopV`).
- Uçurum geçişi (hafif araç): gereken hız ≈ genişlik/2 − 100 px/s. Varsayılan araç düz yolda ≈560 px/s'e çıkar.
- Roket: 1300 kuvvet × 1 sn; itki konumdan uygulanır, tork payı `PITCH = 0.045`.
- Varil hasarı: blok başına en fazla ~12 × zırh çarpanı; art arda patlamalarda 0.8 sn boyunca %35.
- Nişancı: mermi başına 3.2 hasar, seri 5-7 mermi, bekleme 1.3-2.3 sn.
