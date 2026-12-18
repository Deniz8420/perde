// node --experimental-test-module-mocks --test test/
import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import { createECDH, randomBytes } from 'node:crypto';
import * as gercek from 'web-push';
import { hesapla, temizle, istanbul, isle, sira } from '../functions/mantik.mjs';

import { SITELER, esle } from '../functions/sayfa.mjs';
const T = s => Date.parse(s + '+03:00');
const e = (o = {}) => ({ id: 'x', ad: 'Oyun', tur: 'tiyatro', sehir: 'İstanbul', mekan: 'Sahne', tarih: '2027-01-10', saat: '20:30', durum: 'satista', satis: [{ fiyat: 500 }], ilk: true, ...o });
const a = (o = {}) => ({ takip: { x: 1 }, kelime: [], ilk: '2026-12-18T10:00:00Z', ...o });
const bas = r => r.bildirimler.map(b => b.baslik);

test('İstanbul saati', () => assert.deepEqual(istanbul(Date.parse('2026-12-18T22:30:00Z')), { gun: '2026-12-19', saat: 1, dk: 90 }));
test('ilk turda bildirim yok, sonra değişimler', () => {
  let r = hesapla(a(), [e({ durum: 'yakinda' })], T('2026-12-20T12:00')); assert.deepEqual(bas(r), []);
  r = hesapla(r.a, [e()], T('2026-12-20T13:00')); assert.deepEqual(bas(r), ['Satış açıldı: Oyun']);
  r = hesapla(r.a, [e()], T('2026-12-20T13:15')); assert.deepEqual(bas(r), []); assert.equal(r.degisti, false);
  r = hesapla(r.a, [e({ satis: [{ fiyat: 400 }] })], T('2026-12-20T14:00')); assert.match(bas(r)[0], /Fiyat düştü/);
  r = hesapla(r.a, [e({ durum: 'tukendi' })], T('2026-12-20T15:00')); assert.match(bas(r)[0], /tükendi/);
  r = hesapla(r.a, [e()], T('2026-12-20T16:00')); assert.match(bas(r)[0], /Yeniden yer/);
});
test('gece bekler, sabah gelir', () => {
  let r = hesapla(a(), [e({ durum: 'yakinda' })], T('2026-12-20T12:00'));
  r = hesapla(r.a, [e()], T('2026-12-21T02:00')); assert.deepEqual(bas(r), []);
  r = hesapla(r.a, [e()], T('2026-12-21T08:00')); assert.equal(bas(r).length, 1);
});
test('satış saati hatırlatması bir kez', () => {
  const x = [e({ durum: 'yakinda', satisTarihi: '2026-12-20T10:10' })];
  let r = hesapla(a(), x, T('2026-12-20T09:30')); assert.deepEqual(bas(r), []);
  r = hesapla(r.a, x, T('2026-12-20T09:45')); assert.deepEqual(bas(r), ['Satış 10.10’da açılıyor']);
  r = hesapla(r.a, x, T('2026-12-20T10:00')); assert.deepEqual(bas(r), []);
});
test('yarınki oyun', () => {
  let r = hesapla(a(), [e()], T('2027-01-09T18:00')); assert.deepEqual(bas(r), ['Yarın: Oyun']);
  r = hesapla(r.a, [e()], T('2027-01-09T18:15')); assert.deepEqual(bas(r), []);
});
test('takip edilen ad', () => {
  const k = a({ takip: {}, kelime: ['Cem Adrian'] });
  let r = hesapla(k, [e({ ad: 'CEM ADRİAN', ilk: undefined, eklenme: '2026-12-20T12:00:00+03:00' })], T('2026-12-20T12:30'));
  assert.deepEqual(bas(r), ['Yeni eklendi: CEM ADRİAN']);
  assert.deepEqual(bas(hesapla(k, [e({ ad: 'Cem Adrian' })], T('2026-12-20T12:30'))), []);
});
test('çok gelişme tek bildirimde', () => {
  const l = [1, 2, 3, 4, 5].map(i => e({ id: 'x' + i, ad: 'Oyun ' + i, durum: 'yakinda' }));
  let r = hesapla(a({ takip: Object.fromEntries(l.map(x => [x.id, 1])) }), l, T('2026-12-20T12:00'));
  r = hesapla(r.a, l.map(x => ({ ...x, durum: 'satista' })), T('2026-12-20T13:00')); assert.deepEqual(bas(r), ['Perde’de 5 gelişme']);
});

