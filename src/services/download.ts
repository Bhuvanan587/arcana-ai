import { getLanguage } from '../data/languages';
import type { LanguageId, OperationId } from '../types';

/**
 * Browser-only file export helpers. No network traffic involved.
 */

export function downloadTextFile(fileName: string, content: string): void {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);

  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  anchor.rel = 'noopener';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();

  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 0);
}

interface OutputFileNameOptions {
  operation: OperationId;
  sourceLanguageId: LanguageId;
  targetLanguageId: LanguageId;
}

/** Derives a sensible file name for the generated output. */
export function buildOutputFileName({
  operation,
  sourceLanguageId,
  targetLanguageId,
}: OutputFileNameOptions): string {
  if (operation === 'transmute') {
    return getLanguage(targetLanguageId).fileName;
  }

  const source = getLanguage(sourceLanguageId);
  const baseName = source.fileName.slice(0, source.fileName.length - source.extension.length - 1);
  const suffix = operation === 'prove' ? 'test' : 'documented';

  return `${baseName}.${suffix}.${source.extension}`;
}
