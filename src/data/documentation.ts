import type {
  DocumentationLevelId,
  DocumentationLevelOption,
  DocumentationStyleId,
  DocumentationStyleOption,
  LanguageId,
} from '../types';

/**
 * Documentation conventions offered by Illuminate.
 * Styles that only make sense for a subset of languages declare it here,
 * so the configuration panel stays honest about applicability.
 */
export const DOCUMENTATION_STYLES: readonly DocumentationStyleOption[] = [
  {
    id: 'standard',
    label: 'Standard',
    description: 'Language-native comments and docstrings with no formal convention.',
    applicableLanguages: ['python', 'javascript', 'typescript', 'java', 'cpp', 'go'],
  },
  {
    id: 'google',
    label: 'Google style',
    description: 'Python docstrings with Args, Returns and Raises sections.',
    applicableLanguages: ['python'],
  },
  {
    id: 'numpy',
    label: 'NumPy style',
    description: 'NumPy docstrings with underlined Parameters and Returns sections.',
    applicableLanguages: ['python'],
  },
  {
    id: 'jsdoc',
    label: 'JSDoc',
    description: 'JSDoc blocks with @param, @returns and @throws tags.',
    applicableLanguages: ['javascript', 'typescript'],
  },
];

export const DOCUMENTATION_LEVELS: readonly DocumentationLevelOption[] = [
  {
    id: 'minimal',
    label: 'Minimal',
    description: 'One-line summaries and short inline notes — the essentials only.',
  },
  {
    id: 'detailed',
    label: 'Detailed',
    description: 'Full parameter, return and error documentation with inline explanations.',
  },
];

export function getDocumentationStyle(id: DocumentationStyleId): DocumentationStyleOption {
  const style = DOCUMENTATION_STYLES.find((option) => option.id === id);
  if (!style) {
    throw new Error(`Unsupported documentation style: ${id}`);
  }
  return style;
}

export function getDocumentationLevel(id: DocumentationLevelId): DocumentationLevelOption {
  const level = DOCUMENTATION_LEVELS.find((option) => option.id === id);
  if (!level) {
    throw new Error(`Unsupported documentation level: ${id}`);
  }
  return level;
}

export function isDocumentationStyleApplicable(
  styleId: DocumentationStyleId,
  languageId: LanguageId,
): boolean {
  return getDocumentationStyle(styleId).applicableLanguages.includes(languageId);
}

/** Styles offered for the current source language ("JSDoc where applicable"). */
export function getDocumentationStylesForLanguage(
  languageId: LanguageId,
): readonly DocumentationStyleOption[] {
  return DOCUMENTATION_STYLES.filter((style) =>
    style.applicableLanguages.includes(languageId),
  );
}

/** Falls back to Standard when a style does not apply to the new language. */
export function resolveDocumentationStyle(
  styleId: DocumentationStyleId,
  languageId: LanguageId,
): DocumentationStyleId {
  return isDocumentationStyleApplicable(styleId, languageId) ? styleId : 'standard';
}

/** Human-readable summary of the selected documentation configuration. */
export function describeDocumentationConfiguration(
  styleId: DocumentationStyleId,
  levelId: DocumentationLevelId,
): string {
  const style = getDocumentationStyle(styleId);
  const level = getDocumentationLevel(levelId);
  return `${style.label} · ${level.label} depth — ${style.description} ${level.description}`;
}
