import { useEffect, type ReactNode } from 'react';
import { areaInfo } from '../constants';

export function Cabecalho({ titulo, subtitulo, acoes }: { titulo: string; subtitulo?: ReactNode; acoes?: ReactNode }) {
  return (
    <header className="cabecalho">
      <div>
        <h1>{titulo}</h1>
        {subtitulo && <p className="sub">{subtitulo}</p>}
      </div>
      {acoes && <div className="acoes no-print">{acoes}</div>}
    </header>
  );
}

export function Card({ titulo, acoes, children, className = '' }: { titulo?: ReactNode; acoes?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={'card ' + className}>
      {(titulo || acoes) && (
        <div className="card-topo">
          {titulo && <h2>{titulo}</h2>}
          {acoes && <div className="acoes no-print">{acoes}</div>}
        </div>
      )}
      {children}
    </section>
  );
}

export function Modal({ titulo, aoFechar, children }: { titulo: string; aoFechar: () => void; children: ReactNode }) {
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && aoFechar();
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [aoFechar]);
  return (
    <div className="modal-fundo" onMouseDown={(e) => e.target === e.currentTarget && aoFechar()}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={titulo}>
        <div className="card-topo">
          <h2>{titulo}</h2>
          <button className="btn fantasma" onClick={aoFechar} aria-label="Fechar">✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Campo({ rotulo, children, dica, largo }: { rotulo: string; children: ReactNode; dica?: string; largo?: boolean }) {
  return (
    <label className={'campo' + (largo ? ' largo' : '')}>
      <span>{rotulo}</span>
      {children}
      {dica && <small>{dica}</small>}
    </label>
  );
}

export function Vazio({ children }: { children: ReactNode }) {
  return <div className="vazio">{children}</div>;
}

export function AreaTag({ area }: { area: string }) {
  const a = areaInfo(area);
  return (
    <span className="tag" style={{ background: a.cor + '1f', color: a.cor, borderColor: a.cor + '55' }}>
      {a.nome}
    </span>
  );
}

export function Stat({ rotulo, valor, detalhe }: { rotulo: string; valor: ReactNode; detalhe?: ReactNode }) {
  return (
    <div className="stat">
      <span className="stat-rotulo">{rotulo}</span>
      <strong className="stat-valor">{valor}</strong>
      {detalhe && <span className="stat-detalhe">{detalhe}</span>}
    </div>
  );
}

/** Barra de 0 a 4 mostrando o nível de apoio. */
export function BarraNivel({ nivel }: { nivel: number | null }) {
  if (nivel === null) return <span className="mudo">sem registro</span>;
  return (
    <span className="barra-nivel" title={`${nivel.toFixed(1)} de 4`}>
      <span style={{ width: `${(nivel / 4) * 100}%` }} />
    </span>
  );
}
