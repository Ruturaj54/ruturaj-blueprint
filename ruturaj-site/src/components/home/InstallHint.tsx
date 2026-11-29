import { useState } from 'react';
import { Share, PlusSquare, X } from 'lucide-react';
import { Banner } from '@/components/ui/controls';

/** True in iPhone/iPad Safari when the app is not already on the home screen. */
function shouldShow(): boolean {
  if (typeof window === 'undefined') return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  const ios = /iPhone|iPad|iPod/.test(nav.userAgent) || (nav.platform === 'MacIntel' && nav.maxTouchPoints > 1);
  const standalone = nav.standalone === true || window.matchMedia('(display-mode: standalone)').matches;
  return ios && !standalone;
}

/**
 * How to put the app on his iPhone home screen. Shown only in iOS Safari
 * outside the installed app; dismissing hides it until the next visit.
 */
export function InstallHint() {
  const [open, setOpen] = useState(shouldShow);
  if (!open) return null;
  return (
    <Banner tone="accent">
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <p className="font-medium text-fg">Put Blueprint on your home screen</p>
          <p className="mt-1 text-muted">
            Tap <Share size={13} className="inline -translate-y-px" /> Share in Safari, then{' '}
            <PlusSquare size={13} className="inline -translate-y-px" /> Add to Home Screen. It opens full screen like an app, with
            the same synced data as your laptop.
          </p>
        </div>
        <button type="button" onClick={() => setOpen(false)} aria-label="Dismiss" className="grid size-8 shrink-0 place-items-center rounded-full text-muted hover:bg-raised">
          <X size={15} />
        </button>
      </div>
    </Banner>
  );
}
