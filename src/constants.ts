export const AREAS = [
  { id: 'psicologia', nome: 'Psicologia', cor: '#7c5cbf' },
  { id: 'fonoaudiologia', nome: 'Fonoaudiologia', cor: '#e07a5f' },
  { id: 'to', nome: 'Terapia Ocupacional', cor: '#2f9a8a' },
  { id: 'fisioterapia', nome: 'Fisioterapia', cor: '#4a7fc1' },
  { id: 'psicopedagogia', nome: 'Psicopedagogia', cor: '#c99a06' },
  { id: 'musicoterapia', nome: 'Musicoterapia', cor: '#c25b8f' },
  { id: 'nutricao', nome: 'Nutrição', cor: '#5f8f3e' },
  { id: 'outra', nome: 'Outra', cor: '#7a7a7a' },
] as const;

export type AreaId = (typeof AREAS)[number]['id'];

export function areaInfo(id: string) {
  return AREAS.find((a) => a.id === id) ?? AREAS[AREAS.length - 1];
}

/** Escala de nível de apoio (hierarquia de dicas), usada para medir progresso nas metas. */
export const NIVEIS = [
  { valor: 0, rotulo: 'Não realizou', curto: 'NR' },
  { valor: 1, rotulo: 'Ajuda física total', curto: 'AFT' },
  { valor: 2, rotulo: 'Ajuda física parcial', curto: 'AFP' },
  { valor: 3, rotulo: 'Dica verbal/gestual', curto: 'DV' },
  { valor: 4, rotulo: 'Independente', curto: 'IND' },
] as const;

export const NIVEL_MAX = 4;

export function nivelRotulo(v: number) {
  return NIVEIS.find((n) => n.valor === Math.round(v))?.rotulo ?? '-';
}

export const PRESENCA_ROTULO = {
  presente: 'Presente',
  falta: 'Falta',
  falta_justificada: 'Falta justificada',
} as const;

export const STATUS_META_ROTULO = {
  ativa: 'Em andamento',
  alcancada: 'Alcançada',
  pausada: 'Pausada',
} as const;

export const ENGAJAMENTO_ROTULO = ['Não avaliado', 'Muito baixo', 'Baixo', 'Moderado', 'Bom', 'Muito bom'];
