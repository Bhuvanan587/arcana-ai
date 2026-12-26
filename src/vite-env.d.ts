/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Base URL for the ARCANA backend, e.g. http://localhost:8000/api/v1 */
  readonly VITE_ARCANA_API_BASE_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

