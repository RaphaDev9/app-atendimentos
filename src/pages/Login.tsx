import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { useAuth } from '../auth/AuthProvider';
import { PAPEL_CURTO } from '../auth/permissoes';
import { Campo } from '../components/ui';
import { supabase, traduzirErro } from '../data/supabase';
import { AMBIENTE } from '../ambiente';

type Modo = 'entrar' | 'criar' | 'esqueci';

/** Endereço para onde os links de e-mail (confirmação/recuperação) devem voltar. */
const voltarPara = () => window.location.origin + window.location.pathname;

function Moldura({ children }: { children: ReactNode }) {
  return (
    <div className="tela-login">
      <div className="caixa-login">
        <div className="marca marca-login">
          <span className="logo">⟿</span>
          <div>
            <strong>Trilha</strong>
            <small>evolução terapêutica</small>
          </div>
        </div>
        {AMBIENTE === 'teste' && <div className="faixa-teste">AMBIENTE DE TESTE</div>}
        {children}
      </div>
    </div>
  );
}

/**
 * Senha + confirmação. Avisa enquanto digita se as duas são diferentes e
 * impede o envio do formulário (validação nativa do navegador) até baterem.
 */
function SenhaComConfirmacao({ senha, setSenha, confirmacao, setConfirmacao, rotulo = 'Senha', autoFocus }: {
  senha: string;
  setSenha: (v: string) => void;
  confirmacao: string;
  setConfirmacao: (v: string) => void;
  rotulo?: string;
  autoFocus?: boolean;
}) {
  const campoConfirmacao = useRef<HTMLInputElement>(null);
  const preenchida = confirmacao.length > 0;
  const iguais = senha === confirmacao;

  useEffect(() => {
    campoConfirmacao.current?.setCustomValidity(preenchida && !iguais ? 'As senhas não são iguais.' : '');
  }, [preenchida, iguais]);

  return (
    <>
      <Campo rotulo={rotulo} dica="Mínimo de 8 caracteres.">
        <input
          type="password" required minLength={8} value={senha} autoFocus={autoFocus}
          onChange={(e) => setSenha(e.target.value)} autoComplete="new-password"
        />
      </Campo>
      <Campo rotulo={`Confirmar ${rotulo.toLowerCase()}`}>
        <input
          ref={campoConfirmacao} type="password" required value={confirmacao}
          onChange={(e) => setConfirmacao(e.target.value)} autoComplete="new-password"
          aria-invalid={preenchida && !iguais} aria-describedby="status-confirmacao"
          className={preenchida ? (iguais ? 'campo-ok' : 'campo-erro') : ''}
        />
        <span id="status-confirmacao" className={'status-senha ' + (iguais ? 'iguais' : 'diferentes')} aria-live="polite">
          {preenchida && (iguais ? '✓ As senhas são iguais' : '✕ As senhas não são iguais')}
        </span>
      </Campo>
    </>
  );
}

