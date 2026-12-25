'use strict';
(() => {
const $ = id => document.getElementById(id);
const SVG = (ad, oz) => { const e = document.createElementNS('http://www.w3.org/2000/svg', ad); for (const k in oz) e.setAttribute(k, oz[k]); return e; };
const SEVIYE = { kolay: { ad: 'Kolay', N: 3 }, orta: { ad: 'Orta', N: 4 }, zor: { ad: 'Zor', N: 5 } };
const SITE = 'https://caglayantuna.github.io/kelime-koprusu/';
const IPUCU = 3, EK_SURE = 10, GUN_MS = 864e5;
const BASLANGIC = Date.UTC(2026, 11, 1); // 1 numaralı tahtanın günü

/* ---------- Saklama ---------- */
const sakla = {
  oku(k, v) { try { return JSON.parse(localStorage.getItem('kk:' + k)) ?? v; } catch { return v; } },
  yaz(k, v) { try { localStorage.setItem('kk:' + k, JSON.stringify(v)); } catch { /* özel pencere */ } },
};
const ayar = { sure: true, tema: '', seviye: 'orta', ...sakla.oku('ayar', {}) };
if (!SEVIYE[ayar.seviye]) ayar.seviye = 'orta';
// Orta düzeyin anahtarı ilk sürümle aynı kalır ki eski ilerleme kaybolmasın
const anahtar = (sv, n) => (sv === 'orta' ? '' : sv + '-') + 't' + n;
const kayit = (sv, n) => sakla.oku(anahtar(sv, n), {});

/* ---------- Tarih ve tahta ---------- */
const bugunNo = () => { const d = new Date(); return Math.max(1, Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - BASLANGIC) / GUN_MS) + 1); };
const tarih = (no, bicim) => new Intl.DateTimeFormat('tr-TR', { timeZone: 'UTC', ...bicim }).format(BASLANGIC + (no - 1) * GUN_MS);
const kenar = (a, b) => a < b ? a + '-' + b : b + '-' + a;
const sureYaz = s => String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
const DUZ = { 'İ': 'I', 'Ş': 'S', 'Ç': 'C', 'Ğ': 'G', 'Ü': 'U', 'Ö': 'O', 'Â': 'A', 'Î': 'I', 'Û': 'U' };
const duz = w => [...w].map(c => DUZ[c] || c).join('');

let sv, N, no, harf, gerekli, ekler, cekimli, durum, aktifKenar, aktifHucre;
let secim = [], surukle = false, dokunma = false, yazilan = '', donus = 0, mesajZaman;
let hucreEl = [], kenarEl = new Map();

function yukle(seviye, n) {
  sv = seviye; no = n; N = SEVIYE[sv].N;
  if (ayar.seviye !== sv) { ayar.seviye = sv; sakla.yaz('ayar', ayar); }
  const liste = BULMACALAR[sv], [h, yollar, ek, cekim] = liste[(n - 1) % liste.length];
  document.querySelectorAll('#seviye button').forEach(b => b.setAttribute('aria-pressed', b.dataset.seviye === sv));
  $('tahta').setAttribute('viewBox', `0 0 ${100 * N} ${100 * N}`);
  $('tahta').dataset.seviye = sv;
  harf = [...h];
  gerekli = yollar.split(' ').map(y => { const yol = [...y].map(c => parseInt(c, 36)); return { yol, kelime: yol.map(i => harf[i]).join('') }; })
    .sort((a, b) => a.kelime.length - b.kelime.length || a.kelime.localeCompare(b.kelime, 'tr'));
  ekler = new Set(ek ? ek.split(' ') : []);
  cekimli = new Set(cekim ? cekim.split(' ') : []);
  durum = { bulunan: [], ek: [], sure: 0, ipucu: 0, acik: 0, hedef: null, bitti: false, pes: false, ...kayit(sv, n) };
  donus = 0;
  $('gun').textContent = tarih(n, { day: 'numeric', month: 'long', weekday: 'long' });
  temizle();
  tahtaKur();
  ciz();
}
const kaydet = () => sakla.yaz(anahtar(sv, no), durum);
const kalanlar = () => gerekli.filter(g => !durum.bulunan.includes(g.kelime));

/* ---------- Çizim ---------- */
const konum = i => { let x = i % N, y = Math.floor(i / N); for (let k = 0; k < donus % 4; k++) [x, y] = [N - 1 - y, x]; return [50 + 100 * x, 50 + 100 * y]; };

