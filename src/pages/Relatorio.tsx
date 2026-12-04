import { useState } from 'react';
import { useStore } from '../store';
import { AREAS, STATUS_META_ROTULO, areaInfo, nivelRotulo } from '../constants';
import { AreaTag, Cabecalho, Campo, Card, Vazio } from '../components/ui';
import { GraficoLinha } from '../components/GraficoLinha';
import { fmtVariacao, frequencia, resumoMeta, seriesPorArea } from '../analise';
import { addDias, fmtData, hoje, idade } from '../utils';

export function Relatorio({ pacienteInicial }: { pacienteInicial: string }) {
  const { db } = useStore();
  const [pacienteId, setPacienteId] = useState(pacienteInicial);
  const [de, setDe] = useState(addDias(hoje(), -90));
  const [ate, setAte] = useState(hoje());
  const [consideracoes, setConsideracoes] = useState('');
  const [incluirSessoes, setIncluirSessoes] = useState(false);

  const p = db.pacientes.find((x) => x.id === pacienteId);
  const sessoes = db.sessoes.filter((s) => s.pacienteId === pacienteId && s.data >= de && s.data <= ate).sort((a, b) => a.data.localeCompare(b.data));
  const metas = db.metas.filter((m) => m.pacienteId === pacienteId);
  const profIds = [...new Set(sessoes.map((s) => s.profissionalId))];
  const freqGeral = frequencia(sessoes);

  return (
    <>
      <Cabecalho
        titulo="Relatório de evolução"
        subtitulo="Consolidado multidisciplinar por período, para família, escola ou convênio"
        acoes={p && <button className="btn primario" onClick={() => window.print()}>Imprimir / salvar PDF</button>}
      />
      <Card className="no-print">
        <div className="form">
          <Campo rotulo="Paciente" largo>
            <select value={pacienteId} onChange={(e) => setPacienteId(e.target.value)}>
              <option value="">Selecione…</option>
              {[...db.pacientes].sort((a, b) => a.nome.localeCompare(b.nome)).map((x) => <option key={x.id} value={x.id}>{x.nome}</option>)}
            </select>
          </Campo>
          <Campo rotulo="De"><input type="date" value={de} onChange={(e) => setDe(e.target.value)} /></Campo>
          <Campo rotulo="Até"><input type="date" value={ate} onChange={(e) => setAte(e.target.value)} /></Campo>
          <label className="check largo">
            <input type="checkbox" checked={incluirSessoes} onChange={(e) => setIncluirSessoes(e.target.checked)} /> Incluir o registro detalhado de cada sessão
          </label>
        </div>
      </Card>

      {!p ? (
        <Vazio>Selecione um paciente para gerar o relatório.</Vazio>
      ) : (
        <article className="relatorio">
          <header className="rel-cabecalho">
            <h2>Relatório de Evolução Multidisciplinar</h2>
            <p>Período: {fmtData(de)} a {fmtData(ate)} · Emitido em {fmtData(hoje())}</p>
          </header>

          <section>
            <h3>Identificação</h3>
            <dl className="dados">
              <dt>Nome</dt><dd>{p.nome}</dd>
              <dt>Idade</dt><dd>{idade(p.dataNascimento)} (nasc. {fmtData(p.dataNascimento)})</dd>
              <dt>Diagnósticos</dt><dd>{p.diagnosticos || '-'}</dd>
              <dt>Responsável</dt><dd>{p.responsavel || '-'}</dd>
              <dt>Escola</dt><dd>{p.escola || '-'}</dd>
            </dl>
          </section>

          <section>
            <h3>Frequência por área</h3>
            {sessoes.length === 0 ? <p className="mudo">Nenhuma sessão no período.</p> : (
              <table className="tabela">
                <thead><tr><th>Área</th><th>Profissional</th><th>Sessões</th><th>Presenças</th><th>Faltas</th><th>Presença</th></tr></thead>
                <tbody>
                  {AREAS.filter((a) => sessoes.some((s) => s.area === a.id)).map((a) => {
                    const ss = sessoes.filter((s) => s.area === a.id);
                    const f = frequencia(ss);
                    const nomes = [...new Set(ss.map((s) => db.profissionais.find((x) => x.id === s.profissionalId)?.nome ?? '-'))].join(', ');
                    return (
                      <tr key={a.id}>
                        <td><AreaTag area={a.id} /></td><td>{nomes}</td><td>{f.total}</td><td>{f.presentes}</td><td>{f.faltas}</td>
                        <td>{f.taxa === null ? '-' : `${Math.round(f.taxa * 100)}%`}</td>
                      </tr>
                    );
                  })}
                  <tr className="total">
                    <td colSpan={2}>Total</td><td>{freqGeral.total}</td><td>{freqGeral.presentes}</td><td>{freqGeral.faltas}</td>
                    <td>{freqGeral.taxa === null ? '-' : `${Math.round(freqGeral.taxa * 100)}%`}</td>
                  </tr>
                </tbody>
              </table>
            )}
          </section>

          <section className="quebra-evitar">
            <h3>Evolução por área</h3>
            <GraficoLinha series={seriesPorArea(sessoes)} />
            <p className="mudo pequeno">Média mensal do nível de apoio nas metas (0 = não realizou · 1 = ajuda física total · 2 = ajuda física parcial · 3 = dica verbal/gestual · 4 = independente).</p>
          </section>

          <section>
            <h3>Metas terapêuticas</h3>
            {metas.length === 0 ? <p className="mudo">Nenhuma meta cadastrada.</p> : (
              <table className="tabela">
                <thead><tr><th>Meta</th><th>Área</th><th>Início do período</th><th>Final do período</th><th>Variação</th><th>Status</th></tr></thead>
                <tbody>
                  {metas.map((m) => {
                    const r = resumoMeta(m, sessoes);
                    return (
                      <tr key={m.id}>
                        <td>{m.titulo}{m.criterio && <div className="mudo pequeno">Critério: {m.criterio}</div>}</td>
                        <td><AreaTag area={m.area} /></td>
                        <td>{r.inicial === null ? '-' : nivelRotulo(r.inicial)}</td>
                        <td>{r.atual === null ? '-' : nivelRotulo(r.atual)}</td>
                        <td>{fmtVariacao(r.variacao)}</td>
                        <td>{STATUS_META_ROTULO[m.status]}{m.alcancadaEm && ` em ${fmtData(m.alcancadaEm)}`}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </section>

          <section>
            <h3>Orientações registradas no período</h3>
            {sessoes.filter((s) => s.orientacoes).length === 0 ? <p className="mudo">Nenhuma.</p> : (
              <ul>
                {sessoes.filter((s) => s.orientacoes).slice(-8).map((s) => (
                  <li key={s.id}><b>{fmtData(s.data)} · {areaInfo(s.area).nome}:</b> {s.orientacoes}</li>
                ))}
              </ul>
            )}
          </section>

          {incluirSessoes && (
            <section>
              <h3>Registro das sessões</h3>
              {sessoes.filter((s) => s.presenca === 'presente').map((s) => (
                <div key={s.id} className="rel-sessao">
                  <b>{fmtData(s.data)} · {areaInfo(s.area).nome}</b>
                  {s.atividades && <p>Atividades: {s.atividades}</p>}
                  {s.evolucao && <p>Evolução: {s.evolucao}</p>}
                </div>
              ))}
            </section>
          )}

          <section>
            <h3>Considerações da equipe</h3>
            <textarea className="no-print" rows={5} value={consideracoes} onChange={(e) => setConsideracoes(e.target.value)} placeholder="Escreva aqui a síntese clínica e recomendações. O texto aparece na impressão." />
            <p className="so-print pre">{consideracoes || ' '}</p>
          </section>

          <section className="assinaturas">
            {profIds.map((id) => {
              const prof = db.profissionais.find((x) => x.id === id);
              return prof && (
                <div key={id}>
                  <span className="linha-assinatura" />
                  <strong>{prof.nome}</strong>
                  <span>{areaInfo(prof.area).nome} · {prof.registro}</span>
                </div>
              );
            })}
          </section>
        </article>
      )}
    </>
  );
}
