import { describe, expect, it } from 'vitest';
import {
  describeDocumentationConfiguration,
  getDocumentationStylesForLanguage,
  resolveDocumentationStyle,
} from './documentation';

describe('documentation styles', () => {
  it('offers only the conventions applicable to the language', () => {
    expect(getDocumentationStylesForLanguage('python').map((style) => style.id)).toEqual([
      'standard',
      'google',
      'numpy',
    ]);
    expect(getDocumentationStylesForLanguage('javascript').map((style) => style.id)).toEqual([
      'standard',
      'jsdoc',
    ]);
    expect(getDocumentationStylesForLanguage('typescript').map((style) => style.id)).toEqual([
      'standard',
      'jsdoc',
    ]);
    expect(getDocumentationStylesForLanguage('java').map((style) => style.id)).toEqual([
      'standard',
    ]);
    expect(getDocumentationStylesForLanguage('go').map((style) => style.id)).toEqual(['standard']);
  });

  it('falls back to Standard when a style does not apply', () => {
    expect(resolveDocumentationStyle('jsdoc', 'python')).toBe('standard');
    expect(resolveDocumentationStyle('google', 'go')).toBe('standard');
    expect(resolveDocumentationStyle('jsdoc', 'typescript')).toBe('jsdoc');
    expect(resolveDocumentationStyle('numpy', 'python')).toBe('numpy');
  });

  it('describes the selected style and depth', () => {
    const description = describeDocumentationConfiguration('google', 'minimal');
    expect(description).toContain('Google style');
    expect(description).toContain('Minimal');
    expect(description).toContain('Python docstrings');
  });
});
