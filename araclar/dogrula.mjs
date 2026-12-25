// Bütün tahtaları denetler: node araclar/dogrula.mjs
import { readFileSync } from 'node:fs';
const window = {}; new Function('window', readFileSync(new URL('../veri/bulmacalar.js', import.meta.url), 'utf8'))(window);
let hata = 0; const h = (i, m) => { hata++; console.log(`#${i + 1}: ${m}`); };
window.BULMACALAR.forEach(([harf, yollar, ek], i) => {
  const H = [...harf], z = new Set(), kap = new Set(), ks = new Set();
  if (H.length !== 16) h(i, 'harf sayısı');
  for (const y of yollar.split(' ')) {
    const p = [...y].map(c => parseInt(c, 16));
    if (new Set(p).size !== p.length) h(i, 'tekrarlı hücre');
    if (p.length < 4) h(i, 'kısa kelime');
    p.forEach((c, k) => { kap.add(c); if (k) { const a = p[k - 1]; ks.add(a * 16 + c).add(c * 16 + a); if (Math.max(Math.abs((a >> 2) - (c >> 2)), Math.abs(a % 4 - c % 4)) !== 1) h(i, 'komşu değil'); } });
    const w = p.map(c => H[c]).join(''); if (z.has(w)) h(i, 'çift ' + w); z.add(w);
  }
  if (kap.size !== 16) h(i, 'boşta harf');
  const izle = (w, c, m) => H[c] === w[m.length] && (m.length + 1 === w.length || H.some((_, j) => !m.includes(j) && j !== c && ks.has(c * 16 + j) && izle(w, j, [...m, c])));
  for (const w of ek ? ek.split(' ') : []) { if (z.has(w)) h(i, 'ek=gerekli ' + w); if (!H.some((_, c) => izle(w, c, []))) h(i, 'izlenemeyen ek ' + w); }
});
console.log(window.BULMACALAR.length, 'tahta,', hata, 'hata'); process.exit(hata ? 1 : 0);
