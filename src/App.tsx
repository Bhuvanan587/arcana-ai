import { useCallback, useEffect, useMemo, useState } from 'react';
import { CodeWorkspace } from './components/editor/CodeWorkspace';
import { Footer } from './components/layout/Footer';
import { Header } from './components/layout/Header';
import { ActionBar } from './components/operations/ActionBar';
import { OperationSettings } from './components/operations/OperationSettings';
import { OperationSelector } from './components/operations/OperationSelector';
import { SettingsModal } from './components/settings/SettingsModal';
import { ConfirmDialog } from './components/ui/ConfirmDialog';
import { Toast } from './components/ui/Toast';
import { resolveDocumentationStyle } from './data/documentation';
import {
  getLanguage,
  isPristineSample,
  pickAlternativeLanguage,
} from './data/languages';
import { resolveTestFramework } from './data/testFrameworks';
import { useByokSettings } from './hooks/useByokSettings';
import { useGenerationController } from './hooks/useGenerationController';
import { useToast } from './hooks/useToast';
import { buildOutputFileName, downloadTextFile } from './services/download';
import type {
  GenerationInputs,
  IlluminateSettings,
  LanguageId,
  OperationId,
  ProveSettings,
} from './types';

type PendingAction = 'clear' | 'replace-sample' | null;

