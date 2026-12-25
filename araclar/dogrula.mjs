// Bütün tahtaları denetler: node araclar/dogrula.mjs
import { readFileSync } from 'node:fs';
const window = {};
for (const v of ['kolay', 'orta', 'zor']) new Function('window', readFileSync(new URL(`../veri/${v}.js`, import.meta.url), 'utf8'))(window);
let hata = 0;
for (const [seviye, N] of [['kolay', 3], ['orta', 4], ['zor', 5]]) {
const h = (i, m) => { hata++; console.log(`${seviye} #${i + 1}: ${m}`); };
window.BULMACALAR[seviye].forEach(([harf, yollar, ek1, ek2], i) => {
  const H = [...harf], z = new Set(), kap = new Set(), ks = new Set();
  if (H.length !== N * N) h(i, 'harf sayısı');
  for (const y of yollar.split(' ')) {
    const p = [...y].map(c => parseInt(c, 36));
    if (new Set(p).size !== p.length) h(i, 'tekrarlı hücre');
    if (p.length < 4) h(i, 'kısa kelime');
    p.forEach((c, k) => { kap.add(c); if (k) { const a = p[k - 1]; ks.add(a * 32 + c).add(c * 32 + a); if (Math.max(Math.abs(Math.floor(a / N) - Math.floor(c / N)), Math.abs(a % N - c % N)) !== 1) h(i, 'komşu değil'); } });
    const w = p.map(c => H[c]).join(''); if (z.has(w)) h(i, 'çift ' + w); z.add(w);
  }
  const ek = [ek1, ek2].filter(Boolean).join(' '), tek = new Set(ek.split(' ')); if (ek && tek.size !== ek.split(' ').length) h(i, 'çift ek');
  if (kap.size !== N * N) h(i, 'boşta harf');
  const izle = (w, c, m) => H[c] === w[m.length] && (m.length + 1 === w.length || H.some((_, j) => !m.includes(j) && j !== c && ks.has(c * 32 + j) && izle(w, j, [...m, c])));
  for (const w of ek ? ek.split(' ') : []) { if (z.has(w)) h(i, 'ek=gerekli ' + w); if (!H.some((_, c) => izle(w, c, []))) h(i, 'izlenemeyen ek ' + w); }
});
console.log(seviye, window.BULMACALAR[seviye].length, 'tahta');
}
console.log(hata, 'hata'); process.exit(hata ? 1 : 0);
