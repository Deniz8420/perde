import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import { SITELER, baslik } from '../functions/sayfa.mjs';
import { bos, baglar, turler, listeSirasi, sayfaSirasi, sayfaYaz, derle, uygula, KOK } from '../functions/tarama.mjs';
import { hesapla } from '../functions/mantik.mjs';
const T_ = s => Date.parse(s + '+03:00');
const seans = (ay, gun, sehir, gunad, saat, mekan, son, org = 'X Tiyatrosu') => `<div><span>${ay}</span><span>${gun}</span></div><div>${sehir}</div><span>${gunad}</span><span>&#xB7;</span><span>${saat}</span><button aria-label="Seans Linkini Kopyala"><svg><path/></svg></button><div class="vl"><span><a href="/tr-tr/mekan/a-b -2" >${mekan}</a></span></div><div class="td">Organizasyon: ${org}</div>${son}`;
const yer = f => `<small>Başlangıç Fiyatı</small><b>${f} <em>₺</em></b><button>BİLETİNİ AL</button><button>Bilet Fiyatları</button>`;
const sayfa = (ad, kat, ic) => `<html><h1 class="hero-v3__title">${ad}</h1><div>${kat.map(k => `<a class="yds_genres_link" data-type="49" href="">${k}</a>`).join('')}</div><button>BİLETİNİ AL</button><h2>Bilet ve Seanslar</h2><p>4 şehirde</p><button>Kocaeli</button>${ic}<div>Kurumsal</div></html>`;
const SH = sayfa('Sherlock Holmes Baskerville&#39;lerin K&#246;peği', ['Komedi'], '<h3>Aralık 2026</h3><i>1 seans</i>' + seans('ARA', 24, '<b>Bugün</b><b>Kocaeli</b>', 'Perşembe', '20:00', 'Fikir Sanat Tiyatrosu', yer('672')) + '<h3>Ocak 2027</h3><i>3 seans</i>' + seans('OCA', 16, 'İstanbul Anadolu', 'Cumartesi 2027', '20:00', 'Yaşar Kemal K&#252;lt&#252;r Merkezi (Maltepe)', yer('1.560')) + seans('OCA', 16, 'İstanbul Anadolu', 'Cumartesi 2027', '15:00', 'Yaşar Kemal K&#252;lt&#252;r Merkezi (Maltepe)', '<b>TÜKENDİ</b>') + seans('OCA', 20, 'Tekirdağ', 'Çarşamba 2027', '20:00', 'Kocaeli Sahnesi', yer('5')));
const U = KOK + 'tiyatro/sherlock-holmes-', simdi = T_('2026-12-24T10:00');
const H = (o = {}) => ({ id: 'h', ad: 'Başka Oyun', tur: 'tiyatro', sehir: 'Kocaeli', mekan: '', tarih: '2026-12-24', durum: 'satista', satis: [{ site: 'Biletinial', url: KOK + 'tiyatro/baska' }], ...o });
const oku = (T, u, h, z = simdi) => sayfaYaz(T, u, { ...baslik(h), g: SITELER['biletinial.com'](h, '2026-12-24') }, z);

