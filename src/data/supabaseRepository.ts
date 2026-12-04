import type { SupabaseClient } from '@supabase/supabase-js';
import type { Perfil } from '../auth/permissoes';
import type { CollectionName, Db, ItemOf, Upsert } from '../types';
import { uid } from '../utils';
import type { Repository } from './repository';
import { gerarDemonstracao } from './seed';
import { doBanco, paraBanco, traduzirErro } from './supabase';

const COLECOES: CollectionName[] = ['profissionais', 'pacientes', 'metas', 'sessoes'];

function falhar(error: unknown): never {
  throw new Error(traduzirErro(error));
}

/** Implementação com banco PostgreSQL no Supabase. As regras de acesso ficam no servidor. */
export class SupabaseRepository implements Repository {
  constructor(
    private sb: SupabaseClient,
    private perfil: Perfil,
  ) {}

  private async listar<K extends CollectionName>(col: K): Promise<ItemOf<K>[]> {
    // Responsáveis leem as sessões pela visão sem notas clínicas
    const tabela = col === 'sessoes' && this.perfil.papel === 'responsavel' ? 'sessoes_familia' : col;
    const todos: ItemOf<K>[] = [];
    const pagina = 1000;
    for (let de = 0; ; de += pagina) {
      const { data, error } = await this.sb.from(tabela).select('*').range(de, de + pagina - 1);
      if (error) falhar(error);
      todos.push(...data.map((r) => doBanco<ItemOf<K>>(r)));
      if (data.length < pagina) break;
    }
    if (tabela === 'sessoes_familia') {
      for (const s of todos as Db['sessoes']) Object.assign(s, { comportamento: '', evolucao: '', engajamento: 0 });
    }
    return todos;
  }

  async loadAll(): Promise<Db> {
    const [profissionais, pacientes, metas, sessoes] = await Promise.all(COLECOES.map((c) => this.listar(c)));
    return { profissionais, pacientes, metas, sessoes } as Db;
  }

  async save<K extends CollectionName>(col: K, item: Upsert<ItemOf<K>>): Promise<ItemOf<K>> {
    const linha = paraBanco({ ...item, id: item.id ?? uid() });
    if (col === 'metas' && !('alcancada_em' in linha)) linha.alcancada_em = null;
    const { data, error } = await this.sb.from(col).upsert(linha).select().single();
    if (error) falhar(error);
    return doBanco<ItemOf<K>>(data);
  }

  async remove(col: CollectionName, id: string): Promise<void> {
    // Metas e sessões de um paciente são apagadas em cascata pelo banco
    const { error, count } = await this.sb.from(col).delete({ count: 'exact' }).eq('id', id);
    if (error) falhar(error);
    if (count === 0) throw new Error('Nada foi excluído: você não tem permissão para esta ação.');
  }

  async exportAll(): Promise<Db> {
    return this.loadAll();
  }

  async importAll(db: Db): Promise<void> {
    for (const col of COLECOES) {
      if (!Array.isArray(db[col])) throw new Error(`Backup inválido: falta a lista "${col}".`);
      const linhas = (db[col] as object[]).map((x) => paraBanco(x));
      for (let i = 0; i < linhas.length; i += 500) {
        const { error } = await this.sb.from(col).upsert(linhas.slice(i, i + 500));
        if (error) falhar(error);
      }
    }
  }

  async reset(comDemonstracao: boolean): Promise<void> {
    for (const col of ['sessoes', 'metas', 'pacientes', 'profissionais'] as const) {
      const { error } = await this.sb.from(col).delete().neq('id', '');
      if (error) falhar(error);
    }
    if (comDemonstracao) await this.importAll(gerarDemonstracao());
  }
}
