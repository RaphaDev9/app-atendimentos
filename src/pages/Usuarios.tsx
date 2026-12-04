import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useAuth } from '../auth/AuthProvider';
import { PAPEL_ROTULO, type Papel, type Perfil } from '../auth/permissoes';
import { Cabecalho, Campo, Card, Modal, Vazio } from '../components/ui';
import {
  atualizarPerfil, excluirConvite, listarConvites, listarPerfis, salvarConvite, type Convite,
} from '../data/usuarios';
import { useStore } from '../store';

/** Dados de acesso comuns a perfis e convites. */
interface Acesso {
  email: string;
  nome: string;
  papel: Papel;
  profissionalId: string | null;
  pacientesIds: string[];
  ativo: boolean;
}

export function Usuarios() {
  const { modo, perfil: eu } = useAuth();
  const { db } = useStore();
  const [perfis, setPerfis] = useState<Perfil[]>([]);
  const [convites, setConvites] = useState<Convite[]>([]);
  const [erro, setErro] = useState('');
  const [editando, setEditando] = useState<{ tipo: 'perfil' | 'convite'; inicial?: Acesso; id?: string } | null>(null);

  const carregar = useCallback(async () => {
    try {
      const [p, c] = await Promise.all([listarPerfis(), listarConvites()]);
      setPerfis(p);
      setConvites(c);
      setErro('');
    } catch (e) {
      setErro((e as Error).message);
    }
  }, []);

  useEffect(() => {
    if (modo === 'servidor') carregar();
  }, [modo, carregar]);

  if (modo === 'demonstracao') {
    return (
      <>
        <Cabecalho titulo="Usuários e acessos" />
        <Vazio>
          A gestão de usuários funciona quando o app está conectado ao servidor (Supabase).
          <br />
          Na demonstração, use o seletor “Ver como” no menu para experimentar cada nível de acesso.
        </Vazio>
      </>
    );
  }

  const nomeProf = (id: string | null) => db.profissionais.find((p) => p.id === id)?.nome;
  const nomesPac = (ids: string[]) => ids.map((id) => db.pacientes.find((p) => p.id === id)?.nome ?? '?').join(', ');
  const vinculo = (a: { papel: Papel; profissionalId: string | null; pacientesIds: string[] }) =>
    a.papel === 'profissional' ? nomeProf(a.profissionalId) ?? <span className="erro-texto">sem vínculo com a equipe</span>
      : a.papel === 'responsavel' ? (a.pacientesIds.length ? nomesPac(a.pacientesIds) : <span className="erro-texto">nenhum paciente</span>)
        : '—';
  const semVinculo = perfis.filter((p) => p.ativo && p.papel === 'responsavel' && p.pacientesIds.length === 0);

  return (
    <>
      <Cabecalho
        titulo="Usuários e acessos"
        subtitulo="Quem pode entrar no sistema e o que cada pessoa vê"
        acoes={<button className="btn primario" onClick={() => setEditando({ tipo: 'convite' })}>＋ Convidar pessoa</button>}
      />
      {erro && <p className="erro">{erro}</p>}

      {semVinculo.length > 0 && (
        <p className="alerta">
          {semVinculo.length === 1 ? '1 conta de usuário comum está' : `${semVinculo.length} contas de usuário comum estão`} sem paciente vinculado (não veem nenhum dado). Clique em “Editar” para vincular pacientes ou mudar o nível de acesso.
        </p>
      )}

      <Card titulo={`Contas (${perfis.length})`}>
        {perfis.length === 0 ? <Vazio>Nenhuma conta.</Vazio> : (
          <div className="tabela-rolagem">
            <table className="tabela">
              <thead><tr><th>Pessoa</th><th>Nível de acesso</th><th>Vínculo</th><th>Situação</th><th /></tr></thead>
              <tbody>
                {perfis.map((p) => (
                  <tr key={p.id} className={p.ativo ? '' : 'inativo'}>
                    <td><strong>{p.nome || '(sem nome)'}</strong>{p.id === eu?.id && <span className="mudo"> (você)</span>}<div className="mudo pequeno">{p.email}</div></td>
                    <td><span className={'status papel-' + p.papel}>{PAPEL_ROTULO[p.papel]}</span></td>
                    <td>{vinculo(p)}</td>
                    <td>{p.ativo ? 'Ativo' : 'Desativado'}</td>
                    <td><button className="btn pequeno" onClick={() => setEditando({ tipo: 'perfil', id: p.id, inicial: p })}>Editar</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card titulo={`Convites aguardando cadastro (${convites.length})`}>
        {convites.length === 0 ? (
          <Vazio>Nenhum convite pendente.</Vazio>
        ) : (
          <div className="tabela-rolagem">
            <table className="tabela">
              <thead><tr><th>E-mail</th><th>Nível de acesso</th><th>Vínculo</th><th /></tr></thead>
              <tbody>
                {convites.map((c) => (
                  <tr key={c.email}>
                    <td><strong>{c.nome || c.email}</strong><div className="mudo pequeno">{c.email}</div></td>
                    <td>{PAPEL_ROTULO[c.papel]}</td>
                    <td>{vinculo(c)}</td>
                    <td className="acoes">
                      <button className="btn pequeno" onClick={() => setEditando({ tipo: 'convite', inicial: { ...c, ativo: true } })}>Editar</button>
                      <button className="btn pequeno perigo" onClick={async () => {
                        if (!confirm(`Cancelar o convite de ${c.email}?`)) return;
                        try { await excluirConvite(c.email); } catch (e) { alert((e as Error).message); }
                        carregar();
                      }}>Cancelar</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="mudo pequeno">
          Como funciona: cadastre o e-mail aqui e peça para a pessoa abrir o app e clicar em <b>“Primeiro acesso: criar conta”</b> usando
          esse mesmo e-mail. Ao criar a conta, ela recebe automaticamente o nível de acesso do convite.
        </p>
      </Card>

      {editando && (
        <AcessoModal
          tipo={editando.tipo}
          inicial={editando.inicial}
          ehVoce={editando.id === eu?.id}
          aoFechar={() => setEditando(null)}
          aoSalvar={async (a) => {
            if (editando.tipo === 'convite') {
              if (a.papel === 'pendente') throw new Error('Escolha um nível de acesso.');
              await salvarConvite({ ...a, papel: a.papel });
            } else {
              await atualizarPerfil({ ...a, id: editando.id! });
            }
            await carregar();
          }}
        />
      )}
    </>
  );
}

function AcessoModal({ tipo, inicial, ehVoce, aoFechar, aoSalvar }: {
  tipo: 'perfil' | 'convite';
  inicial?: Acesso;
  ehVoce: boolean;
  aoFechar: () => void;
  aoSalvar: (a: Acesso) => Promise<void>;
}) {
  const { db } = useStore();
  const [f, setF] = useState<Acesso>(
    inicial ?? { email: '', nome: '', papel: 'responsavel', profissionalId: null, pacientesIds: [], ativo: true },
  );
  const [erro, setErro] = useState('');
  const set = <K extends keyof Acesso>(k: K, v: Acesso[K]) => setF((x) => ({ ...x, [k]: v }));
  const papeis: Papel[] = tipo === 'convite' ? ['responsavel', 'profissional', 'admin'] : ['responsavel', 'profissional', 'admin', 'pendente'];

  async function enviar(e: FormEvent) {
    e.preventDefault();
    if (ehVoce && (f.papel !== 'admin' || !f.ativo) && !confirm('Você está tirando o seu próprio acesso de administrador. Continuar?')) return;
    if (f.papel === 'profissional' && !f.profissionalId) return setErro('Escolha qual profissional da equipe é esta pessoa.');

    try {
      await aoSalvar({
        ...f,
        profissionalId: f.papel === 'profissional' ? f.profissionalId : null,
        pacientesIds: f.papel === 'responsavel' ? f.pacientesIds : [],
      });
      aoFechar();
    } catch (err) {
      setErro((err as Error).message);
    }
  }

  function alternarPaciente(id: string) {
    set('pacientesIds', f.pacientesIds.includes(id) ? f.pacientesIds.filter((x) => x !== id) : [...f.pacientesIds, id]);
  }

  return (
    <Modal titulo={tipo === 'convite' ? (inicial ? 'Editar convite' : 'Convidar pessoa') : 'Editar acesso'} aoFechar={aoFechar}>
      <form className="form" onSubmit={enviar}>
        <Campo rotulo="E-mail" largo>
          <input type="email" required value={f.email} onChange={(e) => set('email', e.target.value)} disabled={tipo === 'perfil' || !!inicial} autoFocus={!inicial} />
        </Campo>
        <Campo rotulo="Nome" largo>
          <input value={f.nome} onChange={(e) => set('nome', e.target.value)} />
        </Campo>
        <Campo rotulo="Nível de acesso" largo>
          <div className="segmentado">
            {papeis.map((p) => (
              <button type="button" key={p} className={f.papel === p ? 'sel' : ''} onClick={() => set('papel', p)}>{PAPEL_ROTULO[p]}</button>
            ))}
          </div>
        </Campo>
        <p className="mudo pequeno largo">
          {f.papel === 'admin' && 'Acesso total: pacientes, sessões, equipe, usuários e backup.'}
          {f.papel === 'profissional' && 'Vê todos os pacientes; cria e edita pacientes e metas; registra sessões e edita só as próprias.'}
          {f.papel === 'responsavel' && 'Vê apenas os pacientes marcados abaixo: metas, progressão, atividades, orientações e relatórios. Não vê as anotações clínicas.'}
          {f.papel === 'pendente' && 'Conta bloqueada: sem acesso a nenhum dado.'}
          {f.papel === 'responsavel' && f.pacientesIds.length === 0 && ' Sem paciente marcado, a pessoa entra mas não vê nenhum dado.'}
        </p>
        {f.papel === 'profissional' && (
          <Campo rotulo="Quem é na equipe" largo dica="As sessões registradas por esta pessoa ficam no nome deste profissional.">
            <select value={f.profissionalId ?? ''} onChange={(e) => set('profissionalId', e.target.value || null)}>
              <option value="">Selecione…</option>
              {db.profissionais.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}
            </select>
          </Campo>
        )}
        {f.papel === 'responsavel' && (
          <fieldset className="largo lista-check">
            <legend>Pacientes que pode acompanhar</legend>
            {db.pacientes.map((p) => (
              <label key={p.id} className="check">
                <input type="checkbox" checked={f.pacientesIds.includes(p.id)} onChange={() => alternarPaciente(p.id)} /> {p.nome}
              </label>
            ))}
          </fieldset>
        )}
        {tipo === 'perfil' && (
          <label className="check largo">
            <input type="checkbox" checked={f.ativo} onChange={(e) => set('ativo', e.target.checked)} /> Conta ativa (desmarque para bloquear o acesso)
          </label>
        )}
        {erro && <p className="erro largo">{erro}</p>}
        <div className="rodape-form largo">
          <button type="button" className="btn" onClick={aoFechar}>Cancelar</button>
          <button className="btn primario">{tipo === 'convite' && !inicial ? 'Criar convite' : 'Salvar'}</button>
        </div>
      </form>
    </Modal>
  );
}
