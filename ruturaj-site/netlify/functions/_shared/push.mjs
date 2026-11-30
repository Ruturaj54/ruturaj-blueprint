// Web push for the phone notifications: the VAPID key pair, the saved
// subscriptions (one per device he turned notifications on for) and the send.
//
// Keys: VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY from the environment when set;
// otherwise a pair is generated once and kept in Netlify Blobs, so nothing
// secret ever sits in source and nothing needs setting up by hand. The
// payload is encrypted end to end for each subscription by web-push.

import webpush from 'web-push';

const KEYS = 'push-vapid';
const SUBS = 'push-subscriptions';
const LOG = 'push-log';

export async function vapidKeys(store) {
  if (process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY) {
    return { publicKey: process.env.VAPID_PUBLIC_KEY, privateKey: process.env.VAPID_PRIVATE_KEY };
  }
  const saved = await store.get(KEYS, { type: 'json' });
  if (saved?.publicKey && saved?.privateKey) return saved;
  const fresh = webpush.generateVAPIDKeys();
  await store.setJSON(KEYS, fresh);
  return fresh;
}

export async function readSubscriptions(store) {
  const list = await store.get(SUBS, { type: 'json' });
  return Array.isArray(list) ? list.filter((s) => s && typeof s.endpoint === 'string') : [];
}

export async function saveSubscription(store, sub) {
  const list = (await readSubscriptions(store)).filter((s) => s.endpoint !== sub.endpoint);
  // A handful of devices at most; the newest wins.
  const next = [...list, { endpoint: sub.endpoint, keys: sub.keys, savedAt: new Date().toISOString() }].slice(-5);
  await store.setJSON(SUBS, next);
  return next.length;
}

export async function removeSubscription(store, endpoint) {
  const list = (await readSubscriptions(store)).filter((s) => s.endpoint !== endpoint);
  await store.setJSON(SUBS, list);
  return list.length;
}

/** Sends one payload to every device; drops subscriptions the push service says are gone. */
export async function sendToAll(store, payload) {
  const keys = await vapidKeys(store);
  const subject = process.env.VAPID_SUBJECT || process.env.URL || 'https://example.com';
  webpush.setVapidDetails(subject, keys.publicKey, keys.privateKey);
  const subs = await readSubscriptions(store);
  let sent = 0;
  const gone = [];
  for (const sub of subs) {
    try {
      await webpush.sendNotification(sub, JSON.stringify(payload), { TTL: 60 * 60, urgency: 'high' });
      sent += 1;
    } catch (err) {
      if (err?.statusCode === 404 || err?.statusCode === 410) gone.push(sub.endpoint);
      else console.error(`push: send failed ${err?.statusCode ?? ''} ${err?.body ?? err?.message ?? err}`);
    }
  }
  if (gone.length) await store.setJSON(SUBS, subs.filter((s) => !gone.includes(s.endpoint)));
  return { sent, devices: subs.length, dropped: gone.length };
}

/** Which notifications already went out, per mission day; only the last week is kept. */
export async function readPushLog(store) {
  const log = await store.get(LOG, { type: 'json' });
  return log && typeof log === 'object' && log.days ? log : { days: {} };
}

export async function writePushLog(store, log) {
  const dates = Object.keys(log.days).sort();
  for (const d of dates.slice(0, Math.max(0, dates.length - 7))) delete log.days[d];
  await store.setJSON(LOG, log);
}
