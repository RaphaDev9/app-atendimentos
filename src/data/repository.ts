import type { CollectionName, Db, ItemOf, Upsert } from '../types';

/**
 * Contrato de acesso a dados.
 *
 * As telas só conhecem esta interface. Hoje a implementação é `LocalRepository`
 * (dados no navegador). Para migrar para um servidor, basta criar, por exemplo,
 * um `ApiRepository` que implemente os mesmos métodos chamando uma API REST
 * (GET /pacientes, POST /sessoes...) e trocar a linha em `data/index.ts`.
 * Todos os métodos já são assíncronos justamente para isso.
 */
export interface Repository {
  /** Carrega tudo que o usuário pode ver. */
  loadAll(): Promise<Db>;
  /** Cria (sem id) ou atualiza (com id) um registro e devolve o registro salvo. */
  save<K extends CollectionName>(col: K, item: Upsert<ItemOf<K>>): Promise<ItemOf<K>>;
  /** Remove um registro (e o que depende dele, ex.: sessões de um paciente). */
  remove(col: CollectionName, id: string): Promise<void>;
  /** Backup completo. */
  exportAll(): Promise<Db>;
  /** Substitui todos os dados por um backup. */
  importAll(db: Db): Promise<void>;
  /** Apaga tudo; opcionalmente recarrega os dados de demonstração. */
  reset(comDemonstracao: boolean): Promise<void>;
}
