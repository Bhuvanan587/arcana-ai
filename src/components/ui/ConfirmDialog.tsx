import { AlertTriangle } from 'lucide-react';
import { Modal } from './Modal';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

/** Small destructive-action confirmation used before discarding source code. */
export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel = 'Cancel',
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  return (
    <Modal open={open} onClose={onCancel} labelledBy="confirm-title" describedBy="confirm-description">
      <div className="flex items-start gap-3 border-b border-line/70 p-4">
        <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg border border-amber-400/30 bg-amber-400/10 text-amber-300">
          <AlertTriangle className="size-5" strokeWidth={1.75} aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <h2 id="confirm-title" className="text-sm font-semibold text-ink">
            {title}
          </h2>
          <p id="confirm-description" className="mt-1 text-xs leading-relaxed text-muted">
            {description}
          </p>
        </div>
      </div>
      <div className="flex flex-col-reverse gap-2 p-4 sm:flex-row sm:justify-end">
        <button type="button" onClick={onCancel} className="btn-ghost justify-center px-4 py-2 text-sm">
          {cancelLabel}
        </button>
        <button type="button" onClick={onConfirm} className="btn-danger">
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
