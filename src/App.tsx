import { useCallback, useMemo, useState } from 'react';
import { CodeWorkspace } from './components/editor/CodeWorkspace';
import { Footer } from './components/layout/Footer';
import { Header } from './components/layout/Header';
import { ActionBar } from './components/operations/ActionBar';
import { OperationSelector } from './components/operations/OperationSelector';
import { Toast } from './components/ui/Toast';
import { getLanguage, pickAlternativeLanguage } from './data/languages';
import { SAMPLE_CODE } from './data/sampleCode';
import { useToast } from './hooks/useToast';
import { buildOutputFileName, downloadTextFile } from './services/download';
import type { LanguageId, OperationId } from './types';

function App() {
  const [sourceLanguageId, setSourceLanguageId] = useState<LanguageId>('python');
  const [targetLanguageId, setTargetLanguageId] = useState<LanguageId>('javascript');
  const [operation, setOperation] = useState<OperationId>('illuminate');
  const [sourceCode, setSourceCode] = useState<string>(SAMPLE_CODE.python);
  // Day 1 ships the interface only — generation is not wired yet.
  const [output] = useState<string>('');

  const { toast, notify, dismissToast } = useToast();

  const sourceLanguage = useMemo(() => getLanguage(sourceLanguageId), [sourceLanguageId]);
  const targetLanguage = useMemo(() => getLanguage(targetLanguageId), [targetLanguageId]);

  const handleSourceLanguageChange = useCallback(
    (nextId: LanguageId) => {
      if (nextId === sourceLanguageId) {
        return;
      }

      // Keep the editor useful: swap pristine or empty content for the new
      // language's sample, but never clobber code the user has written.
      const isPristine = sourceCode.trim() === '' || sourceCode === SAMPLE_CODE[sourceLanguageId];
      if (isPristine) {
        setSourceCode(SAMPLE_CODE[nextId]);
      }

      // Source and target must always differ.
      if (targetLanguageId === nextId) {
        setTargetLanguageId(pickAlternativeLanguage(nextId));
      }

      setSourceLanguageId(nextId);
    },
    [sourceCode, sourceLanguageId, targetLanguageId],
  );

  const handleTargetLanguageChange = useCallback(
    (nextId: LanguageId) => {
      if (nextId === sourceLanguageId) {
        return;
      }
      setTargetLanguageId(nextId);
    },
    [sourceLanguageId],
  );

  const handleClearSource = useCallback(() => {
    setSourceCode('');
  }, []);

  const handleInsertSample = useCallback(() => {
    setSourceCode(SAMPLE_CODE[sourceLanguageId]);
  }, [sourceLanguageId]);

  const handleGenerate = useCallback(() => {
    if (sourceCode.trim() === '') {
      notify({
        title: 'Nothing to generate',
        message: 'Add or insert sample source code before running an operation.',
      });
      return;
    }

    notify({
      title: 'AI generation arrives in a future phase',
      message:
        'Day 1 delivers the ARCANA workspace foundation. Illuminate, Prove and Transmute activate once the AI pipeline is connected.',
    });
  }, [notify, sourceCode]);

  const outputLanguage = operation === 'transmute' ? targetLanguage : sourceLanguage;

  const outputEmptyHint =
    operation === 'illuminate'
      ? 'Documented source will appear here.'
      : operation === 'prove'
        ? 'A generated test suite will appear here.'
        : `Ported ${targetLanguage.label} code will appear here.`;

  const handleDownloadOutput = useCallback(() => {
    if (!output) {
      return;
    }

    const fileName = buildOutputFileName({
      operation,
      sourceLanguageId,
      targetLanguageId,
    });
    downloadTextFile(fileName, output);
    notify({
      title: 'Download started',
      message: `${fileName} is being saved to your device.`,
    });
  }, [notify, operation, output, sourceLanguageId, targetLanguageId]);

  const handleOpenSettings = useCallback(() => {
    notify({
      title: 'Settings are on the roadmap',
      message: 'Workspace preferences and editor configuration ship in a later phase.',
    });
  }, [notify]);

  return (
    <div className="relative flex min-h-dvh flex-col">
      <div className="app-aurora" aria-hidden="true" />
      <Header onOpenSettings={handleOpenSettings} />
      <main className="relative z-10 mx-auto w-full max-w-[1680px] flex-1 px-3 py-4 sm:px-5 sm:py-5 lg:px-6 lg:py-6">
        <div className="flex flex-col gap-5 lg:gap-6">
          <CodeWorkspace
            sourceCode={sourceCode}
            sourceLanguageId={sourceLanguageId}
            outputValue={output}
            outputMonacoLanguage={outputLanguage.monacoLanguage}
            outputLanguageLabel={outputLanguage.label}
            outputEmptyHint={outputEmptyHint}
            onSourceCodeChange={setSourceCode}
            onSourceLanguageChange={handleSourceLanguageChange}
            onClearSource={handleClearSource}
            onInsertSample={handleInsertSample}
            onDownloadOutput={handleDownloadOutput}
            notify={notify}
          />
          <div className="flex flex-col gap-4">
            <OperationSelector value={operation} onChange={setOperation} />
            <ActionBar
              operation={operation}
              sourceLanguageId={sourceLanguageId}
              sourceLanguageLabel={sourceLanguage.label}
              targetLanguageId={targetLanguageId}
              onTargetLanguageChange={handleTargetLanguageChange}
              onGenerate={handleGenerate}
            />
          </div>
        </div>
      </main>
      <Footer />
      <Toast toast={toast} onDismiss={dismissToast} />
    </div>
  );
}

export default App;
