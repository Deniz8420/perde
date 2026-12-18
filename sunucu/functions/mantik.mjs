// Saf mantık: ağ ve depolama yok, tek başına test edilir.
export const norm = s => String(s ?? '').toLocaleLowerCase('tr').replace(/ı/g, 'i').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’']/g, '');
const AY = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
const tarih = s => +s.slice(8, 10) + ' ' + AY[+s.slice(5, 7) - 1];
const tl = n => Number(n).toLocaleString('tr-TR') + ' TL';
const enUcuz = e => { const f = (e.satis || []).map(s => s.fiyat).filter(x => typeof x === 'number'); return f.length ? Math.min(...f) : null; };
const nerede = e => tarih(e.tarih) + (e.saat ? ' ' + e.saat.replace(':', '.') : '') + (e.mekan ? ', ' + e.mekan : '');

// İstanbul yıl boyu UTC+3
export function istanbul(ms) {
  const d = new Date(ms + 3 * 36e5), iki = n => String(n).padStart(2, '0');
  return { gun: d.toISOString().slice(0, 10), saat: d.getUTCHours(), dk: d.getUTCHours() * 60 + d.getUTCMinutes() };
}

/* a: abone {takip:{id:1}, kelime:[..], gor:{id:{d,f}}, hat:{anahtar:gun}, ilk}
   Dönen: {bildirimler:[{baslik, metin, id}], a: güncel abone, degisti} */
export function hesapla(a, etkinlikler, simdi) {
  const t = istanbul(simdi), yarin = istanbul(simdi + 864e5).gun, gor = a.gor || {}, yeniGor = {}, hat = { ...(a.hat || {}) }, b = [];
  const kel = (a.kelime || []).map(norm).filter(Boolean);
  const gece = t.saat >= 23 || t.saat < 8;
  for (const e of etkinlikler) {
    if ((e.bitis || e.tarih) < t.gun) continue;
    const tk = !!a.takip?.[e.id];
    const metin = kel.length ? norm(e.ad + ' ' + e.mekan + ' ' + (e.kurum || '') + ' ' + (e.aciklama || '')) : '';
    const kk = !tk && kel.some(k => metin.includes(k));
    if (!tk && !kk) continue;
    const v = { d: e.durum, f: enUcuz(e), ...(e.canli ? { k: 1 } : {}) }, o = gor[e.id];
    const ek = (baslik, m) => b.push({ baslik, metin: m || e.ad + ', ' + nerede(e), id: e.id });
    const bir = (k, f) => { if (!hat[k]) { hat[k] = t.gun; f(); } };
    // saatli hatırlatmalar gece kuralından bağımsız değil: satış ve oyunlar gündüz
    if (!gece && e.durum === 'yakinda' && e.tur !== 'sinema' && e.satisTarihi?.slice(0, 10) === t.gun) {
      const tah = /tahmin/i.test(e.aciklama || '') ? ' (tahmini)' : '';
      if (e.satisTarihi.length > 10) {
        const [s, d] = e.satisTarihi.slice(11, 16).split(':').map(Number), kalan = s * 60 + d - t.dk;
        if (kalan > 0 && kalan <= 30) bir('s' + e.id, () => ek(`Satış ${e.satisTarihi.slice(11, 16).replace(':', '.')}’da açılıyor${tah}`));
      } else if (t.saat >= 9 && t.saat < 12) bir('s' + e.id, () => ek('Bugün satışa açılması bekleniyor' + tah));
    }
    if (tk && !e.bitis && e.tarih === yarin && t.saat >= 18 && t.saat < 21) bir('y' + e.id, () => ek('Yarın: ' + e.ad, nerede(e)));
    if (gece) { if (o) yeniGor[e.id] = o; continue; } // gece değişikliği sabaha bırak
    yeniGor[e.id] = v;
    if (!o) { if (kk && a.ilk && !e.ilk && Date.parse(e.eklenme) > Date.parse(a.ilk)) ek('Yeni eklendi: ' + e.ad, nerede(e)); }
    else if (o.d === 'yakinda' && v.d === 'satista') ek('Satış açıldı: ' + e.ad, nerede(e) + (v.f != null ? '. ' + tl(v.f) + ' ve üzeri' : ''));
    else if (o.d !== 'tukendi' && v.d === 'tukendi') ek('Biletler tükendi: ' + e.ad, nerede(e));
    else if (o.d === 'tukendi' && v.d === 'satista') ek('Yeniden yer açıldı: ' + e.ad, nerede(e));
    else if (tk && o.k === v.k && o.f && v.f && v.f < o.f * .97) ek('Fiyat düştü: ' + e.ad, `${tl(o.f)} yerine ${tl(v.f)}. ${nerede(e)}`);
  }
  const eski = istanbul(simdi - 40 * 864e5).gun;
  for (const k of Object.keys(hat)) if (hat[k] < eski) delete hat[k];
  const y = { ...a, gor: yeniGor, hat };
  const bildirimler = b.length > 3 ? [{ baslik: `Perde’de ${b.length} gelişme`, metin: b.slice(0, 4).map(x => x.baslik.includes(':') ? x.baslik : x.baslik + ': ' + x.metin.split(',')[0]).join('\n') + (b.length > 4 ? `\nve ${b.length - 4} gelişme daha` : ''), id: '' }] : b;
  return { bildirimler, a: y, degisti: JSON.stringify(y) !== JSON.stringify(a) };
}

