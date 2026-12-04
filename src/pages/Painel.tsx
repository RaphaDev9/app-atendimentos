import { useStore } from '../store';
import { useAuth } from '../auth/AuthProvider';
import { AreaTag, Cabecalho, Card, Stat, Vazio } from '../components/ui';
import { Link } from '../router';
import { PRESENCA_ROTULO } from '../constants';
import { addDias, diasEntre, fmtData, hoje } from '../utils';

export function Painel() {
  const { db } = useStore();
  const { pode } = useAuth();
  const h = hoje();
  const mes = h.slice(0, 7);
  const ativos = db.pacientes.filter((p) => p.ativo);
  const sessoesMes = db.sessoes.filter((s) => s.data.startsWith(mes));
  const presentesMes = sessoesMes.filter((s) => s.presenca === 'presente').length;
  const metasAtivas = db.metas.filter((m) => m.status === 'ativa').length;
  const alcancadas90 = db.metas.filter((m) => m.status === 'alcancada' && m.alcancadaEm && m.alcancadaEm >= addDias(h, -90)).length;

  const nomePac = (id: string) => db.pacientes.find((p) => p.id === id)?.nome ?? '—';
  const nomeProf = (id: string) => db.profissionais.find((p) => p.id === id)?.nome ?? '—';

  const recentes = [...db.sessoes].sort((a, b) => b.data.localeCompare(a.data) || b.criadoEm.localeCompare(a.criadoEm)).slice(0, 8);

  const semAtendimento = ativos
    .map((p) => {
      const ultima = db.sessoes.filter((s) => s.pacienteId === p.id && s.presenca === 'presente').map((s) => s.data).sort().at(-1);
      return { p, ultima, dias: ultima ? diasEntre(ultima, h) : Infinity };
    })
    .filter((x) => x.dias > 14)
    .sort((a, b) => b.dias - a.dias);

  return (
    <>
      <Cabecalho
        titulo="Painel"
        subtitulo="Visão geral dos atendimentos da equipe"
        acoes={pode.registrarSessao && <Link to="/sessoes/nova" className="btn primario">＋ Registrar sessão</Link>}
      />
      <div className="stats">
        <Stat rotulo="Pacientes ativos" valor={ativos.length} />
        <Stat rotulo="Sessões neste mês" valor={sessoesMes.length} detalhe={`${presentesMes} realizadas`} />
        <Stat rotulo="Metas em andamento" valor={metasAtivas} />
        <Stat rotulo="Metas alcançadas" valor={alcancadas90} detalhe="últimos 90 dias" />
      </div>
      <div className="grade-2">
        <Card titulo="Últimos registros">
          {recentes.length === 0 ? (
            <Vazio>Nenhuma sessão registrada ainda.</Vazio>
          ) : (
            <ul className="lista">
              {recentes.map((s) => (
                <li key={s.id}>
                  <Link to={`/pacientes/${s.pacienteId}?aba=sessoes`} className="linha-link">
                    <div>
                      <strong>{nomePac(s.pacienteId)}</strong>
                      <span className="mudo"> · {nomeProf(s.profissionalId)}</span>
                      <div className="mudo">{fmtData(s.data)} · {PRESENCA_ROTULO[s.presenca]}</div>
                    </div>
                    <AreaTag area={s.area} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card titulo="Atenção: sem atendimento há mais de 14 dias">
          {semAtendimento.length === 0 ? (
            <Vazio>Todos os pacientes ativos foram atendidos recentemente.</Vazio>
          ) : (
            <ul className="lista">
              {semAtendimento.map(({ p, ultima, dias }) => (
                <li key={p.id}>
                  <Link to={`/pacientes/${p.id}`} className="linha-link">
                    <strong>{p.nome}</strong>
                    <span className="mudo">{ultima ? `há ${dias} dias (${fmtData(ultima)})` : 'nunca atendido'}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}
