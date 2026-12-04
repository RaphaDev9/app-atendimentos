import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { supabase, traduzirErro } from '../data/supabase';
import { buscarPerfil } from '../data/usuarios';
import { permissoes, type Perfil, type Permissoes } from './permissoes';

/** Perfis fictícios do modo demonstração (sem servidor), para experimentar cada nível de acesso. */
export const PERFIS_DEMO: Perfil[] = [
  { id: 'demo-admin', email: 'admin@exemplo.com', nome: 'Coordenação (demo)', papel: 'admin', profissionalId: null, pacientesIds: [], ativo: true },
  { id: 'demo-prof', email: 'ana@exemplo.com', nome: 'Ana Ribeiro (demo)', papel: 'profissional', profissionalId: 'prof-1', pacientesIds: [], ativo: true },
  { id: 'demo-resp', email: 'mariana@exemplo.com', nome: 'Mariana, mãe do Lucas (demo)', papel: 'responsavel', profissionalId: null, pacientesIds: ['pac-1'], ativo: true },
  { id: 'demo-novo', email: 'novo@exemplo.com', nome: 'Conta nova sem convite (demo)', papel: 'responsavel', profissionalId: null, pacientesIds: [], ativo: true },
];

interface AuthCtx {
  modo: 'servidor' | 'demonstracao';
  carregando: boolean;
  perfil: Perfil | null;
  pode: Permissoes;
  /** true quando o usuário chegou pelo link de "esqueci minha senha" */
  recuperandoSenha: boolean;
  erro: string;
  sair(): Promise<void>;
  recarregarPerfil(): Promise<void>;
  concluirRecuperacao(): void;
  /** Só no modo demonstração: trocar de perfil para ver o app como outro nível. */
  simular(id: string): void;
}

const Ctx = createContext<AuthCtx | null>(null);
const CHAVE_DEMO = 'trilha:perfil-demo';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [perfil, setPerfil] = useState<Perfil | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [recuperandoSenha, setRecuperandoSenha] = useState(false);
  const [erro, setErro] = useState('');
  const [userId, setUserId] = useState<string | null | undefined>(undefined); // undefined = ainda verificando

  const carregarPerfil = useCallback(async (id: string | null | undefined) => {
    setCarregando(true);
    setErro('');
    if (!id) {
      setPerfil(null);
      setCarregando(false);
      return;
    }
    try {
      setPerfil(await buscarPerfil(id));
    } catch (e) {
      setErro(traduzirErro(e));
      setPerfil(null);
    }
    setCarregando(false);
  }, []);

  useEffect(() => {
    if (!supabase) {
      const salvo = localStorage.getItem(CHAVE_DEMO);
      setPerfil(PERFIS_DEMO.find((p) => p.id === salvo) ?? PERFIS_DEMO[0]);
      setCarregando(false);
      return;
    }
    const { data } = supabase.auth.onAuthStateChange((evento, sessao) => {
      if (evento === 'PASSWORD_RECOVERY') setRecuperandoSenha(true);
      // Não chamar o Supabase diretamente dentro deste callback (recomendação da biblioteca)
      setUserId(sessao?.user.id ?? null);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (supabase && userId !== undefined) carregarPerfil(userId);
  }, [userId, carregarPerfil]);

  const valor = useMemo<AuthCtx>(
    () => ({
      modo: supabase ? 'servidor' : 'demonstracao',
      carregando,
      perfil,
      pode: permissoes(perfil),
      recuperandoSenha,
      erro,
      async sair() {
        if (supabase) await supabase.auth.signOut();
        setPerfil(null);
        window.location.hash = '/';
      },
      recarregarPerfil: () => carregarPerfil(userId),
      concluirRecuperacao: () => setRecuperandoSenha(false),
      simular(id) {
        const p = PERFIS_DEMO.find((x) => x.id === id);
        if (!p || supabase) return;
        localStorage.setItem(CHAVE_DEMO, id);
        setPerfil(p);
        window.location.hash = '/';
      },
    }),
    [carregando, perfil, recuperandoSenha, erro, carregarPerfil, userId],
  );

  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>;
}

export function useAuth(): AuthCtx {
  const a = useContext(Ctx);
  if (!a) throw new Error('useAuth fora do AuthProvider');
  return a;
}
