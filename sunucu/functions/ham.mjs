// GEÇİCİ: yalnız deneme dalında
import { sayfaAl } from './bak.mjs';
import { satirlar, SITELER, site, bakilir } from './sayfa.mjs';
export const config = { path: '/api/ham' };
export default async req => {
  const q = new URL(req.url).searchParams, u = q.get('u');
  if (!bakilir(u)) return Response.json({ h: 'izinli değil' });
  try { const h = await sayfaAl(u), l = satirlar(h), i = +q.get('i') || 0;
    return Response.json({ boy: h.length, satir: l.length, okunan: SITELER[site(u)](h, new Date().toISOString().slice(0, 10)).map(x => ({ ...x, yer: x.yer.slice(0, 90) })).slice(0, 12), ...(q.has('m') ? { metin: l.slice(i, i + 60), ld: [...h.matchAll(/ld\+json[^>]*>([\s\S]{0,700})/g)].map(x => x[1]) } : {}) });
  } catch (h) { return Response.json({ hata: String(h?.message), neden: String(h?.cause || '') }); }
};
