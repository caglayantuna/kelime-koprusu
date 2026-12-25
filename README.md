# Kelime Köprüsü

Günlük Türkçe kelime bulmacası. On altı harf köprülerle birbirine bağlıdır; köprüleri izleyerek saklı kelimeleri bulursun. Her gün yeni bir tahta gelir.

Oynanış, [Zanagrams](https://pzlgames.com/games/zanagrams/) oyunundan esinlenmiştir. Kod, tasarım, kelime listeleri ve tahtalar bu proje için sıfırdan hazırlanmıştır; PZL games ile bir bağlantısı yoktur.

## Çalıştırma

Derleme adımı ve bağımlılık yok. `index.html` dosyasını tarayıcıda aç ya da:

```bash
python3 -m http.server 8000
```

## Dosyalar

- `index.html`, `css/stil.css`, `js/oyun.js`: site ve oyun
- `veri/bulmacalar.js`: 400 hazır tahta (1 Aralık 2026'dan başlar, bitince başa döner)
- `araclar/kelimeler.txt`, `fiiller.txt`: bulunması gereken kelimelerin havuzu
- `araclar/ek-kelimeler.txt`: ek kelime sayılan, daha seyrek kelimeler
- `araclar/uret.mjs`: tahta üretici, `araclar/dogrula.mjs`: tahta denetleyici

## Tahtaları yeniden üretme

Kelime listelerini düzenledikten sonra (macOS ve Node gerekir; türetilmiş ek kelimeler sistemin Türkçe yazım denetiminden geçirilir):

```bash
swiftc -O araclar/denetle.swift -o /tmp/denetle
node araclar/uret.mjs 400 /tmp/denetle
node araclar/dogrula.mjs
```

Yeniden üretim bütün tahtaları değiştirir, eski günlerin tahtaları dahil.
