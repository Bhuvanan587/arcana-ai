import {
  getDocumentationLevel,
  getDocumentationStyle,
  isDocumentationStyleApplicable,
} from '../data/documentation';
import { getLanguage } from '../data/languages';
import { getOperation } from '../data/operations';
import {
  getTestFramework,
  getTestPreferences,
  isTestFrameworkSupported,
} from '../data/testFrameworks';
import type {
  GenerationInputs,
  GenerationRequest,
  GenerationValidation,
  GenerationIssue,
  RequestSummaryItem,
} from '../types';

/**
 * Pure request preparation. Everything in this module runs locally:
 * no network access, no provider SDK, no fabricated output.
 */

export const EMPTY_SOURCE_MESSAGE = 'Add or paste source code before generating.';
export const TARGET_LANGUAGE_MESSAGE =
  'Choose a target language that is different from the source language.';
export const EMPTY_PREFERENCES_MESSAGE = 'Select at least one test preference.';

export function validateGeneration(inputs: GenerationInputs): GenerationValidation {
  const issues: GenerationIssue[] = [];
  const language = getLanguage(inputs.sourceLanguageId);

  if (inputs.sourceCode.trim() === '') {
    issues.push({ field: 'source', message: EMPTY_SOURCE_MESSAGE });
  }

  switch (inputs.operation) {
    case 'illuminate': {
      const { style } = inputs.illuminateSettings;
      if (!isDocumentationStyleApplicable(style, inputs.sourceLanguageId)) {
        issues.push({
          field: 'settings',
          message: `${getDocumentationStyle(style).label} documentation is not available for ${language.label}. Choose Standard documentation.`,
        });
      }
      break;
    }
    case 'prove': {
      const { frameworkId, preferences } = inputs.proveSettings;
      if (!isTestFrameworkSupported(frameworkId, inputs.sourceLanguageId)) {
        issues.push({
          field: 'settings',
          message: `${getTestFramework(frameworkId).label} is not available for ${language.label}. Choose a supported framework.`,
        });
      }
      if (preferences.length === 0) {
        issues.push({ field: 'settings', message: EMPTY_PREFERENCES_MESSAGE });
      }
      break;
    }
    case 'transmute': {
      if (inputs.targetLanguageId === inputs.sourceLanguageId) {
        issues.push({ field: 'settings', message: TARGET_LANGUAGE_MESSAGE });
      }
      break;
    }
  }

  return { valid: issues.length === 0, issues };
}

/** Builds the typed request object that a future API layer will consume. */
export function buildGenerationRequest(inputs: GenerationInputs): GenerationRequest {
  const validation = validateGeneration(inputs);
  if (!validation.valid) {
    const [firstIssue] = validation.issues;
    throw new Error(`Cannot build an invalid generation request: ${firstIssue?.message ?? 'unknown issue'}`);
  }

  switch (inputs.operation) {
    case 'illuminate':
      return {
        operation: 'illuminate',
        sourceCode: inputs.sourceCode,
        sourceLanguageId: inputs.sourceLanguageId,
        documentationStyle: inputs.illuminateSettings.style,
        documentationLevel: inputs.illuminateSettings.level,
      };
    case 'prove':
      return {
        operation: 'prove',
        sourceCode: inputs.sourceCode,
        sourceLanguageId: inputs.sourceLanguageId,
        testFramework: inputs.proveSettings.frameworkId,
        testPreferences: inputs.proveSettings.preferences,
      };
    case 'transmute':
      return {
        operation: 'transmute',
        sourceCode: inputs.sourceCode,
        sourceLanguageId: inputs.sourceLanguageId,
        targetLanguageId: inputs.targetLanguageId,
      };
  }
}

/** Compact, human-readable description of a prepared request. */
export function describeGenerationRequest(
  request: GenerationRequest,
): readonly RequestSummaryItem[] {
  const operation = getOperation(request.operation);
  const source = getLanguage(request.sourceLanguageId);
  const items: RequestSummaryItem[] = [
    { label: 'Operation', value: operation.name },
    { label: 'Source', value: source.label },
  ];

  switch (request.operation) {
    case 'illuminate':
      items.push(
        { label: 'Style', value: getDocumentationStyle(request.documentationStyle).label },
        { label: 'Depth', value: getDocumentationLevel(request.documentationLevel).label },
      );
      break;
    case 'prove':
      items.push(
        { label: 'Framework', value: getTestFramework(request.testFramework).label },
        {
          label: 'Coverage',
          value: getTestPreferences(request.testPreferences)
            .map((preference) => preference.label)
            .join(', '),
        },
      );
      break;
    case 'transmute':
      items.push(
        { label: 'Target', value: getLanguage(request.targetLanguageId).label },
        { label: 'Direction', value: `${source.label} → ${getLanguage(request.targetLanguageId).label}` },
      );
      break;
  }

  return items;
}
