import type { Perfil } from '../auth/permissoes';
import type { Db } from '../types';
import { LocalRepository } from './localRepository';
import type { Repository } from './repository';
import { supabase } from './supabase';
import { SupabaseRepository } from './supabaseRepository';

/** Com Supabase configurado: banco no servidor. Sem: dados no navegador (modo demonstração). */
export function criarRepositorio(perfil: Perfil): Repository {
  return supabase ? new SupabaseRepository(supabase, perfil) : new LocalRepository();
}

/**
 * Recorta os dados ao que o perfil pode ver. No Supabase isso já vem filtrado do servidor;
 * aqui é a segunda camada (e a única no modo demonstração).
 */
export function filtrarPorPerfil(db: Db, perfil: Perfil): Db {
  if (perfil.papel === 'admin' || perfil.papel === 'profissional') return db;
  if (perfil.papel !== 'responsavel') return { pacientes: [], profissionais: [], metas: [], sessoes: [] };
  const meus = new Set(perfil.pacientesIds);
  return {
    pacientes: db.pacientes.filter((p) => meus.has(p.id)),
    profissionais: db.profissionais,
    metas: db.metas.filter((m) => meus.has(m.pacienteId)),
    sessoes: db.sessoes
      .filter((s) => meus.has(s.pacienteId))
      .map((s) => ({ ...s, comportamento: '', evolucao: '', engajamento: 0, avaliacoes: s.avaliacoes.map((a) => ({ ...a, nota: '' })) })),
  };
}
