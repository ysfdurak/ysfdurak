// README'deki <!-- sayi:depo.alan -->N<!-- /sayi --> sayılarını o deponun sayilar.json dosyasından yazar.
// Düşen ya da %20'den çok artan sayı yazılmaz, iş kırmızı biter; doğruysa işi elle "onayla" ile koş.
// Ayrıntı: https://github.com/ysfdurak/ysfdurak.com/blob/main/docs/SAYILAR.md
import { readFileSync, writeFileSync } from 'node:fs';

const DESEN = /(<!-- sayi:([\w.-]+)\.(\w+) -->)(\d+)(<!-- \/sayi -->)/g;
const onayla = process.env.ONAYLA === 'true';
const eski = readFileSync('README.md', 'utf8');
const depolar = [...new Set([...eski.matchAll(DESEN)].map((m) => m[2]))];
if (!depolar.length) { console.log('::error::README.md içinde sayı işareti bulunamadı'); process.exit(1); }

const kaynak = {};
for (const d of depolar) {
  const r = await fetch(`https://raw.githubusercontent.com/ysfdurak/${d}/main/sayilar.json`, { signal: AbortSignal.timeout(15_000) }).catch(() => null);
  kaynak[d] = r?.ok ? await r.json().catch(() => null) : null;
}

let sorun = 0;
const yeni = eski.replace(DESEN, (tam, bas, depo, alan, n, son) => {
  const once = Number(n), simdi = kaynak[depo]?.[alan];
  if (simdi === once) return tam;
  const neden = !Number.isInteger(simdi) || simdi < 1 ? 'okunamadı'
    : onayla ? null : simdi < once ? 'düştü' : simdi > once * 1.2 ? "%20'den çok arttı" : null;
  if (neden) { sorun++; console.log(`::error::${depo}.${alan}: ${once} → ${simdi} (${neden}), yazılmadı`); return tam; }
  console.log(`${depo}.${alan}: ${once} → ${simdi}`);
  return bas + simdi + son;
});
if (yeni !== eski) writeFileSync('README.md', yeni);
process.exitCode = sorun ? 1 : 0;
