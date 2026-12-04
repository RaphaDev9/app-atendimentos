import { AMBIENTE, VERSAO } from './ambiente';
import { Link, useRota } from './router';
import { useStore } from './store';
import { Painel } from './pages/Painel';
import { Pacientes } from './pages/Pacientes';
import { PacienteDetalhe } from './pages/PacienteDetalhe';
import { Equipe } from './pages/Equipe';
import { SessaoForm } from './pages/SessaoForm';
import { Relatorio } from './pages/Relatorio';
import { Configuracoes } from './pages/Configuracoes';

const MENU = [
  { to: '/', rotulo: 'Painel', icone: '◎', ativo: (p: string[]) => p.length === 0 },
  { to: '/pacientes', rotulo: 'Pacientes', icone: '☺', ativo: (p: string[]) => p[0] === 'pacientes' },
  { to: '/sessoes/nova', rotulo: 'Nova sessão', icone: '＋', ativo: (p: string[]) => p[0] === 'sessoes' },
  { to: '/equipe', rotulo: 'Equipe', icone: '⚕', ativo: (p: string[]) => p[0] === 'equipe' },
  { to: '/relatorios', rotulo: 'Relatórios', icone: '▤', ativo: (p: string[]) => p[0] === 'relatorios' },
  { to: '/config', rotulo: 'Dados', icone: '⚙', ativo: (p: string[]) => p[0] === 'config' },
];

export function App() {
  const { partes, query } = useRota();
  const { carregando } = useStore();

  let pagina;
  if (carregando) pagina = <p>Carregando…</p>;
  else if (partes[0] === 'pacientes' && partes[1]) pagina = <PacienteDetalhe id={partes[1]} aba={query.get('aba') ?? 'resumo'} />;
  else if (partes[0] === 'pacientes') pagina = <Pacientes />;
  else if (partes[0] === 'equipe') pagina = <Equipe />;
  else if (partes[0] === 'sessoes')
    pagina = <SessaoForm key={partes[1] + (query.get('paciente') ?? '')} id={partes[1] === 'nova' ? undefined : partes[1]} pacienteInicial={query.get('paciente') ?? ''} />;
  else if (partes[0] === 'relatorios') pagina = <Relatorio pacienteInicial={query.get('paciente') ?? ''} />;
  else if (partes[0] === 'config') pagina = <Configuracoes />;
  else pagina = <Painel />;

  return (
    <div className="layout">
      <nav className="lateral no-print">
        <div className="marca">
          <span className="logo">⟿</span>
          <div>
            <strong>Trilha</strong>
            <small>evolução terapêutica</small>
          </div>
        </div>
        <ul>
          {MENU.map((m) => (
            <li key={m.to}>
              <Link to={m.to} className={m.ativo(partes) ? 'ativo' : ''}>
                <span className="icone">{m.icone}</span>
                {m.rotulo}
              </Link>
            </li>
          ))}
        </ul>
        <p className="aviso-prototipo">
          Protótipo · dados salvos só neste navegador
          <br />
          Versão {VERSAO}
          {AMBIENTE !== 'producao' && ` · ${AMBIENTE}`}
        </p>
      </nav>
      <main className="conteudo">
        {AMBIENTE === 'teste' && (
          <div className="faixa-teste no-print" role="note">
            AMBIENTE DE TESTE · versão {VERSAO} · os dados aqui são separados da versão oficial
          </div>
        )}
        {pagina}
      </main>
    </div>
  );
}
