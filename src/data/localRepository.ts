import type { CollectionName, Db, ItemOf, Upsert } from '../types';
import { uid } from '../utils';
import type { Repository } from './repository';
import { gerarDemonstracao } from './seed';
import { CHAVE_ARMAZENAMENTO } from '../ambiente';

const CHAVE = CHAVE_ARMAZENAMENTO;
const VERSAO_SCHEMA = 1;

interface Armazenado extends Db {
  versao: number;
}

const vazio = (): Db => ({ pacientes: [], profissionais: [], metas: [], sessoes: [] });

/** Implementação que guarda tudo no localStorage do navegador (protótipo). */
export class LocalRepository implements Repository {
  private ler(): Db {
    const bruto = localStorage.getItem(CHAVE);
    if (!bruto) {
      const demo = gerarDemonstracao();
      this.gravar(demo);
      return demo;
    }
    const dados = JSON.parse(bruto) as Armazenado;
    return { ...vazio(), ...dados };
  }

  private gravar(db: Db) {
    const dados: Armazenado = { versao: VERSAO_SCHEMA, ...db };
    localStorage.setItem(CHAVE, JSON.stringify(dados));
  }

  async loadAll(): Promise<Db> {
    return structuredClone(this.ler());
  }

  async save<K extends CollectionName>(col: K, item: Upsert<ItemOf<K>>): Promise<ItemOf<K>> {
    const db = this.ler();
    const lista = db[col] as ItemOf<K>[];
    const salvo = { ...item, id: item.id ?? uid() } as ItemOf<K>;
    const i = lista.findIndex((x) => x.id === salvo.id);
    if (i >= 0) lista[i] = salvo;
    else lista.push(salvo);
    this.gravar(db);
    return structuredClone(salvo);
  }

  async remove(col: CollectionName, id: string): Promise<void> {
    const db = this.ler();
    if (col === 'pacientes') {
      db.pacientes = db.pacientes.filter((p) => p.id !== id);
      db.metas = db.metas.filter((m) => m.pacienteId !== id);
      db.sessoes = db.sessoes.filter((s) => s.pacienteId !== id);
    } else if (col === 'metas') {
      db.metas = db.metas.filter((m) => m.id !== id);
      for (const s of db.sessoes) s.avaliacoes = s.avaliacoes.filter((a) => a.metaId !== id);
    } else {
      (db[col] as { id: string }[]) = (db[col] as { id: string }[]).filter((x) => x.id !== id);
    }
    this.gravar(db);
  }

  async exportAll(): Promise<Db> {
    return this.loadAll();
  }

  async importAll(db: Db): Promise<void> {
    for (const k of ['pacientes', 'profissionais', 'metas', 'sessoes'] as const) {
      if (!Array.isArray(db[k])) throw new Error(`Backup inválido: falta a lista "${k}".`);
    }
    this.gravar(db);
  }

  async reset(comDemonstracao: boolean): Promise<void> {
    this.gravar(comDemonstracao ? gerarDemonstracao() : vazio());
  }
}
