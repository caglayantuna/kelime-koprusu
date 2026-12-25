// Zemberek sözlüğünü oyunun biçimine çevirir: node araclar/zemberek.mjs master-dictionary.dict
// Kaynak: https://github.com/ahmetaa/zemberek-nlp (Apache 2.0). Çıktı: araclar/zemberek.txt
// Her satır: kelime[/işaretler]  Y: yumuşar  N: yumuşamaz  D: ünlü düşer  T: ince ek alır  C: ünsüz ikizleşir  A/I: geniş zaman
import { readFileSync, writeFileSync } from 'node:fs';
const ISARET = { Voicing: 'Y', NoVoicing: 'N', LastVowelDrop: 'D', InverseHarmony: 'T', Doubling: 'C', Aorist_A: 'A', Aorist_I: 'I' };
const out = new Map();
for (const satir of readFileSync(process.argv[2], 'utf8').split('\n')) {
  const m = satir.trim().match(/^(\S+)(?:\s+\[(.*)\])?$/); if (!m) continue;
  const w = m[1].replace(/â/g, 'a').replace(/î/g, 'i').replace(/û/g, 'u'), oz = m[2] || '';
  if (!/^[abcçdefgğhıijklmnoöprsştuüvyz]+$/.test(w) || /P:(Dup|Punc|Abbrv|Noun,\s*(Prop|Abbrv))/.test(oz)) continue;
  if (w.length < 3 || w.length > (/m[ae]k$/.test(w) ? 11 : 8)) continue;
  const a = (oz.match(/A:([^;\]]*)/)?.[1] || '').split(',').map(x => ISARET[x.trim()] || '').join('');
  if (!out.has(w) || a) out.set(w, a);
}
writeFileSync(new URL('zemberek.txt', import.meta.url), '# Zemberek-NLP master-dictionary.dict dosyasından türetilmiştir. Copyright 2018 Ahmet A. Akın, Mehmet D. Akın. Apache License 2.0\n'
  + [...out].sort((a, b) => a[0].localeCompare(b[0], 'tr')).map(([w, a]) => w + (a ? '/' + a : '')).join('\n') + '\n');
console.log(out.size, 'kelime');
