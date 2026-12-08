import { describe, expect, it, vi } from 'vitest';
import { buildOutputFileName, downloadTextFile } from './download';

describe('buildOutputFileName', () => {
  it('uses the target language file name for Transmute', () => {
    expect(
      buildOutputFileName({
        operation: 'transmute',
        sourceLanguageId: 'python',
        targetLanguageId: 'typescript',
      }),
    ).toBe('calculator.ts');
  });

  it('uses conventional test file names for Prove', () => {
    const options = { operation: 'prove' as const, targetLanguageId: 'javascript' as const };
    expect(buildOutputFileName({ ...options, sourceLanguageId: 'python' })).toBe(
      'test_calculator.py',
    );
    expect(buildOutputFileName({ ...options, sourceLanguageId: 'javascript' })).toBe(
      'calculator.test.js',
    );
    expect(buildOutputFileName({ ...options, sourceLanguageId: 'typescript' })).toBe(
      'calculator.test.ts',
    );
    expect(buildOutputFileName({ ...options, sourceLanguageId: 'java' })).toBe(
      'CalculatorTest.java',
    );
    expect(buildOutputFileName({ ...options, sourceLanguageId: 'cpp' })).toBe(
      'calculator_test.cpp',
    );
    expect(buildOutputFileName({ ...options, sourceLanguageId: 'go' })).toBe('main_test.go');
  });

  it('marks documented output for Illuminate', () => {
    expect(
      buildOutputFileName({
        operation: 'illuminate',
        sourceLanguageId: 'go',
        targetLanguageId: 'python',
      }),
    ).toBe('main.documented.go');
  });
});

describe('downloadTextFile', () => {
  it('creates an object URL and clicks a download anchor', () => {
    const createObjectURL = vi.fn(() => 'blob:arcana-test');
    const revokeObjectURL = vi.fn();
    Object.defineProperty(URL, 'createObjectURL', {
      configurable: true,
      value: createObjectURL,
    });
    Object.defineProperty(URL, 'revokeObjectURL', {
      configurable: true,
      value: revokeObjectURL,
    });

    let clickedFileName = '';
    const clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(function (this: HTMLAnchorElement) {
        clickedFileName = this.download;
      });

    downloadTextFile('example.py', 'print("hello")');

    expect(createObjectURL).toHaveBeenCalledWith(expect.any(Blob));
    expect(clickSpy).toHaveBeenCalledTimes(1);
    expect(clickedFileName).toBe('example.py');
    expect(document.querySelector('a[download]')).toBeNull();
  });
});
