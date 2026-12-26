import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { GenerationApiError } from '../services/apiClient';
import type {
  GenerationInputs,
  GenerationRequest,
  GenerationResult,
  Notify,
} from '../types';
import {
  useGenerationController,
  type GenerationRequester,
} from './useGenerationController';

const INPUTS: GenerationInputs = {
  sourceCode: 'def add(a, b):\n    return a + b\n',
  sourceLanguageId: 'python',
  operation: 'illuminate',
  illuminateSettings: { style: 'google', level: 'detailed' },
  proveSettings: { frameworkId: 'pytest', preferences: ['basic'] },
  targetLanguageId: 'typescript',
};

const RESULT: GenerationResult = {
  generatedCode: 'def add(a, b):\n    """Add two numbers."""\n    return a + b\n',
  explanation: 'Documented the add function.',
  warnings: [],
};

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function setup(requestGeneration: GenerationRequester) {
  const notify = vi.fn<Notify>();
  const hook = renderHook(() =>
    useGenerationController({ ...INPUTS, notify, requestGeneration }),
  );
  return { hook, notify };
}

describe('useGenerationController', () => {
  it('exposes a loading state and resolves with the generated code', async () => {
    const pending = deferred<GenerationResult>();
    const requestGeneration = vi.fn().mockReturnValue(pending.promise);
    const { hook, notify } = setup(requestGeneration);

    act(() => hook.result.current.generate());

    expect(hook.result.current.status).toBe('preparing');
    expect(hook.result.current.isGenerating).toBe(true);
    expect(hook.result.current.canGenerate).toBe(false);
    expect(hook.result.current.result).toBeNull();

    await act(async () => {
      pending.resolve(RESULT);
    });

    await waitFor(() => expect(hook.result.current.status).toBe('succeeded'));
    expect(hook.result.current.result).toEqual(RESULT);
    expect(hook.result.current.isGenerating).toBe(false);
    expect(notify).toHaveBeenCalledWith(
      expect.objectContaining({ variant: 'success' }),
    );
  });

  it('prevents duplicate submissions while a request is in flight', async () => {
    const pending = deferred<GenerationResult>();
    const requestGeneration = vi.fn().mockReturnValue(pending.promise);
    const { hook } = setup(requestGeneration);

    act(() => {
      hook.result.current.generate();
      hook.result.current.generate();
      hook.result.current.generate();
    });

    expect(requestGeneration).toHaveBeenCalledTimes(1);

    await act(async () => {
      pending.resolve(RESULT);
    });
  });

  it('sends the typed request object to the requester', async () => {
    const requestGeneration = vi.fn().mockResolvedValue(RESULT);
    const { hook } = setup(requestGeneration);

    act(() => hook.result.current.generate());

    await waitFor(() =>
      expect(requestGeneration).toHaveBeenCalledTimes(1),
    );
    const [request] = requestGeneration.mock.calls[0] as [GenerationRequest];
    expect(request.operation).toBe('illuminate');
    if (request.operation === 'illuminate') {
      expect(request.documentationStyle).toBe('google');
    }
  });

  it('maps a failed request to an error state without fabricating output', async () => {
    const requestGeneration = vi
      .fn()
      .mockRejectedValue(
        new GenerationApiError({
          message: 'Request validation failed.',
          status: 422,
          code: 'validation_error',
        }),
      );
    const { hook, notify } = setup(requestGeneration);

    act(() => hook.result.current.generate());

    await waitFor(() => expect(hook.result.current.status).toBe('failed'));
    expect(hook.result.current.result).toBeNull();
    expect(hook.result.current.error).toBe('Request validation failed.');
    expect(notify).toHaveBeenCalledWith(
      expect.objectContaining({ variant: 'error' }),
    );
  });

  it('reports a generic error for non-API failures', async () => {
    const requestGeneration = vi.fn().mockRejectedValue(new Error('boom'));
    const { hook } = setup(requestGeneration);

    act(() => hook.result.current.generate());

    await waitFor(() => expect(hook.result.current.status).toBe('failed'));
    expect(hook.result.current.error).toBe(
      'ARCANA could not complete the request.',
    );
  });

  it('clears a previous result when the inputs change', async () => {
    const requestGeneration = vi.fn().mockResolvedValue(RESULT);
    const notify = vi.fn<Notify>();
    const { result, rerender } = renderHook(
      ({ sourceCode }: { sourceCode: string }) =>
        useGenerationController({
          ...INPUTS,
          sourceCode,
          notify,
          requestGeneration,
        }),
      { initialProps: { sourceCode: INPUTS.sourceCode } },
    );

    act(() => result.current.generate());
    await waitFor(() => expect(result.current.status).toBe('succeeded'));

    rerender({ sourceCode: 'print("changed")' });

    await waitFor(() => expect(result.current.result).toBeNull());
    expect(result.current.status).toBe('idle');
  });
});
