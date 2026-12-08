import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getOperation } from '../data/operations';
import { buildGenerationRequest, validateGeneration } from '../services/generation';
import type {
  GenerationInputs,
  GenerationRequest,
  GenerationStatus,
  GenerationValidation,
  Notify,
} from '../types';

/**
 * How long the controller spends "preparing" the request before reporting
 * that the AI integration is not available yet. It is deliberately short:
 * the workspace must never pretend a generation is running.
 */
export const GENERATION_PREPARE_DELAY_MS = 700;

export interface UseGenerationControllerOptions extends GenerationInputs {
  notify: Notify;
  /** Test seam; defaults to GENERATION_PREPARE_DELAY_MS. */
  prepareDelayMs?: number;
}

export interface GenerationController {
  status: GenerationStatus;
  isGenerating: boolean;
  validation: GenerationValidation;
  canGenerate: boolean;
  lastRequest: GenerationRequest | null;
  generate: () => void;
}

/**
 * Shared generation controller for Illuminate, Prove and Transmute.
 *
 * Responsibilities: validate the source + operation settings, assemble a
 * typed request, guard against duplicate submissions and surface the honest
 * "AI integration pending" message. It never fabricates output.
 */
export function useGenerationController(
  options: UseGenerationControllerOptions,
): GenerationController {
  const {
    sourceCode,
    sourceLanguageId,
    operation,
    illuminateSettings,
    proveSettings,
    targetLanguageId,
    notify,
    prepareDelayMs = GENERATION_PREPARE_DELAY_MS,
  } = options;

  const [status, setStatus] = useState<GenerationStatus>('idle');
  const [lastRequest, setLastRequest] = useState<GenerationRequest | null>(null);
  const preparingRef = useRef(false);
  const timerRef = useRef<number | null>(null);

  const inputs = useMemo<GenerationInputs>(
    () => ({
      sourceCode,
      sourceLanguageId,
      operation,
      illuminateSettings,
      proveSettings,
      targetLanguageId,
    }),
    [
      sourceCode,
      sourceLanguageId,
      operation,
      illuminateSettings,
      proveSettings,
      targetLanguageId,
    ],
  );

  const validation = useMemo(() => validateGeneration(inputs), [inputs]);

  // Any edit invalidates a previously prepared request.
  useEffect(() => {
    if (preparingRef.current) {
      return;
    }
    setStatus('idle');
    setLastRequest(null);
  }, [inputs]);

  useEffect(
    () => () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      preparingRef.current = false;
    },
    [],
  );

  const generate = useCallback(() => {
    // Duplicate submission guard: a request already being prepared wins.
    if (preparingRef.current) {
      return;
    }

    const currentValidation = validateGeneration(inputs);
    if (!currentValidation.valid) {
      notify({
        variant: 'error',
        title: 'Generation needs attention',
        message:
          currentValidation.issues[0]?.message ??
          'Check the source code and operation settings before generating.',
      });
      return;
    }

    const request = buildGenerationRequest(inputs);
    const operationName = getOperation(request.operation).name;

    preparingRef.current = true;
    setLastRequest(request);
    setStatus('preparing');

    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      preparingRef.current = false;
      setStatus('awaiting-integration');
      notify({
        variant: 'info',
        title: `${operationName} request prepared`,
        message:
          'ARCANA validated your configuration locally. AI processing will be enabled in a future integration phase — nothing was transmitted.',
      });
    }, prepareDelayMs);
  }, [inputs, notify, prepareDelayMs]);

  return {
    status,
    isGenerating: status === 'preparing',
    validation,
    canGenerate: validation.valid && status !== 'preparing',
    lastRequest,
    generate,
  };
}
