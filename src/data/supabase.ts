import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const chave = import.meta.env.VITE_SUPABASE_CHAVE_PUBLICA;

/**
 * Cliente do Supabase, ou null quando o app roda sem servidor (modo demonstração).
 * A chave "publishable/anon" é pública por natureza: a proteção dos dados vem das regras
 * de acesso (RLS) definidas em supabase/schema.sql.
 */
export const supabase: SupabaseClient | null = url && chave ? createClient(url, chave) : null;

/** Converte as chaves de primeiro nível: criadoEm → criado_em */
export function paraBanco(obj: object): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(obj)
      .filter(([, v]) => v !== undefined)
      .map(([k, v]) => [k.replace(/[A-Z]/g, (l) => '_' + l.toLowerCase()), v]),
  );
}

/** Converte as chaves de primeiro nível: criado_em → criadoEm */
export function doBanco<T>(obj: Record<string, unknown>): T {
  return Object.fromEntries(
    Object.entries(obj).map(([k, v]) => [k.replace(/_([a-z])/g, (_, l: string) => l.toUpperCase()), v ?? undefined]),
  ) as T;
}

/** Mensagens de erro do Supabase em português. */
export function traduzirErro(e: unknown): string {
  const msg = (e as { message?: string })?.message ?? String(e);
  const mapa: [RegExp, string][] = [
    [/Invalid login credentials/i, 'E-mail ou senha incorretos.'],
    [/Email not confirmed/i, 'E-mail ainda não confirmado. Verifique sua caixa de entrada.'],
    [/User already registered/i, 'Já existe uma conta com este e-mail. Use "Entrar" ou "Esqueci minha senha".'],
    [/Password should be at least/i, 'A senha precisa ter pelo menos 8 caracteres.'],
    [/row-level security|permission denied/i, 'Você não tem permissão para esta ação.'],
    [/rate limit/i, 'Muitas tentativas. Aguarde alguns minutos e tente de novo.'],
    [/Failed to fetch|NetworkError/i, 'Sem conexão com o servidor. Verifique a internet.'],
  ];
  return mapa.find(([r]) => r.test(msg))?.[1] ?? msg;
}
