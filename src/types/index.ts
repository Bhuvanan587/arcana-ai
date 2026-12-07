/**
 * Core domain types for the ARCANA workspace.
 */

export type LanguageId =
  | 'python'
  | 'javascript'
  | 'typescript'
  | 'java'
  | 'cpp'
  | 'go';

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
}

export type OperationId = 'illuminate' | 'prove' | 'transmute';

export interface OperationDefinition {
  readonly id: OperationId;
  /** Short brand name, e.g. "Illuminate". */
  readonly name: string;
  /** Action title, e.g. "Add Comments & Docstrings". */
  readonly title: string;
  readonly description: string;
}

export interface ToastMessage {
  readonly id: number;
  readonly title: string;
  readonly message?: string;
}

export interface NotifyInput {
  readonly title: string;
  readonly message?: string;
}

export type Notify = (input: NotifyInput) => void;
