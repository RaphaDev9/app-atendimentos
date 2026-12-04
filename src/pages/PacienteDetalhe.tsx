import { useState, type FormEvent } from 'react';
import { useStore } from '../store';
import { AREAS, ENGAJAMENTO_ROTULO, NIVEIS, PRESENCA_ROTULO, STATUS_META_ROTULO, areaInfo, nivelRotulo, type AreaId } from '../constants';
import { AreaTag, BarraNivel, Cabecalho, Campo, Card, Modal, Stat, Vazio } from '../components/ui';
import { GraficoLinha } from '../components/GraficoLinha';
import { Link, navegar } from '../router';
import { useAuth } from '../auth/AuthProvider';
import { PacienteFormModal } from './Pacientes';
import { fmtVariacao, frequencia, resumoMeta, seriesPorArea } from '../analise';
import type { Meta, Upsert } from '../types';
import { fmtData, hoje, idade } from '../utils';

const ABAS = [
  { id: 'resumo', rotulo: 'Resumo' },
  { id: 'sessoes', rotulo: 'Sessões' },
  { id: 'metas', rotulo: 'Metas' },
  { id: 'progressao', rotulo: 'Progressão' },
];

export function PacienteDetalhe({ id, aba }: { id: string; aba: string }) {
  const { db, remover } = useStore();
  const { pode } = useAuth();
  const [editando, setEditando] = useState(false);
  const p = db.pacientes.find((x) => x.id === id);
  if (!p) return <Vazio>Paciente não encontrado. <Link to="/pacientes">Voltar</Link></Vazio>;

  const sessoes = db.sessoes.filter((s) => s.pacienteId === id).sort((a, b) => b.data.localeCompare(a.data));
  const metas = db.metas.filter((m) => m.pacienteId === id);

  async function excluir() {
    if (!confirm(`Excluir ${p!.nome} e TODOS os seus registros (sessões e metas)? Esta ação não pode ser desfeita.\n\nDica: para encerrar o acompanhamento sem apagar o histórico, edite e marque como inativo.`)) return;
    await remover('pacientes', id);
    navegar('/pacientes');
  }

  return (
    <>
      <Cabecalho
        titulo={p.nome}
        subtitulo={<>{idade(p.dataNascimento)} · {p.diagnosticos || 'sem diagnóstico informado'}{!p.ativo && ' · INATIVO'}</>}
        acoes={
          <>
            {pode.registrarSessao && <Link to={`/sessoes/nova?paciente=${id}`} className="btn primario">＋ Registrar sessão</Link>}
            <Link to={`/relatorios?paciente=${id}`} className="btn">Relatório</Link>
          </>
        }
      />
      <div className="abas no-print" role="tablist">
        {ABAS.map((a) => (
          <Link key={a.id} to={`/pacientes/${id}?aba=${a.id}`} className={aba === a.id ? 'ativa' : ''} role="tab" aria-selected={aba === a.id}>
            {a.rotulo}
          </Link>
        ))}
      </div>

      {aba === 'resumo' && (
        <div className="grade-2">
          <Card titulo="Dados" acoes={<>
            {pode.editarPacientes && <button className="btn pequeno" onClick={() => setEditando(true)}>Editar</button>}
            {pode.excluirPacientes && <button className="btn pequeno perigo" onClick={excluir}>Excluir</button>}
          </>}>
            <dl className="dados">
              <dt>Nascimento</dt><dd>{fmtData(p.dataNascimento)}</dd>
              <dt>Responsável</dt><dd>{p.responsavel || '-'}</dd>
              <dt>Telefone</dt><dd>{p.telefoneResponsavel || '-'}</dd>
              <dt>Escola</dt><dd>{p.escola || '-'}</dd>
              <dt>Observações</dt><dd className="pre">{p.observacoes || '-'}</dd>
            </dl>
          </Card>
          <Card titulo="Equipe e frequência">
            <EquipeDoPaciente pacienteId={id} />
          </Card>
          <Card titulo="Metas em andamento" className="largo" acoes={<Link to={`/pacientes/${id}?aba=metas`} className="btn pequeno">Ver todas</Link>}>
            <TabelaMetas metas={metas.filter((m) => m.status === 'ativa')} />
          </Card>
        </div>
      )}

      {aba === 'sessoes' && <ListaSessoes pacienteId={id} />}
      {aba === 'metas' && <AbaMetas pacienteId={id} />}
      {aba === 'progressao' && (
        <>
          <Card titulo="Evolução por área (média mensal do nível de apoio)">
            <GraficoLinha series={seriesPorArea(sessoes)} />
            <EscalaNiveis />
          </Card>
          <div className="grade-2">
            {metas.map((m) => {
              const r = resumoMeta(m, sessoes);
              return (
                <Card key={m.id} titulo={<>{m.titulo} <span className="mudo pequeno">· {STATUS_META_ROTULO[m.status]}</span></>}>
                  <div className="linha-meta"><AreaTag area={m.area} /><span>Início: {r.inicial?.toFixed(1) ?? '-'} → Atual: {r.atual?.toFixed(1) ?? '-'}</span><strong>{fmtVariacao(r.variacao)}</strong></div>
                  <GraficoLinha series={[{ nome: m.titulo, cor: areaInfo(m.area).cor, pontos: r.pontos }]} altura={170} />
                </Card>
              );
            })}
          </div>
          {metas.length === 0 && <Vazio>Cadastre metas para acompanhar a progressão.</Vazio>}
        </>
      )}

      {editando && <PacienteFormModal inicial={p} aoFechar={() => setEditando(false)} />}
    </>
  );
}