const sp = (...x) => x.map(y => `<span>${y}</span>`).join('');
test('biletinial sayfası', () => {
  const h = '<h1>Kelimeler tükendi</h1>' + sp('Biletini al', 'Bilet ve Seanslar', 'Aralık 2026', '2 seans', 'ARA', '29', 'Son 4 Bilet', 'İstanbul Avrupa', 'Salı', '&#xB7;', '18:00', 'Sahne', 'Başlangıç Fiyatı', '1.120,01', '₺', 'BİLETİNİ AL', 'ARA', '29', 'Ankara', 'Salı', '·', '18:00', 'Sahne', 'TÜKENDİ', 'ARA', '30', 'İstanbul Anadolu', '·', '20:00', 'TÜKENDİ', 'Ocak 2027', 'OCA', '2', 'İstanbul Avrupa', '·', '18:00', 'Sahne', "20 Aralık Pazar 10:10'da satışa açılacak", 'Yakında', 'Etkinlik Giriş Kodu', 'BİLETİNİ AL');
  const g = SITELER['biletinial.com'](h, '2026-12-18'), b = (t, o) => esle(e({ tarih: t, saat: undefined, ...o }), g, 'biletinial.com');
  assert.deepEqual(b('2026-12-29'), { durum: 'satista', seans: [{ s: '18:00', d: 'var', kalan: 4, f: 1120 }] });
  assert.equal(b('2026-12-30').durum, 'tukendi');
  assert.deepEqual(b('2027-01-02'), { durum: 'yakinda', seans: [{ s: '18:00', d: 'yakinda', kalan: null, f: null, satis: '2026-12-20T10:10' }] });
  assert.equal(b('2026-12-29', { sehir: 'Yalova' }), null); assert.equal(b('2026-12-28'), null); assert.equal(b('2026-12-29', { saat: '21:00' }), null);
});
test('şehir tiyatroları ve yapılandırılmış veri', () => {
  const g = SITELER['sehirtiyatrolari.ibb.istanbul'](sp('26 Aralık Cumartesi, 15:00', 'Sahne.', 'Tükendi', '26 Aralık Cumartesi, 20:00', 'Sahne.', 'Hemen Biletini Al', '02 Ocak Cumartesi, 15:00', 'Sahne', 'Tükendi'), '2026-12-18');
  const r = esle(e({ tarih: '2026-12-26', seans: [{ s: '15:00' }, { s: '20:00' }] }), g, 'x'); assert.equal(r.durum, 'satista'); assert.deepEqual(r.seans.map(x => x.d), ['tukendi', 'var']);
  assert.equal(esle(e({ tarih: '2027-01-02', saat: '15:00' }), g, 'x').durum, 'tukendi');
  const j = a => SITELER['iticket.com.tr'](`<script type="application/ld+json">${JSON.stringify({ '@type': 'MusicEvent', startDate: '2027-01-10T17:30:00+00:00', offers: { availability: 'https://schema.org/' + a, price: '500' } })}</script>`);
  assert.deepEqual(j('SoldOut')[0].s, '20:30'); assert.equal(esle(e(), j('SoldOut'), 'x').durum, 'tukendi'); assert.equal(esle(e(), j('InStock'), 'x').durum, 'satista'); assert.equal(esle(e(), j('PreOrder'), 'x'), null);
});
test('bakma sırası ve işleme', () => {
  const s = T('2026-12-20T10:15'), l = [e({ id: 'a' }), e({ id: 'b', durum: 'yakinda', satisTarihi: '2026-12-20T10:10' }), e({ id: 'c' })], k = [{ takip: { a: 1, b: 1 } }];
  assert.deepEqual(sira(k, l, { a: { den: s - 6e5 }, b: { den: s - 6e5 } }, s).map(x => x.id), ['b']);
  assert.deepEqual(sira(k, l, {}, s).map(x => x.id), ['b', 'a']);
  assert.equal(isle(l, { a: { d: 'tukendi', ts: s } }, s)[0].durum, 'tukendi'); assert.equal(isle(l, { a: { d: 'tukendi', ts: s - 27 * 36e5 } }, s)[0].durum, 'satista');
});

