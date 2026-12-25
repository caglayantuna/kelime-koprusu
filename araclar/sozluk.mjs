// Ek kelime sözlüğü. İki küme üretir:
//   yalin: sözlük maddesi sayılan kelimeler (süreden 10 sn düşer)
//   cekimli: yalın kelimelerin çekim eki almış hâlleri (kabul edilir, süreyi değiştirmez)
import { readFileSync } from 'node:fs';
import { execFile } from 'node:child_process';
const KOK = new URL('..', import.meta.url);
const oku = f => readFileSync(new URL(f, KOK), 'utf8').split(/\s+/).filter(Boolean);

const UNLU = /[aeıioöuü]/, sesli = c => UNLU.test(c), sonUnlu = w => w.match(/[aeıioöuü](?=[^aeıioöuü]*$)/)?.[0];
// Ek şablonları: A = a/e, I = ı/i/u/ü, D = d/t, C = c/ç
let ters = 0; // >0 iken bu uzunluğa kadarki kök ince ek alır (saat -> saati)
const INCE = { a: 'e', ı: 'i', o: 'ö', u: 'ü' };
function ekle(w, ek) {
  const kok = w.length <= ters; let ilk = true;
  for (const c of ek) {
    let u = sonUnlu(w); if (!u) return '';
    if (kok && ilk) u = INCE[u] || u;
    if (c === 'A' || c === 'I') ilk = false;
    w += c === 'A' ? ('aıou'.includes(u) ? 'a' : 'e')
      : c === 'I' ? ('aı'.includes(u) ? 'ı' : 'ei'.includes(u) ? 'i' : 'ou'.includes(u) ? 'u' : 'ü')
      : c === 'D' ? (/[çfhkpsşt]$/.test(w) ? 't' : 'd') : c === 'C' ? (/[çfhkpsşt]$/.test(w) ? 'ç' : 'c') : c;
  }
  return w;
}
const ZEM = new Map(readFileSync(new URL('araclar/zemberek.txt', KOK), 'utf8').split('\n').filter(x => x && x[0] !== '#').map(x => { const [w, a = ''] = x.split('/'); return [w, a]; }));
const DUSEN = new Set('ağız alın akıl akis boyun burun beyin göğüs karın oğul omuz şehir nehir isim resim fikir izin vakit sabır keyif nakit ömür zihin zehir cisim metin asır kısım emir şekil seyir devir nesil hüküm gönül kayıp kahır haciz akit cebir ilim fetih kabir nabız ufuk satıh hısım hasım'.split(' '));
const CIFT = new Set('senet'.split(' ')); // iki yazılışı da yaşayanlar
const YUMUSAMAZ = new Set('hukuk sepet millet devlet'.split(' '));
function govdeler(w) { // ünlüyle başlayan ek öncesi gövde
  const a = ZEM.get(w);
  if (a !== undefined && !a.includes('D')) { // sözlükte işaretliyse kural kesindir
    const hece = w.replace(/[^aeıioöuü]/g, '').length, son = w.at(-1);
    if (a.includes('C')) { const s2 = a.includes('Y') ? { t: 'd', p: 'b' }[son] || son : son; return [w.slice(0, -1) + s2 + s2, w]; } // reddi / seti
    const y = { p: 'b', ç: 'c', t: 'd', k: /nk$/.test(w) ? 'g' : 'ğ' }[son];
    if (CIFT.has(w)) return [w, w.slice(0, -1) + y];
    return [y && !a.includes('N') && (a.includes('Y') || hece > 1 && son !== 't') ? w.slice(0, -1) + y : w];
  }
  if (a?.includes('D')) DUSEN.add(w);
  if (DUSEN.has(w)) { const i = w.length - 2; let g = w.slice(0, i) + w[i + 1]; return [g.replace(/p$/, 'b').replace(/t$/, 'd'), g, ...(w === 'katil' || w === 'metin' ? [w] : [])]; }
  const r = [], son = w.at(-1), hece = w.replace(/[^aeıioöuü]/g, '').length, y = { p: 'b', ç: 'c', t: 'd', k: /nk$/.test(w) ? 'g' : 'ğ' }[son];
  if (y && !YUMUSAMAZ.has(w) && (hece > 1 || 'cep dip kap kalp renk denk harç sac taç uç borç genç yurt kurt dört kanat ahenk'.split(' ').includes(w))) r.push(w.slice(0, -1) + y);
  if (!r.length || son === 't') r.push(w);
  return r;
}
function isimCekim(w) {
  const out = new Set();
  const durum = (g, tur) => { // tur: 'uclu' = 3. kişi iyeliği sonrası n kaynaştırması
    const s = sesli(g.at(-1));
    for (const e of tur === 'uclu' ? ['nI', 'nA', 'nDA', 'nDAn', 'nIn'] : s ? ['yI', 'yA', 'DA', 'DAn', 'nIn', 'ylA'] : ['I', 'A', 'DA', 'DAn', 'In', 'lA']) out.add(ekle(g, e));
  };
  const iyelik = g => { const s = sesli(g.at(-1));
    for (const e of s ? ['m', 'n', 'mIz', 'nIz'] : ['Im', 'In', 'ImIz', 'InIz']) { const x = ekle(g, e); out.add(x); durum(x); }
    const u = ekle(g, s ? 'sI' : 'I'); out.add(u); durum(u, 'uclu'); };
  if (sesli(w.at(-1))) { durum(w); iyelik(w); } else {
    for (const e of ['DA', 'DAn', 'lA']) out.add(ekle(w, e));
    for (const g of govdeler(w)) { for (const e of ['I', 'A', 'In']) out.add(ekle(g, e)); iyelik(g); }
  }
  const c = ekle(w, 'lAr'); out.add(c); durum(c); iyelik(c);
  return out;
}
const GENIS_I = new Set('al bil bul dur gel gör kal ol öl san var ver vur'.split(' '));
function fiilCekim(m) {
  const v = m.slice(0, -3), out = new Set(), s = sesli(v.at(-1)), hece = v.replace(/[^aeıioöuü]/g, '').length;
  const y = /^(git|et|tat|güt|affet|seyret)$/.test(v) ? v.slice(0, -1) + 'd' : v; // ünlü öncesi
  const kisi = g => ['', 'm', 'n', 'k', 'lAr', 'nIz'].forEach(e => out.add(ekle(g, e)));
  out.add(v);
  kisi(ekle(v, 'DI')); kisi(ekle(v, 'sA')); kisi(ekle(v, 'mAdI'));
  const genis = s ? v + 'r' : ekle(y, (ZEM.get(m)?.includes('A') || hece === 1 && !GENIS_I.has(v)) && !ZEM.get(m)?.includes('I') ? 'Ar' : 'Ir');
  for (const g of [genis, ekle(v, 'mIş')]) for (const e of ['', 'Im', 'Iz', 'lAr', 'sA', 'DI', 'sIn', 'ken']) out.add(ekle(g, e));
  for (const e of ['mAz', 'mA', 'mAyA', 'mAsI', 'mAk', 'mAdAn', 'sIn', 'mAlI', 'mAmAk']) out.add(ekle(v, e));
  for (const e of s ? ['yAn', 'yIp', 'yIncA', 'yIş', 'yIcI', 'yAlIm', 'yAcAk', 'yIn'] : ['An', 'Ip', 'IncA', 'Iş', 'IcI', 'AlIm', 'AcAk', 'In', 'ArAk']) out.add(ekle(y, e));
  const d = s ? v.slice(0, -1) : y; for (const e of ['', 'Um', 'Uz']) if (sonUnlu(d)) out.add(ekle(d, 'Iyor') + e.toLowerCase());
  return out;
}

