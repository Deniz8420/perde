import { SITE, depo } from './ortak.mjs';
import { etkinlikler } from './bak.mjs';
import { derle } from './tarama.mjs';

export const config = { path: '/api/durum' };

// Uygulamanın listesine eklenecek güncel bilgi; beş dakika saklanır.
export default async req => {
  const bas = { 'access-control-allow-origin': SITE, 'content-type': 'application/json', 'cache-control': 'public, max-age=120', 'netlify-vary': 'query' };
  if (req.method !== 'GET') return new Response(null, { status: 405, headers: bas });
  try {
    const [ham, T] = await Promise.all([etkinlikler(), depo().get('tara', { type: 'json' })]);
    if (!T?.ts) return new Response('{"ts":0,"d":{},"ek":[],"haber":[]}', { headers: bas });
    const { d, ek, haber } = derle(ham, T, Date.now());
    return new Response(JSON.stringify({ ts: T.ts, d, ek, haber }), { headers: { ...bas, 'netlify-cdn-cache-control': 'public, durable, max-age=300, stale-while-revalidate=600' } });
  } catch (h) { console.error(h?.message); return new Response(null, { status: 503, headers: { ...bas, 'cache-control': 'no-store' } }); }
};
