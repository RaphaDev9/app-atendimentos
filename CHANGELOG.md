# Histórico de versões

Formato: [versionamento semântico](https://semver.org/lang/pt-BR/) (MAIOR.MENOR.CORREÇÃO).

## [Não lançado]
<!-- Anote aqui as mudanças que já estão na develop e ainda não viraram versão. -->

### Adicionado
- Login com e-mail e senha, primeiro acesso por convite e recuperação de senha.
- Níveis de acesso: Administrador, Profissional e Responsável (usuário comum), com regras aplicadas no servidor.
- Tela de Usuários: convidar pessoas, alterar nível de acesso, vincular profissional/pacientes e desativar contas.
- Banco de dados no servidor (Supabase): todos os aparelhos veem os mesmos dados.
- Modo demonstração com seletor “Ver como” para experimentar cada nível de acesso.

### Alterado
- Profissionais registram sessões sempre em seu próprio nome e só editam as próprias.
- Responsáveis veem atividades, orientações e evolução nas metas, sem as anotações clínicas.
- Contas criadas sem convite entram como usuário comum (nível mais baixo), sem paciente vinculado.
- Convites usam "Usuário comum" como nível padrão.
- Celular: barra com menu hambúrguer à esquerda (opções uma abaixo da outra), logo no centro e conta à direita.
- Cadastro e nova senha pedem a senha duas vezes, com aviso ao vivo se forem diferentes.
- Nova fonte Plus Jakarta Sans, embutida no app (sem depender de serviços externos).

## [v0.1.0] – 2026-12-04
Primeira versão do protótipo.

### Adicionado
- Painel com indicadores e alerta de pacientes sem atendimento há mais de 14 dias.
- Cadastro de pacientes e da equipe multidisciplinar.
- Registro de sessões: presença, atividades, comportamento, evolução, orientações, engajamento e nível de apoio por meta.
- Metas terapêuticas por área, com status (em andamento, alcançada, pausada).
- Gráficos de progressão por área e por meta.
- Relatório de evolução por período, imprimível em PDF.
- Backup e restauração dos dados (.json).
- Ambiente de teste separado (/teste/), com dados próprios.
