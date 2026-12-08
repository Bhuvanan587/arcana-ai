import { describe, expect, it } from 'vitest';
import { LANGUAGES, getLanguage, isPristineSample, pickAlternativeLanguage } from './languages';
import {
  TEST_FRAMEWORKS,
  getTestFrameworksForLanguage,
  isTestFrameworkSupported,
  resolveTestFramework,
} from './testFrameworks';

describe('language configuration', () => {
  it('defines complete metadata for the six supported languages', () => {
    expect(LANGUAGES.map((language) => language.id)).toEqual([
      'python',
      'javascript',
      'typescript',
      'java',
      'cpp',
      'go',
    ]);

    for (const language of LANGUAGES) {
      expect(language.label.length).toBeGreaterThan(0);
      expect(language.monacoLanguage.length).toBeGreaterThan(0);
      expect(language.extension.length).toBeGreaterThan(0);
      expect(language.sampleCode.trim().length).toBeGreaterThan(0);
      expect(language.testFrameworks.length).toBeGreaterThan(0);
      expect(language.testFrameworks).toContain(language.defaultTestFramework);
      expect(language.fileName.endsWith(`.${language.extension}`)).toBe(true);
    }
  });

  it('maps Monaco identifiers and file extensions correctly', () => {
    expect(getLanguage('python')).toMatchObject({ monacoLanguage: 'python', extension: 'py' });
    expect(getLanguage('javascript')).toMatchObject({
      monacoLanguage: 'javascript',
      extension: 'js',
    });
    expect(getLanguage('typescript')).toMatchObject({
      monacoLanguage: 'typescript',
      extension: 'ts',
    });
    expect(getLanguage('java')).toMatchObject({ monacoLanguage: 'java', extension: 'java' });
    expect(getLanguage('cpp')).toMatchObject({ monacoLanguage: 'cpp', extension: 'cpp' });
    expect(getLanguage('go')).toMatchObject({ monacoLanguage: 'go', extension: 'go' });
  });

  it('only references test frameworks that are actually defined', () => {
    const definedIds = TEST_FRAMEWORKS.map((framework) => framework.id);
    for (const language of LANGUAGES) {
      for (const frameworkId of language.testFrameworks) {
        expect(definedIds).toContain(frameworkId);
      }
    }
  });

  it('exposes language-appropriate frameworks with a valid default', () => {
    expect(getTestFrameworksForLanguage('python').map((framework) => framework.id)).toEqual([
      'pytest',
      'unittest',
    ]);
    expect(getTestFrameworksForLanguage('javascript').map((framework) => framework.id)).toEqual([
      'jest',
      'vitest',
    ]);
    expect(getTestFrameworksForLanguage('typescript').map((framework) => framework.id)).toEqual([
      'vitest',
      'jest',
    ]);
    expect(getTestFrameworksForLanguage('java').map((framework) => framework.id)).toEqual([
      'junit',
    ]);
    expect(getTestFrameworksForLanguage('cpp').map((framework) => framework.id)).toEqual([
      'googletest',
      'catch2',
    ]);
    expect(getTestFrameworksForLanguage('go').map((framework) => framework.id)).toEqual([
      'go-test',
    ]);
  });

  it('resolves unsupported frameworks to the language default', () => {
    expect(isTestFrameworkSupported('pytest', 'python')).toBe(true);
    expect(isTestFrameworkSupported('pytest', 'java')).toBe(false);
    expect(resolveTestFramework('pytest', 'java')).toBe('junit');
    expect(resolveTestFramework('vitest', 'typescript')).toBe('vitest');
  });

  it('detects pristine starter samples', () => {
    const sample = getLanguage('go').sampleCode;
    expect(isPristineSample(sample, 'go')).toBe(true);
    expect(isPristineSample(`${sample}\n`, 'go')).toBe(false);
    expect(isPristineSample(sample, 'python')).toBe(false);
  });

  it('picks an alternative language that differs from the exclusion', () => {
    expect(pickAlternativeLanguage('python')).toBe('javascript');
    expect(pickAlternativeLanguage('javascript')).toBe('python');
    expect(pickAlternativeLanguage('typescript')).toBe('python');
  });
});
