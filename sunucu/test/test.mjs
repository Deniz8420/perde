// node --experimental-test-module-mocks --test test/
import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import { createECDH, randomBytes } from 'node:crypto';
import * as gercek from 'web-push';
import { hesapla, temizle, istanbul } from '../functions/mantik.mjs';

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
  mock.method(globalThis, 'fetch', async () => Response.json({ katalog: [{ items: Object.fromEntries([e({ durum: d, tarih: '2027-06-01' }), ...dolgu].map(x => [x.id, x])) }] }));
  mock.timers.enable({ apis: ['Date'], now: T('2026-12-20T12:00') });
  await gonder(); assert.equal(giden.length, 0);
  d = 'satista'; kod = 500; await gonder(); kod = 0; await gonder(); assert.equal(giden.length, 1); assert.equal(giden[0].id, 'x');
  await gonder(); assert.equal(giden.length, 1);
  d = 'tukendi'; kod = 410; await gonder(); assert.equal([...M.keys()].filter(k => k.startsWith('abone/')).length, 0);
  kod = 0; await is('POST', { sub, takip: ['x'] }); assert.equal((await is('DELETE', { sub })).status, 200);
  assert.deepEqual([...M.keys()], ['vapid']);
});
