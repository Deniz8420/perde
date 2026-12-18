import { getStore } from '@netlify/blobs';
import * as webpush from 'web-push';
import { createHash } from 'node:crypto';

export const SITE = 'https://deniz8420.github.io';
export const depo = () => getStore({ name: 'perde', consistency: 'strong' });
export const anahtar = endpoint => 'abone/' + createHash('sha256').update(endpoint).digest('hex');

// İmza anahtarı ilk çalışmada üretilir ve yalnızca Netlify'ın deposunda durur.
export async function vapid(d) {
  let v = await d.get('vapid', { type: 'json' });
  if (!v) {
    await d.setJSON('vapid', webpush.generateVAPIDKeys(), { onlyIfNew: true });
    v = await d.get('vapid', { type: 'json' });
  }
  return v;
}

export async function gonder(v, sub, yuk) {
  return webpush.sendNotification(sub, JSON.stringify(yuk), {
    vapidDetails: { subject: SITE + '/perde/', publicKey: v.publicKey, privateKey: v.privateKey }, TTL: 12 * 3600, urgency: 'high', timeout: 8000
  });
}
export const olu = h => h?.statusCode === 404 || h?.statusCode === 410;
