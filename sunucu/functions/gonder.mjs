import { depo, vapid, gonder, olu, SITE } from './ortak.mjs';
import { hesapla } from './mantik.mjs';

export const config = { schedule: '*/15 * * * *' };

export default async () => {
  const d = depo(), { blobs } = await d.list({ prefix: 'abone/' });
  if (!blobs.length) return;
  const y = await fetch(SITE + '/perde/data.json?t=' + Math.floor(Date.now() / 6e4));
  if (!y.ok) throw new Error('liste alınamadı: ' + y.status);
  const etk = (await y.json()).katalog.flatMap(k => Object.values(k.items || {}));
  if (etk.length < 50) throw new Error('liste eksik görünüyor');
  const v = await vapid(d);
  await Promise.all(blobs.map(async ({ key }) => {
    const a = await d.get(key, { type: 'json' }); if (!a) return;
    const s = hesapla(a, etk, Date.now());
    if (!s.degisti) return;
    // önce göndermeyi dene; geçici hatada durum kaydedilmez, sonraki turda yeniden denenir
    for (const b of s.bildirimler) {
      try { await gonder(v, a.sub, b); }
      catch (h) { if (olu(h)) await d.delete(key); else console.error('gönderilemedi', h?.statusCode || h?.message); return; }
    }
    // bu arada kişi takibini değiştirdiyse onu ezme
    const son = await d.get(key, { type: 'json' });
    if (son) await d.setJSON(key, { ...son, gor: s.a.gor, hat: s.a.hat });
  }));
};
