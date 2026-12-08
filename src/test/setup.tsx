import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, vi } from 'vitest';
import type { ChangeEvent } from 'react';

/**
 * Monaco ships locally for the real application. Tests replace it with a
 * controlled textarea so editor interaction and language wiring can be
 * asserted without spawning web workers.
 */
vi.mock('@monaco-editor/react', () => {
  interface MockEditorProps {
    value?: string;
    language?: string;
    path?: string;
    options?: { readOnly?: boolean };
    onChange?: (value: string | undefined) => void;
    'aria-label'?: string;
  }

  function MockEditor({
    value = '',
    language,
    path,
    options,
    onChange,
    'aria-label': ariaLabel,
  }: MockEditorProps) {
    return (
      <textarea
        aria-label={ariaLabel ?? 'Code editor'}
        data-testid="mock-editor"
        data-language={language}
        data-path={path}
        data-readonly={options?.readOnly === true ? 'true' : 'false'}
        readOnly={options?.readOnly === true}
        value={value}
        onChange={(event: ChangeEvent<HTMLTextAreaElement>) =>
          onChange?.(event.target.value)
        }
      />
    );
  }

  return { default: MockEditor };
});

// jsdom does not implement the async clipboard API.
Object.defineProperty(navigator, 'clipboard', {
  configurable: true,
  value: {
    writeText: vi.fn(async () => undefined),
  },
});

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  window.sessionStorage.clear();
  vi.unstubAllGlobals();
});
