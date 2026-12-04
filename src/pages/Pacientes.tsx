import { useState, type FormEvent } from 'react';
import { useStore } from '../store';
import { useAuth } from '../auth/AuthProvider';
import { AreaTag, Cabecalho, Campo, Modal, Vazio } from '../components/ui';
import { Link, navegar } from '../router';
import type { Paciente, Upsert } from '../types';
import { fmtData, idade, iniciais } from '../utils';

export function Pacientes() {
  const { db } = useStore();
  const { pode } = useAuth();
  const [busca, setBusca] = useState('');
  const [mostrarInativos, setMostrarInativos] = useState(false);
  const [novo, setNovo] = useState(false);

  const termo = busca.trim().toLowerCase();
  const lista = db.pacientes
    .filter((p) => (mostrarInativos ? true : p.ativo))
    .filter((p) => !termo || p.nome.toLowerCase().includes(termo) || p.diagnosticos.toLowerCase().includes(termo))
    .sort((a, b) => a.nome.localeCompare(b.nome));

  return (
    <>
      <Cabecalho
        titulo={pode.familia ? 'Acompanhamento' : 'Pacientes'}
        subtitulo={`${db.pacientes.filter((p) => p.ativo).length} em atendimento`}
        acoes={pode.editarPacientes && <button className="btn primario" onClick={() => setNovo(true)}>＋ Novo paciente</button>}
      />
      <div className="filtros">
        <input type="search" placeholder="Buscar por nome ou diagnóstico…" value={busca} onChange={(e) => setBusca(e.target.value)} />
        <label className="check">
          <input type="checkbox" checked={mostrarInativos} onChange={(e) => setMostrarInativos(e.target.checked)} /> Mostrar inativos
        </label>
      </div>
      {lista.length === 0 ? (
        <Vazio>{pode.familia && db.pacientes.length === 0
          ? 'Ainda não há nenhum paciente vinculado à sua conta. Assim que a coordenação fizer o vínculo, o acompanhamento aparece aqui.'
          : 'Nenhum paciente encontrado.'}</Vazio>
      ) : (
        <div className="grade-cartoes">
          {lista.map((p) => {
            const sessoes = db.sessoes.filter((s) => s.pacienteId === p.id);
            const areas = [...new Set(sessoes.map((s) => s.area))];
            const ultima = sessoes.map((s) => s.data).sort().at(-1);
            return (
              <Link key={p.id} to={`/pacientes/${p.id}`} className="cartao-paciente">
                <div className="avatar">{iniciais(p.nome)}</div>
                <div className="info">
                  <strong>{p.nome}{!p.ativo && <span className="mudo"> (inativo)</span>}</strong>
                  <span className="mudo">{idade(p.dataNascimento)}</span>
                  <span className="diag">{p.diagnosticos || 'Sem diagnóstico informado'}</span>
                  <div className="tags">{areas.map((a) => <AreaTag key={a} area={a} />)}</div>
                  <span className="mudo pequeno">Última sessão: {fmtData(ultima)}</span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
      {novo && (
        <PacienteFormModal
          aoFechar={() => setNovo(false)}
          aoSalvar={(p) => navegar(`/pacientes/${p.id}`)}
        />
      )}
    </>
  );
}

const pacienteVazio: Upsert<Paciente> = {
  nome: '', dataNascimento: '', diagnosticos: '', responsavel: '', telefoneResponsavel: '',
  escola: '', observacoes: '', ativo: true, criadoEm: '',
};

export function PacienteFormModal({ inicial, aoFechar, aoSalvar }: { inicial?: Paciente; aoFechar: () => void; aoSalvar?: (p: Paciente) => void }) {
  const { salvar } = useStore();
  const [f, setF] = useState<Upsert<Paciente>>(inicial ?? pacienteVazio);
  const set = <K extends keyof Paciente>(k: K, v: Paciente[K]) => setF((x) => ({ ...x, [k]: v }));

  async function enviar(e: FormEvent) {
    e.preventDefault();
    const p = await salvar('pacientes', { ...f, criadoEm: f.criadoEm || new Date().toISOString() });
    aoFechar();
    aoSalvar?.(p);
  }

  return (
    <Modal titulo={inicial ? 'Editar paciente' : 'Novo paciente'} aoFechar={aoFechar}>
      <form onSubmit={enviar} className="form">
        <Campo rotulo="Nome completo" largo>
          <input required value={f.nome} onChange={(e) => set('nome', e.target.value)} autoFocus />
        </Campo>
        <Campo rotulo="Data de nascimento">
          <input type="date" required value={f.dataNascimento} onChange={(e) => set('dataNascimento', e.target.value)} />
        </Campo>
        <Campo rotulo="Escola / série">
          <input value={f.escola} onChange={(e) => set('escola', e.target.value)} />
        </Campo>
        <Campo rotulo="Diagnósticos / hipóteses (com CID, se houver)" largo>
          <input value={f.diagnosticos} onChange={(e) => set('diagnosticos', e.target.value)} placeholder="Ex.: TEA nível 1 (CID-11 6A02)" />
        </Campo>
        <Campo rotulo="Responsável">
          <input value={f.responsavel} onChange={(e) => set('responsavel', e.target.value)} placeholder="Nome (parentesco)" />
        </Campo>
        <Campo rotulo="Telefone do responsável">
          <input value={f.telefoneResponsavel} onChange={(e) => set('telefoneResponsavel', e.target.value)} />
        </Campo>
        <Campo rotulo="Observações importantes" largo dica="Sensibilidades, medicações, preferências, gatilhos de desregulação…">
          <textarea rows={3} value={f.observacoes} onChange={(e) => set('observacoes', e.target.value)} />
        </Campo>
        {inicial && (
          <label className="check largo">
            <input type="checkbox" checked={f.ativo} onChange={(e) => set('ativo', e.target.checked)} /> Paciente em atendimento (ativo)
          </label>
        )}
        <div className="rodape-form largo">
          <button type="button" className="btn" onClick={aoFechar}>Cancelar</button>
          <button className="btn primario">Salvar</button>
        </div>
      </form>
    </Modal>
  );
}


