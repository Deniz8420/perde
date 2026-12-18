import { depo, vapid, gonder, olu } from './ortak.mjs';
import { hesapla, isle, sira, istanbul } from './mantik.mjs';
import { etkinlikler, bak } from './bak.mjs';

export const config = { schedule: '*/15 * * * *' };

export default async () => {
  const d = depo(), { blobs } = await d.list({ prefix: 'abone/' });
  if (!blobs.length) return;
  const ham = await etkinlikler(), simdi = Date.now(), saat = istanbul(simdi).saat;
  const aboneler = (await Promise.all(blobs.map(b => d.get(b.key, { type: 'json' })))).filter(Boolean);
  const canli = await d.get('canli', { type: 'json' }) || {};
  if (saat >= 8 && saat < 23) {
    const alinan = new Map();
    await Promise.all(sira(aboneler, ham, canli, simdi).map(async e => {
      const r = await bak(e, alinan).catch(() => null);
      canli[e.id] = r ? { d: r.durum, f: r.fiyat, ts: simdi, den: simdi, ...(r.satis ? { satis: r.satis } : {}) } : { ...canli[e.id], den: simdi };
    }));
    const var_ = new Set(ham.map(e => e.id)); for (const k of Object.keys(canli)) if (!var_.has(k)) delete canli[k];
    await d.setJSON('canli', canli);
  }
  const etk = isle(ham, canli, simdi);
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
