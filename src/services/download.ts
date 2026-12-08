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

function stripExtension(fileName: string, extension: string): string {
  return fileName.slice(0, fileName.length - extension.length - 1);
}

/** Test files follow each language's conventional naming scheme. */
function buildTestFileName(sourceLanguageId: LanguageId): string {
  const source = getLanguage(sourceLanguageId);
  const baseName = stripExtension(source.fileName, source.extension);

  switch (source.id) {
    case 'python':
      return `test_${baseName}.py`;
    case 'go':
      return `${baseName}_test.go`;
    case 'java':
      return `${baseName}Test.java`;
    case 'cpp':
      return `${baseName}_test.cpp`;
    default:
      return `${baseName}.test.${source.extension}`;
  }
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

  if (operation === 'prove') {
    return buildTestFileName(sourceLanguageId);
  }

  const source = getLanguage(sourceLanguageId);
  const baseName = stripExtension(source.fileName, source.extension);
  return `${baseName}.documented.${source.extension}`;
}
