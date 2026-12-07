import { useCallback, useEffect, useState } from 'react';

const RESET_DELAY_MS = 1800;

interface UseClipboardResult {
  /** True for a short window after a successful copy (for button feedback). */
  copied: boolean;
  /** Returns true when the text was written to the clipboard. */
  copy: (text: string) => Promise<boolean>;
}

/** Clipboard helper with transient "copied" feedback state. */
export function useClipboard(resetDelayMs: number = RESET_DELAY_MS): UseClipboardResult {
  const [copied, setCopied] = useState(false);

  const copy = useCallback(async (text: string): Promise<boolean> => {
    if (!text) {
      return false;
    }

    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      return true;
    } catch {
      return false;
    }
  }, []);

  useEffect(() => {
    if (!copied) {
      return;
    }

    const timer = window.setTimeout(() => {
      setCopied(false);
    }, resetDelayMs);

    return () => {
      window.clearTimeout(timer);
    };
  }, [copied, resetDelayMs]);

  return { copied, copy };
}
