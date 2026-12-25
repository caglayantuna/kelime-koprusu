// Tahtaları değiştirmeden yalnızca kabul edilen ek kelimeleri yeniler.
// Kelime listelerine ekleme yaptıktan sonra: node araclar/ek-guncelle.mjs <denetle-ikilisi>
import { writeFileSync } from 'node:fs';
import { sozlukKur, tumDiziler, ekleriYaz, dosyaMetni, veriOku } from './sozluk.mjs';
const sozluk = await sozlukKur(process.argv[2], tumDiziler(['kolay', 'orta', 'zor'].flatMap(veriOku)));
for (const v of ['kolay', 'orta', 'zor']) {
  const veri = veriOku(v).map(t => ekleriYaz(t, sozluk));
  writeFileSync(new URL(`../veri/${v}.js`, import.meta.url), dosyaMetni(v, veri));
  const ort = i => (veri.reduce((t, x) => t + (x[i] ? x[i].split(' ').length : 0), 0) / veri.length).toFixed(1);
  console.log(v, 'ek', ort(2), 'çekimli', ort(3));
}
