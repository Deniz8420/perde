// Biletinial listelerini ve etkinlik sayfalarını dolaşma mantığı. Ağ ve depolama yok, tek başına test edilir.
import { coz, site, bakilir, esle, birlestir } from './sayfa.mjs';
import { istanbul, norm } from './mantik.mjs';

export const KOK = 'https://biletinial.com/tr-tr/';
const SEHIRLER = ['istanbul', 'kocaeli', 'yalova'], TURLER = ['tiyatro', 'muzik', 'opera-bale'];
const ANA = [...SEHIRLER.flatMap(s => TURLER.map(t => t + '/' + s)), ...['tiyatro', 'muzik'].flatMap(t => [t + '/istanbul-avrupa', t + '/istanbul-anadolu'])];
const ATLA = /^(atölye|karaoke|quiz night|söyleşi|seminer|eğitim|kurs)$/i;
const SAAT = 36e5, GUN = 24 * SAAT;
export const temizUrl = u => u.split(/[?#]/)[0].replace(/^https:\/\/www\./, 'https://');
const kisalt = s => norm(s).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const sade = s => norm(s).replace(/\b(tiyatro oyunu|muzikali?|konseri|stand up|stand-up|cocuk oyunu)\b/g, '').replace(/[^a-z0-9]/g, '');

export const bos = simdi => ({ bas: simdi, liste: {}, kat: {}, s: {}, haber: [], ts: 0 });

/* Liste sayfasındaki etkinlik bağlantıları ve (İstanbul ana listesinde) alt türler */
export const baglar = h => [...new Set([...h.matchAll(/href="\/tr-tr\/(tiyatro|muzik|opera-bale)\/([^"?#\/]+)"/g)].map(m => m[1] + '/' + coz(m[2])))].filter(x => /^[\w-]+\/[\w-]{2,150}$/.test(x) && !ANA.includes(x));
export const turler = h => [...new Map([...h.matchAll(/data-ids="(\d+)"[^>]*>([^<]+)</g)].map(m => [m[1], coz(m[2]).trim()]))].filter(([, a]) => !ATLA.test(a)).map(([i]) => i);

/* Bu turda okunacak listeler: ana listeler 6 saatte, alt türler günde bir */
export function listeSirasi(T, simdi, kac = 8) {
  const l = [...ANA.map(u => [u, 6 * SAAT]), ...Object.entries(T.kat).flatMap(([t, k]) => k.map(i => [`${t}/istanbul?category=${i}`, 24 * SAAT]))];
  return l.map(([u, a]) => ({ u, g: (simdi - (T.liste[u] || 0)) / a })).filter(x => x.g >= 1).sort((a, b) => b.g - a.g).slice(0, kac).map(x => x.u);
}

const aralik = (gun, bugun) => { const k = (Date.parse(gun) - Date.parse(bugun)) / GUN; return k <= 1 ? 3 * SAAT : k <= 7 ? 8 * SAAT : k <= 30 ? 16 * SAAT : 36 * SAAT; };
/* Bu turda okunacak etkinlik sayfaları. Hiç okunmamışlar önce, sonra en çok gecikenler; yakın tarih daha sık. */
export function sayfaSirasi(T, ham, simdi, kac = 40, yeniKac = 70) {
  const t = istanbul(simdi), su = t.gun + 'T' + new Date(simdi + 3 * SAAT).toISOString().slice(11, 16), ilk = new Map();
  for (const e of ham) {
    if (e.tarih < t.gun || e.bitis || e.tur === 'sinema' || e.tur === 'sergi') continue;
    for (const s of e.satis || []) if (!s.via && bakilir(s.url)) { const u = temizUrl(s.url); if (!ilk.has(u) || ilk.get(u) > e.tarih) ilk.set(u, e.tarih); }
  }
  for (const [u, p] of Object.entries(T.s)) {
    const g = (p.g || []).filter(x => x.t >= t.gun).map(x => x.t).sort()[0];
    if (g && !(ilk.get(u) <= g)) ilk.set(u, g); else if (!ilk.has(u)) ilk.set(u, null);
  }
  const yeni = [], eski = [];
  for (const [u, gun] of ilk) {
    const p = T.s[u];
    if (!p?.den) { yeni.push([u, gun || '0']); continue; }
    // satış saati gelmiş ya da geçmişse beklemeden bak
    if (p.g?.some(x => x.satis && x.d === 'yakinda' && x.satis <= su) && simdi - p.den > 25 * 6e4) { eski.push([u, 99]); continue; }
    const o = (simdi - p.den) / (gun ? aralik(gun, t.gun) : 48 * SAAT);
    if (o >= 1) eski.push([u, o]);
  }
  yeni.sort((a, b) => a[1].localeCompare(b[1])); eski.sort((a, b) => b[1] - a[1]);
  const y = yeni.slice(0, yeniKac).map(x => x[0]);
  return [...eski.slice(0, Math.max(12, kac - y.length)).map(x => x[0]), ...y];
}

/* Okunan sayfayı kaydeder; yalnız bizim şehirlerin ileri tarihlerini tutar. Satışı açılanları haber olarak not eder. */
export function sayfaYaz(T, u, { ad, kat, g }, simdi) {
  const bugun = istanbul(simdi).gun, es = T.s[u] || {}, bil = site(u) === 'biletinial.com', ank = x => x.t + '|' + (x.s || '') + '|' + (x.sehir || '') + '|' + (x.mekan || ''), once = new Map((es.g || []).map(x => [ank(x), x]));
  const l = g.filter(x => x.t >= bugun && (!bil || x.sehir)).map(({ yer, ...x }) => {
    const o = once.get(ank(x)), z = { ...x, e: o?.e || Math.round(simdi / 1000) };
    for (const k of Object.keys(z)) if (z[k] == null) delete z[k];
    return z;
  });
  if (es.ad && bil) {
    const a = l.filter(x => x.d === 'var' && once.get(ank(x))?.d === 'yakinda');
    if (a.length) T.haber.unshift({ u, t: a.map(x => [x.t, x.sehir]), ts: simdi });
  }
  T.haber = T.haber.filter(h => simdi - h.ts < 8 * GUN).slice(0, 25);
  T.s[u] = { den: simdi, ts: simdi, ...(ad ? { ad } : {}), ...(kat?.length ? { kat } : {}), g: l };
}
export const okunamadi = (T, u, simdi) => { T.s[u] = { ...T.s[u], den: simdi, h: (T.s[u]?.h || 0) + 1 }; };
/* Bizim şehirlerde gösterimi kalmayan ve listelerden düşen sayfaları unutur */
export function buda(T, ham, simdi) {
  const bilinen = new Set(ham.flatMap(e => (e.satis || []).map(s => temizUrl(s.url || ''))));
  for (const [u, p] of Object.entries(T.s)) if (!bilinen.has(u) && !(p.g || []).length && p.den && simdi - (p.gor || p.den) > 10 * GUN) delete T.s[u];
}

// mekân adının ayırt edici ilk sözcükleri
const yerAd = s => norm(s || '').split(/[^a-z0-9]+/).filter(x => x.length > 3 && !/^(kultur|merkezi|sahnesi|sahne|salonu|tiyatro|tiyatrosu|kocaeli|istanbul|yalova|gebze|buyuk|center|performance|hall)$/.test(x));
const ayniAd = (o, a, y) => {
  if (o.a === a) return true;
  const [k, b] = o.a.length < a.length ? [o.a, a] : [a, o.a];
  return k.length > 4 && b.includes(k) && (k.length >= b.length / 2 || o.y.some(x => y.includes(x)));
};
const adDuzelt = s => {
  let a = s.replace(/\s+(tiyatro oyunu|çocuk tiyatro oyunu)$/i, '').trim() || s;
  if (a.length > 5 && a === a.toLocaleUpperCase('tr') && /[A-ZÇĞİÖŞÜ]{4}/.test(a)) a = a.toLocaleLowerCase('tr').replace(/(^|[\s\-(“"/])(\p{L})/gu, (m, b, h) => b + h.toLocaleUpperCase('tr'));
  return a.slice(0, 120);
};
function kurum(u, x, bilinen) {
  const b = bilinen.get(u + '|' + x.sehir); if (b) return b;
  const o = norm(x.org || ''), s = u.split('/').pop();
  if (x.sehir === 'İstanbul') {
    if (/opera-bale\//.test(u) && /idob|istanbul-dob/.test(s)) return 'İstanbul Devlet Opera ve Balesi';
    if (/istanbul devlet tiyatro/.test(o) || /-istanbul-dt$/.test(s)) return 'İstanbul Devlet Tiyatrosu';
    if (/-ibb$/.test(s) || /(ibb|istanbul buyuksehir).*sehir tiyatro/.test(o)) return 'İBB Şehir Tiyatroları';
  }
  if (x.sehir === 'Kocaeli' && (/kocaeli-(bb|sehir-tiyatro|buyuksehir)/.test(s) || /kocaeli.*sehir tiyatro/.test(o))) return 'Kocaeli Şehir Tiyatroları';
}
const tur = (u, p) => {
  const k = (p.kat || []).join('|');
  if (u.includes('/muzik/')) return /festival/i.test(k + p.ad) ? 'festival' : 'konser';
  return !u.includes('/opera-bale/') && (/stand ?up|talk show/i.test(k) || /stand[- ]?up/i.test(p.ad)) ? 'standup' : 'tiyatro';
};
const DUR = { var: 'satista', yakinda: 'yakinda', tukendi: 'tukendi' };

const yersiz = e => !e.mekan || e.mekan === e.kurum || /bilet sayfasına bak$/.test(e.mekan);
/* Elle tutulan liste ile taramayı birleştirir.
   d: listedeki etkinliklerin güncel durumu, ek: listede olmayan yeni etkinlikler */
export function derle(ham, T, simdi) {
  const bugun = istanbul(simdi).gun, d = {}, ek = [], gunler = new Map(), taze = p => p?.ts && simdi - p.ts < 72 * SAAT;
  for (const e of ham) {
    if ((e.bitis || e.tarih) < bugun) continue;
    const k = e.sehir + '|' + e.tarih; if (!gunler.has(k)) gunler.set(k, []);
    gunler.get(k).push({ a: sade(e.ad), y: yerAd(e.mekan), u: (e.satis || []).map(s => temizUrl(s.url || '')) });
    if (e.bitis || e.tur === 'sinema' || e.tur === 'sergi') continue;
    let ts = 0, mekan = '';
    const r = (e.satis || []).filter(s => !s.via && bakilir(s.url)).map(s => {
      const p = T.s[temizUrl(s.url)]; if (!taze(p)) return null;
      const z = esle(e, p.g || [], site(s.url)); if (!z) return null;
      ts = Math.max(ts, p.ts); mekan ||= (p.g || []).filter(x => x.t === e.tarih && x.sehir === e.sehir && x.mekan).map(x => x.mekan)[0] || '';
      return { site: s.site, ...z };
    }).filter(Boolean);
    const z = birlestir(r); if (!z) continue;
    const sn = new Map(); for (const x of r) for (const s of x.seans) if (s.s && (!sn.has(s.s) || s.d === 'var')) sn.set(s.s, s.d);
    const f = {}; for (const x of r) { const y = x.seans.filter(s => s.d === 'var' && s.f).map(s => s.f); if (y.length) f[x.site] = Math.min(...y); }
    d[e.id] = { d: z.durum, ts, ...(Object.keys(f).length ? { f } : {}), ...(z.satis ? { st: z.satis } : {}), ...(sn.size ? { s: [...sn].sort((a, b) => a[0].localeCompare(b[0])).map(([s, x]) => x === 'var' ? s : s + '-') } : {}), ...(yersiz(e) && mekan ? { m: mekan } : {}) };
  }
  const idler = new Set(ham.map(e => e.id)), yol = new Map(), eklenen = new Set(), bilinen = new Map(ham.filter(e => e.kurum).flatMap(e => (e.satis || []).map(s => [temizUrl(s.url || '') + '|' + e.sehir, e.kurum])));
  for (const [u, p] of Object.entries(T.s)) {
    if (!p.ad || !taze(p) || site(u) !== 'biletinial.com' || (p.kat || []).some(k => ATLA.test(k))) continue;
    const ad = adDuzelt(p.ad), a = sade(p.ad), t = tur(u, p), grup = new Map();
    for (const x of p.g) { if (x.t < bugun || !DUR[x.d]) continue; const k = x.sehir + '|' + x.t + '|' + (x.mekan || ''); if (!grup.has(k)) grup.set(k, []); grup.get(k).push(x); }
    for (const l of grup.values()) {
      const x = l[0], ayni = gunler.get(x.sehir + '|' + x.t) || [];
      const y = yerAd(x.mekan), ek_ = [x.sehir, x.t, a, x.mekan].join('|');
      if (eklenen.has(ek_) || ayni.some(o => o.u.includes(u) || ayniAd(o, a, y))) continue;
      eklenen.add(ek_);
      let id = `${kisalt(ad)}-${x.t}-${kisalt(x.sehir)}`.slice(0, 180); while (idler.has(id)) id += '-2'; idler.add(id);
      const sn = new Map(); for (const y of l) if (y.s && (!sn.has(y.s) || y.d === 'var')) sn.set(y.s, y);
      const v = l.filter(y => y.d === 'var'), f = v.map(y => y.f).filter(Boolean), st = l.map(y => y.satis).filter(Boolean).sort()[0], s = [...sn.keys()].sort(), e = Math.min(...l.map(y => y.e || simdi / 1000)), ku = kurum(u, x, bilinen);
      ek.push({
        id, ad, tur: t, sehir: x.sehir, ...(x.yaka ? { yaka: x.yaka } : {}), mekan: x.mekan || '', tarih: x.t, ...(s.length ? { saat: s[0] } : {}), ...(s.length > 1 ? { seans: s.map(q => ({ s: q, ...(sn.get(q).d === 'tukendi' ? { t: true } : {}) })) } : {}),
        durum: v.length ? 'satista' : l.some(y => y.d === 'yakinda') ? 'yakinda' : 'tukendi', ...(st && !v.length ? { satisTarihi: st } : {}),
        satis: [{ site: 'Biletinial', url: u, ...(f.length ? { fiyat: Math.min(...f) } : {}) }], ...(ku ? { kurum: ku } : {}), ...((p.kat || []).some(k => /çocuk|kukla/i.test(k)) ? { cocuk: true } : {}),
        eklenme: new Date(e * 1000).toISOString(), ...(e * 1000 - T.bas < 48 * SAAT ? { ilk: true } : {})
      });
      yol.set(u + '|' + x.t + '|' + x.sehir, id);
    }
  }
  const hepsi = [...ham.map(e => d[e.id] ? uygula(e, d[e.id]) : e), ...ek];
  const haber = T.haber.map(h => {
    const p = T.s[h.u]; if (!p?.ad) return null;
    const et = h.t.filter(([t]) => t >= bugun).map(([t, s]) => yol.get(h.u + '|' + t + '|' + s) || ham.find(e => e.tarih === t && e.sehir === s && (e.satis || []).some(q => temizUrl(q.url || '') === h.u))?.id).filter(Boolean);
    return et.length ? { id: 'sn-' + h.ts + '-' + kisalt(p.ad).slice(0, 40), tip: 'satis', baslik: adDuzelt(p.ad) + ' satışa çıktı', metin: `Biletinial’da ${et.length > 1 ? et.length + ' gösterimin' : 'gösterimin'} biletleri satışta.`, etkinlik: [...new Set(et)].slice(0, 6), ts: new Date(h.ts).toISOString() } : null;
  }).filter(Boolean);
  return { d, ek, haber, hepsi };
}
/* Güncel durumu tek etkinliğe işler (uygulama da aynı kuralı kullanır) */
export function uygula(e, c) {
  const z = { ...e, durum: c.d };
  if (c.st && c.d === 'yakinda') z.satisTarihi = c.st;
  if (c.m && yersiz(e)) z.mekan = c.m;
  if (c.s?.length) {
    const s = c.s.map(x => ({ s: x.slice(0, 5), ...(x.endsWith('-') ? { t: true } : {}) }));
    if (!e.saat && !e.seans) { z.saat = s[0].s; if (s.length > 1) z.seans = s; }
    else if (e.seans) z.seans = e.seans.map(q => { const v = s.find(y => y.s === q.s); if (!v) return q; const { t, ...k } = q; return v.t ? { ...k, t: true } : k; });
  }
  if (c.f) z.satis = (e.satis || []).map(q => c.f[q.site] && !q.via ? { ...q, fiyat: c.f[q.site] } : q);
  return z;
}
