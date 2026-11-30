// Phone notifications, behind the shared key:
//   GET            -> { publicKey, devices }
//   POST {subscription}  saves this device
//   POST {test: true}    sends a test notification now (an explicit press)
//   DELETE {endpoint}    removes this device

import { getStore } from '@netlify/blobs';
import { authorize, denied, json } from './_shared/auth.mjs';
import { STORE } from './_shared/digest.mjs';
import { vapidKeys, readSubscriptions, saveSubscription, removeSubscription, sendToAll } from './_shared/push.mjs';

export default async function handler(req) {
  const refused = denied(authorize(req));
  if (refused) return refused;
  const store = getStore(STORE);
  try {
    if (req.method === 'GET') {
      const keys = await vapidKeys(store);
      return json({ ok: true, publicKey: keys.publicKey, devices: (await readSubscriptions(store)).length });
    }
    const body = await req.json().catch(() => ({}));
    if (req.method === 'DELETE') {
      if (typeof body.endpoint !== 'string') return json({ ok: false, error: 'endpoint missing' }, 400);
      return json({ ok: true, devices: await removeSubscription(store, body.endpoint) });
    }
    if (req.method !== 'POST') return json({ ok: false, error: 'method not allowed' }, 405);
    if (body.test) {
      const result = await sendToAll(store, {
        title: 'Notifications are on',
        body: 'This is how block starts, the run and the day close will reach you. Tap to open today.',
        url: '/#/home',
        tag: 'test',
      });
      console.log(`push: test sent to ${result.sent} of ${result.devices}`);
      return json({ ok: result.sent > 0, ...result });
    }
    const sub = body.subscription;
    if (!sub || typeof sub.endpoint !== 'string' || !sub.keys?.p256dh || !sub.keys?.auth) {
      return json({ ok: false, error: 'subscription missing' }, 400);
    }
    return json({ ok: true, devices: await saveSubscription(store, sub) });
  } catch (err) {
    console.error(`push: ${err?.message ?? err}`);
    return json({ ok: false, error: 'server error' }, 500);
  }
}