function EscalaNiveis() {
  return (
    <p className="escala">
      Escala: {NIVEIS.map((n) => <span key={n.valor}><b>{n.valor} {n.curto}</b> {n.rotulo}</span>)}
    </p>
  );
}

function EquipeDoPaciente({ pacienteId }: { pacienteId: string }) {
  const { db } = useStore();
  const sessoes = db.sessoes.filter((s) => s.pacienteId === pacienteId);
  const porProf = new Map<string, typeof sessoes>();
  for (const s of sessoes) porProf.set(s.profissionalId, [...(porProf.get(s.profissionalId) ?? []), s]);
  if (porProf.size === 0) return <Vazio>Nenhum atendimento registrado.</Vazio>;
  const f = frequencia(sessoes);
  return (
    <>
      <div className="stats compacto">
        <Stat rotulo="Sessões" valor={f.total} />
        <Stat rotulo="Presença" valor={f.taxa === null ? '-' : `${Math.round(f.taxa * 100)}%`} detalhe={`${f.faltas} faltas`} />
      </div>
      <ul className="lista">
        {[...porProf.entries()].map(([profId, ss]) => {
          const prof = db.profissionais.find((x) => x.id === profId);
          const ultima = ss.map((s) => s.data).sort().at(-1);
          return (
            <li key={profId} className="linha-link">
              <div>
                <strong>{prof?.nome ?? 'Profissional removido'}</strong>
                <div className="mudo">{ss.length} sessões · última em {fmtData(ultima)}</div>
              </div>
              {prof && <AreaTag area={prof.area} />}
            </li>
          );
        })}
      </ul>
    </>
  );
}