/** Listeyi yazım denetiminden geçirir; 8 süreçte paralel çalışır, sırayı korur. */
export async function denetle(ikili, liste) {
  const P = 8, boy = Math.ceil(liste.length / P);
  const parca = await Promise.all(Array.from({ length: P }, (_, i) => new Promise((tamam, hata) => {
    const c = execFile(ikili, { maxBuffer: 1e9 }, (e, out) => e ? hata(e) : tamam(out));
    c.stdin.end(liste.slice(i * boy, (i + 1) * boy).join('\n') + '\n');
  })));
  return parca.join('').split('\n').filter(Boolean);
}

/** diziSeti: bütün tahtalarda izlenebilen diziler. Yalnızca bunlar denetlenir, böylece üretim saniyeler sürer. */
export async function sozlukKur(ikili, diziSeti) {
  // Kaba sözlerle başlayanlar elenir; aynı harflerle başlayan masum kelimeler kalır
  const yasakli = new RegExp('^(?!götür|sıçra|sıçan|boks|sikke|siklon|sikle|memel|pişt)(' + oku('araclar/yasakli.txt').join('|') + ')');
  const uygun = w => w.length >= 4 && w.length <= 8 && diziSeti.has(w) && !yasakli.test(w);
  const mastar = w => /m[ae]k$/.test(w) && w.length > 4;
  const zFiil = [...ZEM.keys()].filter(w => mastar(w) && !['ekmek', 'yemek', 'çakmak', 'kaymak', 'parmak', 'ırmak', 'damak', 'yamak', 'emek', 'kıymak'].includes(w));
  const fiiller = [...new Set([...oku('araclar/fiiller.txt'), ...oku('araclar/ek-fiiller.txt'), ...zFiil])], fiil = new Set(fiiller);
  const kendi = [...oku('araclar/kelimeler.txt'), ...oku('araclar/ek-kelimeler.txt')];
  const isimler = [...new Set([...kendi, ...ZEM.keys()])].filter(w => !fiil.has(w) || kendi.includes(w));
  const turemis = [...kendi.filter(w => !fiil.has(w)).flatMap(w => ['lI', 'lIk', 'sIz', 'CI'].map(e => ekle(w, e))), ...fiiller.map(w => w.slice(0, -1))].filter(uygun);
  const yalin = new Set([...isimler, ...fiiller, ...await denetle(ikili, turemis)].filter(uygun));
  const c = new Set(), koy = l => { for (const x of l) if (uygun(x) && !yalin.has(x)) c.add(x); };
  for (const w of isimler) { ters = ZEM.get(w)?.includes('T') ? w.length + 1 : 0; koy(isimCekim(w)); }
  ters = 0;
  for (const w of fiiller) koy(fiilCekim(w));
  return { yalin, cekimli: new Set(await denetle(ikili, [...c])) };
}

