import type { LanguageId, LanguageOption } from '../types';

/**
 * The six languages supported by the ARCANA workspace.
 * Order is intentional: it drives the selectors and the sample switcher.
 */
export const LANGUAGES: readonly LanguageOption[] = [
  {
    id: 'python',
    label: 'Python',
    monacoLanguage: 'python',
    extension: 'py',
    fileName: 'calculator.py',
  },
  {
    id: 'javascript',
    label: 'JavaScript',
    monacoLanguage: 'javascript',
    extension: 'js',
    fileName: 'calculator.js',
  },
  {
    id: 'typescript',
    label: 'TypeScript',
    monacoLanguage: 'typescript',
    extension: 'ts',
    fileName: 'calculator.ts',
  },
  {
    id: 'java',
    label: 'Java',
    monacoLanguage: 'java',
    extension: 'java',
    fileName: 'Calculator.java',
  },
  {
    id: 'cpp',
    label: 'C++',
    monacoLanguage: 'cpp',
    extension: 'cpp',
    fileName: 'calculator.cpp',
  },
  {
    id: 'go',
    label: 'Go',
    monacoLanguage: 'go',
    extension: 'go',
    fileName: 'main.go',
  },
];

export function getLanguage(id: LanguageId): LanguageOption {
  const language = LANGUAGES.find((option) => option.id === id);
  if (!language) {
    throw new Error(`Unsupported language id: ${id}`);
  }
  return language;
}

/** Returns the first supported language that differs from `excluded`. */
export function pickAlternativeLanguage(excluded: LanguageId): LanguageId {
  const alternative = LANGUAGES.find((option) => option.id !== excluded);
  return alternative ? alternative.id : 'javascript';
}