const ec = createECDH('prime256v1'); ec.generateKeys();
const sub = { endpoint: 'https://web.push.apple.com/QAbc', keys: { p256dh: ec.getPublicKey('base64url'), auth: randomBytes(16).toString('base64url') } };
test('abonelik temizliği', () => {
  assert.ok(temizle({ sub, takip: ['a-b', 'KÖTÜ'], kelime: ['Duman'] }).takip['a-b']);
  for (const u of ['http://web.push.apple.com/a', 'https://evil.com/push.apple.com/', 'https://169.254.169.254/', 'https://xpush.apple.com/a', 'https://web.push.apple.com@evil.com/'])
    assert.equal(temizle({ sub: { ...sub, endpoint: u } }), null, u);
});
test('uçtan uca: abone ol, dene, gönder, sil', async () => {
  const M = new Map(), st = { get: async k => M.has(k) ? structuredClone(M.get(k)) : null, setJSON: async (k, v, o) => { if (o?.onlyIfNew && M.has(k)) return; M.set(k, structuredClone(v)); }, delete: async k => M.delete(k), list: async ({ prefix }) => ({ blobs: [...M.keys()].filter(k => k.startsWith(prefix)).map(key => ({ key })) }) };
  mock.module('@netlify/blobs', { namedExports: { getStore: () => st } });
  const giden = []; let kod = 0;
  mock.module('web-push', { namedExports: { ...gercek, sendNotification: async (s, y, o) => { const r = gercek.generateRequestDetails(s, y, o); assert.ok(r.body.length > 50); if (kod) throw Object.assign(new Error('x'), { statusCode: kod }); giden.push(JSON.parse(y)); } } });
  const { default: abone } = await import('../functions/abone.mjs'), { default: gonder } = await import('../functions/gonder.mjs');
  const is = (m, g) => abone(new Request('https://x/api/abone', { method: m, body: g && JSON.stringify(g) }));
  assert.equal((await (await is('GET')).json()).anahtar.length, 87);
  assert.equal((await is('POST', { sub, takip: ['x'], kelime: [], deneme: true })).status, 200);
  assert.equal(giden.pop().baslik, 'Bildirimler çalışıyor');
  assert.equal((await is('POST', { sub: { ...sub, keys: { ...sub.keys, auth: randomBytes(16).toString('base64url') } } })).status, 403);
  assert.equal((await is('POST', { sub: { endpoint: 'https://evil.com/' } })).status, 400);
  let d = 'yakinda'; const dolgu = Array.from({ length: 60 }, (_, i) => e({ id: 'd' + i }));
  mock.method(globalThis, 'fetch', async u => Response.json({ katalog: [{ items: Object.fromEntries([e({ durum: d, tarih: '2027-06-01' }), ...dolgu].map(x => [x.id, x])) }] }));
  mock.timers.enable({ apis: ['Date'], now: T('2026-12-20T12:00') });
  const gonder_ = async () => { mock.timers.tick(15 * 6e4); await gonder(); };
  await gonder_(); assert.equal(giden.length, 0);
  d = 'satista'; kod = 500; await gonder_(); kod = 0; await gonder_(); assert.equal(giden.length, 1); assert.equal(giden[0].id, 'x');
  await gonder_(); assert.equal(giden.length, 1);
  d = 'tukendi'; kod = 410; await gonder_(); assert.equal([...M.keys()].filter(k => k.startsWith('abone/')).length, 0);
  kod = 0; await is('POST', { sub, takip: ['x'] }); assert.equal((await is('DELETE', { sub })).status, 200);
  assert.deepEqual([...M.keys()].sort(), ['canli', 'vapid']);
});
