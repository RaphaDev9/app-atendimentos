/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_AMBIENTE?: string;
  readonly VITE_VERSAO?: string;
  readonly VITE_SUPABASE_URL?: string;
  readonly VITE_SUPABASE_CHAVE_PUBLICA?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
