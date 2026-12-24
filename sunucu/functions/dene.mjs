// geçici: yalnız önizlemede liste sayfalarının yapısına bakmak için
import { sayfaAl } from './bak.mjs';
import { satirlar } from './sayfa.mjs';
export const config = { path: '/api/dene' };
const L = ['tiyatro/istanbul', 'tiyatro/kocaeli', 'tiyatro/yalova', 'muzik/istanbul', 'muzik/kocaeli', 'muzik/yalova', 'opera-bale/istanbul', 'opera-bale/kocaeli', 'etkinlikleri/stand-up', 'etkinlikleri/stand-up/istanbul', 'etkinlik/istanbul', 'etkinlik/kocaeli', 'tiyatro/sherlock-holmes-'];
export default async req => {
  if (process.env.CONTEXT === 'production') return new Response('', { status: 404 });
  const q = new URL(req.url).searchParams, n = +q.get('n');
  if (q.has('kat')) {
    const kok = 'https://biletinial.com/tr-tr/', tur = q.get('kat') === 'muzik' ? 'muzik' : 'tiyatro', al = h => [...h.matchAll(/href="\/tr-tr\/(tiyatro|muzik|opera-bale)\/([^"?#\/]+)"/g)].map(m => m[1] + '/' + m[2]);
    const ana = await sayfaAl(kok + tur + '/istanbul'), ids = [...new Map([...ana.matchAll(/data-ids="([\d,]+)"[^>]*>([^<]+)</g)].map(m => [m[1], m[2].trim()]))];
    const tum = new Set(al(ana)), r = [['ana', tum.size]], L2 = [[tur + '/istanbul-avrupa'], [tur + '/istanbul-anadolu'], ...ids.map(([i, a]) => [tur + '/istanbul?category=' + i, a])];
    while (L2.length) { const p = L2.splice(0, 4); const z = await Promise.all(p.map(([u]) => sayfaAl(kok + u).catch(() => ''))); z.forEach((h, i) => { const s = new Set(al(h)), o = tum.size; for (const x of s) tum.add(x); r.push([p[i].join(' '), s.size, tum.size - o]); }); }
    return Response.json({ r, tum: tum.size });
  }
  if (q.has('y')) {
    const y = q.get('y'); if (!/^\/[\w\-\/.?=&]*$/.test(y) || /kino|weblogin/i.test(y)) return new Response('', { status: 400 });
    const r = await fetch((q.has('cdn') ? 'https://cdn.biletinial.com' : 'https://biletinial.com') + y, { headers: { 'user-agent': 'PerdeBot/1.0 (+https://deniz8420.github.io/perde/)' } }), h = await r.text(), re = new RegExp(q.get('re') || 'x^', 'gi'), g = +q.get('g') || 150;
    return Response.json({ d: r.status, boy: h.length, bas: h.slice(0, +q.get('bas') || 0), bul: [...h.matchAll(re)].slice(0, +q.get('k') || 12).map(m => h.slice(Math.max(0, m.index - g), m.index + g)), say: [...h.matchAll(re)].length });
  }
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
