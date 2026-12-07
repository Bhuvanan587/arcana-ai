import { loader } from '@monaco-editor/react';
import * as monaco from 'monaco-editor/esm/vs/editor/editor.api';

// Editor core contributions (find, folding, suggest, hover, bracket pairs, …).
import 'monaco-editor/esm/vs/editor/editor.all.js';
// JS/TS language service — rich IntelliSense inside the source editor.
import 'monaco-editor/esm/vs/language/typescript/monaco.contribution';
// Syntax definitions for exactly the six languages ARCANA supports.
import 'monaco-editor/esm/vs/basic-languages/python/python.contribution';
import 'monaco-editor/esm/vs/basic-languages/javascript/javascript.contribution';
import 'monaco-editor/esm/vs/basic-languages/typescript/typescript.contribution';
import 'monaco-editor/esm/vs/basic-languages/java/java.contribution';
import 'monaco-editor/esm/vs/basic-languages/cpp/cpp.contribution';
import 'monaco-editor/esm/vs/basic-languages/go/go.contribution';

import EditorWorker from 'monaco-editor/esm/vs/editor/editor.worker?worker';
import TypeScriptWorker from 'monaco-editor/esm/vs/language/typescript/ts.worker?worker';

/**
 * Ships Monaco with the application bundle instead of loading it from a CDN.
 * Only the six supported language definitions are registered, keeping the
 * workspace fully self-contained, offline-friendly and lean.
 */

/** Monaco's own `Environment` type is already declared globally. */
const monacoEnvironment: monaco.Environment = {
  getWorker(_workerId, label) {
    if (label === 'typescript' || label === 'javascript') {
      return new TypeScriptWorker();
    }
    return new EditorWorker();
  },
};

self.MonacoEnvironment = monacoEnvironment;

loader.config({ monaco });

export {};

