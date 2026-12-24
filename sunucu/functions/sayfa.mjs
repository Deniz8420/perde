// Bilet sayfasının metninden gösterim gösterim yer durumunu ve en düşük fiyatı okur. Ağ yok, tek başına test edilir.
const AYLAR = ['ocak', 'şubat', 'mart', 'nisan', 'mayıs', 'haziran', 'temmuz', 'ağustos', 'eylül', 'ekim', 'kasım', 'aralık'];
const KISA = ['oca', 'şub', 'mar', 'nis', 'may', 'haz', 'tem', 'ağu', 'eyl', 'eki', 'kas', 'ara'];
const kck = s => s.toLocaleLowerCase('tr').replace(/i̇/g, 'i');
const VARLIK = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: '’', lsquo: '‘', bull: '•', middot: '·', ccedil: 'ç', Ccedil: 'Ç', ouml: 'ö', Ouml: 'Ö', uuml: 'ü', Uuml: 'Ü' };
export const coz = s => s.replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&([a-z]+);/gi, (m, n) => VARLIK[n] ?? m);
export const satirlar = html => coz(html.replace(/<a\b[^>]*href="\/tr-tr\/mekan\/[^"]*"[^>]*>([^<]*)<\/a>/g, '\n⌂$1\n').replace(/<!--[\s\S]*?-->/g, '').replace(/<(script|style|svg|noscript|template)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, '\n')).split('\n').map(x => x.replace(/\s+/g, ' ').trim()).filter(Boolean);
const iki = n => String(n).padStart(2, '0');
const para = s => { const m = s.match(/(\d{1,3}(?:\.\d{3})+|\d+)(?:,\d+)?\s*(?:₺|TL)/i); return m ? +m[1].replace(/\./g, '') : null; };
// yıl yazmayan tarihlerde bugünden sonraki ilk uygun yıl
const tamTarih = (ay, gun, bugun) => { const y = +bugun.slice(0, 4), t = `${y}-${iki(ay + 1)}-${iki(gun)}`; return t >= bugun ? t : `${y + 1}-${iki(ay + 1)}-${iki(gun)}`; };
/* Gösterimin satırlarında ilk görülen kesin ifade geçerlidir; sayfanın başka yerindeki düğmeler karışmasın. */
function durum(d, bugun) {
  let satis = null;
  for (const x of d.slice(0, 30)) {
    const k = kck(x), a = k.match(/^(\d{1,2}) (\S+)(?: (?:pazartesi|salı|çarşamba|perşembe|cuma|cumartesi|pazar))? (\d\d)[:.](\d\d).{0,4} satışa açılacak/);
    if (a && AYLAR.includes(a[2])) satis = tamTarih(AYLAR.indexOf(a[2]), +a[1], bugun) + 'T' + a[3] + ':' + a[4];
    if (/^(hemen )?(biletini al|bilet al|biletler)$/.test(k)) return { d: 'var' };
    if (/^(biletler )?(tükendi|tükenmiştir)!?$/.test(k)) return { d: 'tukendi' };
    if (/^yakında$/.test(k) || /satışa açılacak/.test(k) && k.length < 80 && !satis) return { d: 'yakinda', satis };
  }
  return { d: satis ? 'yakinda' : null, satis };
}

function biletinial(l, bugun) {
  const r = []; let b = l.findIndex(x => kck(x) === 'bilet ve seanslar'); if (b < 0) return r;
  let yil = null, bas = [];
  for (let i = b; i < l.length; i++) {
    const a = kck(l[i]).match(/^(\S+) (20\d\d)$/);
    if (a && AYLAR.includes(a[1])) { yil = +a[2]; bas.push([i, null]); continue; }
    const k = KISA.indexOf(kck(l[i]));
    if (k >= 0 && /^\d{1,2}$/.test(l[i + 1] || '')) bas.push([i, yil ? `${yil}-${iki(k + 1)}-${iki(l[i + 1])}` : tamTarih(k, l[i + 1], bugun)]);
    if (kck(l[i]) === 'kurumsal') { bas.push([i, null]); break; }
  }
  bas.forEach(([i, t], n) => {
    if (!t) return;
    const d = l.slice(i, bas[n + 1]?.[0] ?? i + 40), m = kck(d.join(' ')), s = d.find(x => /^\d\d:\d\d$/.test(x));
    const f = d.findIndex(x => kck(x) === 'başlangıç fiyatı');
    const c = d.slice(2, 8).find(x => /^(İstanbul( Avrupa| Anadolu)?|Kocaeli|Yalova)$/.test(x)), mek = d.find(x => x[0] === '⌂'), org = d.find(x => x.startsWith('Organizasyon:'));
    r.push({ t, s: s || null, ...durum(d, bugun), f: f >= 0 ? para(d.slice(f + 1, f + 4).join(' ') + ' ₺') : null, yer: m, ...(c ? { sehir: c.split(' ')[0], ...(c.includes(' ') ? { yaka: c.split(' ')[1] } : {}) } : {}), ...(mek ? { mekan: mek.slice(1).trim() } : {}), ...(org ? { org: org.slice(13).trim() } : {}) });
  });
  return r;
}
// Biletinial etkinlik sayfasının adı ve türleri
export const baslik = html => ({
  ad: coz((/<h1[^>]*>([\s\S]*?)<\/h1>/.exec(html)?.[1] || '').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim(),
  kat: [...html.matchAll(/class="yds_genres_link"[^>]*>([^<]+)</g)].map(m => coz(m[1]).trim())
});

// "23 Aralık Çarşamba, 20:00"
function tarihSatirli(l, bugun) {
  const tum = l.join('\n'), re = /(?:^|\n)(\d{1,2})\s+([A-Za-zÇĞİÖŞÜçğıöşü]+)(?:\s+(20\d\d))?,?\s+(?:Pazartesi|Salı|Çarşamba|Perşembe|Cuma|Cumartesi|Pazar)[\s,•·]+(\d\d:\d\d)/g;
  const m = [...tum.matchAll(re)], r = [];
  m.forEach((x, n) => {
    const ay = AYLAR.indexOf(kck(x[2])); if (ay < 0) return;
    const d = tum.slice(x.index, m[n + 1]?.index ?? x.index + 400);
    const s = kck(d);
    r.push({ t: x[3] ? `${x[3]}-${iki(ay + 1)}-${iki(x[1])}` : tamTarih(ay, +x[1], bugun), s: x[4], ...durum(d.split('\n'), bugun), f: para(d), yer: s });
  });
  return r;
}

// Yapılandırılmış veri: yalnız tarih ve durum ikisi de açıkça yazıyorsa
function jsonld(html) {
  const r = [];
  const gez = o => {
    if (Array.isArray(o)) return o.forEach(gez);
    if (!o || typeof o !== 'object') return;
    if (/Event$/.test([].concat(o['@type'] || []).join(' ')) && /^20\d\d-\d\d-\d\d/.test(o.startDate || '')) {
      const t = [].concat(o.offers || []), a = t.map(x => String(x.availability || '')).filter(Boolean), f = t.map(x => +(x.lowPrice ?? x.price)).filter(x => x > 0);
      const z = /T.*(Z|[+-]\d\d:?\d\d)$/.test(o.startDate) ? new Date(Date.parse(o.startDate) + 3 * 36e5).toISOString() : o.startDate;
      if (a.length) r.push({ t: z.slice(0, 10), s: /T(\d\d:\d\d)/.exec(z)?.[1]?.replace(/^00:00$/, '') || null, d: a.every(x => /SoldOut|OutOfStock/.test(x)) ? 'tukendi' : a.some(x => /InStock|LimitedAvailability/.test(x)) ? 'var' : null, f: f.length ? Math.min(...f) : null, yer: kck(JSON.stringify(o.location || '')) });
    }
    Object.values(o).forEach(gez);
  };
  for (const m of html.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) try { gez(JSON.parse(m[1])); } catch { }
  return r;
}

export const SITELER = {
  'biletinial.com': (h, b) => biletinial(satirlar(h), b),
  'sehirtiyatrolari.ibb.istanbul': (h, b) => tarihSatirli(satirlar(h), b),
  'bugece.co': h => jsonld(h), 'iticket.com.tr': h => jsonld(h), 'biletevo.com': h => jsonld(h)
};
export const site = u => { try { const x = new URL(u); return x.protocol === 'https:' ? x.hostname.replace(/^www\./, '') : ''; } catch { return ''; } };
// yalnız tek etkinliğin sayfası; şehir ya da arama listeleri değil
export const bakilir = u => { const h = site(u); return !!SITELER[h] && (h !== 'biletinial.com' || !u.includes('/mekan/')); };

const SEHIR = { 'İstanbul': /istanbul/, 'Kocaeli': /kocaeli|izmit|gebze|darıca|çayırova|gölcük|körfez/, 'Yalova': /yalova/ };
/* Etkinliğin o günkü gösterimlerini seçer. Emin değilse null döner. */
export function esle(e, g, h) {
  let l = g.filter(x => x.t === e.tarih);
  if (h === 'biletinial.com') l = l.filter(x => x.sehir ? x.sehir === e.sehir : SEHIR[e.sehir]?.test(x.yer || ''));
  if (!l.length) return null;
  const bil = e.seans?.map(x => x.s) || (e.saat ? [e.saat] : []);
  if (bil.length && l.some(x => bil.includes(x.s))) l = l.filter(x => bil.includes(x.s));
  else if (bil.length && l.every(x => x.s)) return null; // saatler tutmuyor: başka bir gösterim olabilir
  // aynı saatin birden çok satırı (ayakta, koltuklu) tek gösterim sayılır
  const s = new Map();
  for (const x of l) {
    const o = s.get(x.s);
    if (!o) s.set(x.s, { s: x.s, d: x.d, f: x.f, ...(x.satis ? { satis: x.satis } : {}) });
    else { if (x.d === 'var' && o.d !== 'var') Object.assign(o, { d: 'var', f: x.f }); else if (x.d === 'var') { o.f = Math.min(o.f ?? 1e9, x.f ?? 1e9); if (o.f === 1e9) o.f = null; } else if (!x.d && o.d === 'tukendi') o.d = null; }
  }
  const z = [...s.values()].sort((a, b) => String(a.s).localeCompare(b.s));
  const var_ = z.some(x => x.d === 'var');
  if (!var_ && z.some(x => !x.d)) return null;
  return { durum: var_ ? 'satista' : z.some(x => x.d === 'yakinda') ? 'yakinda' : 'tukendi', seans: z };
}

/* Aynı etkinliğin birden çok sitedeki sonucunu tek sonuca indirir. */
export function birlestir(l) {
  if (!l.length) return null;
  const f = l.flatMap(x => x.seans).filter(x => x.d === 'var' && x.f).map(x => x.f);
  const satis = l.flatMap(x => x.seans).map(x => x.satis).filter(Boolean).sort()[0];
  return { durum: ['satista', 'yakinda', 'tukendi'].find(d => l.some(x => x.durum === d)), ...(satis ? { satis } : {}), fiyat: f.length ? Math.min(...f) : null, siteler: l };
}
