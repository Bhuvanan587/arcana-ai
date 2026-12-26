import type {
  ApiErrorPayload,
  GenerationRequest,
  GenerationResult,
} from '../types';

/**
 * Typed client for the ARCANA FastAPI backend.
 *
 * The base URL is configurable through `VITE_ARCANA_API_BASE_URL` and defaults
 * to the local development server. Nothing in this module reads or writes
 * browser storage, and no credential is ever attached to a request: the
 * backend holds provider credentials server-side.
 */

export const DEFAULT_API_BASE_URL = 'http://localhost:8000/api/v1';

export const API_TIMEOUT_MS = 60_000;

export function getApiBaseUrl(): string {
  const configured = import.meta.env.VITE_ARCANA_API_BASE_URL;
  const base =
    typeof configured === 'string' && configured.trim() !== ''
      ? configured.trim()
      : DEFAULT_API_BASE_URL;
  return base.replace(/\/+$/, '');
}

/** Raised for every non-successful generation attempt. */
export class GenerationApiError extends Error {
  readonly status: number | null;
  readonly code: string;
  readonly requestId: string | null;
  readonly details: readonly { field: string | null; message: string }[];

  constructor(init: {
    message: string;
    status?: number | null;
    code?: string;
    requestId?: string | null;
    details?: readonly { field: string | null; message: string }[];
  }) {
    super(init.message);
    this.name = 'GenerationApiError';
    this.status = init.status ?? null;
    this.code = init.code ?? 'unknown_error';
    this.requestId = init.requestId ?? null;
    this.details = init.details ?? [];
  }
}

interface RequestTarget {
  readonly path: string;
  readonly payload: Record<string, unknown>;
}

function toRequestTarget(request: GenerationRequest): RequestTarget {
  switch (request.operation) {
    case 'illuminate':
      return {
        path: '/document',
        payload: {
          source_code: request.sourceCode,
          source_language: request.sourceLanguageId,
          documentation_style: request.documentationStyle,
          documentation_level: request.documentationLevel,
        },
      };
    case 'prove':
      return {
        path: '/tests',
        payload: {
          source_code: request.sourceCode,
          source_language: request.sourceLanguageId,
          testing_framework: request.testFramework,
          test_preferences: request.testPreferences,
        },
      };
    case 'transmute':
      return {
        path: '/port',
        payload: {
          source_code: request.sourceCode,
          source_language: request.sourceLanguageId,
          target_language: request.targetLanguageId,
        },
      };
  }
}

function parseErrorEnvelope(body: unknown, status: number): GenerationApiError {
  const envelope = (body as ApiErrorPayload | null)?.error;
  if (envelope && typeof envelope.message === 'string') {
    return new GenerationApiError({
      message: envelope.message,
      status,
      code: envelope.code ?? 'unknown_error',
      requestId: envelope.request_id ?? null,
      details: (envelope.details ?? []).map((detail) => ({
        field: detail.field ?? null,
        message: detail.message,
      })),
    });
  }
  return new GenerationApiError({
    message: 'ARCANA could not complete the request.',
    status,
    code: 'unexpected_response',
  });
}

function parseSuccess(body: unknown): GenerationResult {
  const payload = body as {
    generated_code?: unknown;
    explanation?: unknown;
    warnings?: unknown;
  } | null;

  if (!payload || typeof payload.generated_code !== 'string') {
    throw new GenerationApiError({
      message: 'ARCANA returned an unexpected response.',
      code: 'invalid_response',
    });
  }

  return {
    generatedCode: payload.generated_code,
    explanation:
      typeof payload.explanation === 'string' ? payload.explanation : null,
    warnings: Array.isArray(payload.warnings)
      ? payload.warnings.filter(
          (warning): warning is string => typeof warning === 'string',
        )
      : [],
  };
}

export interface RequestGenerationOptions {
  readonly signal?: AbortSignal;
  readonly fetchImpl?: typeof fetch;
  readonly timeoutMs?: number;
}

/**
 * Send a generation request and resolve with the generated code.
 *
 * Throws a `GenerationApiError` for network failures, timeouts, malformed
 * bodies and every backend error envelope.
 */
export async function requestGeneration(
  request: GenerationRequest,
  options: RequestGenerationOptions = {},
): Promise<GenerationResult> {
  const fetchImpl = options.fetchImpl ?? fetch;
  const { path, payload } = toRequestTarget(request);
  const controller = new AbortController();
  const timeout = window.setTimeout(
    () => controller.abort(),
    options.timeoutMs ?? API_TIMEOUT_MS,
  );

  if (options.signal) {
    if (options.signal.aborted) {
      controller.abort();
    } else {
      options.signal.addEventListener('abort', () => controller.abort(), {
        once: true,
      });
    }
  }

  let response: Response;
  try {
    response = await fetchImpl(`${getApiBaseUrl()}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
  } catch (error) {
    window.clearTimeout(timeout);
    if ((error as Error)?.name === 'AbortError') {
      throw new GenerationApiError({
        message: 'The request timed out or was cancelled.',
        code: 'request_aborted',
      });
    }
    throw new GenerationApiError({
      message: 'Could not reach the ARCANA backend.',
      code: 'network_error',
    });
  }
  window.clearTimeout(timeout);

  let body: unknown = null;
  try {
    body = await response.json();
  } catch {
    body = null;
  }

  if (!response.ok) {
    throw parseErrorEnvelope(body, response.status);
  }

  const result = parseSuccess(body);
  if (result.generatedCode.trim() === '') {
    throw new GenerationApiError({
      message: 'ARCANA returned no generated code.',
      status: response.status,
      code: 'empty_output',
    });
  }
  return result;
}