export function Login() {
  const [modo, setModo] = useState<Modo>('entrar');
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [confirmacao, setConfirmacao] = useState('');
  const [erro, setErro] = useState('');
  const [aviso, setAviso] = useState('');
  const [enviando, setEnviando] = useState(false);

  function trocar(m: Modo) {
    setModo(m);
    setErro('');
    setAviso('');
    setConfirmacao('');
  }

  async function enviar(e: FormEvent) {
    e.preventDefault();
    if (!supabase) return;
    if (modo === 'criar' && senha !== confirmacao) return setErro('As senhas não são iguais. Digite a mesma senha nos dois campos.');
    setErro('');
    setAviso('');
    setEnviando(true);
    try {
      if (modo === 'entrar') {
        const { error } = await supabase.auth.signInWithPassword({ email, password: senha });
        if (error) throw error;
      } else if (modo === 'criar') {
        const { data, error } = await supabase.auth.signUp({
          email,
          password: senha,
          options: { data: { nome }, emailRedirectTo: voltarPara() },
        });
        if (error) throw error;
        if (!data.session) setAviso('Conta criada! Enviamos um link de confirmação para o seu e-mail. Abra o link e depois entre aqui.');
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: voltarPara() });
        if (error) throw error;
        setAviso('Se este e-mail tiver conta, você vai receber um link para criar uma nova senha.');
      }
    } catch (e) {
      setErro(traduzirErro(e));
    }
    setEnviando(false);
  }

  return (
    <Moldura>
      <h1>{modo === 'entrar' ? 'Entrar' : modo === 'criar' ? 'Primeiro acesso' : 'Recuperar senha'}</h1>
      {modo === 'criar' && (
        <p className="mudo pequeno">
          Se a coordenação te convidou, use o mesmo e-mail do convite. Sem convite, a conta é criada como usuário comum e você verá os pacientes depois que a coordenação fizer o vínculo.
        </p>
      )}
      <form className="form-login" onSubmit={enviar}>
        {modo === 'criar' && (
          <Campo rotulo="Seu nome">
            <input required value={nome} onChange={(e) => setNome(e.target.value)} autoComplete="name" />
          </Campo>
        )}
        <Campo rotulo="E-mail">
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" autoFocus />
        </Campo>
        {modo === 'entrar' && (
          <Campo rotulo="Senha">
            <input type="password" required value={senha} onChange={(e) => setSenha(e.target.value)} autoComplete="current-password" />
          </Campo>
        )}
        {modo === 'criar' && (
          <SenhaComConfirmacao senha={senha} setSenha={setSenha} confirmacao={confirmacao} setConfirmacao={setConfirmacao} />
        )}
        {erro && <p className="erro">{erro}</p>}
        {aviso && <p className="alerta">{aviso}</p>}
        <button className="btn primario largo-total" disabled={enviando}>
          {enviando ? 'Aguarde…' : modo === 'entrar' ? 'Entrar' : modo === 'criar' ? 'Criar conta' : 'Enviar link'}
        </button>
      </form>
      <div className="links-login">
        {modo !== 'entrar' && <button className="link" onClick={() => trocar('entrar')}>Já tenho conta: entrar</button>}
        {modo !== 'criar' && <button className="link" onClick={() => trocar('criar')}>Primeiro acesso: criar conta</button>}
        {modo !== 'esqueci' && <button className="link" onClick={() => trocar('esqueci')}>Esqueci minha senha</button>}
      </div>
    </Moldura>
  );
}

/** Tela mostrada após clicar no link de recuperação de senha do e-mail. */
export function NovaSenha() {
  const { concluirRecuperacao } = useAuth();
  const [senha, setSenha] = useState('');
  const [confirmacao, setConfirmacao] = useState('');
  const [erro, setErro] = useState('');

  async function enviar(e: FormEvent) {
    e.preventDefault();
    if (senha !== confirmacao) return setErro('As senhas não são iguais. Digite a mesma senha nos dois campos.');
    const { error } = await supabase!.auth.updateUser({ password: senha });
    if (error) setErro(traduzirErro(error));
    else concluirRecuperacao();
  }

  return (
    <Moldura>
      <h1>Nova senha</h1>
      <form className="form-login" onSubmit={enviar}>
        <SenhaComConfirmacao
          rotulo="Nova senha" autoFocus
          senha={senha} setSenha={setSenha} confirmacao={confirmacao} setConfirmacao={setConfirmacao}
        />
        {erro && <p className="erro">{erro}</p>}
        <button className="btn primario largo-total">Salvar nova senha</button>
      </form>
    </Moldura>
  );
}

/** Conta criada sem convite, desativada ou com erro ao carregar o perfil. */
export function SemAcesso() {
  const { perfil, sair, recarregarPerfil, erro } = useAuth();
  return (
    <Moldura>
      <h1>Acesso não liberado</h1>
      {erro ? (
        <p className="erro">{erro}</p>
      ) : (
        <p>
          Olá{perfil?.nome ? `, ${perfil.nome}` : ''}. Sua conta ({perfil?.email}) está como{' '}
          <b>{perfil ? (perfil.ativo ? PAPEL_CURTO[perfil.papel] : 'Desativada') : 'sem perfil'}</b>.
          Peça à coordenação para liberar seu acesso e depois clique em “Verificar de novo”.
        </p>
      )}
      <div className="barra-acoes">
        <button className="btn primario" onClick={recarregarPerfil}>Verificar de novo</button>
        <button className="btn" onClick={sair}>Sair</button>
      </div>
    </Moldura>
  );
}
