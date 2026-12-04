/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_AMBIENTE?: string;
  readonly VITE_VERSAO?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
