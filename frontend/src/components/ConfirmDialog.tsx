import { useEffect, useRef, useState } from 'react';
import { t } from '../i18n';

type Pending = { message: string; confirmLabel: string; danger: boolean; resolve: (ok: boolean) => void };

let show: ((pending: Pending) => void) | null = null;

/**
 * Tarayıcının window.confirm penceresi yerine uygulamanın kendi onay penceresi.
 * <ConfirmHost /> bağlı değilse (ör. izole testler) window.confirm'e düşer.
 */
export function confirmDialog(message: string, options: { confirmLabel?: string; danger?: boolean } = {}): Promise<boolean> {
  if (!show) return Promise.resolve(window.confirm(message));
  const open = show;
  return new Promise((resolve) =>
    open({ message, confirmLabel: options.confirmLabel ?? t('Onayla'), danger: options.danger ?? false, resolve }),
  );
}

/** Uygulamanın kökünde bir kez çizilir; confirmDialog çağrılarını sırayla gösterir. */
export function ConfirmHost() {
  const [queue, setQueue] = useState<Pending[]>([]);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const current = queue[0];

  useEffect(() => {
    show = (pending) => setQueue((q) => [...q, pending]);
    return () => {
      show = null;
    };
  }, []);

  function close(ok: boolean) {
    current?.resolve(ok);
    setQueue((q) => q.slice(1));
  }

  useEffect(() => {
    if (!current) return;
    cancelRef.current?.focus();
    const previous = document.activeElement;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        current.resolve(false);
        setQueue((q) => q.slice(1));
      }
    };
    document.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('keydown', onKey, true);
      if (previous instanceof HTMLElement) previous.focus();
    };
  }, [current]);

  if (!current) return null;
  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/50 p-3 backdrop-blur-sm"
      onMouseDown={(e) => e.target === e.currentTarget && close(false)}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-describedby="confirm-dialog-message"
        className="card flex w-full max-w-sm flex-col gap-4 text-left motion-safe:animate-pop"
      >
        <p id="confirm-dialog-message" className="text-sm leading-relaxed whitespace-pre-line text-slate-800 dark:text-slate-100">
          {current.message}
        </p>
        <div className="flex justify-end gap-2">
          <button ref={cancelRef} type="button" className="btn min-h-10 px-4" onClick={() => close(false)}>
            {t('Vazgeç')}
          </button>
          <button
            type="button"
            className={
              current.danger
                ? 'inline-flex min-h-10 items-center justify-center rounded-lg bg-red-600 px-4 py-1.5 text-sm font-semibold text-white shadow-sm transition hover:bg-red-700 active:scale-[0.98]'
                : 'btn-primary min-h-10 px-4'
            }
            onClick={() => close(true)}
          >
            {current.confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
