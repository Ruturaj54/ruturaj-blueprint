// Scheduled: every 15 minutes from 02:00 to 20:45 UTC (07:30–02:15 IST), the
// span in which the morning run or any of his blocks can start. Each tick
// asks the engine which notifications fall in this quarter hour (block
// starts, the idle nudge, the run, the day close) and sends the ones the log
// has not seen today. A missed tick is skipped, never sent late.

import { getStore } from '@netlify/blobs';
import { readState, STORE } from './_shared/digest.mjs';
import { parseState, isStaleEpoch, nudgesDue, todayISO } from './_shared/engine.mjs';
import { readSubscriptions, sendToAll, readPushLog, writePushLog } from './_shared/push.mjs';

export default async function handler() {
  const now = new Date();
  try {
    const store = getStore(STORE);
    if ((await readSubscriptions(store)).length === 0) return new Response('no devices');
    const raw = await readState();
    if (!raw) return new Response('no state');
    const state = parseState(raw);
    if (isStaleEpoch(state)) return new Response('stale epoch');
    const due = nudgesDue(state, now);
    if (due.length === 0) return new Response('nothing due');
    const date = todayISO(now);
    const log = await readPushLog(store);
    const today = (log.days[date] ??= {});
    const sent = [];
    for (const n of due) {
      if (today[n.id]) continue;
      // Claim first, so a crash after the push service accepted it cannot send it twice.
      today[n.id] = now.toISOString();
      await writePushLog(store, log);
      const result = await sendToAll(store, { title: n.title, body: n.body, url: n.url, tag: n.id });
      sent.push(`${n.id}:${result.sent}`);
    }
    const status = sent.length ? `sent ${sent.join(', ')}` : 'already sent';
    console.log(`send-push: ${status}`);
    return new Response(status);
  } catch (err) {
    console.error(`send-push: failed — ${err?.message ?? err}`);
    return new Response('failed', { status: 500 });
  }
}

export const config = { schedule: '0,15,30,45 2-20 * * *' };
