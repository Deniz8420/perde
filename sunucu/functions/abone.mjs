import { depo, anahtar, vapid, gonder, olu, SITE } from './ortak.mjs';
import { temizle } from './mantik.mjs';

export const config = { path: '/api/abone' };
const bas = { 'access-control-allow-origin': SITE, 'access-control-allow-methods': 'GET,POST,DELETE', 'access-control-allow-headers': 'content-type', 'vary': 'origin', 'cache-control': 'no-store' };
const ver = (s, o) => new Response(o ? JSON.stringify(o) : null, { status: s, headers: { ...bas, ...(o ? { 'content-type': 'application/json' } : {}) } });

export default async req => {
  if (req.method === 'OPTIONS') return ver(204);
  const d = depo();
  if (req.method === 'GET') return ver(200, { anahtar: (await vapid(d)).publicKey });
  if (req.method !== 'POST' && req.method !== 'DELETE') return ver(405, { hata: 'yöntem' });
  const ham = await req.text();
  if (ham.length > 60000) return ver(413, { hata: 'çok büyük' });
  let g; try { g = JSON.parse(ham); } catch { return ver(400, { hata: 'bozuk istek' }); }
  const t = temizle(g);
  if (!t) return ver(400, { hata: 'geçersiz abonelik' });
  const k = anahtar(t.sub.endpoint), eski = await d.get(k, { type: 'json' });
  // uç noktayı bilmek yetmez, gizli anahtar da eşleşmeli
  if (eski && eski.sub.keys.auth !== t.sub.keys.auth) return ver(403, { hata: 'eşleşmedi' });
  if (req.method === 'DELETE') { await d.delete(k); return ver(200, { tamam: true }); }
  if (!eski && (await d.list({ prefix: 'abone/' })).blobs.length >= 100) return ver(429, { hata: 'abone sınırı doldu' });
  await d.setJSON(k, { ...(eski || { ilk: new Date().toISOString() }), ...t });
  if (g.deneme === true) {
    if (eski?.den && Date.now() - eski.den < 20000) return ver(429, { hata: 'az önce gönderildi' });
    try { await gonder(await vapid(d), t.sub, { baslik: 'Bildirimler çalışıyor', metin: 'Takip ettiklerinde bir gelişme olunca böyle haber vereceğim.', id: '' }); }
    catch (h) { if (olu(h)) await d.delete(k); return ver(502, { hata: 'gönderilemedi' }); }
    const s = await d.get(k, { type: 'json' }); if (s) await d.setJSON(k, { ...s, den: Date.now() });
  }
  return ver(200, { tamam: true });
};
