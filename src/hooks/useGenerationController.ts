import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getOperation } from '../data/operations';
import {
  GenerationApiError,
  requestGeneration,
} from '../services/apiClient';
import { buildGenerationRequest, validateGeneration } from '../services/generation';
import type {
  GenerationInputs,
  GenerationRequest,
  GenerationResult,
  GenerationStatus,
  GenerationValidation,
  Notify,
} from '../types';

/** Injectable request seam so tests can run without a real backend. */
export type GenerationRequester = (
  request: GenerationRequest,
  options?: { signal?: AbortSignal },
) => Promise<GenerationResult>;

export interface UseGenerationControllerOptions extends GenerationInputs {
  notify: Notify;
  /** Defaults to the real API client. */
  requestGeneration?: GenerationRequester;
}

export interface GenerationController {
  status: GenerationStatus;
  isGenerating: boolean;
  validation: GenerationValidation;
  canGenerate: boolean;
  lastRequest: GenerationRequest | null;
  result: GenerationResult | null;
  error: string | null;
  generate: () => void;
}

/**
 * Shared generation controller for Illuminate, Prove and Transmute.
 *
 * Responsibilities: validate the source + operation settings, assemble a
 * typed request, call the ARCANA backend once (duplicate submissions are
 * blocked), and publish the real result or a mapped error. It never
 * fabricates output: the result stays null until the backend answers.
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
    requestGeneration: requester = requestGeneration,
  } = options;

  const [status, setStatus] = useState<GenerationStatus>('idle');
  const [lastRequest, setLastRequest] = useState<GenerationRequest | null>(null);
  const [result, setResult] = useState<GenerationResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const inFlightRef = useRef(false);
  const abortRef = useRef<AbortController | null>(null);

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

  // Any edit invalidates a previously produced result.
  useEffect(() => {
    if (inFlightRef.current) {
      return;
    }
    setStatus('idle');
    setError(null);
    setResult(null);
    setLastRequest(null);
  }, [inputs]);

  useEffect(
    () => () => {
      abortRef.current?.abort();
      abortRef.current = null;
      inFlightRef.current = false;
    },
    [],
  );

  const generate = useCallback(() => {
    // Duplicate submission guard: an in-flight request always wins.
    if (inFlightRef.current) {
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

    inFlightRef.current = true;
    const controller = new AbortController();
    abortRef.current = controller;
    setLastRequest(request);
    setError(null);
    setResult(null);
    setStatus('preparing');

    void (async () => {
      try {
        const generated = await requester(request, { signal: controller.signal });
        if (controller.signal.aborted) {
          return;
        }
        setResult(generated);
        setStatus('succeeded');
        notify({
          variant: 'success',
          title: `${operationName} complete`,
          message:
            generated.explanation ??
            `${operationName} generated code for your source.`,
        });
      } catch (caught) {
        if (controller.signal.aborted) {
          return;
        }
        const message =
          caught instanceof GenerationApiError
            ? caught.message
            : 'ARCANA could not complete the request.';
        setError(message);
        setStatus('failed');
        notify({
          variant: 'error',
          title: `${operationName} failed`,
          message,
        });
      } finally {
        if (abortRef.current === controller) {
          abortRef.current = null;
        }
        inFlightRef.current = false;
      }
    })();
  }, [inputs, notify, requester]);

  return {
    status,
    isGenerating: status === 'preparing',
    validation,
    canGenerate: validation.valid && status !== 'preparing',
    lastRequest,
    result,
    error,
    generate,
  };
}