function tahtaKur() {
  const t = $('tahta'); t.replaceChildren();
  kenarEl = new Map();
  for (const { yol } of gerekli) for (let k = 1; k < yol.length; k++) {
    const id = kenar(yol[k - 1], yol[k]);
    if (!kenarEl.has(id)) { const l = SVG('line', { class: 'kopru' }); kenarEl.set(id, l); t.append(l); }
  }
  hucreEl = harf.map(c => { const g = SVG('g', { class: 'hucre' }), y = SVG('text', {}); y.textContent = c; g.append(SVG('circle', { r: 39 }), y); t.append(g); return g; });
  yerlestir();
}
function yerlestir() {
  hucreEl.forEach((g, i) => { const [x, y] = konum(i); g.style.transform = `translate(${x}px,${y}px)`; });
  for (const [id, l] of kenarEl) { const [a, b] = id.split('-').map(Number), [x1, y1] = konum(a), [x2, y2] = konum(b); for (const [k, v] of Object.entries({ x1, y1, x2, y2 })) l.setAttribute(k, v); }
}
function ciz() {
  const kalan = kalanlar();
  aktifKenar = new Set(); aktifHucre = new Set();
  for (const { yol } of kalan) yol.forEach((i, k) => { aktifHucre.add(i); if (k) aktifKenar.add(kenar(yol[k - 1], i)); });
  const hedef = kalan.find(g => g.kelime === durum.hedef);
  const isaretli = new Set(hedef ? hedef.yol.slice(0, durum.acik) : []);
  hucreEl.forEach((g, i) => { g.classList.toggle('gitti', !aktifHucre.has(i)); g.classList.toggle('ipucu', isaretli.has(i)); });
  for (const [id, l] of kenarEl) l.classList.toggle('gitti', !aktifKenar.has(id));

  $('ipucuSayi').textContent = IPUCU - durum.ipucu;
  $('ipucu').disabled = durum.bitti || durum.ipucu >= IPUCU;
  $('cevir').disabled = $('menuPes').disabled = durum.bitti;
  $('tahta').toggleAttribute('hidden', durum.bitti);
  $('sonuc').hidden = !durum.bitti;
  if (durum.bitti) sonucCiz();
  kelimeCiz(kalan);
  sureCiz();
  secimCiz();
}
function kelimeCiz(kalan) {
  const kutu = $('kelimeler'); kutu.replaceChildren();
  const liste = (baslik, ogeler, sinif) => {
    if (!ogeler.length) return;
    const h = document.createElement('h2'), u = document.createElement('ul');
    h.textContent = baslik; if (sinif) u.className = sinif;
    for (const [yazi, s, etiket] of ogeler) { const li = document.createElement('li'); li.textContent = yazi; if (s) li.className = s; if (etiket) li.setAttribute('aria-label', etiket); u.append(li); }
    kutu.append(h, u);
  };
  liste('Kelimeler', gerekli.map(g => !kalan.includes(g) ? [g.kelime] : durum.bitti ? [g.kelime, 'acilan'] : sv === 'kolay' ? [g.kelime[0] + '•'.repeat(g.kelime.length - 1), 'kalan', `${g.kelime[0]} ile başlayan ${g.kelime.length} harfli kelime`]
    : ['•'.repeat(g.kelime.length), 'kalan', g.kelime.length + ' harfli kelime']));
  liste('Ek kelimeler', durum.ek.map(w => [w]), 'ekler');
}
const sureCiz = () => { $('sure').textContent = sureYaz(durum.sure); $('sure').hidden = !ayar.sure; };
function secimCiz() {
  const s = new Set(secim), k = new Set(secim.slice(1).map((b, i) => kenar(secim[i], b)));
  hucreEl.forEach((g, i) => g.classList.toggle('secili', s.has(i)));
  for (const [id, l] of kenarEl) l.classList.toggle('secili', k.has(id));
  if (secim.length) { clearTimeout(mesajZaman); $('durum').className = 'secim'; $('durum').textContent = secim.map(i => harf[i]).join(''); }
  else if (!mesajZaman) varsayilanDurum();
}
function varsayilanDurum() {
  $('durum').className = '';
  $('durum').textContent = durum.bitti ? '' : kalanlar().length + ' kelime kaldı';
}
function mesaj(m, sinif = '') {
  clearTimeout(mesajZaman);
  $('durum').className = sinif; $('durum').textContent = m;
  mesajZaman = setTimeout(() => { mesajZaman = null; if (!secim.length) varsayilanDurum(); }, 1600);
}
function sonucCiz() {
  $('sonucBaslik').textContent = durum.pes ? 'Yarın yeni bir tahta var' : 'Tahta tamamlandı!';
  $('sonucSayilar').replaceChildren(...[['Süre', sureYaz(durum.sure)], ['Kelime', durum.bulunan.length + '/' + gerekli.length], ['Ek', durum.ek.length], ['İpucu', durum.ipucu]].map(([a, b]) => {
    const d = document.createElement('div'), t = document.createElement('dt'), v = document.createElement('dd'); t.textContent = a; v.textContent = b; d.append(t, v); return d;
  }));
  const sira = Object.keys(SEVIYE), i = sira.indexOf(sv);
  const siradaki = [...sira.slice(i + 1), ...sira.slice(0, i)].find(x => !kayit(x, no).bitti);
  $('siradaki').hidden = !siradaki;
  if (siradaki) { $('siradaki').textContent = SEVIYE[siradaki].ad + ' tahtayı oyna'; $('siradaki').onclick = () => git(siradaki, no); }
}

