import type {
  LanguageId,
  TestFrameworkId,
  TestFrameworkOption,
  TestPreferenceId,
  TestPreferenceOption,
} from '../types';
import { getLanguage } from './languages';

/** Frameworks offered by Prove, keyed by the languages they support. */
export const TEST_FRAMEWORKS: readonly TestFrameworkOption[] = [
  {
    id: 'pytest',
    label: 'pytest',
    description: 'Fixture-driven tests with plain assert statements.',
  },
  {
    id: 'unittest',
    label: 'unittest',
    description: "Python's built-in xUnit-style testing framework.",
  },
  {
    id: 'jest',
    label: 'Jest',
    description: 'Batteries-included runner with snapshots and mocks.',
  },
  {
    id: 'vitest',
    label: 'Vitest',
    description: 'Vite-native runner with a Jest-compatible API.',
  },
  {
    id: 'junit',
    label: 'JUnit',
    description: 'The standard JVM testing framework for Java.',
  },
  {
    id: 'googletest',
    label: 'GoogleTest',
    description: 'Google’s C++ testing framework with rich assertions.',
  },
  {
    id: 'catch2',
    label: 'Catch2',
    description: 'Header-only C++ testing with BDD-style sections.',
  },
  {
    id: 'go-test',
    label: 'Standard testing package',
    description: 'Go’s built-in `testing` package with table-driven tests.',
  },
];

export const TEST_PREFERENCES: readonly TestPreferenceOption[] = [
  {
    id: 'basic',
    label: 'Basic tests',
    description: 'Happy-path coverage for the primary behaviour.',
  },
  {
    id: 'edge-cases',
    label: 'Edge cases',
    description: 'Empty inputs, single values, duplicates and unusual shapes.',
  },
  {
    id: 'boundary',
    label: 'Boundary conditions',
    description: 'Limits, thresholds, zero and maximum values.',
  },
  {
    id: 'invalid-input',
    label: 'Invalid input',
    description: 'Malformed values, nulls and expected failures.',
  },
];

export function getTestFramework(id: TestFrameworkId): TestFrameworkOption {
  const framework = TEST_FRAMEWORKS.find((option) => option.id === id);
  if (!framework) {
    throw new Error(`Unsupported test framework: ${id}`);
  }
  return framework;
}

/** Frameworks relevant to a language, as declared in the language config. */
export function getTestFrameworksForLanguage(
  languageId: LanguageId,
): readonly TestFrameworkOption[] {
  return getLanguage(languageId).testFrameworks.map(getTestFramework);
}

export function isTestFrameworkSupported(
  frameworkId: TestFrameworkId,
  languageId: LanguageId,
): boolean {
  return getLanguage(languageId).testFrameworks.includes(frameworkId);
}

/** Keeps the current framework when valid, otherwise uses the language default. */
export function resolveTestFramework(
  frameworkId: TestFrameworkId,
  languageId: LanguageId,
): TestFrameworkId {
  return isTestFrameworkSupported(frameworkId, languageId)
    ? frameworkId
    : getLanguage(languageId).defaultTestFramework;
}

export function getTestPreferences(
  ids: readonly TestPreferenceId[],
): readonly TestPreferenceOption[] {
  return TEST_PREFERENCES.filter((preference) => ids.includes(preference.id));
}
