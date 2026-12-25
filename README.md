# Kelime Köprüsü

Günlük Türkçe kelime bulmacası. Harfler köprülerle birbirine bağlıdır; köprüleri izleyerek saklı kelimeleri bulursun. Her düzeyde her gün yeni bir tahta gelir.

| Düzey | Harf | Kelime | |
|---|---|---|---|
| Kolay | 3×3 | 5–7 | ilk harfler gösterilir |
| Orta | 4×4 | 9–13 | |
| Zor | 5×5 | 15–22 | |

Oynanış, [Zanagrams](https://pzlgames.com/games/zanagrams/) oyunundan esinlenmiştir. Kod, tasarım ve tahtalar bu proje için sıfırdan hazırlanmıştır; PZL games ile bir bağlantısı yoktur.

## Çalıştırma

Derleme adımı ve bağımlılık yok. `index.html` dosyasını tarayıcıda aç ya da:

```bash
python3 -m http.server 8000
```

## Dosyalar

- `index.html`, `css/stil.css`, `js/oyun.js`: site ve oyun
- `veri/kolay.js`, `orta.js`, `zor.js`: düzey başına 400 hazır tahta (1 Aralık 2026'dan başlar, bitince başa döner)
- `ios/`, `android/`: aynı site dosyalarını paketleyen, internetsiz çalışan uygulamalar
- `araclar/kelimeler.txt`, `fiiller.txt`: bulunması gereken kelimelerin havuzu
- `araclar/ek-kelimeler.txt`, `ek-fiiller.txt`: ek kelime sayılan diğer kelimeler
- `araclar/zemberek.txt`: Zemberek sözlüğünden alınan kelimeler (`zemberek.mjs` ile üretilir)
- `araclar/sozluk.mjs`: bu listelerden türemiş ve çekimli hâlleri üretir
- `araclar/uret.mjs`: tahta üretici, `araclar/dogrula.mjs`: tahta denetleyici

## Uygulamalar

Oyunun kodu tek yerdedir (depo kökü). Uygulamalar derlenirken bu dosyaları içine alır, ayrıca kopyalamak gerekmez.

**iOS:** `ios/KelimeKoprusu.xcodeproj` dosyasını Xcode'da aç, *Signing & Capabilities* altında kendi takımını seç ve çalıştır.

**Android:** `android/` klasörünü Android Studio'da aç ve çalıştır. Her gönderimde GitHub Actions da deneme APK'sı üretir (*Actions → Android → Artifacts*).

## Kelime ekleme

Oyunun reddettiği bir kelimeyi `ek-kelimeler.txt` dosyasına ekle, sonra (tahtalar değişmez):

```bash
swiftc -O araclar/denetle.swift -o /tmp/denetle
node araclar/ek-guncelle.mjs /tmp/denetle
node araclar/dogrula.mjs
```

## Tahtaları yeniden üretme

Kelime listelerini düzenledikten sonra (macOS ve Node gerekir; türetilmiş ek kelimeler sistemin Türkçe yazım denetiminden geçirilir):

```bash
swiftc -O araclar/denetle.swift -o /tmp/denetle
for d in kolay orta zor; do node araclar/uret.mjs $d 400 /tmp/denetle & done; wait
node araclar/dogrula.mjs
```

Yeniden üretim o düzeyin bütün tahtalarını değiştirir, eski günlerin tahtaları dahil. Uygulamalar tahtaları içinde taşıdığı için onların da yeni sürümü yayımlanmalıdır; yoksa web ile farklı tahtalar gösterirler.

## Kaynaklar

Ek kelimelerin bir bölümü [Zemberek-NLP](https://github.com/ahmetaa/zemberek-nlp) sözlüğünden gelir. Copyright 2018 Ahmet A. Akın, Mehmet D. Akın; [Apache License 2.0](https://www.apache.org/licenses/LICENSE-2.0). Liste süzülmüş, düzeltme işaretleri kaldırılmış ve biçimi değiştirilmiştir.
