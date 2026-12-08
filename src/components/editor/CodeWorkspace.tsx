import type { LanguageId, Notify } from '../../types';
import { OutputEditor } from './OutputEditor';
import { SourceEditor } from './SourceEditor';

interface CodeWorkspaceProps {
  sourceCode: string;
  sourceLanguageId: LanguageId;
  outputValue: string;
  outputMonacoLanguage: string;
  outputLanguageLabel: string;
  outputFileName: string;
  outputEmptyHint: string;
  onSourceCodeChange: (code: string) => void;
  onSourceLanguageChange: (languageId: LanguageId) => void;
  onClearSource: () => void;
  onInsertSample: () => void;
  onGenerate: () => void;
  onDownloadOutput: () => void;
  notify: Notify;
}

/**
 * Two independent editor panels: editable source on the left,
 * read-only generated output on the right. Each editor scrolls on its own.
 */
export function CodeWorkspace({
  sourceCode,
  sourceLanguageId,
  outputValue,
  outputMonacoLanguage,
  outputLanguageLabel,
  outputFileName,
  outputEmptyHint,
  onSourceCodeChange,
  onSourceLanguageChange,
  onClearSource,
  onInsertSample,
  onGenerate,
  onDownloadOutput,
  notify,
}: CodeWorkspaceProps) {
  return (
    <section aria-label="Code workspace" className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:gap-5">
      <SourceEditor
        code={sourceCode}
        languageId={sourceLanguageId}
        onCodeChange={onSourceCodeChange}
        onLanguageChange={onSourceLanguageChange}
        onClear={onClearSource}
        onInsertSample={onInsertSample}
        onGenerate={onGenerate}
      />
      <OutputEditor
        value={outputValue}
        monacoLanguage={outputMonacoLanguage}
        languageLabel={outputLanguageLabel}
        fileName={outputFileName}
        emptyHint={outputEmptyHint}
        notify={notify}
        onDownload={onDownloadOutput}
      />
    </section>
  );
}
