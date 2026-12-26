import { describe, expect, it, vi } from 'vitest';
import {
  DEFAULT_API_BASE_URL,
  GenerationApiError,
  getApiBaseUrl,
  requestGeneration,
} from './apiClient';
import type { GenerationRequest } from '../types';

const ILLUMINATE: GenerationRequest = {
  operation: 'illuminate',
  sourceCode: 'def add(a, b):\n    return a + b\n',
  sourceLanguageId: 'python',
  documentationStyle: 'google',
  documentationLevel: 'detailed',
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function mockFetch(response: Response | Promise<Response>) {
  return vi.fn().mockResolvedValue(response);
}

describe('getApiBaseUrl', () => {
  it('defaults to the local backend', () => {
    expect(DEFAULT_API_BASE_URL).toBe('http://localhost:8000/api/v1');
    expect(getApiBaseUrl()).toBe(DEFAULT_API_BASE_URL);
  });
});

describe('requestGeneration — endpoints and payloads', () => {
  it('posts Illuminate to /document with the documented contract', async () => {
    const fetchMock = mockFetch(
      jsonResponse({
        status: 'completed',
        operation: 'documentation',
        generated_code: '# documented',
        explanation: 'Done.',
        warnings: [],
      }),
    );

    const result = await requestGeneration(ILLUMINATE, { fetchImpl: fetchMock });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(`${DEFAULT_API_BASE_URL}/document`);
    expect(init.method).toBe('POST');
    expect(JSON.parse(init.body)).toEqual({
      source_code: ILLUMINATE.sourceCode,
      source_language: 'python',
      documentation_style: 'google',
      documentation_level: 'detailed',
    });
    expect(result).toEqual({
      generatedCode: '# documented',
      explanation: 'Done.',
      warnings: [],
    });
  });

  it('posts Prove to /tests', async () => {
    const fetchMock = mockFetch(
      jsonResponse({
        generated_code: 'def test_add(): ...',
        explanation: null,
        warnings: ['assumed ints'],
      }),
    );
    const request: GenerationRequest = {
      operation: 'prove',
      sourceCode: 'def add(a, b): return a + b',
      sourceLanguageId: 'python',
      testFramework: 'pytest',
      testPreferences: ['basic', 'edge-cases'],
    };

    const result = await requestGeneration(request, { fetchImpl: fetchMock });

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(`${DEFAULT_API_BASE_URL}/tests`);
    expect(JSON.parse(init.body)).toEqual({
      source_code: request.sourceCode,
      source_language: 'python',
      testing_framework: 'pytest',
      test_preferences: ['basic', 'edge-cases'],
    });
    expect(result.warnings).toEqual(['assumed ints']);
    expect(result.explanation).toBeNull();
  });

  it('posts Transmute to /port', async () => {
    const fetchMock = mockFetch(jsonResponse({ generated_code: 'package main' }));
    const request: GenerationRequest = {
      operation: 'transmute',
      sourceCode: 'def add(a, b): return a + b',
      sourceLanguageId: 'python',
      targetLanguageId: 'go',
    };

    await requestGeneration(request, { fetchImpl: fetchMock });

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(`${DEFAULT_API_BASE_URL}/port`);
    expect(JSON.parse(init.body)).toEqual({
      source_code: request.sourceCode,
      source_language: 'python',
      target_language: 'go',
    });
  });
});

describe('requestGeneration — failures', () => {
  it('maps a validation error envelope to a typed error', async () => {
    const fetchMock = mockFetch(
      jsonResponse(
        {
          error: {
            code: 'validation_error',
            message: 'Request validation failed.',
            request_id: 'abc123',
            details: [{ field: 'source_language', message: 'bad' }],
          },
        },
        422,
      ),
    );

    await expect(
      requestGeneration(ILLUMINATE, { fetchImpl: fetchMock }),
    ).rejects.toMatchObject({
      code: 'validation_error',
      status: 422,
      requestId: 'abc123',
      message: 'Request validation failed.',
    });
  });

  it('maps the 501 unconfigured-provider envelope', async () => {
    const fetchMock = mockFetch(
      jsonResponse(
        {
          error: {
            code: 'operation_not_implemented',
            message: 'Documentation generation is not implemented yet.',
            request_id: 'rid',
            details: [],
          },
        },
        501,
      ),
    );

    const error = await requestGeneration(ILLUMINATE, {
      fetchImpl: fetchMock,
    }).catch((caught) => caught);

    expect(error).toBeInstanceOf(GenerationApiError);
    expect(error.code).toBe('operation_not_implemented');
    expect(error.status).toBe(501);
  });

  it('reports a network failure without pretending success', async () => {
    const fetchMock = vi
      .fn()
      .mockRejectedValue(new TypeError('failed to fetch'));

    await expect(
      requestGeneration(ILLUMINATE, { fetchImpl: fetchMock }),
    ).rejects.toMatchObject({ code: 'network_error' });
  });

  it('rejects empty generated output', async () => {
    const fetchMock = mockFetch(jsonResponse({ generated_code: '   ' }));

    await expect(
      requestGeneration(ILLUMINATE, { fetchImpl: fetchMock }),
    ).rejects.toMatchObject({ code: 'empty_output' });
  });

  it('rejects a malformed success body', async () => {
    const fetchMock = mockFetch(jsonResponse({ status: 'completed' }));

    await expect(
      requestGeneration(ILLUMINATE, { fetchImpl: fetchMock }),
    ).rejects.toMatchObject({ code: 'invalid_response' });
  });

  it('reports a timeout as an aborted request', async () => {
    const fetchMock = vi
      .fn()
      .mockImplementation(
        (_url: string, init: RequestInit) =>
          new Promise((_resolve, reject) => {
            init.signal?.addEventListener('abort', () => {
              const abortError = new Error('aborted');
              abortError.name = 'AbortError';
              reject(abortError);
            });
          }),
      );

    await expect(
      requestGeneration(ILLUMINATE, { fetchImpl: fetchMock, timeoutMs: 5 }),
    ).rejects.toMatchObject({ code: 'request_aborted' });
  });
});
