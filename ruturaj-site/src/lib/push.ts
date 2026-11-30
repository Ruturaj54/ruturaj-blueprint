import { getPassphrase } from './passphrase';

/**
 * Phone notifications from the browser side: support checks, the service
 * worker, the push subscription and the calls to /.netlify/functions/push.
 * The server sends block starts, the idle nudge, the run and the day close;
 * this file only connects a device. On an iPhone it works from the app on the
 * Home Screen (iOS 16.4 or later), not from a Safari tab.
 */

const PUSH_URL = '/.netlify/functions/push';

export type PushState = 'unsupported' | 'needs-install' | 'needs-sync' | 'denied' | 'off' | 'on';

const standalone = (): boolean =>
  window.matchMedia?.('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;

const isIOS = (): boolean => /iPhone|iPad|iPod/.test(navigator.userAgent);

function supported(): boolean {
  return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
}

async function registration(): Promise<ServiceWorkerRegistration> {
  const existing = await navigator.serviceWorker.getRegistration('/');
  return existing ?? navigator.serviceWorker.register('/sw.js', { scope: '/' });
}

export async function pushState(): Promise<PushState> {
  if (isIOS() && !standalone()) return 'needs-install';
  if (!supported()) return 'unsupported';
  if (!getPassphrase()) return 'needs-sync';
  if (Notification.permission === 'denied') return 'denied';
  if (Notification.permission !== 'granted') return 'off';
  const reg = await navigator.serviceWorker.getRegistration('/');
  const sub = await reg?.pushManager.getSubscription();
  return sub ? 'on' : 'off';
}

function keyBytes(base64: string): ArrayBuffer {
  const padded = `${base64}${'='.repeat((4 - (base64.length % 4)) % 4)}`.replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(padded);
  const out = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i += 1) out[i] = raw.charCodeAt(i);
  return out.buffer;
}

async function call(method: 'GET' | 'POST' | 'DELETE', body?: unknown): Promise<Record<string, unknown>> {
  const res = await fetch(PUSH_URL, {
    method,
    headers: { 'Content-Type': 'application/json', 'x-blueprint-key': getPassphrase() ?? '' },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) throw new Error(typeof data.error === 'string' ? data.error : `HTTP ${res.status}`);
  return data;
}

/** Asks for permission, subscribes this device and saves it on the server. */
export async function enablePush(): Promise<void> {
  const permission = await Notification.requestPermission();
  if (permission !== 'granted') throw new Error(permission === 'denied' ? 'denied' : 'dismissed');
  const reg = await registration();
  await navigator.serviceWorker.ready;
  const { publicKey } = (await call('GET')) as { publicKey: string };
  const sub =
    (await reg.pushManager.getSubscription()) ??
    (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(publicKey) }));
  await call('POST', { subscription: sub.toJSON() });
}

export async function disablePush(): Promise<void> {
  const reg = await navigator.serviceWorker.getRegistration('/');
  const sub = await reg?.pushManager.getSubscription();
  if (!sub) return;
  await call('DELETE', { endpoint: sub.endpoint });
  await sub.unsubscribe();
}

/** An explicit press: one notification to every connected device, now. */
export async function testPush(): Promise<number> {
  const data = await call('POST', { test: true });
  return typeof data.sent === 'number' ? data.sent : 0;
}

/** Keeps the worker registered on a device that already said yes. */
export function restorePush(): void {
  if (!supported() || Notification.permission !== 'granted') return;
  void navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => undefined);
}
