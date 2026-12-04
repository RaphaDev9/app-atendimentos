import { NIVEIS } from '../constants';
import { fmtData } from '../utils';

export interface Serie {
  nome: string;
  cor: string;
  pontos: { x: string; y: number }[]; // x = YYYY-MM-DD
}

const L = 640;
const A = 230;
const M = { top: 14, right: 16, bottom: 30, left: 44 };

/** Gráfico de linhas em SVG puro com eixo Y na escala de nível de apoio (0–4). */
export function GraficoLinha({ series, altura = A, rotulosY = true }: { series: Serie[]; altura?: number; rotulosY?: boolean }) {
  const todos = series.flatMap((s) => s.pontos);
  if (todos.length === 0) return <div className="vazio">Ainda não há registros suficientes para o gráfico.</div>;

  const tempos = todos.map((p) => new Date(p.x + 'T12:00:00').getTime());
  let tMin = Math.min(...tempos);
  let tMax = Math.max(...tempos);
  if (tMin === tMax) {
    tMin -= 86400000 * 7;
    tMax += 86400000 * 7;
  }
  const w = L - M.left - M.right;
  const h = altura - M.top - M.bottom;
  const px = (x: string) => M.left + ((new Date(x + 'T12:00:00').getTime() - tMin) / (tMax - tMin)) * w;
  const py = (y: number) => M.top + h - (y / 4) * h;

  const ticksX = 5;
  const datasX = Array.from({ length: ticksX }, (_, i) => {
    const d = new Date(tMin + ((tMax - tMin) * i) / (ticksX - 1));
    return d.toISOString().slice(0, 10);
  });

  return (
    <div className="grafico">
      <svg viewBox={`0 0 ${L} ${altura}`} role="img" aria-label="Gráfico de evolução do nível de apoio">
        {NIVEIS.map((n) => (
          <g key={n.valor}>
            <line x1={M.left} x2={L - M.right} y1={py(n.valor)} y2={py(n.valor)} className="grade" />
            {rotulosY && (
              <text x={M.left - 6} y={py(n.valor) + 4} textAnchor="end" className="eixo">
                <title>{n.rotulo}</title>
                {n.curto}
              </text>
            )}
          </g>
        ))}
        {datasX.map((d, i) => (
          <text key={i} x={px(d)} y={altura - 8} textAnchor="middle" className="eixo">
            {fmtData(d).slice(0, 5)}
          </text>
        ))}
        {series.map((s) => {
          const pts = [...s.pontos].sort((a, b) => a.x.localeCompare(b.x));
          return (
            <g key={s.nome}>
              <polyline
                fill="none"
                stroke={s.cor}
                strokeWidth={2.2}
                strokeLinejoin="round"
                points={pts.map((p) => `${px(p.x)},${py(p.y)}`).join(' ')}
              />
              {pts.map((p, i) => (
                <circle key={i} cx={px(p.x)} cy={py(p.y)} r={3.6} fill="#fff" stroke={s.cor} strokeWidth={2}>
                  <title>{`${s.nome}\n${fmtData(p.x)}: ${p.y.toFixed(1)}`}</title>
                </circle>
              ))}
            </g>
          );
        })}
      </svg>
      {series.length > 1 && (
        <div className="legenda">
          {series.map((s) => (
            <span key={s.nome}>
              <i style={{ background: s.cor }} />
              {s.nome}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
