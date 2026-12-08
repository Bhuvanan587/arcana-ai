import { FlaskConical, Lightbulb, Repeat2, type LucideIcon } from 'lucide-react';
import type { OperationId } from '../../types';

/** Shared operation iconography used by the selector and configuration panel. */
export const OPERATION_ICONS: Record<OperationId, LucideIcon> = {
  illuminate: Lightbulb,
  prove: FlaskConical,
  transmute: Repeat2,
};