/* ---------- Oyun ---------- */
function temizle() { secim = []; surukle = dokunma = false; yazilan = ''; clearTimeout(mesajZaman); mesajZaman = null; }
function gonder() {
  const w = secim.map(i => harf[i]).join('');
  temizle();
  if (w.length < 2) return secimCiz();
  let red = '';
  if (w.length < 4) red = 'En az 4 harf';
  else if (durum.bulunan.includes(w) || durum.ek.includes(w)) red = w + ' zaten bulundu';
  else if (gerekli.some(g => g.kelime === w)) {
    durum.bulunan.push(w);
    if (durum.hedef === w) { durum.hedef = null; durum.acik = 0; }
    if (!kalanlar().length) { durum.bitti = true; durum.gun = bugunNo(); }
    mesaj(w);
  } else if (ekler.has(w)) {
    durum.ek.push(w); durum.sure = Math.max(0, durum.sure - EK_SURE);
    mesaj(`${w}: ek kelime, −${EK_SURE} sn`, 'ek');
  } else if (cekimli.has(w)) { // çekim eki almış kelime: kabul edilir ama süreyi değiştirmez
    durum.ek.push(w); mesaj(`${w}: ek kelime`, 'ek');
  } else red = w + ' listede yok';
  if (red) { mesaj(red); salla(); } else kaydet();
  ciz();
}
function salla() { const t = $('tahta'); t.classList.remove('salla'); void t.getBoundingClientRect(); t.classList.add('salla'); }

function ekle(i) { // seçime hücre eklemeyi dene
  if (!aktifHucre.has(i)) return false;
  const son = secim.at(-1);
  if (son === undefined) { secim.push(i); return true; }
  if (i === secim.at(-2)) { secim.pop(); return true; }
  if (secim.includes(i) || !aktifKenar.has(kenar(son, i))) return false;
  secim.push(i); return true;
}
function hucreBul(e, r) {
  const k = $('tahta').getBoundingClientRect(), x = (e.clientX - k.left) / k.width * 100 * N, y = (e.clientY - k.top) / k.height * 100 * N;
  for (let i = 0; i < N * N; i++) { const [a, b] = konum(i); if (aktifHucre.has(i) && Math.hypot(a - x, b - y) < r) return i; }
  return -1;
}
let onceki = null, hareket = false;
$('tahta').addEventListener('pointerdown', e => {
  if (durum.bitti || e.button) return;
  e.preventDefault();
  try { $('tahta').setPointerCapture(e.pointerId); } catch { /* sentetik olay */ }
  if (yazilan) temizle();
  const i = hucreBul(e, 46);
  if (i < 0) { temizle(); return secimCiz(); }
  hareket = false; onceki = e;
  if (dokunma && i === secim.at(-1) && secim.length > 1) return gonder();
  if (!(dokunma && ekle(i))) { temizle(); ekle(i); }
  surukle = true; secimCiz();
});
$('tahta').addEventListener('pointermove', e => {
  if (!surukle) return;
  // Hızlı hareketlerde aradaki harfler atlanmasın
  const adim = Math.max(1, Math.ceil(Math.hypot(e.clientX - onceki.clientX, e.clientY - onceki.clientY) / 8));
  for (let k = 1; k <= adim; k++) {
    const i = hucreBul({ clientX: onceki.clientX + (e.clientX - onceki.clientX) * k / adim, clientY: onceki.clientY + (e.clientY - onceki.clientY) * k / adim }, 34);
    if (i >= 0 && i !== secim.at(-1) && ekle(i)) hareket = true;
  }
  onceki = e; secimCiz();
});
$('tahta').addEventListener('pointerup', () => { if (!surukle) return; surukle = false; if (hareket) gonder(); else dokunma = true; });
$('tahta').addEventListener('pointercancel', () => { temizle(); secimCiz(); });