/* Canlı bakış sonuçlarını listeye işler; 26 saatten eski olanı sayma. */
export const isle = (l, canli, simdi) => l.map(e => {
  const c = canli[e.id]; if (!c?.d || simdi - c.ts > 26 * 36e5) return e;
  return { ...e, canli: true, durum: c.d, ...(c.satis ? { satisTarihi: c.satis, aciklama: '' } : {}), ...(c.f ? { satis: [{ fiyat: c.f }] } : {}) };
});
/* Takip edilenlerden bu turda bakılacaklar: satış saati gelenler her tur, diğerleri saatte bir. */
export function sira(aboneler, l, canli, simdi, kac = 10) {
  const t = istanbul(simdi), id = new Set(aboneler.flatMap(a => Object.keys(a.takip || {}))), su = t.gun + 'T' + String(t.saat).padStart(2, '0') + ':' + String(t.dk % 60).padStart(2, '0');
  const kel = aboneler.flatMap(a => a.kelime || []).map(norm).filter(Boolean);
  return l.filter(e => e.tarih >= t.gun && (id.has(e.id) || e.durum === 'yakinda' && kel.some(k => norm(e.ad + ' ' + e.mekan + ' ' + (e.kurum || '')).includes(k))))
    .map(e => { const s = canli[e.id]?.satis || e.satisTarihi; return { e, acil: (canli[e.id]?.d || e.durum) === 'yakinda' && !!s && s <= su && s.slice(0, 10) >= istanbul(simdi - 864e5).gun, son: canli[e.id]?.den || 0 }; })
    .filter(x => x.acil || simdi - x.son > 55 * 6e4).sort((a, b) => b.acil - a.acil || a.son - b.son).slice(0, kac).map(x => x.e);
}

const SUNUCU = /^https:\/\/([a-z0-9-]+\.)*(push\.apple\.com|fcm\.googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com)\//;
export function temizle(g) {
  const s = g?.sub;
  if (typeof s?.endpoint !== 'string' || s.endpoint.length > 1000 || !SUNUCU.test(s.endpoint)) return null;
  if (!/^[\w-]{60,120}=*$/.test(s.keys?.p256dh || '') || !/^[\w-]{16,40}=*$/.test(s.keys?.auth || '')) return null;
  const takip = {};
  if (Array.isArray(g.takip)) for (const i of g.takip.slice(0, 300)) if (typeof i === 'string' && i.length <= 200 && /^[a-z0-9-]+$/.test(i)) takip[i] = 1;
  const kelime = (Array.isArray(g.kelime) ? g.kelime : []).filter(k => typeof k === 'string' && k.trim().length > 1).slice(0, 50).map(k => k.trim().slice(0, 60));
  return { sub: { endpoint: s.endpoint, keys: { p256dh: s.keys.p256dh, auth: s.keys.auth } }, takip, kelime };
}
