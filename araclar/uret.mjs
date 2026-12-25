// Bulmaca üretici.  Kullanım: node araclar/uret.mjs <kolay|orta|zor> <adet> <denetle-ikilisi>
// Çıktı: veri/<seviye>.js
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';

const KOK = new URL('..', import.meta.url);
const SEVIYELER = {
  //      kenar, tohum, tavlama adımı, seçim denemesi, en az kelimeyle kur, köprü sınırı, kelime sayısı, en az uzun kelime, en çok fiil
  kolay: { N: 3, tohum: 31000000, T: 900, dene: 200, kur: 4, kopru: 13, az: 5, cok: 7, uzun: 1, fiil: 1, uzunluk: 6 },
  orta: { N: 4, tohum: 20261225, T: 2500, dene: 400, kur: 7, kopru: 24, az: 9, cok: 13, uzun: 4, fiil: 3, uzunluk: 8 },
  zor: { N: 5, tohum: 52000000, T: 1000, dene: 120, kur: 8, kopru: 40, az: 15, cok: 22, uzun: 8, fiil: 5, uzunluk: 8, isci: 8 },
};
const [, , SEVIYE, ADET_, DENETLE] = process.argv;
const A = SEVIYELER[SEVIYE], ADET = +ADET_;
if (!A || !ADET || !DENETLE) { console.error('Kullanım: node araclar/uret.mjs <kolay|orta|zor> <adet> <denetle>'); process.exit(1); }
const N = A.N, HUCRE = N * N, DOLU = 2 ** HUCRE - 1;

// Tekrarlanabilir rastgelelik
const ISCI = A.isci || 4; // ayrı tohumlarla paralel üretim; sonuç her makinede aynıdır
let s = A.tohum + (isMainThread ? 0 : workerData.no * 7919);
const rnd = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const ri = n => Math.floor(rnd() * n);

const oku = f => readFileSync(new URL(f, KOK), 'utf8').split(/\s+/).filter(w => w.length >= 4 && w.length <= A.uzunluk);
const fiil = new Set(oku('araclar/fiiller.txt'));
const kelimeler = [...new Set([...oku('araclar/kelimeler.txt'), ...fiil])];
const kullanim = new Map(kelimeler.map(w => [w, 0]));

const KOMSU = Array.from({ length: HUCRE }, (_, i) => {
  const r = [], y = i / N | 0, x = i % N;
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
    const Y = y + dy, X = x + dx;
    if ((dy || dx) && Y >= 0 && Y < N && X >= 0 && X < N) r.push(Y * N + X);
  }
  return r;
});

const agac = {};
for (const w of kelimeler) { let d = agac; for (const c of w) d = d[c] ??= {}; d.$ = w; }

function bul(harf, komsu) { // Map kelime -> yollar
  const out = new Map(), yol = [];
  const gez = (i, d, maske) => {
    const n = d[harf[i]]; if (!n) return;
    yol.push(i);
    if (n.$) { const p = out.get(n.$); p ? p.push([...yol]) : out.set(n.$, [[...yol]]); }
    for (const j of komsu[i]) if (!(maske >> j & 1)) gez(j, n, maske | 1 << j);
    yol.pop();
  };
  for (let i = 0; i < HUCRE; i++) gez(i, agac, 1 << i);
  return out;
}
const kenarlar = y => y.slice(1).map((b, k) => Math.min(y[k], b) * 32 + Math.max(y[k], b));
const komsuYap = ks => { const a = Array.from({ length: HUCRE }, () => []); for (const k of ks) { a[k >> 5].push(k & 31); a[k & 31].push(k >> 5); } return a; };

const havuz = kelimeler.join('');
const agirlik = w => (fiil.has(w) ? 0.4 : 1) * (0.6 + 0.2 * (w.length - 3)) / (1 + kullanim.get(w));
const puan = h => { let t = 0; for (const w of bul(h, KOMSU).keys()) t += agirlik(w); return t; };

function tavla() {
  let h = Array.from({ length: HUCRE }, () => havuz[ri(havuz.length)]), p = puan(h);
  const T = A.T;
  for (let t = 0; t < T; t++) {
    const g = [...h];
    if (rnd() < 0.7) g[ri(HUCRE)] = havuz[ri(havuz.length)];
    else { const a = ri(HUCRE), b = ri(HUCRE); [g[a], g[b]] = [g[b], g[a]]; }
    const q = puan(g);
    if (q >= p || rnd() < Math.exp((q - p) / (0.9 * (1 - t / T) + 0.02))) { h = g; p = q; }
  }
  return h;
}

function sec(h) { // Tüm hücreleri kapsayan seyrek köprü kümesi seç
  const tum = [...bul(h, KOMSU)];
  let iyi = null;
  for (let dene = 0; dene < A.dene; dene++) {
    const sira = tum.map(([w, y]) => [w, y[ri(y.length)], rnd() * agirlik(w)]).sort((a, b) => b[2] - a[2]);
    const ks = new Set(); let kap = 0, n = 0;
    for (const [, y] of sira) {
      const m = y.reduce((a, i) => a | 1 << i, 0);
      if (n >= A.kur && (kap | m) === kap) continue;
      kenarlar(y).forEach(k => ks.add(k)); kap |= m; n++;
      if (kap === DOLU && n >= A.kur) break;
    }
    if (kap !== DOLU || ks.size > A.kopru) continue;
    const son = bul(h, komsuYap(ks));
    if (son.size < A.az || son.size > A.cok) continue;
    const ws = [...son.keys()];
    if (ws.filter(w => fiil.has(w)).length > A.fiil) continue;
    const uzun = ws.filter(w => w.length >= 5).length;
    if (uzun < A.uzun) continue;
    // birbirinin içinde geçen kelimeleri ve tekrarları azalt
    const ic = ws.filter(a => ws.some(b => a !== b && b.includes(a))).length;
    const q = Math.min(uzun, A.uzun * 2) * 0.6 - ic * 0.9 - ks.size * 0.15 - ws.reduce((t, w) => t + kullanim.get(w), 0) * 0.35;
    if (!iyi || q > iyi.q) iyi = { q, h, ks, son };
  }
  return iyi;
}

