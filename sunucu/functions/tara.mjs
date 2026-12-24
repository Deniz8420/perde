import { depo } from './ortak.mjs';
import { istanbul } from './mantik.mjs';
import { SITELER, site, baslik } from './sayfa.mjs';
import { etkinlikler, sayfaAl } from './bak.mjs';
import { KOK, bos, baglar, turler, listeSirasi, sayfaSirasi, sayfaYaz, okunamadi, buda } from './tarama.mjs';

// Yarım saatte bir, 08.00–23.00 arası: listelerden yeni etkinlikleri bulur, bilet sayfalarından yer, fiyat ve saat okur.
export const config = { schedule: '7,37 5-19 * * *' };

export async function tur(sure = 19000) {
  const d = depo(), simdi = Date.now(), bugun = istanbul(simdi).gun, son = simdi + sure;
  const [ham, eski] = await Promise.all([etkinlikler(), d.get('tara', { type: 'json' })]), T = eski || bos(simdi);
  const n = { liste: 0, sayfa: 0, yeni: 0, hata: 0 };
  // siteyi yormamak için aynı anda en çok beş istek
  const yuru = async (l, f) => { let i = 0; await Promise.all(Array.from({ length: 5 }, async () => { while (i < l.length && Date.now() < son) { const u = l[i++]; try { await f(u); } catch (h) { n.hata++; if (T.s[u] || !l.liste) okunamadi(T, u, simdi); console.warn(u.replace(KOK, ''), h?.message); } } })); };
  const liste = listeSirasi(T, simdi); liste.liste = true;
  await yuru(liste, async u => {
    const h = await sayfaAl(KOK + u); n.liste++;
    for (const b of baglar(h)) { const k = KOK + b; if (!T.s[k]) { T.s[k] = { gor: simdi }; n.yeni++; } else T.s[k].gor = simdi; }
    if (/^(tiyatro|muzik)\/istanbul$/.test(u)) { const t = turler(h); if (t.length > 5) T.kat[u.split('/')[0]] = t; }
    T.liste[u] = simdi;
  });
  await yuru(sayfaSirasi(T, ham, simdi), async u => {
    const h = await sayfaAl(u), s = site(u), g = SITELER[s](h, bugun), gor = T.s[u]?.gor;
    sayfaYaz(T, u, { ...(s === 'biletinial.com' ? baslik(h) : {}), g }, simdi); if (gor) T.s[u].gor = gor; n.sayfa++;
  });
  buda(T, ham, simdi);
  if (n.sayfa) T.ts = simdi;
  await d.setJSON('tara', T);
  n.toplam = Object.keys(T.s).length; n.bekleyen = Object.values(T.s).filter(p => !p.den).length; n.ms = Date.now() - simdi;
  console.log(JSON.stringify(n));
  return n;
}
export default async () => { await tur(); };