const buyuk = w => w.toLocaleUpperCase('tr'), kucuk = w => w.toLocaleLowerCase('tr');
/** Tahtanın köprülerinden geçen 4–8 harfli bütün dizileri verir. */
export function diziler(harf, yollar) {
  const ko = harf.map(() => new Set()), out = new Set();
  for (const y of yollar) for (let k = 1; k < y.length; k++) { ko[y[k]].add(y[k - 1]); ko[y[k - 1]].add(y[k]); }
  const gez = (i, m, w) => { w += harf[i]; if (w.length >= 4) out.add(w); if (w.length < 8) for (const j of ko[i]) if (!(m >> j & 1)) gez(j, m | 1 << j, w); };
  for (let i = 0; i < harf.length; i++) gez(i, 1 << i, '');
  return out;
}
const coz = ([h, y]) => [[...kucuk(h)], y.split(' ').map(p => [...p].map(c => parseInt(c, 36)))];
export function tumDiziler(tahtalar) { const s = new Set(); for (const t of tahtalar) for (const w of diziler(...coz(t))) s.add(w); return s; }
/** [harfler, yollar] -> [harfler, yollar, yalın ekler, çekimli ekler] */
export function ekleriYaz([h, y], { yalin, cekimli }) {
  const [harf, yollar] = coz([h, y]);
  const z = new Set(yollar.map(p => p.map(i => harf[i]).join(''))), d = [...diziler(harf, yollar)].filter(w => !z.has(w));
  return [h, y, d.filter(w => yalin.has(w)).map(buyuk).join(' '), d.filter(w => cekimli.has(w)).map(buyuk).join(' ')];
}
export const dosyaMetni = (seviye, veri) => `// [harfler, gerekli yollar (36 tabanında hücreler), ek kelimeler, çekimli hâller]\n(window.BULMACALAR ??= {}).${seviye}=[\n` + veri.map(v => JSON.stringify(v)).join(',\n') + '\n];\n';
export function veriOku(seviye) { const w = {}; new Function('window', readFileSync(new URL(`veri/${seviye}.js`, KOK), 'utf8'))(w); return w.BULMACALAR[seviye]; }
