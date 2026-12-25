// Ek kelime sözlüğü. İki küme üretir:
//   yalin: sözlük maddesi sayılan kelimeler (süreden 10 sn düşer)
//   cekimli: yalın kelimelerin çekim eki almış hâlleri (kabul edilir, süreyi değiştirmez)
import { readFileSync } from 'node:fs';
import { execFile } from 'node:child_process';
const KOK = new URL('..', import.meta.url);
const oku = f => readFileSync(new URL(f, KOK), 'utf8').split(/\s+/).filter(Boolean);

const UNLU = /[aeıioöuü]/, sesli = c => UNLU.test(c), sonUnlu = w => w.match(/[aeıioöuü](?=[^aeıioöuü]*$)/)?.[0];
// Ek şablonları: A = a/e, I = ı/i/u/ü, D = d/t, C = c/ç
function ekle(w, ek) {
  for (const c of ek) {
    const u = sonUnlu(w); if (!u) return '';
    w += c === 'A' ? ('aıou'.includes(u) ? 'a' : 'e')
      : c === 'I' ? ('aı'.includes(u) ? 'ı' : 'ei'.includes(u) ? 'i' : 'ou'.includes(u) ? 'u' : 'ü')
      : c === 'D' ? (/[çfhkpsşt]$/.test(w) ? 't' : 'd') : c === 'C' ? (/[çfhkpsşt]$/.test(w) ? 'ç' : 'c') : c;
  }
  return w;
}
const DUSEN = new Set('ağız alın akıl akis boyun burun beyin göğüs karın oğul omuz şehir nehir isim resim fikir izin vakit sabır keyif nakit ömür zihin zehir cisim metin asır kısım emir şekil seyir devir nesil hüküm gönül kayıp kahır haciz akit cebir ilim fetih kabir nabız ufuk satıh hısım hasım'.split(' '));
const YUMUSAMAZ = new Set('hukuk sepet millet devlet'.split(' '));
function govdeler(w) { // ünlüyle başlayan ek öncesi gövde
  if (DUSEN.has(w)) { const i = w.length - 2; let g = w.slice(0, i) + w[i + 1]; return [g.replace(/p$/, 'b').replace(/t$/, 'd'), g]; }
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
  const genis = s ? v + 'r' : ekle(y, hece === 1 && !GENIS_I.has(v) ? 'Ar' : 'Ir');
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

export async function sozlukKur(ikili) {
  const yasakli = new RegExp('^(' + oku('araclar/yasakli.txt').join('|') + ')');
  const uygun = w => w.length >= 4 && w.length <= 8 && !yasakli.test(w);
  const fiiller = [...new Set([...oku('araclar/fiiller.txt'), ...oku('araclar/ek-fiiller.txt')])], fiil = new Set(fiiller);
  const isimler = [...new Set([...oku('araclar/kelimeler.txt'), ...oku('araclar/ek-kelimeler.txt')])].filter(w => !fiil.has(w));
  const turemis = [...isimler.flatMap(w => ['lI', 'lIk', 'sIz', 'CI'].map(e => ekle(w, e))), ...fiiller.map(w => w.slice(0, -1))].filter(uygun);
  const yalin = new Set([...isimler, ...fiiller, ...await denetle(ikili, turemis)].filter(uygun));
  const c = new Set(); for (const w of isimler) for (const x of isimCekim(w)) c.add(x); for (const w of fiiller) for (const x of fiilCekim(w)) c.add(x);
  const cekimli = new Set(await denetle(ikili, [...c].filter(w => uygun(w) && !yalin.has(w))));
  return { yalin, cekimli };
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
/** [harfler, yollar] -> [harfler, yollar, yalın ekler, çekimli ekler] */
export function ekleriYaz([h, y], { yalin, cekimli }) {
  const harf = [...kucuk(h)], yollar = y.split(' ').map(p => [...p].map(c => parseInt(c, 36)));
  const z = new Set(yollar.map(p => p.map(i => harf[i]).join(''))), d = [...diziler(harf, yollar)].filter(w => !z.has(w));
  return [h, y, d.filter(w => yalin.has(w)).map(buyuk).join(' '), d.filter(w => cekimli.has(w)).map(buyuk).join(' ')];
}
export const dosyaMetni = (seviye, veri) => `// [harfler, gerekli yollar (36 tabanında hücreler), ek kelimeler, çekimli hâller]\n(window.BULMACALAR ??= {}).${seviye}=[\n` + veri.map(v => JSON.stringify(v)).join(',\n') + '\n];\n';
export function veriOku(seviye) { const w = {}; new Function('window', readFileSync(new URL(`veri/${seviye}.js`, KOK), 'utf8'))(w); return w.BULMACALAR[seviye]; }