function App() {
  /* ---------------- Source editor state ---------------- */
  const [sourceLanguageId, setSourceLanguageId] = useState<LanguageId>('python');
  const [sourceCode, setSourceCode] = useState<string>(
    () => getLanguage('python').sampleCode,
  );

  /* ---------------- Output editor state ---------------- */
  // Day 4: the output editor is populated only by a real, successful
  // generation response from the backend. It stays empty until then.
  const [output, setOutput] = useState<string>('');

  /* ---------------- Operation state ---------------- */
  const [operation, setOperation] = useState<OperationId>('illuminate');
  const [illuminateSettings, setIlluminateSettings] = useState<IlluminateSettings>({
    style: 'standard',
    level: 'detailed',
  });
  const [proveSettings, setProveSettings] = useState<ProveSettings>(() => ({
    frameworkId: getLanguage('python').defaultTestFramework,
    preferences: ['basic', 'edge-cases'],
  }));
  const [targetLanguageId, setTargetLanguageId] = useState<LanguageId>('javascript');

  /* ---------------- Interface state ---------------- */
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<PendingAction>(null);

  const { toast, notify, dismissToast } = useToast();
  const byok = useByokSettings();

  const sourceLanguage = useMemo(() => getLanguage(sourceLanguageId), [sourceLanguageId]);
  const targetLanguage = useMemo(() => getLanguage(targetLanguageId), [targetLanguageId]);

  const outputLanguage = operation === 'transmute' ? targetLanguage : sourceLanguage;
  const outputFileName = useMemo(
    () => buildOutputFileName({ operation, sourceLanguageId, targetLanguageId }),
    [operation, sourceLanguageId, targetLanguageId],
  );

  const generationInputs = useMemo<GenerationInputs>(
    () => ({
      sourceCode,
      sourceLanguageId,
      operation,
      illuminateSettings,
      proveSettings,
      targetLanguageId,
    }),
    [
      sourceCode,
      sourceLanguageId,
      operation,
      illuminateSettings,
      proveSettings,
      targetLanguageId,
    ],
  );

  const generation = useGenerationController({ ...generationInputs, notify });
  const { generate } = generation;

  // Publish real generated code into the output editor. A failed or pending
  // request leaves it untouched — nothing is ever fabricated.
  useEffect(() => {
    if (generation.status === 'succeeded' && generation.result) {
      setOutput(generation.result.generatedCode);
    }
  }, [generation.status, generation.result]);

  const sourceIsPristine =
    sourceCode.trim() === '' || isPristineSample(sourceCode, sourceLanguageId);

  const handleSourceLanguageChange = useCallback(
    (nextId: LanguageId) => {
      if (nextId === sourceLanguageId) {
        return;
      }

      // Keep the editor useful: swap pristine or empty content for the new
      // language's sample, but never clobber code the user has written.
      if (sourceCode.trim() === '' || isPristineSample(sourceCode, sourceLanguageId)) {
        setSourceCode(getLanguage(nextId).sampleCode);
      }

      // Source and target must always differ.
      if (targetLanguageId === nextId) {
        setTargetLanguageId(pickAlternativeLanguage(nextId));
      }

      // Documentation styles and test frameworks follow the language.
      setIlluminateSettings((current) => ({
        ...current,
        style: resolveDocumentationStyle(current.style, nextId),
      }));
      setProveSettings((current) => ({
        ...current,
        frameworkId: resolveTestFramework(current.frameworkId, nextId),
      }));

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

  const handleClearRequest = useCallback(() => {
    if (sourceCode.trim() === '') {
      return;
    }
    if (sourceIsPristine) {
      setSourceCode('');
      return;
    }
    setPendingAction('clear');
  }, [sourceCode, sourceIsPristine]);

  const handleInsertSampleRequest = useCallback(() => {
    if (sourceCode.trim() === '' || sourceIsPristine) {
      setSourceCode(sourceLanguage.sampleCode);
      return;
    }
    setPendingAction('replace-sample');
  }, [sourceCode, sourceIsPristine, sourceLanguage]);

  const handleConfirmPendingAction = useCallback(() => {
    if (pendingAction === 'clear') {
      setSourceCode('');
    } else if (pendingAction === 'replace-sample') {
      setSourceCode(sourceLanguage.sampleCode);
    }
    setPendingAction(null);
  }, [pendingAction, sourceLanguage]);

  const handleDownloadOutput = useCallback(() => {
    if (!output) {
      return;
    }

    downloadTextFile(outputFileName, output);
    notify({
      variant: 'success',
      title: 'Download started',
      message: `${outputFileName} is being saved to your device.`,
    });
  }, [notify, output, outputFileName]);

  const handleOpenSettings = useCallback(() => {
    setIsSettingsOpen(true);
  }, []);

  const handleCloseSettings = useCallback(() => {
    setIsSettingsOpen(false);
  }, []);

  /* ---------------- Global keyboard shortcuts ---------------- */
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (isSettingsOpen || pendingAction !== null) {
        return;
      }

      if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
        event.preventDefault();
        generate();
        return;
      }

      if ((event.metaKey || event.ctrlKey) && event.key === ',') {
        event.preventDefault();
        setIsSettingsOpen(true);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [generate, isSettingsOpen, pendingAction]);


  const outputEmptyHint =
    operation === 'illuminate'
      ? 'Documented source will appear here.'
      : operation === 'prove'
        ? 'A generated test suite will appear here.'
        : `Ported ${targetLanguage.label} code will appear here.`;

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
            outputFileName={outputFileName}
            outputEmptyHint={outputEmptyHint}
            onSourceCodeChange={setSourceCode}
            onSourceLanguageChange={handleSourceLanguageChange}
            onClearSource={handleClearRequest}
            onInsertSample={handleInsertSampleRequest}
            onGenerate={generate}
            onDownloadOutput={handleDownloadOutput}
            notify={notify}
          />
          <div className="flex flex-col gap-4">
            <OperationSelector value={operation} onChange={setOperation} />
            <OperationSettings
              operation={operation}
              sourceLanguageId={sourceLanguageId}
              illuminateSettings={illuminateSettings}
              onIlluminateSettingsChange={setIlluminateSettings}
              proveSettings={proveSettings}
              onProveSettingsChange={setProveSettings}
              targetLanguageId={targetLanguageId}
              onTargetLanguageChange={handleTargetLanguageChange}
            />
            <ActionBar
              operation={operation}
              sourceLanguageLabel={sourceLanguage.label}
              validation={generation.validation}
              status={generation.status}
              canGenerate={generation.canGenerate}
              isGenerating={generation.isGenerating}
              lastRequest={generation.lastRequest}
              result={generation.result}
              error={generation.error}
              onGenerate={generate}
            />
          </div>
        </div>
      </main>
      <Footer />
      <Toast toast={toast} onDismiss={dismissToast} />
      <SettingsModal
        open={isSettingsOpen}
        onClose={handleCloseSettings}
        controller={byok}
        notify={notify}
      />
      <ConfirmDialog
        open={pendingAction !== null}
        title={pendingAction === 'clear' ? 'Clear source code?' : 'Replace with sample code?'}
        description={
          pendingAction === 'clear'
            ? `Your current ${sourceLanguage.label} source has not been saved anywhere. Clearing it removes it from the editor.`
            : `Inserting the ${sourceLanguage.label} sample replaces your current source. This cannot be undone.`
        }
        confirmLabel={pendingAction === 'clear' ? 'Clear code' : 'Replace code'}
        onConfirm={handleConfirmPendingAction}
        onCancel={() => setPendingAction(null)}
      />
    </div>
  );
}

export default App;