function TabelaMetas({ metas, aoEditar }: { metas: Meta[]; aoEditar?: (m: Meta) => void }) {
  const { db } = useStore();
  if (metas.length === 0) return <Vazio>Nenhuma meta aqui.</Vazio>;
  return (
    <div className="tabela-rolagem">
      <table className="tabela">
        <thead>
          <tr><th>Meta</th><th>Área</th><th>Nível atual</th><th>Variação</th><th>Status</th>{aoEditar && <th />}</tr>
        </thead>
        <tbody>
          {metas.map((m) => {
            const r = resumoMeta(m, db.sessoes);
            return (
              <tr key={m.id}>
                <td>
                  <strong>{m.titulo}</strong>
                  {m.criterio && <div className="mudo pequeno">Critério: {m.criterio}</div>}
                </td>
                <td><AreaTag area={m.area} /></td>
                <td title={r.atual === null ? '' : nivelRotulo(r.atual)}><BarraNivel nivel={r.atual} /></td>
                <td>{fmtVariacao(r.variacao)}</td>
                <td><span className={'status ' + m.status}>{STATUS_META_ROTULO[m.status]}</span></td>
                {aoEditar && <td><button className="btn pequeno" onClick={() => aoEditar(m)}>Editar</button></td>}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function AbaMetas({ pacienteId }: { pacienteId: string }) {
  const { db } = useStore();
  const { pode } = useAuth();
  const [editando, setEditando] = useState<Meta | 'nova' | null>(null);
  const metas = db.metas.filter((m) => m.pacienteId === pacienteId);
  const grupos: { titulo: string; metas: Meta[] }[] = [
    { titulo: 'Em andamento', metas: metas.filter((m) => m.status === 'ativa') },
    { titulo: 'Alcançadas', metas: metas.filter((m) => m.status === 'alcancada') },
    { titulo: 'Pausadas', metas: metas.filter((m) => m.status === 'pausada') },
  ];
  return (
    <>
      {pode.editarMetas && (
        <div className="barra-acoes">
          <button className="btn primario" onClick={() => setEditando('nova')}>＋ Nova meta</button>
        </div>
      )}
      {grupos.map((g) => g.metas.length > 0 && (
        <Card key={g.titulo} titulo={`${g.titulo} (${g.metas.length})`}>
          <TabelaMetas metas={g.metas} aoEditar={pode.editarMetas ? setEditando : undefined} />
        </Card>
      ))}
      {metas.length === 0 && <Vazio>Nenhuma meta cadastrada. Metas permitem medir a progressão sessão a sessão.</Vazio>}
      {editando && (
        <MetaFormModal pacienteId={pacienteId} inicial={editando === 'nova' ? undefined : editando} aoFechar={() => setEditando(null)} />
      )}
    </>
  );
}

function MetaFormModal({ pacienteId, inicial, aoFechar }: { pacienteId: string; inicial?: Meta; aoFechar: () => void }) {
  const { salvar, remover } = useStore();
  const [f, setF] = useState<Upsert<Meta>>(
    inicial ?? { pacienteId, area: 'psicologia', titulo: '', descricao: '', criterio: '', status: 'ativa', criadaEm: hoje() },
  );
  const set = <K extends keyof Meta>(k: K, v: Meta[K]) => setF((x) => ({ ...x, [k]: v }));

  async function enviar(e: FormEvent) {
    e.preventDefault();
    const alcancadaEm = f.status === 'alcancada' ? f.alcancadaEm || hoje() : undefined;
    await salvar('metas', { ...f, alcancadaEm });
    aoFechar();
  }

  async function excluir() {
    if (!inicial || !confirm('Excluir esta meta e as avaliações registradas para ela nas sessões?')) return;
    await remover('metas', inicial.id);
    aoFechar();
  }

  return (
    <Modal titulo={inicial ? 'Editar meta' : 'Nova meta terapêutica'} aoFechar={aoFechar}>
      <form className="form" onSubmit={enviar}>
        <Campo rotulo="Objetivo" largo dica="Descreva um comportamento observável. Ex.: “Fazer pedidos usando 2 palavras”.">
          <input required value={f.titulo} onChange={(e) => set('titulo', e.target.value)} autoFocus />
        </Campo>
        <Campo rotulo="Área">
          <select value={f.area} onChange={(e) => set('area', e.target.value as AreaId)}>
            {AREAS.map((a) => <option key={a.id} value={a.id}>{a.nome}</option>)}
          </select>
        </Campo>
        <Campo rotulo="Status">
          <select value={f.status} onChange={(e) => set('status', e.target.value as Meta['status'])}>
            {Object.entries(STATUS_META_ROTULO).map(([v, r]) => <option key={v} value={v}>{r}</option>)}
          </select>
        </Campo>
        <Campo rotulo="Critério de alcance" largo>
          <input value={f.criterio} onChange={(e) => set('criterio', e.target.value)} placeholder="Ex.: independente em 3 sessões consecutivas" />
        </Campo>
        <Campo rotulo="Descrição / estratégias" largo>
          <textarea rows={3} value={f.descricao} onChange={(e) => set('descricao', e.target.value)} />
        </Campo>
        <Campo rotulo="Início">
          <input type="date" value={f.criadaEm} onChange={(e) => set('criadaEm', e.target.value)} />
        </Campo>
        {f.status === 'alcancada' && (
          <Campo rotulo="Alcançada em">
            <input type="date" value={f.alcancadaEm ?? hoje()} onChange={(e) => set('alcancadaEm', e.target.value)} />
          </Campo>
        )}
        <div className="rodape-form largo">
          {inicial && <button type="button" className="btn perigo" onClick={excluir}>Excluir</button>}
          <span className="espaco" />
          <button type="button" className="btn" onClick={aoFechar}>Cancelar</button>
          <button className="btn primario">Salvar</button>
        </div>
      </form>
    </Modal>
  );
}

function ListaSessoes({ pacienteId }: { pacienteId: string }) {
  const { db } = useStore();
  const { pode } = useAuth();
  const [area, setArea] = useState('');
  const sessoes = db.sessoes
    .filter((s) => s.pacienteId === pacienteId && (!area || s.area === area))
    .sort((a, b) => b.data.localeCompare(a.data));
  const areas = [...new Set(db.sessoes.filter((s) => s.pacienteId === pacienteId).map((s) => s.area))];
  const metaNome = (id: string) => db.metas.find((m) => m.id === id)?.titulo ?? 'Meta removida';

  return (
    <>
      <div className="filtros">
        <select value={area} onChange={(e) => setArea(e.target.value)}>
          <option value="">Todas as áreas</option>
          {areas.map((a) => <option key={a} value={a}>{areaInfo(a).nome}</option>)}
        </select>
        <span className="mudo">{sessoes.length} registros</span>
      </div>
      {sessoes.length === 0 && <Vazio>Nenhuma sessão registrada.</Vazio>}
      <ol className="linha-tempo">
        {sessoes.map((s) => {
          const prof = db.profissionais.find((x) => x.id === s.profissionalId);
          return (
            <li key={s.id} style={{ borderLeftColor: areaInfo(s.area).cor }}>
              <div className="lt-topo">
                <strong>{fmtData(s.data)}</strong>
                <AreaTag area={s.area} />
                <span className="mudo">{prof?.nome} · {s.duracaoMin} min</span>
                {s.presenca !== 'presente' && <span className="status pausada">{PRESENCA_ROTULO[s.presenca]}</span>}
                {pode.editarSessao(s) && <Link to={`/sessoes/${s.id}`} className="btn pequeno no-print">Editar</Link>}
              </div>
              {s.presenca === 'presente' && (
                <div className="lt-corpo">
                  {s.atividades && <p><b>Atividades:</b> {s.atividades}</p>}
                  {s.comportamento && <p><b>Comportamento:</b> {s.comportamento}</p>}
                  {s.evolucao && <p><b>Evolução:</b> {s.evolucao}</p>}
                  {s.orientacoes && <p><b>Orientações:</b> {s.orientacoes}</p>}
                  {s.engajamento > 0 && <p><b>Engajamento:</b> {ENGAJAMENTO_ROTULO[s.engajamento]}</p>}
                  {s.avaliacoes.length > 0 && (
                    <ul className="avaliacoes">
                      {s.avaliacoes.map((a) => (
                        <li key={a.metaId}>{metaNome(a.metaId)}: <b>{nivelRotulo(a.nivel)}</b>{a.nota && <span className="mudo"> · {a.nota}</span>}</li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </>
  );
}
