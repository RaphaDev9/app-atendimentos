import type { AreaId } from './constants';

/** Criança ou adolescente atendido. */
export interface Paciente {
  id: string;
  nome: string;
  dataNascimento: string; // YYYY-MM-DD
  diagnosticos: string; // ex.: "TEA nível 1 (CID 6A02); TDAH"
  responsavel: string;
  telefoneResponsavel: string;
  escola: string;
  observacoes: string;
  ativo: boolean;
  criadoEm: string; // ISO
}

/** Membro da equipe multidisciplinar. */
export interface Profissional {
  id: string;
  nome: string;
  area: AreaId;
  registro: string; // CRP, CRFa, CREFITO...
  email: string;
  ativo: boolean;
}

export type StatusMeta = 'ativa' | 'alcancada' | 'pausada';

/** Objetivo terapêutico de um paciente em uma área. */
export interface Meta {
  id: string;
  pacienteId: string;
  area: AreaId;
  titulo: string;
  descricao: string;
  criterio: string; // critério de alcance, ex.: "independente em 3 sessões seguidas"
  status: StatusMeta;
  criadaEm: string; // YYYY-MM-DD
  alcancadaEm?: string;
}

export type Presenca = 'presente' | 'falta' | 'falta_justificada';

/** Nível de apoio registrado para uma meta em uma sessão (0 a 4). */
export interface AvaliacaoMeta {
  metaId: string;
  nivel: number;
  nota: string;
}

/** Registro de evolução de um atendimento. */
export interface Sessao {
  id: string;
  pacienteId: string;
  profissionalId: string;
  area: AreaId;
  data: string; // YYYY-MM-DD
  duracaoMin: number;
  presenca: Presenca;
  engajamento: number; // 1 a 5 (0 = não avaliado)
  atividades: string;
  comportamento: string;
  evolucao: string;
  orientacoes: string; // orientações para a família/escola
  avaliacoes: AvaliacaoMeta[];
  criadoEm: string; // ISO
}

/** Todo o conteúdo do sistema; também é o formato do backup. */
export interface Db {
  pacientes: Paciente[];
  profissionais: Profissional[];
  metas: Meta[];
  sessoes: Sessao[];
}

export type CollectionName = keyof Db;
export type ItemOf<K extends CollectionName> = Db[K][number];
/** Item a salvar: sem id = criar; com id = atualizar. */
export type Upsert<T extends { id: string }> = Omit<T, 'id'> & { id?: string };
