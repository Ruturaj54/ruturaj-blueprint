import { useEffect, useId, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { X } from 'lucide-react';
import { spring } from '@/lib/motion';
import { cn } from '@/lib/cn';

/**
 * A bottom sheet on a phone, a centred panel on a wide screen. Springs up from
 * the edge, closes on the backdrop, the close button or Escape, keeps the page
 * behind it from scrolling, and puts focus inside so a keyboard user lands in
 * it. Reduced motion fades instead of sliding.
 */
export function Sheet({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
  wide,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: ReactNode;
  children: ReactNode;
  /** Sticky actions under the scrolling body. */
  footer?: ReactNode;
  wide?: boolean;
}) {
  const reduce = useReducedMotion();
  const titleId = useId();
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const before = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    const focus = window.setTimeout(() => panel.current?.focus(), 30);
    return () => {
      document.body.style.overflow = before;
      window.removeEventListener('keydown', onKey);
      window.clearTimeout(focus);
    };
  }, [open, onClose]);

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center sm:p-6">
          <motion.div
            key="backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-fg/40 backdrop-blur-[2px]"
          />
          <motion.div
            key="panel"
            ref={panel}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            tabIndex={-1}
            initial={reduce ? { opacity: 0 } : { y: '100%', opacity: 0.6 }}
            animate={reduce ? { opacity: 1 } : { y: 0, opacity: 1 }}
            exit={reduce ? { opacity: 0 } : { y: '100%', opacity: 0.6 }}
            transition={reduce ? { duration: 0.15 } : spring}
            className={cn(
              'relative flex max-h-[88dvh] w-full flex-col rounded-t-[22px] border border-line bg-surface shadow-card outline-none sm:rounded-[20px]',
              wide ? 'sm:max-w-[640px]' : 'sm:max-w-[520px]',
            )}
            style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
          >
            <div className="mx-auto mt-2.5 h-[5px] w-10 shrink-0 rounded-full bg-line2 sm:hidden" aria-hidden />
            <div className="flex shrink-0 items-start gap-3 px-5 pb-3 pt-3 sm:pt-5">
              <div className="min-w-0 flex-1">
                <h2 id={titleId} className="font-display text-[18px] font-extrabold leading-tight text-fg">
                  {title}
                </h2>
                {subtitle && <div className="mt-1 text-[12.5px] leading-snug text-muted">{subtitle}</div>}
              </div>
              <motion.button
                type="button"
                onClick={onClose}
                aria-label="Close"
                whileTap={reduce ? undefined : { scale: 0.9 }}
                transition={spring}
                className="-mr-1.5 grid size-[40px] shrink-0 place-items-center rounded-full text-muted hover:bg-raised"
              >
                <X size={18} />
              </motion.button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-4">{children}</div>
            {footer && <div className="shrink-0 border-t border-line px-5 py-3">{footer}</div>}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