/* Klavye: Türkçe karakter bulunmayan klavyelerde de çalışır */
function yolBul(w) {
  const d = duz(w), bulunan = [];
  const gez = (i, yol) => {
    if (duz(harf[i]) !== d[yol.length]) return;
    yol = [...yol, i];
    if (yol.length === d.length) return void bulunan.push(yol);
    for (const j of aktifHucre) if (!yol.includes(j) && aktifKenar.has(kenar(i, j))) gez(j, yol);
  };
  for (const i of aktifHucre) gez(i, []);
  const puan = y => {
    const k = y.map(i => harf[i]).join('');
    const yeni = !durum.bulunan.includes(k) && !durum.ek.includes(k);
    return (k === w ? 4 : 0) + (yeni && gerekli.some(g => g.kelime === k) ? 2 : yeni && (ekler.has(k) || cekimli.has(k)) ? 1 : 0);
  };
  return bulunan.sort((a, b) => puan(b) - puan(a))[0];
}
document.addEventListener('keydown', e => {
  if (durum.bitti || e.metaKey || e.ctrlKey || e.altKey || document.querySelector('dialog[open]')) return;
  if (e.key === 'Escape') { temizle(); return secimCiz(); }
  if (e.key === 'Enter') { if (secim.length && !surukle) { e.preventDefault(); gonder(); } return; }
  let w;
  if (e.key === 'Backspace') w = yazilan.slice(0, -1);
  else if (/^\p{L}$/u.test(e.key)) w = yazilan + e.key.toLocaleUpperCase('tr');
  else return;
  e.preventDefault();
  const yol = w ? yolBul(w) : [];
  if (!yol) return salla();
  temizle(); yazilan = w; secim = yol; secimCiz();
});

$('cevir').onclick = () => { temizle(); donus++; yerlestir(); secimCiz(); };
$('ipucu').onclick = () => {
  if (durum.bitti || durum.ipucu >= IPUCU) return;
  temizle();
  if (!durum.hedef) { durum.hedef = kalanlar()[0].kelime; durum.acik = 0; }
  durum.ipucu++; durum.acik++;
  kaydet(); ciz();
  mesaj(`${durum.hedef.length} harfli: ${durum.hedef.slice(0, durum.acik)}…`);
};

/* ---------- Süre ---------- */
setInterval(() => {
  if (durum.bitti || document.hidden || document.querySelector('dialog[open]')) return;
  durum.sure++; sureCiz(); kaydet();
}, 1000);

