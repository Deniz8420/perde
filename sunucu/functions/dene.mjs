// geçici: yalnız önizlemede liste sayfalarının yapısına bakmak için
import { sayfaAl } from './bak.mjs';
import { satirlar } from './sayfa.mjs';
export const config = { path: '/api/dene' };
const L = ['tiyatro/istanbul', 'tiyatro/kocaeli', 'tiyatro/yalova', 'muzik/istanbul', 'muzik/kocaeli', 'muzik/yalova', 'opera-bale/istanbul', 'opera-bale/kocaeli', 'etkinlikleri/stand-up', 'etkinlikleri/stand-up/istanbul', 'etkinlik/istanbul', 'etkinlik/kocaeli', 'tiyatro/sherlock-holmes-'];
export default async req => {
  if (process.env.CONTEXT === 'production') return new Response('', { status: 404 });
  const q = new URL(req.url).searchParams, n = +q.get('n');
  if (q.has('n')) {
    const h = await sayfaAl('https://biletinial.com/tr-tr/' + L[n]);
    const i = h.indexOf(q.get('ara') || '<h1');
    return Response.json({ url: L[n], boy: h.length, satir: satirlar(h).slice(+q.get('b') || 0, (+q.get('b') || 0) + 90), parca: h.slice(Math.max(0, i - 200), i + 3500) });
  }
  const r = await Promise.all(L.map(async u => {
    const t = Date.now();
    try {
      const h = await sayfaAl('https://biletinial.com/tr-tr/' + u), s = new Set([...h.matchAll(/href="\/tr-tr\/(tiyatro|muzik|opera-bale|etkinlik|etkinlikleri|festival|kids|senfoni)\/([^"?#\/]+)"/g)].map(m => m[1] + '/' + m[2]));
      return { u, ms: Date.now() - t, boy: h.length, bag: s.size, sayfalama: [...new Set([...h.matchAll(/[?&](page|sayfa|p)=\d+/g)].map(m => m[0]))].slice(0, 5), h1: /<h1[^>]*>([\s\S]*?)<\/h1>/.exec(h)?.[1].replace(/<[^>]+>/g, '').trim(), ilk: [...s].slice(0, 6) };
    } catch (e) { return { u, hata: e.message }; }
  }));
  return Response.json(r);
};