function uret(adet) {
  const tahtalar = [], gorulen = new Set();
  while (tahtalar.length < adet) {
    const b = sec(tavla());
    if (!b) continue;
    const imza = [...b.son.keys()].sort().join();
    const yollar = [...b.son.values()].map(y => y[0]);
    // Aynı kelime iki yoldan çıkabildiği için seçilen yolların bütün harfleri kapsadığını doğrula
    if (gorulen.has(imza) || new Set(yollar.flat()).size !== HUCRE) continue;
    gorulen.add(imza);
    for (const w of b.son.keys()) kullanim.set(w, kullanim.get(w) + 1);
    tahtalar.push({ h: b.h, yollar });
  }
  return tahtalar;
}
if (!isMainThread) { parentPort.postMessage(uret(workerData.adet)); parentPort.on('message', () => {}); await new Promise(() => {}); } // ana iş parçacığı sonlandırır
const tahtalar = (await Promise.all(Array.from({ length: ISCI }, (_, no) => new Promise((tamam, hata) => {
  const adet = Math.floor((ADET + no) / ISCI);
  const isci = new Worker(new URL(import.meta.url), { argv: process.argv.slice(2), workerData: { no, adet } });
  isci.on('message', t => { tamam(t); isci.terminate(); }).on('error', hata);
})))).flat();
for (const { h, yollar } of tahtalar) for (const y of yollar) { const w = y.map(i => h[i]).join(''); kullanim.set(w, kullanim.get(w) + 1); }

// Ek kelimeler: seyrek kelime listesi + düzenli türetmeler (-ma, -lı, -lık, -sız, -cı)
const yasakli = new RegExp('^(' + readFileSync(new URL('araclar/yasakli.txt', KOK), 'utf8').trim().split(/\s+/).join('|') + ')');
const seyrek = oku('araclar/ek-kelimeler.txt');
const isim = [...kelimeler, ...seyrek].filter(w => !fiil.has(w));
const turet = w => {
  if (fiil.has(w)) return [w.slice(0, -1)];
  const u = w.match(/[aeıioöuü](?=[^aeıioöuü]*$)/)?.[0];
  if (!u) return [];
  const v = 'aı'.includes(u) ? 'ı' : 'ei'.includes(u) ? 'i' : 'ou'.includes(u) ? 'u' : 'ü';
  return ['l' + v, 'l' + v + 'k', 's' + v + 'z', (/[çfhkpsşt]$/.test(w) ? 'ç' : 'c') + v].map(e => w + e);
};
const turemis = [...new Set([...kelimeler, ...isim].flatMap(turet))].filter(w => w.length <= 8);
const denetli = execFileSync(DENETLE, { input: turemis.join('\n') + '\n', maxBuffer: 1e9 }).toString().split('\n').filter(Boolean);
const gecerli = new Set([...seyrek, ...denetli].filter(w => w.length >= 4 && !yasakli.test(w)));

const adaylar = tahtalar.map(({ h, yollar }) => {
  const a = new Set(), ko = komsuYap(new Set(yollar.flatMap(kenarlar)));
  const gez = (i, m, w) => { w += h[i]; if (gecerli.has(w)) a.add(w); if (w.length < 8) for (const j of ko[i]) if (!(m >> j & 1)) gez(j, m | 1 << j, w); };
  for (let i = 0; i < HUCRE; i++) gez(i, 1 << i, '');
  return a;
});

const buyuk = w => w.toLocaleUpperCase('tr');
const veri = tahtalar.map(({ h, yollar }, i) => {
  const z = new Set(yollar.map(y => y.map(k => h[k]).join('')));
  return [buyuk(h.join('')), yollar.map(y => y.map(k => k.toString(36)).join('')).join(' '), [...adaylar[i]].filter(w => !z.has(w)).map(buyuk).join(' ')];
});
writeFileSync(new URL(`veri/${SEVIYE}.js`, KOK), `// araclar/uret.mjs ile üretildi: [harfler, gerekli yollar (36 tabanında hücreler), ek kelimeler]\n(window.BULMACALAR ??= {}).${SEVIYE}=[\n` + veri.map(v => JSON.stringify(v)).join(',\n') + '\n];\n');
const ort = f => (veri.reduce((t, v) => t + f(v), 0) / veri.length).toFixed(1);
console.error(SEVIYE, 'gerekli', ort(v => v[1].split(' ').length), 'ek', ort(v => v[2] ? v[2].split(' ').length : 0), 'kullanılan kelime', [...kullanim.values()].filter(Boolean).length, 'en çok', [...kullanim].sort((a, b) => b[1] - a[1]).slice(0, 12).join(' '));
