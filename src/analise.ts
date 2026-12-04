import { AREAS } from './constants';
import type { Serie } from './components/GraficoLinha';
import type { Meta, Sessao } from './types';
import { media } from './utils';

/** Pontos (data, nível) de uma meta ao longo das sessões. */
export function historicoMeta(meta: Meta, sessoes: Sessao[]) {
  return sessoes
    .filter((s) => s.presenca === 'presente')
    .flatMap((s) => s.avaliacoes.filter((a) => a.metaId === meta.id).map((a) => ({ x: s.data, y: a.nivel })))
    .sort((a, b) => a.x.localeCompare(b.x));
}

/** Resumo de progresso: média das 3 primeiras vs. 3 últimas avaliações. */
export function resumoMeta(meta: Meta, sessoes: Sessao[]) {
  const h = historicoMeta(meta, sessoes);
  const ini = media(h.slice(0, 3).map((p) => p.y));
  const atual = media(h.slice(-3).map((p) => p.y));
  return { pontos: h, inicial: ini, atual, variacao: ini !== null && atual !== null ? atual - ini : null };
}

/** Uma série por área: média mensal dos níveis registrados nas metas daquela área. */
export function seriesPorArea(sessoes: Sessao[]): Serie[] {
  const grupos = new Map<string, Map<string, number[]>>();
  for (const s of sessoes) {
    if (s.presenca !== 'presente') continue;
    for (const a of s.avaliacoes) {
      const porMes = grupos.get(s.area) ?? new Map<string, number[]>();
      const mes = s.data.slice(0, 7);
      porMes.set(mes, [...(porMes.get(mes) ?? []), a.nivel]);
      grupos.set(s.area, porMes);
    }
  }
  return AREAS.filter((a) => grupos.has(a.id)).map((a) => ({
    nome: a.nome,
    cor: a.cor,
    pontos: [...grupos.get(a.id)!.entries()].map(([mes, v]) => ({ x: mes + '-15', y: media(v)! })),
  }));
}

export function frequencia(sessoes: Sessao[]) {
  const presentes = sessoes.filter((s) => s.presenca === 'presente').length;
  const total = sessoes.length;
  return { presentes, total, faltas: total - presentes, taxa: total ? presentes / total : null };
}

export function fmtVariacao(v: number | null) {
  if (v === null) return '-';
  const s = v > 0.05 ? '▲' : v < -0.05 ? '▼' : '●';
  return `${s} ${v > 0 ? '+' : ''}${v.toFixed(1)}`;
}
