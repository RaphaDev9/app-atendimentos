export type Papel = 'admin' | 'profissional' | 'responsavel' | 'pendente';

export const PAPEL_ROTULO: Record<Papel, string> = {
  admin: 'Administrador',
  profissional: 'Profissional',
  responsavel: 'Responsável (usuário comum)',
  pendente: 'Bloqueado',
};

/** Nome curto do nível, para o próprio usuário ver na sua conta. */
export const PAPEL_CURTO: Record<Papel, string> = {
  admin: 'Administrador',
  profissional: 'Profissional',
  responsavel: 'Responsável',
  pendente: 'Bloqueado',
};

/** Usuário logado. */
export interface Perfil {
  id: string;
  email: string;
  nome: string;
  papel: Papel;
  profissionalId: string | null; // vínculo com a equipe (papel profissional)
  pacientesIds: string[]; // pacientes que o responsável pode ver
  ativo: boolean;
}

/**
 * O que cada papel pode fazer NA TELA.
 * Atenção: isto só esconde botões. A proteção real dos dados está nas regras do banco
 * (supabase/schema.sql); as duas precisam andar juntas.
 */
export function permissoes(p: Perfil | null) {
  const papel = p?.ativo ? p.papel : undefined;
  const admin = papel === 'admin';
  const equipe = admin || papel === 'profissional';
  return {
    papel,
    admin,
    equipe,
    familia: papel === 'responsavel',
    editarPacientes: equipe,
    excluirPacientes: admin,
    editarMetas: equipe,
    gerenciarEquipe: admin,
    gerenciarUsuarios: admin,
    gerenciarDados: admin,
    verNotasClinicas: equipe,
    registrarSessao: admin || (papel === 'profissional' && !!p?.profissionalId),
    /** Sessão que o usuário pode editar/excluir. */
    editarSessao: (s: { profissionalId: string }) => admin || (papel === 'profissional' && !!p?.profissionalId && s.profissionalId === p.profissionalId),
  };
}

export type Permissoes = ReturnType<typeof permissoes>;
