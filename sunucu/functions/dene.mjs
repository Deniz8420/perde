// geçici: yalnız önizlemede ilk taramayı doldurmak ve sonucu görmek için
import { tur } from './tara.mjs';
import { depo } from './ortak.mjs';
import { etkinlikler } from './bak.mjs';
import { derle } from './tarama.mjs';
export const config = { path: '/api/dene' };
export default async req => {
  if (process.env.CONTEXT === 'production') return new Response('', { status: 404 });
  const q = new URL(req.url).searchParams;
  if (q.has('tara')) return Response.json(await tur(+q.get('tara') || 19000));
  const [ham, T] = await Promise.all([etkinlikler(), depo().get('tara', { type: 'json' })]), r = derle(ham, T, Date.now()), say = (l, f) => l.reduce((o, e) => { const k = f(e); o[k] = (o[k] || 0) + 1; return o; }, {});
  const deg = ham.filter(e => r.d[e.id] && r.d[e.id].d !== e.durum).map(e => [e.id, e.durum, r.d[e.id].d]);
  return Response.json({ ham: ham.length, d: Object.keys(r.d).length, ek: r.ek.length, sehir: say(r.ek, e => e.sehir + ' ' + e.tur), kurum: say(r.ek, e => e.kurum), durum: say(r.ek, e => e.durum), degisen: deg.length, deg: deg.slice(0, 25), saatsiz: r.ek.filter(e => !e.saat).length, mekansiz: r.ek.filter(e => !e.mekan).length, boy: JSON.stringify({ d: r.d, ek: r.ek }).length, blob: JSON.stringify(T).length, hatali: Object.entries(T.s).filter(([, p]) => p.h).map(([u, p]) => [u, p.h]).slice(0, 10), bos: Object.entries(T.s).filter(([, p]) => p.ad && !p.g.length).length, ornek: r.ek.filter((_, i) => i % Math.ceil(r.ek.length / (+q.get('k') || 30)) === 0).map(e => [e.id, e.ad, e.mekan, e.saat, e.durum, e.satis[0].fiyat, e.kurum].join(' · ')) });
};
