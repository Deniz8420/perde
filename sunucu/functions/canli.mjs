import { SITE, depo } from './ortak.mjs';
import { tumListe, bak } from './bak.mjs';

export const config = { path: '/api/canli' };

// Yalnız listedeki etkinliklerin kayıtlı sayfalarına bakar; sonuç iki dakika saklanır ki satıcılar yorulmasın.
export default async req => {
  const bas = { 'access-control-allow-origin': SITE, 'content-type': 'application/json', 'cache-control': 'no-store', 'netlify-vary': 'query=id' };
  const ver = (o, sn) => new Response(JSON.stringify(o), { headers: { ...bas, ...(sn ? { 'netlify-cdn-cache-control': `public, durable, max-age=${sn}` } : {}) } });
  if (req.method !== 'GET') return new Response(null, { status: 405, headers: bas });
  const id = new URL(req.url).searchParams.get('id') || '';
  if (!/^[a-z0-9-]{3,200}$/.test(id)) return ver({ sonuc: null });
  try {
    const e = (await tumListe(depo())).find(x => x.id === id);
    if (!e) return ver({ sonuc: null });
    return ver({ sonuc: await bak(e) }, 120);
  } catch (h) { console.error(h?.message); return ver({ sonuc: null }); }
};
