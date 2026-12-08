import { describe, expect, it } from 'vitest';
import {
  EMPTY_PREFERENCES_MESSAGE,
  EMPTY_SOURCE_MESSAGE,
  TARGET_LANGUAGE_MESSAGE,
  buildGenerationRequest,
  describeGenerationRequest,
  validateGeneration,
} from './generation';
import type { GenerationInputs } from '../types';

const VALID_INPUTS: GenerationInputs = {
  sourceCode: 'def add(a: int, b: int) -> int:\n    return a + b\n',
  sourceLanguageId: 'python',
  operation: 'illuminate',
  illuminateSettings: { style: 'google', level: 'detailed' },
  proveSettings: { frameworkId: 'pytest', preferences: ['basic', 'edge-cases'] },
  targetLanguageId: 'typescript',
};

describe('validateGeneration', () => {
  it('rejects empty or whitespace-only source code', () => {
    for (const operation of ['illuminate', 'prove', 'transmute'] as const) {
      const validation = validateGeneration({
        ...VALID_INPUTS,
        sourceCode: '   \n\t ',
        operation,
      });
      expect(validation.valid).toBe(false);
      expect(validation.issues).toEqual([
        { field: 'source', message: EMPTY_SOURCE_MESSAGE },
      ]);
    }
  });

  it('accepts a valid Illuminate configuration', () => {
    expect(validateGeneration(VALID_INPUTS)).toEqual({ valid: true, issues: [] });
  });

  it('rejects a documentation style that does not apply to the language', () => {
    const validation = validateGeneration({
      ...VALID_INPUTS,
      illuminateSettings: { style: 'jsdoc', level: 'minimal' },
    });
    expect(validation.valid).toBe(false);
    expect(validation.issues[0]?.field).toBe('settings');
    expect(validation.issues[0]?.message).toContain('JSDoc documentation is not available for Python');
  });

  it('rejects frameworks that do not support the source language', () => {
    const validation = validateGeneration({
      ...VALID_INPUTS,
      operation: 'prove',
      proveSettings: { frameworkId: 'pytest', preferences: ['basic'] },
      sourceLanguageId: 'java',
      illuminateSettings: { style: 'standard', level: 'detailed' },
    });
    expect(validation.valid).toBe(false);
    expect(validation.issues[0]?.message).toContain('pytest is not available for Java');
  });

  it('requires at least one test preference', () => {
    const validation = validateGeneration({
      ...VALID_INPUTS,
      operation: 'prove',
      proveSettings: { frameworkId: 'pytest', preferences: [] },
    });
    expect(validation.valid).toBe(false);
    expect(validation.issues.some((issue) => issue.message === EMPTY_PREFERENCES_MESSAGE)).toBe(
      true,
    );
  });

  it('rejects a target language identical to the source language', () => {
    const validation = validateGeneration({
      ...VALID_INPUTS,
      operation: 'transmute',
      targetLanguageId: 'python',
    });
    expect(validation.valid).toBe(false);
    expect(validation.issues.map((issue) => issue.message)).toContain(TARGET_LANGUAGE_MESSAGE);
  });
});

describe('buildGenerationRequest', () => {
  it('builds the typed Illuminate request', () => {
    expect(buildGenerationRequest(VALID_INPUTS)).toEqual({
      operation: 'illuminate',
      sourceCode: VALID_INPUTS.sourceCode,
      sourceLanguageId: 'python',
      documentationStyle: 'google',
      documentationLevel: 'detailed',
    });
  });

  it('builds the typed Prove request', () => {
    expect(
      buildGenerationRequest({
        ...VALID_INPUTS,
        operation: 'prove',
        proveSettings: { frameworkId: 'pytest', preferences: ['edge-cases', 'boundary'] },
      }),
    ).toEqual({
      operation: 'prove',
      sourceCode: VALID_INPUTS.sourceCode,
      sourceLanguageId: 'python',
      testFramework: 'pytest',
      testPreferences: ['edge-cases', 'boundary'],
    });
  });

  it('builds the typed Transmute request', () => {
    expect(buildGenerationRequest({ ...VALID_INPUTS, operation: 'transmute' })).toEqual({
      operation: 'transmute',
      sourceCode: VALID_INPUTS.sourceCode,
      sourceLanguageId: 'python',
      targetLanguageId: 'typescript',
    });
  });

  it('refuses to build a request from invalid inputs', () => {
    expect(() =>
      buildGenerationRequest({ ...VALID_INPUTS, sourceCode: '' }),
    ).toThrow(/Cannot build an invalid generation request/);
  });
});

describe('describeGenerationRequest', () => {
  it('summarises each operation for the action bar', () => {
    const illuminate = describeGenerationRequest(buildGenerationRequest(VALID_INPUTS));
    expect(illuminate.map((item) => item.label)).toEqual([
      'Operation',
      'Source',
      'Style',
      'Depth',
    ]);
    expect(illuminate[2]?.value).toBe('Google style');

    const prove = describeGenerationRequest(
      buildGenerationRequest({ ...VALID_INPUTS, operation: 'prove' }),
    );
    expect(prove.map((item) => item.label)).toEqual([
      'Operation',
      'Source',
      'Framework',
      'Coverage',
    ]);
    expect(prove[2]?.value).toBe('pytest');

    const transmute = describeGenerationRequest(
      buildGenerationRequest({ ...VALID_INPUTS, operation: 'transmute' }),
    );
    expect(transmute.map((item) => item.label)).toEqual([
      'Operation',
      'Source',
      'Target',
      'Direction',
    ]);
    expect(transmute[3]?.value).toBe('Python → TypeScript');
  });
});
