import { useState, type FormEvent } from 'react';
import { useStore } from '../store';
import { AREAS, ENGAJAMENTO_ROTULO, NIVEIS, PRESENCA_ROTULO, type AreaId } from '../constants';
import { Cabecalho, Campo, Card, Vazio } from '../components/ui';
import { Link, navegar } from '../router';
import { useAuth } from '../auth/AuthProvider';
import type { AvaliacaoMeta, Presenca, Sessao, Upsert } from '../types';
import { hoje } from '../utils';

export function SessaoForm({ id, pacienteInicial }: { id?: string; pacienteInicial: string }) {
  const { db, salvar, remover } = useStore();
  const { pode, perfil } = useAuth();
  const existente = id ? db.sessoes.find((s) => s.id === id) : undefined;
  // Administrador escolhe qualquer profissional; o profissional registra sempre em seu próprio nome
  const ativos = db.profissionais.filter((p) =>
    pode.admin ? p.ativo || p.id === existente?.profissionalId : p.id === perfil?.profissionalId,
  );
  const primeiroProf = ativos[0];

  const [f, setF] = useState<Upsert<Sessao>>(
    existente ?? {
      pacienteId: pacienteInicial,
      profissionalId: primeiroProf?.id ?? '',
      area: primeiroProf?.area ?? 'psicologia',
      data: hoje(),
      duracaoMin: 45,
      presenca: 'presente',
      engajamento: 0,
      atividades: '',
      comportamento: '',
      evolucao: '',
      orientacoes: '',
      avaliacoes: [],
      criadoEm: '',
    },
  );
  const set = <K extends keyof Sessao>(k: K, v: Sessao[K]) => setF((x) => ({ ...x, [k]: v }));

  if (id && !existente) return <Vazio>Sessão não encontrada.</Vazio>;
  if (existente && !pode.editarSessao(existente)) return <Vazio>Você só pode editar as sessões registradas por você.</Vazio>;
  if (!pode.admin && ativos.length === 0) return <Vazio>Seu usuário não está vinculado a um profissional ativo da equipe.</Vazio>;
  if (db.profissionais.length === 0)
    return <Vazio>Cadastre ao menos um profissional em <Link to="/equipe">Equipe</Link> antes de registrar sessões.</Vazio>;

  const pacientes = db.pacientes.filter((p) => p.ativo || p.id === f.pacienteId).sort((a, b) => a.nome.localeCompare(b.nome));
  const metasDaArea = db.metas.filter((m) => m.pacienteId === f.pacienteId && m.area === f.area && (m.status === 'ativa' || f.avaliacoes.some((a) => a.metaId === m.id)));

  function escolherProfissional(profId: string) {
    const prof = db.profissionais.find((p) => p.id === profId);
    setF((x) => ({ ...x, profissionalId: profId, area: prof?.area ?? x.area }));
  }

  function avaliar(metaId: string, mudanca: Partial<AvaliacaoMeta> | null) {
    setF((x) => {
      const resto = x.avaliacoes.filter((a) => a.metaId !== metaId);
      if (mudanca === null) return { ...x, avaliacoes: resto };
      const atual = x.avaliacoes.find((a) => a.metaId === metaId) ?? { metaId, nivel: 0, nota: '' };
      return { ...x, avaliacoes: [...resto, { ...atual, ...mudanca }] };
    });
  }

  async function enviar(e: FormEvent) {
    e.preventDefault();
    const idsValidos = new Set(metasDaArea.map((m) => m.id));
    await salvar('sessoes', {
      ...f,
      avaliacoes: f.presenca === 'presente' ? f.avaliacoes.filter((a) => idsValidos.has(a.metaId)) : [],
      criadoEm: f.criadoEm || new Date().toISOString(),
    });
    navegar(`/pacientes/${f.pacienteId}?aba=sessoes`);
  }

  async function excluir() {
    if (!existente || !confirm('Excluir este registro de sessão?')) return;
    await remover('sessoes', existente.id);
    navegar(`/pacientes/${existente.pacienteId}?aba=sessoes`);
  }

  const presente = f.presenca === 'presente';

  return (
    <>
      <Cabecalho titulo={existente ? 'Registro de sessão' : 'Registrar sessão'} subtitulo="Evolução do atendimento e desempenho nas metas" />
      <form onSubmit={enviar}>
        <Card titulo="Atendimento">
          <div className="form">
            <Campo rotulo="Paciente" largo>
              <select required value={f.pacienteId} onChange={(e) => setF((x) => ({ ...x, pacienteId: e.target.value, avaliacoes: [] }))}>
                <option value="">Selecione…</option>
                {pacientes.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}
              </select>
            </Campo>
            <Campo rotulo="Profissional">
              <select required value={f.profissionalId} onChange={(e) => escolherProfissional(e.target.value)} disabled={!pode.admin}>
                {ativos.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}
              </select>
            </Campo>
            <Campo rotulo="Área">
              <select value={f.area} onChange={(e) => set('area', e.target.value as AreaId)}>
                {AREAS.map((a) => <option key={a.id} value={a.id}>{a.nome}</option>)}
              </select>
            </Campo>
            <Campo rotulo="Data">
              <input type="date" required value={f.data} onChange={(e) => set('data', e.target.value)} />
            </Campo>
            <Campo rotulo="Duração (min)">
              <input type="number" min={5} max={480} step={5} value={f.duracaoMin} onChange={(e) => set('duracaoMin', Number(e.target.value))} />
            </Campo>
            <Campo rotulo="Presença" largo>
              <div className="segmentado">
                {(Object.keys(PRESENCA_ROTULO) as Presenca[]).map((p) => (
                  <button type="button" key={p} className={f.presenca === p ? 'sel' : ''} onClick={() => set('presenca', p)}>
                    {PRESENCA_ROTULO[p]}
                  </button>
                ))}
              </div>
            </Campo>
          </div>
        </Card>

        {presente && (
          <>
            <Card titulo="Evolução">
              <div className="form">
                <Campo rotulo="Atividades realizadas" largo>
                  <textarea rows={2} value={f.atividades} onChange={(e) => set('atividades', e.target.value)} />
                </Campo>
                <Campo rotulo="Comportamento / regulação" largo dica="Humor, atenção, crises, estratégias de regulação usadas…">
                  <textarea rows={2} value={f.comportamento} onChange={(e) => set('comportamento', e.target.value)} />
                </Campo>
                <Campo rotulo="Evolução / observações clínicas" largo>
                  <textarea rows={3} value={f.evolucao} onChange={(e) => set('evolucao', e.target.value)} />
                </Campo>
                <Campo rotulo="Orientações para família / escola" largo>
                  <textarea rows={2} value={f.orientacoes} onChange={(e) => set('orientacoes', e.target.value)} />
                </Campo>
                <Campo rotulo="Engajamento na sessão" largo>
                  <div className="segmentado">
                    {ENGAJAMENTO_ROTULO.map((r, i) => (
                      <button type="button" key={i} className={f.engajamento === i ? 'sel' : ''} onClick={() => set('engajamento', i)}>
                        {r}
                      </button>
                    ))}
                  </div>
                </Campo>
              </div>
            </Card>

            <Card titulo="Desempenho nas metas desta área">
              {!f.pacienteId ? (
                <Vazio>Selecione o paciente.</Vazio>
              ) : metasDaArea.length === 0 ? (
                <Vazio>
                  Não há metas ativas nesta área para o paciente.{' '}
                  <Link to={`/pacientes/${f.pacienteId}?aba=metas`}>Cadastrar metas</Link>
                </Vazio>
              ) : (
                <div className="metas-form">
                  {metasDaArea.map((m) => {
                    const av = f.avaliacoes.find((a) => a.metaId === m.id);
                    return (
                      <div key={m.id} className="meta-form">
                        <div>
                          <strong>{m.titulo}</strong>
                          {m.criterio && <div className="mudo pequeno">Critério: {m.criterio}</div>}
                        </div>
                        <div className="segmentado niveis">
                          <button type="button" className={!av ? 'sel' : ''} onClick={() => avaliar(m.id, null)}>Não trabalhada</button>
                          {NIVEIS.map((n) => (
                            <button type="button" key={n.valor} className={av?.nivel === n.valor ? 'sel' : ''} onClick={() => avaliar(m.id, { nivel: n.valor })} title={n.rotulo}>
                              {n.rotulo}
                            </button>
                          ))}
                        </div>
                        {av && (
                          <input placeholder="Observação sobre esta meta (opcional)" value={av.nota} onChange={(e) => avaliar(m.id, { nota: e.target.value })} />
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </Card>
          </>
        )}

        <div className="barra-acoes">
          {existente && <button type="button" className="btn perigo" onClick={excluir}>Excluir</button>}
          <span className="espaco" />
          <button type="button" className="btn" onClick={() => history.back()}>Cancelar</button>
          <button className="btn primario">Salvar registro</button>
        </div>
      </form>
    </>
  );
}
