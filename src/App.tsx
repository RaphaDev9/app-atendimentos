import { useEffect, useState, type ReactNode } from 'react';
import { AMBIENTE, VERSAO } from './ambiente';
import { PERFIS_DEMO, useAuth } from './auth/AuthProvider';
import { PAPEL_CURTO, PAPEL_ROTULO, type Permissoes } from './auth/permissoes';
import { Vazio } from './components/ui';
import { Link, useRota } from './router';
import { DataProvider, useStore } from './store';
import { Painel } from './pages/Painel';
import { Pacientes } from './pages/Pacientes';
import { PacienteDetalhe } from './pages/PacienteDetalhe';
import { Equipe } from './pages/Equipe';
import { SessaoForm } from './pages/SessaoForm';
import { Relatorio } from './pages/Relatorio';
import { Configuracoes } from './pages/Configuracoes';
import { Usuarios } from './pages/Usuarios';
import { Login, NovaSenha, SemAcesso } from './pages/Login';
import { iniciais } from './utils';

interface ItemMenu {
  to: string;
  rotulo: string;
  icone: string;
  ativo: (p: string[]) => boolean;
  visivel: (pode: Permissoes) => boolean;
}

const MENU: ItemMenu[] = [
  { to: '/', rotulo: 'Painel', icone: '◎', ativo: (p) => p.length === 0, visivel: (x) => x.equipe },
  { to: '/pacientes', rotulo: 'Acompanhamento', icone: '☺', ativo: (p) => p[0] === 'pacientes' || p.length === 0, visivel: (x) => x.familia },
  { to: '/pacientes', rotulo: 'Pacientes', icone: '☺', ativo: (p) => p[0] === 'pacientes', visivel: (x) => x.equipe },
  { to: '/sessoes/nova', rotulo: 'Nova sessão', icone: '＋', ativo: (p) => p[0] === 'sessoes', visivel: (x) => x.registrarSessao },
  { to: '/equipe', rotulo: 'Equipe', icone: '⚕', ativo: (p) => p[0] === 'equipe', visivel: (x) => x.equipe },
  { to: '/relatorios', rotulo: 'Relatórios', icone: '▤', ativo: (p) => p[0] === 'relatorios', visivel: () => true },
  { to: '/usuarios', rotulo: 'Usuários', icone: '⚿', ativo: (p) => p[0] === 'usuarios', visivel: (x) => x.gerenciarUsuarios },
  { to: '/config', rotulo: 'Dados', icone: '⚙', ativo: (p) => p[0] === 'config', visivel: (x) => x.gerenciarDados },
];

export function App() {
  const { carregando, perfil, pode, recuperandoSenha, modo } = useAuth();

  if (carregando) return <p className="carregando-tela">Carregando…</p>;
  if (recuperandoSenha) return <NovaSenha />;
  if (modo === 'servidor' && !perfil) return <Login />;
  if (!perfil || !pode.papel || pode.papel === 'pendente') return <SemAcesso />;

  return (
    <DataProvider perfil={perfil} key={perfil.id}>
      <Layout />
    </DataProvider>
  );
}

