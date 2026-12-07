import { Info, X } from 'lucide-react';
import type { ToastMessage } from '../../types';

interface ToastProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

/** Bottom-right notification used for honest, polished system messages. */
export function Toast({ toast, onDismiss }: ToastProps) {
  if (!toast) {
    return null;
  }

  return (
    <div
      className="pointer-events-none fixed inset-x-3 bottom-3 z-50 flex justify-end sm:inset-x-auto sm:bottom-5 sm:right-5"
      role="status"
      aria-live="polite"
    >
      <div className="pointer-events-auto flex w-full animate-fade-up items-start gap-3 rounded-xl border border-line/80 bg-elevated/95 p-3.5 shadow-toast backdrop-blur-sm sm:w-auto sm:min-w-[340px] sm:max-w-sm">
        <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-md border border-accent/30 bg-accent/10 text-accent-soft">
          <Info className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1 space-y-0.5">
          <p className="text-[13px] font-semibold text-ink">{toast.title}</p>
          {toast.message ? (
            <p className="text-xs leading-relaxed text-muted">{toast.message}</p>
          ) : null}
        </div>
        <button
          type="button"
          onClick={onDismiss}
          className="-mr-1 -mt-1 inline-flex size-7 shrink-0 items-center justify-center rounded-md text-muted transition-colors hover:bg-panel hover:text-ink"
          aria-label="Dismiss notification"
        >
          <X className="size-3.5" strokeWidth={2} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
