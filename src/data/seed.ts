import type { AreaId } from '../constants';
import type { Db, Meta, Paciente, Profissional, Sessao } from '../types';
import { addDias, hoje } from '../utils';

/** Gerador pseudoaleatório determinístico (mesmos dados a cada reset). */
function rng(semente: number) {
  let s = semente;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

/** Dados fictícios para explorar o protótipo. Nenhum dado real. */
export function gerarDemonstracao(): Db {
  const rand = rng(42);
  const agora = new Date().toISOString();
  const inicio = addDias(hoje(), -120);

  const profissionais: Profissional[] = [
    { id: 'prof-1', nome: 'Ana Ribeiro', area: 'psicologia', registro: 'CRP 06/123456', email: 'ana@exemplo.com', ativo: true },
    { id: 'prof-2', nome: 'Bruno Carvalho', area: 'fonoaudiologia', registro: 'CRFa 2-12345', email: 'bruno@exemplo.com', ativo: true },
    { id: 'prof-3', nome: 'Carla Mendes', area: 'to', registro: 'CREFITO 3/12345-TO', email: 'carla@exemplo.com', ativo: true },
    { id: 'prof-4', nome: 'Diego Souza', area: 'fisioterapia', registro: 'CREFITO 3/54321-F', email: 'diego@exemplo.com', ativo: true },
    { id: 'prof-5', nome: 'Elisa Martins', area: 'psicopedagogia', registro: 'ABPp 1234', email: 'elisa@exemplo.com', ativo: true },
  ];

  const pacientes: Paciente[] = [
    {
      id: 'pac-1', nome: 'Lucas Andrade', dataNascimento: '2019-03-14',
      diagnosticos: 'TEA nível 2 de suporte (CID-11 6A02)', responsavel: 'Mariana Andrade (mãe)',
      telefoneResponsavel: '(11) 90000-0001', escola: 'EMEI Jardim das Flores',
      observacoes: 'Hipersensibilidade auditiva. Usa abafador em ambientes ruidosos.', ativo: true, criadoEm: agora,
    },
    {
      id: 'pac-2', nome: 'Sofia Lima', dataNascimento: '2016-08-02',
      diagnosticos: 'Síndrome de Down (CID-11 LD40.0)', responsavel: 'Paulo Lima (pai)',
      telefoneResponsavel: '(11) 90000-0002', escola: 'EE Prof. João Silva – 3º ano',
      observacoes: 'Boa interação social. Foco em linguagem expressiva e coordenação motora fina.', ativo: true, criadoEm: agora,
    },
    {
      id: 'pac-3', nome: 'Gabriel Rocha', dataNascimento: '2012-11-20',
      diagnosticos: 'TDAH combinado (CID-11 6A05.2); Dislexia (6A03.0)', responsavel: 'Renata Rocha (mãe)',
      telefoneResponsavel: '(11) 90000-0003', escola: 'Colégio Horizonte – 8º ano',
      observacoes: 'Usa metilfenidato prescrito pela neuropediatra.', ativo: true, criadoEm: agora,
    },
  ];

  const m = (id: string, pacienteId: string, area: AreaId, titulo: string, criterio: string): Meta => ({
    id, pacienteId, area, titulo, descricao: '', criterio, status: 'ativa', criadaEm: inicio,
  });
  const metas: Meta[] = [
    m('meta-1', 'pac-1', 'fonoaudiologia', 'Fazer pedidos usando 2 palavras', 'Independente em 3 sessões consecutivas'),
    m('meta-2', 'pac-1', 'psicologia', 'Esperar a vez em jogo de mesa', 'Aguardar 3 turnos sem desorganizar'),
    m('meta-3', 'pac-1', 'to', 'Tolerar texturas diferentes nas mãos', 'Manipular 3 texturas por 2 minutos'),
    m('meta-4', 'pac-2', 'fonoaudiologia', 'Narrar uma sequência de 3 cenas', 'Independente em 80% das tentativas'),
    m('meta-5', 'pac-2', 'to', 'Recortar sobre linha reta com tesoura', 'Sem desvio maior que 1 cm'),
    m('meta-6', 'pac-2', 'fisioterapia', 'Subir escada alternando os pés', 'Sem apoio no corrimão'),
    m('meta-7', 'pac-3', 'psicopedagogia', 'Ler texto curto com compreensão', 'Responder 4 de 5 perguntas'),
    m('meta-8', 'pac-3', 'psicologia', 'Usar agenda para organizar tarefas', 'Registrar tarefas 5 dias por semana'),
  ];

  const profPorArea = Object.fromEntries(profissionais.map((p) => [p.area, p.id]));
  const atividades: Record<string, string[]> = {
    fonoaudiologia: ['Jogo de nomeação com figuras', 'Leitura compartilhada de livro ilustrado', 'Atividade de sopro e praxias orais'],
    psicologia: ['Jogo de tabuleiro com regras simples', 'História social sobre esperar a vez', 'Treino de habilidades sociais com bonecos'],
    to: ['Caixa sensorial com grãos e massinha', 'Circuito de integração sensorial', 'Atividades de recorte e colagem'],
    fisioterapia: ['Circuito motor com obstáculos', 'Treino de escada com degraus baixos', 'Exercícios de equilíbrio em prancha'],
    psicopedagogia: ['Leitura de texto curto e perguntas', 'Jogo de consciência fonológica', 'Organização de rotina com agenda visual'],
  };

  const sessoes: Sessao[] = [];
  let n = 0;
  for (const meta of metas) {
    const totalSemanas = 17;
    const deslocamento = Math.floor(rand() * 4);
    for (let semana = 0; semana < totalSemanas; semana++) {
      const data = addDias(inicio, semana * 7 + deslocamento);
      if (data > hoje()) break;
      const r = rand();
      const presenca = r < 0.08 ? 'falta' : r < 0.13 ? 'falta_justificada' : 'presente';
      const progresso = semana / (totalSemanas - 1);
      const nivel = presenca === 'presente' ? Math.max(0, Math.min(4, Math.round(progresso * 3.4 + rand() * 1.4 - 0.4))) : 0;
      const lista = atividades[meta.area] ?? ['Atividade lúdica dirigida'];
      sessoes.push({
        id: `ses-${++n}`,
        pacienteId: meta.pacienteId,
        profissionalId: profPorArea[meta.area],
        area: meta.area,
        data,
        duracaoMin: 45,
        presenca,
        engajamento: presenca === 'presente' ? Math.max(1, Math.min(5, Math.round(2 + progresso * 2 + rand()))) : 0,
        atividades: presenca === 'presente' ? lista[Math.floor(rand() * lista.length)] : '',
        comportamento: presenca === 'presente' ? (nivel >= 3 ? 'Participativo, bem regulado durante a sessão.' : 'Necessitou de pausas para regulação.') : '',
        evolucao: presenca === 'presente' ? `Trabalhado: ${meta.titulo.toLowerCase()}.` : '',
        orientacoes: presenca === 'presente' && rand() < 0.4 ? 'Reforçar em casa a atividade da sessão, 10 minutos por dia.' : '',
        avaliacoes: presenca === 'presente' ? [{ metaId: meta.id, nivel, nota: '' }] : [],
        criadoEm: agora,
      });
    }
  }
  sessoes.sort((a, b) => a.data.localeCompare(b.data));

  return { pacientes, profissionais, metas, sessoes };
}
