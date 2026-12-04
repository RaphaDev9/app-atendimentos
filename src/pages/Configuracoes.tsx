import { useRef, useState } from 'react';
import { repo } from '../data';
import { useStore } from '../store';
import { Cabecalho, Card } from '../components/ui';
import type { Db } from '../types';
import { hoje } from '../utils';

export function Configuracoes() {
  const { db, recarregar } = useStore();
  const arquivo = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState('');

  async function exportar() {
    const dados = await repo.exportAll();
    const blob = new Blob([JSON.stringify(dados, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `trilha-backup-${hoje()}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    setMsg('Backup gerado.');
  }

  async function importar(f: File) {
    try {
      const dados = JSON.parse(await f.text()) as Db;
      if (!confirm('Substituir TODOS os dados atuais pelo conteúdo do backup?')) return;
      await repo.importAll(dados);
      await recarregar();
      setMsg('Backup restaurado.');
    } catch (e) {
      setMsg('Não foi possível ler o arquivo: ' + (e as Error).message);
    }
  }

  async function resetar(demo: boolean) {
    const texto = demo ? 'Apagar tudo e recarregar os dados de demonstração?' : 'Apagar TODOS os dados? Faça um backup antes.';
    if (!confirm(texto)) return;
    await repo.reset(demo);
    await recarregar();
    setMsg(demo ? 'Dados de demonstração carregados.' : 'Todos os dados foram apagados.');
  }

  return (
    <>
      <Cabecalho titulo="Dados e backup" subtitulo="Protótipo: as informações ficam salvas apenas neste navegador, neste computador." />
      {msg && <p className="alerta">{msg}</p>}
      <div className="grade-2">
        <Card titulo="Backup">
          <p>
            {db.pacientes.length} pacientes · {db.profissionais.length} profissionais · {db.metas.length} metas · {db.sessoes.length} sessões
          </p>
          <div className="barra-acoes">
            <button className="btn primario" onClick={exportar}>Baixar backup (.json)</button>
            <button className="btn" onClick={() => arquivo.current?.click()}>Restaurar backup…</button>
            <input ref={arquivo} type="file" accept="application/json" hidden onChange={(e) => e.target.files?.[0] && importar(e.target.files[0])} />
          </div>
          <p className="mudo pequeno">O mesmo arquivo de backup servirá para importar os dados no futuro servidor.</p>
        </Card>
        <Card titulo="Reiniciar">
          <div className="barra-acoes">
            <button className="btn" onClick={() => resetar(true)}>Recarregar demonstração</button>
            <button className="btn perigo" onClick={() => resetar(false)}>Começar do zero</button>
          </div>
          <p className="mudo pequeno">Os dados de demonstração são fictícios. Antes de usar com pacientes reais, veja as observações sobre LGPD no README.</p>
        </Card>
      </div>
    </>
  );
}
