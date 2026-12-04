/**
 * Informações do ambiente, definidas na hora do build (ver .github/workflows/deploy.yml).
 * - producao: link oficial
 * - teste: link de homologação (/teste/)
 * - desenvolvimento: npm run dev no seu computador
 */
export type Ambiente = 'producao' | 'teste' | 'desenvolvimento';

export const AMBIENTE: Ambiente = (import.meta.env.VITE_AMBIENTE as Ambiente) || 'desenvolvimento';
export const VERSAO: string = import.meta.env.VITE_VERSAO || 'local';

/**
 * Teste e produção ficam no mesmo domínio (github.io) e, portanto, dividiriam o mesmo
 * armazenamento do navegador. Usamos chaves diferentes para não misturar os dados.
 */
export const CHAVE_ARMAZENAMENTO = AMBIENTE === 'teste' ? 'trilha:db:teste' : 'trilha:db';
