/**
 * Core domain types for the ARCANA workspace.
 *
 * Day 2 keeps every interaction client-side: requests are assembled and
 * validated locally, but nothing is transmitted to an AI provider yet.
 */

/* ------------------------------------------------------------------ */
/* Languages                                                           */
/* ------------------------------------------------------------------ */

export type LanguageId =
  | 'python'
  | 'javascript'
  | 'typescript'
  | 'java'
  | 'cpp'
  | 'go';

export type TestFrameworkId =
  | 'pytest'
  | 'unittest'
  | 'jest'
  | 'vitest'
  | 'junit'
  | 'googletest'
  | 'catch2'
  | 'go-test';

export interface TestFrameworkOption {
  readonly id: TestFrameworkId;
  /** Human readable label, e.g. "GoogleTest". */
  readonly label: string;
  readonly description: string;
}

export interface LanguageOption {
  readonly id: LanguageId;
  /** Human readable label, e.g. "C++". */
  readonly label: string;
  /** Monaco language id used for syntax highlighting. */
  readonly monacoLanguage: string;
  /** File extension without the leading dot. */
  readonly extension: string;
  /** Default file name shown in the source panel. */
  readonly fileName: string;
  /** Starter snippet loaded when the language is selected. */
  readonly sampleCode: string;
  /** Test frameworks that are relevant for this language. */
  readonly testFrameworks: readonly TestFrameworkId[];
  /** Framework preselected in the Prove configuration panel. */
  readonly defaultTestFramework: TestFrameworkId;
}

/* ------------------------------------------------------------------ */
/* Operations                                                          */
/* ------------------------------------------------------------------ */

export type OperationId = 'illuminate' | 'prove' | 'transmute';

export interface OperationDefinition {
  readonly id: OperationId;
  /** Short brand name, e.g. "Illuminate". */
  readonly name: string;
  /** Action title, e.g. "Add Comments & Docstrings". */
  readonly title: string;
  readonly description: string;
}

/* ------------------------------------------------------------------ */
/* Illuminate settings                                                 */
/* ------------------------------------------------------------------ */

export type DocumentationStyleId = 'standard' | 'google' | 'numpy' | 'jsdoc';

export interface DocumentationStyleOption {
  readonly id: DocumentationStyleId;
  readonly label: string;
  readonly description: string;
  /** Languages for which the style is idiomatic ("where applicable"). */
  readonly applicableLanguages: readonly LanguageId[];
}

export type DocumentationLevelId = 'minimal' | 'detailed';

export interface DocumentationLevelOption {
  readonly id: DocumentationLevelId;
  readonly label: string;
  readonly description: string;
}

export interface IlluminateSettings {
  readonly style: DocumentationStyleId;
  readonly level: DocumentationLevelId;
}

/* ------------------------------------------------------------------ */
/* Prove settings                                                      */
/* ------------------------------------------------------------------ */

export type TestPreferenceId =
  | 'basic'
  | 'edge-cases'
  | 'boundary'
  | 'invalid-input';

export interface TestPreferenceOption {
  readonly id: TestPreferenceId;
  readonly label: string;
  readonly description: string;
}

export interface ProveSettings {
  readonly frameworkId: TestFrameworkId;
  readonly preferences: readonly TestPreferenceId[];
}


/* ------------------------------------------------------------------ */
/* Generation requests                                                 */
/* ------------------------------------------------------------------ */

export interface IlluminateRequest {
  readonly operation: 'illuminate';
  readonly sourceCode: string;
  readonly sourceLanguageId: LanguageId;
  readonly documentationStyle: DocumentationStyleId;
  readonly documentationLevel: DocumentationLevelId;
}

export interface ProveRequest {
  readonly operation: 'prove';
  readonly sourceCode: string;
  readonly sourceLanguageId: LanguageId;
  readonly testFramework: TestFrameworkId;
  readonly testPreferences: readonly TestPreferenceId[];
}

export interface TransmuteRequest {
  readonly operation: 'transmute';
  readonly sourceCode: string;
  readonly sourceLanguageId: LanguageId;
  readonly targetLanguageId: LanguageId;
}

export type GenerationRequest =
  | IlluminateRequest
  | ProveRequest
  | TransmuteRequest;

/** Everything the generation controller needs to validate and build a request. */
export interface GenerationInputs {
  readonly sourceCode: string;
  readonly sourceLanguageId: LanguageId;
  readonly operation: OperationId;
  readonly illuminateSettings: IlluminateSettings;
  readonly proveSettings: ProveSettings;
  readonly targetLanguageId: LanguageId;
}

export type GenerationIssueField = 'source' | 'settings';

export interface GenerationIssue {
  readonly field: GenerationIssueField;
  readonly message: string;
}

export interface GenerationValidation {
  readonly valid: boolean;
  readonly issues: readonly GenerationIssue[];
}

export type GenerationStatus =
  | 'idle'
  | 'preparing'
  | 'succeeded'
  | 'failed';

/** Successful generation result returned by the ARCANA backend. */
export interface GenerationResult {
  readonly generatedCode: string;
  readonly explanation: string | null;
  readonly warnings: readonly string[];
}

/** A single field-level detail from the backend error envelope. */
export interface ApiErrorDetail {
  readonly field?: string | null;
  readonly message: string;
  readonly type?: string | null;
}

/** The shared `{error: {...}}` envelope returned by every failed request. */
export interface ApiErrorPayload {
  readonly error?: {
    readonly code?: string;
    readonly message?: string;
    readonly request_id?: string | null;
    readonly details?: readonly ApiErrorDetail[];
  };
}

export interface RequestSummaryItem {
  readonly label: string;
  readonly value: string;
}

/* ------------------------------------------------------------------ */
/* BYOK provider settings                                              */
/* ------------------------------------------------------------------ */

export type ProviderId =
  | 'deepseek'
  | 'openai'
  | 'anthropic'
  | 'google'
  | 'custom';

export interface ProviderDefinition {
  readonly id: ProviderId;
  readonly label: string;
  readonly description: string;
  /** Base endpoint prefilled when the provider is selected. */
  readonly defaultEndpoint: string;
  /** Model id prefilled when the provider is selected. */
  readonly defaultModel: string;
  readonly keyPlaceholder: string;
}

/** Interface-only configuration state. Never persisted or transmitted. */
export interface ByokSettings {
  readonly providerId: ProviderId;
  readonly endpoint: string;
  readonly apiKey: string;
  readonly model: string;
}

/* ------------------------------------------------------------------ */
/* Toasts                                                              */
/* ------------------------------------------------------------------ */

export type ToastVariant = 'info' | 'success' | 'warning' | 'error';

export interface ToastMessage {
  readonly id: number;
  readonly title: string;
  readonly message?: string;
  readonly variant: ToastVariant;
}

export interface NotifyInput {
  readonly title: string;
  readonly message?: string;
  readonly variant?: ToastVariant;
}

export type Notify = (input: NotifyInput) => void;

/* ------------------------------------------------------------------ */
/* Transmute settings                                                  */
/* ------------------------------------------------------------------ */

export interface TransmuteSettings {
  readonly targetLanguageId: LanguageId;
}