test('sayfadan şehir, mekân, saat, fiyat', () => {
  const T = bos(simdi); oku(T, U, SH); const g = T.s[U].g;
  assert.equal(T.s[U].ad, "Sherlock Holmes Baskerville'lerin Köpeği"); assert.equal(g.length, 3);
  assert.deepEqual({ ...g[0], e: 0 }, { t: '2026-12-24', s: '20:00', d: 'var', f: 672, sehir: 'Kocaeli', mekan: 'Fikir Sanat Tiyatrosu', org: 'X Tiyatrosu', e: 0 });
  assert.equal(g[1].mekan, 'Yaşar Kemal Kültür Merkezi (Maltepe)'); assert.equal(g[1].f, 1560);
});
test('listede olmayanı ekler, olanı günceller', () => {
  const T = bos(simdi); oku(T, U, SH);
  let r = derle([H()], T, simdi); assert.equal(r.ek.length, 2);
  assert.deepEqual(r.ek[0], { id: 'sherlock-holmes-baskervillelerin-kopegi-2026-12-24-kocaeli', ad: "Sherlock Holmes Baskerville'lerin Köpeği", tur: 'tiyatro', sehir: 'Kocaeli', mekan: 'Fikir Sanat Tiyatrosu', tarih: '2026-12-24', saat: '20:00', durum: 'satista', satis: [{ site: 'Biletinial', url: U, fiyat: 672 }], eklenme: new Date(simdi).toISOString(), ilk: true });
  assert.deepEqual(r.ek[1].seans, [{ s: '15:00', t: true }, { s: '20:00' }]); assert.equal(r.ek[1].durum, 'satista'); assert.equal(r.ek[1].yaka, 'Anadolu');
  // aynı bilet sayfası ya da aynı ad varsa ikinci kez eklenmez; saat ve mekân tamamlanır
  r = derle([H({ satis: [{ site: 'Biletinial', url: U + '?a=1', fiyat: 100 }], durum: 'tukendi' })], T, simdi); assert.equal(r.ek.length, 1);
  assert.deepEqual(r.hepsi[0], { ...H(), satis: [{ site: 'Biletinial', url: U + '?a=1', fiyat: 672 }], durum: 'satista', saat: '20:00', mekan: 'Fikir Sanat Tiyatrosu' });
  assert.equal(derle([H({ ad: 'SHERLOCK HOLMES: Baskerville’lerin Köpeği', satis: [] })], T, simdi).ek.length, 1);
  assert.equal(derle([H({ ad: 'Sherlock', satis: [] })], T, simdi).ek.length, 2); // yeterince benzemiyor
  assert.equal(derle([H({ tarih: '2026-12-25', kurum: 'K Tiyatrosu', satis: [{ site: 'Biletinial', url: U }] })], T, simdi).ek[0].kurum, 'K Tiyatrosu');
  for (const m of ['K Tiyatrosu', 'Salon için bilet sayfasına bak', 'Belli Sahne']) assert.equal(derle([H({ kurum: 'K Tiyatrosu', mekan: m, satis: [{ site: 'Biletinial', url: U }] })], T, simdi).hepsi[0].mekan, m[0] === 'B' ? m : 'Fikir Sanat Tiyatrosu');
  // eski bilgi kullanılmaz
  assert.equal(derle([H()], T, simdi + 73 * 36e5).ek.length, 0);
});
test('tür, kurum, atölye, büyük harf', () => {
  const T = bos(simdi), s = (u, ad, kat, org) => oku(T, KOK + u, sayfa(ad, kat, '<h3>Ocak 2027</h3>' + seans('OCA', 9, 'İstanbul Avrupa', 'Cumartesi 2027', '20:30', 'S', yer('50'), org)));
  s('tiyatro/a-1', 'KOMİK GECE', ['Stand up']); s('tiyatro/b-istanbul-dt', 'Park', ['Dram'], 'İstanbul Devlet Tiyatrosu'); s('muzik/c-1', 'Mum Yapımı', ['Atölye']); s('muzik/d-1', 'Duman', ['Rock']); s('opera-bale/e-idob-akm', 'Faust', ['Opera'], 'Devlet Opera ve Balesi'); s('tiyatro/f-1', 'Kırmızı Balon Tiyatro Oyunu', ['Çocuk Oyunu']);
  const r = derle([H()], T, simdi).ek; assert.deepEqual(r.map(e => [e.ad, e.tur, e.kurum, e.cocuk]), [['Komik Gece', 'standup', undefined, undefined], ['Park', 'tiyatro', 'İstanbul Devlet Tiyatrosu', undefined], ['Duman', 'konser', undefined, undefined], ['Faust', 'tiyatro', 'İstanbul Devlet Opera ve Balesi', undefined], ['Kırmızı Balon', 'tiyatro', undefined, true]]);
});
test('satış açılınca haber', () => {
  const T = bos(simdi), p = son => sayfa('Yeni Oyun', ['Dram'], '<h3>Ocak 2027</h3>' + seans('OCA', 9, 'İstanbul Avrupa', 'Cumartesi 2027', '20:30', 'S', son)), u = KOK + 'tiyatro/yeni';
  oku(T, u, p("<b>26 Aralık Cumartesi 10:10'da satışa açılacak</b><b>Yakında</b>"));
  let r = derle([H()], T, simdi); assert.equal(r.ek[0].durum, 'yakinda'); assert.equal(r.ek[0].satisTarihi, '2026-12-26T10:10'); assert.equal(r.haber.length, 0);
  const s2 = T_('2026-12-26T10:37'); assert.deepEqual(sayfaSirasi(T, [H()], s2).filter(x => x === u), [u]);
  oku(T, u, p(yer('400')), s2); r = derle([H()], T, s2); assert.equal(r.haber.length, 1); assert.equal(r.haber[0].baslik, 'Yeni Oyun satışa çıktı'); assert.deepEqual(r.haber[0].etkinlik, [r.ek[0].id]); assert.equal(r.ek[0].ilk, true);
  const a = { takip: { [r.ek[0].id]: 1 }, kelime: [], ilk: '2026-12-20T00:00:00Z', gor: { [r.ek[0].id]: { d: 'yakinda', f: null } } };
  assert.match(hesapla(a, r.hepsi, s2).bildirimler[0].baslik, /Satış açıldı: Yeni Oyun/);
});
test('sıra: önce okunmamışlar, yakın tarih sık, liste aralıkları', () => {
  const T = bos(simdi); assert.equal(listeSirasi(T, simdi, 99).length, 13); T.kat.tiyatro = ['49', '71']; for (const u of listeSirasi(T, simdi, 99)) T.liste[u] = simdi;
  assert.equal(listeSirasi(T, simdi + 5 * 36e5).length, 0); assert.equal(listeSirasi(T, simdi + 7 * 36e5, 99).length, 13); assert.equal(listeSirasi(T, simdi + 25 * 36e5, 99).length, 15);
  oku(T, U, SH); T.s[KOK + 'tiyatro/hic'] = { gor: simdi };
  assert.deepEqual(sayfaSirasi(T, [H()], simdi), [KOK + 'tiyatro/hic', KOK + 'tiyatro/baska']);
  delete T.s[KOK + 'tiyatro/hic']; assert.deepEqual(sayfaSirasi(T, [H()], simdi + 4 * 36e5), [U, KOK + 'tiyatro/baska']);
  assert.deepEqual(baglar('<a href="/tr-tr/tiyatro/istanbul"></a><a href="/tr-tr/tiyatro/x-y"></a><a href="/tr-tr/tiyatro/x-y"></a><a href="/tr-tr/spor/z"></a><a href="/tr-tr/muzik/koray-avci-jj"></a>'), ['tiyatro/x-y', 'muzik/koray-avci-jj']);
  assert.deepEqual(turler('<button data-ids="191" a="b">At&#246;lye</button><button data-ids="86">Caz</button>'), ['86']);
});
test('uçtan uca: tarama ve api', async () => {
  const M = new Map(), st = { get: async k => M.has(k) ? structuredClone(M.get(k)) : null, setJSON: async (k, v) => { M.set(k, structuredClone(v)); } };
  mock.module('@netlify/blobs', { namedExports: { getStore: () => st } });
  mock.timers.enable({ apis: ['Date'], now: simdi });
  const say = {}; let calisan = 0, encok = 0;
  mock.method(globalThis, 'fetch', async u => {
    say[u] = (say[u] || 0) + 1; calisan++; encok = Math.max(encok, calisan); await new Promise(r => setImmediate(r)); calisan--;
    const ver = h => ({ ok: true, url: u, text: async () => h, json: async () => JSON.parse(h) });
    if (u.includes('data.json')) return ver(JSON.stringify({ katalog: [{ items: Object.fromEntries(Array.from({ length: 60 }, (_, i) => ['k' + i, H({ id: 'k' + i, satis: [] })])) }] }));
    if (u === KOK + 'tiyatro/kocaeli') return ver('<a href="/tr-tr/tiyatro/sherlock-holmes-">x</a><a href="/tr-tr/tiyatro/bozuk">x</a>');
    if (u === U) return ver(SH); if (u.endsWith('/bozuk')) return { ok: false, status: 500 };
    return ver('<html></html>');
  });
  const { tur } = await import('../functions/tara.mjs'), { default: durum } = await import('../functions/durum.mjs');
  assert.deepEqual(await (await durum(new Request('https://x/api/durum'))).json(), { ts: 0, d: {}, ek: [], haber: [] });
  let n = await tur(); assert.equal(n.liste, 8); n = await tur(); assert.ok(encok <= 3); assert.equal(n.hata + M.get('tara').s[KOK + 'tiyatro/bozuk'].h, n.hata + 1);
  const r = await (await durum(new Request('https://x/api/durum'))).json(); assert.equal(r.ek.length, 2); assert.equal(r.ts, simdi); assert.equal(say[U], 1);
});
test('uygula: seans tükenmesi', () => {
  assert.deepEqual(uygula(H({ saat: '15:00', seans: [{ s: '15:00' }, { s: '20:00', t: true }] }), { d: 'satista', s: ['15:00-', '20:00'] }).seans, [{ s: '15:00', t: true }, { s: '20:00' }]);
});
