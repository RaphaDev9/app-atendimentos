import { useState, type FormEvent } from 'react';
import { useStore } from '../store';
import { useAuth } from '../auth/AuthProvider';
import { AREAS, type AreaId } from '../constants';
import { AreaTag, Cabecalho, Campo, Card, Modal, Vazio } from '../components/ui';
import type { Profissional, Upsert } from '../types';
import { addDias, hoje, iniciais } from '../utils';

export function Equipe() {
  const { db } = useStore();
  const { pode } = useAuth();
  const [editando, setEditando] = useState<Profissional | 'novo' | null>(null);
  const desde = addDias(hoje(), -30);
  const lista = [...db.profissionais].sort((a, b) => Number(b.ativo) - Number(a.ativo) || a.nome.localeCompare(b.nome));

  return (
    <>
      <Cabecalho
        titulo="Equipe multidisciplinar"
        subtitulo={`${db.profissionais.filter((p) => p.ativo).length} profissionais ativos`}
        acoes={pode.gerenciarEquipe && <button className="btn primario" onClick={() => setEditando('novo')}>＋ Novo profissional</button>}
      />
      <Card>
        {lista.length === 0 ? (
          <Vazio>Cadastre os profissionais da equipe para registrar sessões.</Vazio>
        ) : (
          <div className="tabela-rolagem">
            <table className="tabela">
              <thead>
                <tr><th>Profissional</th><th>Área</th><th>Registro</th><th>Pacientes</th><th>Sessões (30 dias)</th><th /></tr>
              </thead>
              <tbody>
                {lista.map((p) => {
                  const ss = db.sessoes.filter((s) => s.profissionalId === p.id);
                  const pacientes = new Set(ss.map((s) => s.pacienteId)).size;
                  return (
                    <tr key={p.id} className={p.ativo ? '' : 'inativo'}>
                      <td>
                        <div className="pessoa"><span className="avatar pequeno">{iniciais(p.nome)}</span><div><strong>{p.nome}</strong><div className="mudo pequeno">{p.email}</div></div></div>
                      </td>
                      <td><AreaTag area={p.area} /></td>
                      <td>{p.registro || '-'}</td>
                      <td>{pacientes}</td>
                      <td>{ss.filter((s) => s.data >= desde).length}</td>
                      <td>{pode.gerenciarEquipe && <button className="btn pequeno" onClick={() => setEditando(p)}>Editar</button>}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      {editando && <ProfissionalModal inicial={editando === 'novo' ? undefined : editando} aoFechar={() => setEditando(null)} />}
    </>
  );
}

function ProfissionalModal({ inicial, aoFechar }: { inicial?: Profissional; aoFechar: () => void }) {
  const { db, salvar, remover } = useStore();
  const [f, setF] = useState<Upsert<Profissional>>(inicial ?? { nome: '', area: 'psicologia', registro: '', email: '', ativo: true });
  const set = <K extends keyof Profissional>(k: K, v: Profissional[K]) => setF((x) => ({ ...x, [k]: v }));
  const temSessoes = inicial ? db.sessoes.some((s) => s.profissionalId === inicial.id) : false;

  async function enviar(e: FormEvent) {
    e.preventDefault();
    await salvar('profissionais', f);
    aoFechar();
  }

  async function excluir() {
    if (!inicial || !confirm(`Excluir ${inicial.nome}?`)) return;
    await remover('profissionais', inicial.id);
    aoFechar();
  }

  return (
    <Modal titulo={inicial ? 'Editar profissional' : 'Novo profissional'} aoFechar={aoFechar}>
      <form className="form" onSubmit={enviar}>
        <Campo rotulo="Nome" largo>
          <input required value={f.nome} onChange={(e) => set('nome', e.target.value)} autoFocus />
        </Campo>
        <Campo rotulo="Área de atuação">
          <select value={f.area} onChange={(e) => set('area', e.target.value as AreaId)}>
            {AREAS.map((a) => <option key={a.id} value={a.id}>{a.nome}</option>)}
          </select>
        </Campo>
        <Campo rotulo="Registro profissional">
          <input value={f.registro} onChange={(e) => set('registro', e.target.value)} placeholder="CRP, CRFa, CREFITO…" />
        </Campo>
        <Campo rotulo="E-mail" largo>
          <input type="email" value={f.email} onChange={(e) => set('email', e.target.value)} />
        </Campo>
        <label className="check largo">
          <input type="checkbox" checked={f.ativo} onChange={(e) => set('ativo', e.target.checked)} /> Ativo na equipe
        </label>
        <div className="rodape-form largo">
          {inicial && (
            <button type="button" className="btn perigo" onClick={excluir} disabled={temSessoes} title={temSessoes ? 'Tem sessões registradas: marque como inativo em vez de excluir.' : ''}>
              Excluir
            </button>
          )}
          <span className="espaco" />
          <button type="button" className="btn" onClick={aoFechar}>Cancelar</button>
          <button className="btn primario">Salvar</button>
        </div>
      </form>
    </Modal>
  );
}