function Layout() {
  const { partes, query } = useRota();
  const { perfil, pode, sair, modo, simular } = useAuth();
  const { carregando, erro } = useStore();
  // No celular: qual painel da barra superior está aberto (menu ou conta)
  const [aberto, setAberto] = useState<'menu' | 'conta' | null>(null);
  const fechar = () => setAberto(null);
  const alternar = (p: 'menu' | 'conta') => setAberto((x) => (x === p ? null : p));

  // Fecha ao trocar de página e com a tecla Esc; trava a rolagem do fundo enquanto aberto
  const rotaAtual = partes.join('/');
  useEffect(() => setAberto(null), [rotaAtual]);
  useEffect(() => {
    if (!aberto) return;
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setAberto(null);
    window.addEventListener('keydown', esc);
    document.body.classList.add('menu-aberto');
    return () => {
      window.removeEventListener('keydown', esc);
      document.body.classList.remove('menu-aberto');
    };
  }, [aberto]);

  const nomeExibido = perfil!.nome || perfil!.email;

  return (
    <div className="layout">
      {aberto && <div className="menu-fundo no-print" onClick={fechar} />}
      <nav className={'lateral no-print' + (aberto === 'menu' ? ' aberto' : '')}>
        <div className="topo-lateral">
          <button
            className="hamburguer"
            onClick={() => alternar('menu')}
            aria-label={aberto === 'menu' ? 'Fechar menu' : 'Abrir menu'}
            aria-expanded={aberto === 'menu'}
            aria-controls="menu-principal"
          >
            <span /><span /><span />
          </button>
          <div className="marca">
            <span className="logo">⟿</span>
            <div>
              <strong>Trilha</strong>
              <small>evolução terapêutica</small>
            </div>
          </div>
          <button
            className="botao-conta"
            onClick={() => alternar('conta')}
            aria-label={`Minha conta: ${nomeExibido}`}
            aria-expanded={aberto === 'conta'}
            aria-controls="painel-conta"
          >
            <span className="avatar pequeno">{iniciais(nomeExibido)}</span>
          </button>
          {aberto === 'conta' && (
            <div className="painel-conta" id="painel-conta" role="dialog" aria-label="Minha conta">
              <span className="avatar">{iniciais(nomeExibido)}</span>
              <strong>{nomeExibido}</strong>
              {perfil!.nome && <span className="mudo-claro">{perfil!.email}</span>}
              <span className={'status papel-' + perfil!.papel}>{PAPEL_CURTO[perfil!.papel]}</span>
              {modo === 'servidor' ? (
                <button className="btn largo-total" onClick={sair}>Sair</button>
              ) : (
                <span className="mudo-claro pequeno">Demonstração: troque o perfil em “Ver como”, no menu.</span>
              )}
            </div>
          )}
        </div>
        <div className="menu-corpo" id="menu-principal">
        <ul>
          {MENU.filter((m) => m.visivel(pode)).map((m) => (
            <li key={m.rotulo + m.to}>
              <Link to={m.to} className={m.ativo(partes) ? 'ativo' : ''}>
                <span className="icone">{m.icone}</span>
                {m.rotulo}
              </Link>
            </li>
          ))}
        </ul>
        <div className="usuario">
          <span className="avatar pequeno">{iniciais(perfil!.nome || perfil!.email)}</span>
          <div className="usuario-info">
            <strong>{perfil!.nome || perfil!.email}</strong>
            <small>{PAPEL_CURTO[perfil!.papel]}</small>
          </div>
          {modo === 'servidor' && (
            <button className="btn fantasma sair" onClick={sair} title="Sair">Sair</button>
          )}
        </div>
        {modo === 'demonstracao' && (
          <label className="ver-como">
            <span>Ver como (demonstração)</span>
            <select value={perfil!.id} onChange={(e) => simular(e.target.value)}>
              {PERFIS_DEMO.map((p) => <option key={p.id} value={p.id}>{p.id === 'demo-novo' ? 'Usuário comum sem vínculo' : PAPEL_ROTULO[p.papel]}</option>)}
            </select>
          </label>
        )}
        <p className="aviso-prototipo">
          {modo === 'demonstracao' ? 'Demonstração · dados só neste navegador' : 'Conectado ao servidor'}
          <br />
          Versão {VERSAO}
          {AMBIENTE !== 'producao' && ` · ${AMBIENTE}`}
        </p>
        </div>
      </nav>
      <main className="conteudo">
        {AMBIENTE === 'teste' && (
          <div className="faixa-teste no-print" role="note">
            AMBIENTE DE TESTE · versão {VERSAO} · os dados aqui são separados da versão oficial
          </div>
        )}
        {erro && <p className="erro">Erro ao carregar dados: {erro}</p>}
        {carregando ? <p>Carregando…</p> : <Rotas partes={partes} query={query} />}
      </main>
    </div>
  );
}

function Rotas({ partes, query }: { partes: string[]; query: URLSearchParams }) {
  const { pode } = useAuth();
  const negado: ReactNode = <Vazio>Você não tem acesso a esta área.</Vazio>;
  const [p0, p1] = partes;

  if (p0 === 'pacientes' && p1) return <PacienteDetalhe id={p1} aba={query.get('aba') ?? 'resumo'} />;
  if (p0 === 'pacientes') return <Pacientes />;
  if (p0 === 'equipe') return pode.equipe ? <Equipe /> : negado;
  if (p0 === 'sessoes') {
    if (!pode.equipe) return negado;
    const novo = p1 === 'nova';
    if (novo && !pode.registrarSessao) return <Vazio>Seu usuário não está vinculado a um profissional da equipe. Peça ao administrador para fazer o vínculo.</Vazio>;
    return <SessaoForm key={p1 + (query.get('paciente') ?? '')} id={novo ? undefined : p1} pacienteInicial={query.get('paciente') ?? ''} />;
  }
  if (p0 === 'relatorios') return <Relatorio pacienteInicial={query.get('paciente') ?? ''} />;
  if (p0 === 'usuarios') return pode.gerenciarUsuarios ? <Usuarios /> : negado;
  if (p0 === 'config') return pode.gerenciarDados ? <Configuracoes /> : negado;
  return pode.familia ? <Pacientes /> : <Painel />;
}
