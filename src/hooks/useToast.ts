import { useCallback, useEffect, useRef, useState } from 'react';
import type { Notify, ToastMessage } from '../types';

const DEFAULT_DURATION_MS = 6500;

interface UseToastResult {
  toast: ToastMessage | null;
  notify: Notify;
  dismissToast: () => void;
}

/**
 * Minimal, dependency-free toast controller with auto-dismiss.
 * Each call to `notify` replaces the current message and restarts the timer.
 */
export function useToast(durationMs: number = DEFAULT_DURATION_MS): UseToastResult {
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const counterRef = useRef(0);

  const dismissToast = useCallback(() => {
    setToast(null);
  }, []);

  const notify = useCallback<Notify>(({ title, message, variant = 'info' }) => {
    counterRef.current += 1;
    setToast({ id: counterRef.current, title, message, variant });
  }, []);

  useEffect(() => {
    if (!toast) {
      return;
    }

    const timer = window.setTimeout(() => {
      setToast(null);
    }, durationMs);

    return () => {
      window.clearTimeout(timer);
    };
  }, [toast, durationMs]);

  return { toast, notify, dismissToast };
}
