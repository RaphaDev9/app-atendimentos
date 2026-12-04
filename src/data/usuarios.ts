import type { Papel, Perfil } from '../auth/permissoes';
import { supabase, traduzirErro } from './supabase';

/** Convite: e-mail pré-autorizado com papel definido pelo administrador. */
export interface Convite {
  email: string;
  nome: string;
  papel: Exclude<Papel, 'pendente'>;
  profissionalId: string | null;
  pacientesIds: string[];
}

function sb() {
  if (!supabase) throw new Error('Gestão de usuários exige o servidor (Supabase) configurado.');
  return supabase;
}

function falhar(e: unknown): never {
  throw new Error(traduzirErro(e));
}

type LinhaPerfil = {
  id: string; email: string; nome: string; papel: Papel; profissional_id: string | null;
  pacientes_ids: string[] | null; ativo: boolean;
};

export function perfilDoBanco(r: LinhaPerfil): Perfil {
  return {
    id: r.id, email: r.email, nome: r.nome, papel: r.papel, ativo: r.ativo,
    profissionalId: r.profissional_id, pacientesIds: r.pacientes_ids ?? [],
  };
}

export async function buscarPerfil(id: string): Promise<Perfil | null> {
  const { data, error } = await sb().from('perfis').select('*').eq('id', id).maybeSingle();
  if (error) falhar(error);
  return data ? perfilDoBanco(data as LinhaPerfil) : null;
}

export async function listarPerfis(): Promise<Perfil[]> {
  const { data, error } = await sb().from('perfis').select('*').order('nome');
  if (error) falhar(error);
  return (data as LinhaPerfil[]).map(perfilDoBanco);
}

export async function atualizarPerfil(p: Perfil): Promise<void> {
  const { error } = await sb()
    .from('perfis')
    .update({ nome: p.nome, papel: p.papel, profissional_id: p.profissionalId, pacientes_ids: p.pacientesIds, ativo: p.ativo })
    .eq('id', p.id);
  if (error) falhar(error);
}

export async function excluirPerfil(id: string): Promise<void> {
  const { error } = await sb().from('perfis').delete().eq('id', id);
  if (error) falhar(error);
}

export async function listarConvites(): Promise<Convite[]> {
  const { data, error } = await sb().from('convites').select('*').order('criado_em');
  if (error) falhar(error);
  return (data as { email: string; nome: string; papel: Convite['papel']; profissional_id: string | null; pacientes_ids: string[] }[]).map((c) => ({
    email: c.email, nome: c.nome, papel: c.papel, profissionalId: c.profissional_id, pacientesIds: c.pacientes_ids ?? [],
  }));
}

export async function salvarConvite(c: Convite): Promise<void> {
  const { error } = await sb().from('convites').upsert({
    email: c.email.trim().toLowerCase(), nome: c.nome, papel: c.papel,
    profissional_id: c.profissionalId, pacientes_ids: c.pacientesIds,
  });
  if (error) falhar(error);
}

export async function excluirConvite(email: string): Promise<void> {
  const { error } = await sb().from('convites').delete().eq('email', email);
  if (error) falhar(error);
}
