import { SITELER, site, bakilir, esle } from './sayfa.mjs';
import { istanbul } from './mantik.mjs';
import { SITE } from './ortak.mjs';

let liste = null, zaman = 0;
export async function etkinlikler() {
  if (liste && Date.now() - zaman < 12e4) return liste;
  const y = await fetch(SITE + '/perde/data.json?t=' + Math.floor(Date.now() / 12e4), { signal: AbortSignal.timeout(8000) });
  if (!y.ok) throw new Error('liste alınamadı: ' + y.status);
  const l = (await y.json()).katalog.flatMap(k => Object.values(k.items || {}));
  if (l.length < 50) throw new Error('liste eksik görünüyor');
  zaman = Date.now(); return liste = l;
}

export async function sayfaAl(url) {
  const r = await fetch(url, { signal: AbortSignal.timeout(8000), headers: { 'user-agent': 'PerdeBot/1.0 (+https://deniz8420.github.io/perde/)', 'accept': 'text/html', 'accept-language': 'tr-TR,tr;q=0.9' } });
  if (!r.ok) throw new Error('durum ' + r.status);
  if (site(r.url) !== site(url)) throw new Error('başka siteye yönlendi');
  const h = await r.text(); if (h.length > 6e6) throw new Error('çok büyük');
  return h;
}

// Aynı sayfayı paylaşan etkinlikler için sayfa bir kez alınır.
export async function bak(e, alinan = new Map()) {
  if (e.tur === 'sinema' || e.tur === 'sergi' || e.bitis) return null;
  const s = (e.satis || []).filter(x => !x.via && bakilir(x.url)).slice(0, 3), gun = istanbul(Date.now()).gun;
  const r = await Promise.all(s.map(async x => {
    try {
      if (!alinan.has(x.url)) alinan.set(x.url, sayfaAl(x.url).then(h => SITELER[site(x.url)](h, gun)));
      const z = esle(e, await alinan.get(x.url), site(x.url));
      return z && { site: x.site, ...z };
    } catch (h) { console.warn(site(x.url), h?.message); return null; }
  }));
  const l = r.filter(Boolean); if (!l.length) return null;
  const f = l.flatMap(x => x.seans).filter(x => x.d === 'var' && x.f).map(x => x.f);
  const satis = l.flatMap(x => x.seans).map(x => x.satis).filter(Boolean).sort()[0];
  return { durum: ['satista', 'yakinda', 'tukendi'].find(d => l.some(x => x.durum === d)), ...(satis ? { satis } : {}), fiyat: f.length ? Math.min(...f) : null, siteler: l, ts: Date.now() };
}