/* ---------- Menü, arşiv, paylaşım ---------- */
const ac = d => { temizle(); secimCiz(); document.querySelectorAll('dialog[open]').forEach(x => x.close()); d.showModal(); };
document.querySelectorAll('dialog').forEach(d => d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-kapat]')) d.close(); }));
$('menuAc').onclick = () => {
  let cozulen = 0, seri = 0;
  const b = bugunNo(), gununde = new Set();
  for (let n = 1; n <= b; n++) for (const x in SEVIYE) { const t = kayit(x, n); if (t.bitti && !t.pes) { cozulen++; if (t.gun === n) gununde.add(n); } }
  for (let n = gununde.has(b) ? b : b - 1; gununde.has(n); n--) seri++;
  pesSifirla();
  $('istatistik').textContent = `Tamamlanan tahta: ${cozulen}. Günlük seri: ${seri}.`;
  $('menuBaslik').textContent = durum.bitti ? 'Menü' : 'Oyun durdu';
  ac($('menu'));
};
const parca = (x, n) => '#' + (x === 'orta' ? '' : x + '-') + n;
const git = (x, n) => { document.querySelectorAll('dialog[open]').forEach(d => d.close()); history.replaceState(null, '', n === bugunNo() ? location.pathname : parca(x, n)); yukle(x, n); scrollTo(0, 0); };
document.querySelectorAll('#seviye button').forEach(b => b.onclick = () => git(b.dataset.seviye, no));
$('menuBugun').onclick = () => git(sv, bugunNo());
$('menuYardim').onclick = () => ac($('yardim'));
// confirm() uygulamaların WebView'inde çalışmadığı için onay düğmenin kendisinde
let pesOnay = false;
const pesSifirla = () => { pesOnay = false; $('menuPes').textContent = 'Kalan kelimeleri göster'; };
$('menuPes').onclick = () => { if (!pesOnay) { pesOnay = true; $('menuPes').textContent = 'Emin misin? Tahta bitecek'; return; } durum.bitti = durum.pes = true; kaydet(); $('menu').close(); ciz(); };
function arsivAc() {
  const l = $('arsivListe'); l.replaceChildren(); let ay = '';
  $('arsivBaslik').textContent = 'Eski tahtalar: ' + SEVIYE[sv].ad;
  for (let n = bugunNo(); n > 0; n--) {
    const a = tarih(n, { month: 'long', year: 'numeric' });
    if (a !== ay) { ay = a; const h = document.createElement('h3'); h.textContent = a; l.append(h); }
    const t = kayit(sv, n), b = document.createElement('button');
    const hal = t.bitti ? 'bitti' : t.bulunan?.length ? 'suruyor' : '';
    b.textContent = tarih(n, { day: 'numeric' });
    b.className = hal + (n === no ? ' secili' : '');
    b.setAttribute('aria-label', tarih(n, { day: 'numeric', month: 'long' }) + (hal ? hal === 'bitti' ? ', bitti' : ', sürüyor' : ''));
    b.onclick = () => git(sv, n); l.append(b);
  }
  ac($('arsiv'));
}
$('menuArsiv').onclick = $('arsivGit').onclick = arsivAc;
$('paylas').onclick = async () => {
  const metin = `Kelime Köprüsü (${SEVIYE[sv].ad}), ${tarih(no, { day: 'numeric', month: 'long' })}\n${durum.pes ? 'Yarım kaldı' : 'Süre ' + sureYaz(durum.sure)} | ${durum.bulunan.length}/${gerekli.length} kelime | ${durum.ek.length} ek | ${durum.ipucu} ipucu\n${SITE}${parca(sv, no)}`;
  if (window.KopruAndroid) return window.KopruAndroid.paylas(metin);
  if (window.webkit?.messageHandlers?.paylas) return window.webkit.messageHandlers.paylas.postMessage(metin);
  try {
    if (navigator.share && matchMedia('(pointer: coarse)').matches) await navigator.share({ text: metin });
    else { await navigator.clipboard.writeText(metin); mesaj('Panoya kopyalandı'); }
  } catch (e) { if (e.name !== 'AbortError') mesaj('Kopyalanamadı'); }
};

/* ---------- Ayarlar ve başlangıç ---------- */
const temaUygula = () => { if (ayar.tema) document.documentElement.dataset.tema = ayar.tema; else delete document.documentElement.dataset.tema; };
$('ayarSure').checked = ayar.sure; $('ayarTema').value = ayar.tema; temaUygula();
$('ayarSure').onchange = e => { ayar.sure = e.target.checked; sakla.yaz('ayar', ayar); sureCiz(); };
$('ayarTema').onchange = e => { ayar.tema = e.target.value; sakla.yaz('ayar', ayar); temaUygula(); };

[...'OYUN'].forEach((c, i, d) => {
  const g = SVG('g', { class: 'hucre secili' }), y = SVG('text', {}); g.style.transform = `translate(${50 + i * 100}px,50px)`; y.textContent = c; g.append(SVG('circle', { r: 39 }), y);
  if (i < d.length - 1) $('ornek').prepend(SVG('line', { class: 'kopru secili', x1: 50 + i * 100, x2: 150 + i * 100, y1: 50, y2: 50 }));
  $('ornek').append(g);
});

const istenen = () => { // #7 ya da #zor-7
  const m = location.hash.match(/^#(?:(kolay|zor)-)?(\d+)$/), n = m ? +m[2] : 0;
  return n >= 1 && n <= bugunNo() ? [m[1] || 'orta', n] : [ayar.seviye, bugunNo()];
};
addEventListener('hashchange', () => yukle(...istenen()));
let gunNo = bugunNo();
document.addEventListener('visibilitychange', () => { // gece yarısı geçtiyse yeni tahtaya geç
  if (document.hidden || bugunNo() === gunNo) return;
  const oncekiGun = gunNo; gunNo = bugunNo();
  if (no === oncekiGun && (durum.bitti || !durum.bulunan.length)) git(sv, gunNo);
});
yukle(...istenen());
if (!sakla.oku('goruldu', false)) { sakla.yaz('goruldu', true); ac($('yardim')); }
})();
