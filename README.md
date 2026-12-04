# Trilha – Evolução Terapêutica

Protótipo web para registrar e acompanhar a evolução de crianças e adolescentes atípicos
atendidos por equipes multidisciplinares (psicologia, fono, TO, fisio, psicopedagogia…).

## Como rodar

```powershell
npm install
npm run dev
```

Abra http://localhost:5173. O app já vem com **dados fictícios de demonstração**.
Em **Dados** você pode baixar/restaurar backup, recarregar a demonstração ou começar do zero.

## Links

| Ambiente | Endereço | Atualiza quando |
|---|---|---|
| **Produção** (oficial) | https://raphadev9.github.io/app-atendimentos/ | uma versão (Release) é **aprovada** |
| **Teste** (homologação) | https://raphadev9.github.io/app-atendimentos/teste/ | qualquer envio na branch `develop` |
| **Desenvolvimento** | http://localhost:5173 | na hora, enquanto `npm run dev` roda |

O ambiente de teste mostra uma faixa amarela e guarda seus dados separados da produção.

## Como trabalhar (fluxo de versões)

**Branches**
- `develop`: onde as mudanças são feitas. Tudo aqui vai para o link de **teste**.
- `main`: código pronto para virar versão. Recebe a `develop` quando o teste foi aprovado.
- `producao`: controlada pela automação; aponta para a última versão aprovada. **Não mexa nela à mão.**

**1. Desenvolver e testar**
```powershell
git switch develop
npm run dev
```
Faça as alterações, confira em http://localhost:5173 e envie:
```powershell
git add -A
git commit -m "Descreva a mudança"
git push
```
Em ~2 minutos o link de **teste** é atualizado. Acompanhe em *Actions* no GitHub.
Anote a mudança em `CHANGELOG.md`, na seção *Não lançado*.

**2. Lançar uma versão**
Quando o teste estiver aprovado:
```powershell
git switch main
git merge develop
npm version minor
git push --follow-tags
git switch develop
git merge main
git push
```
(`npm version patch` para correções, `minor` para novidades, `major` para mudanças grandes;
o comando ajusta o `package.json` e cria a tag, ex.: `v0.2.0`.)

Depois, crie a Release no GitHub com o texto do CHANGELOG:
*Releases → Draft a new release → escolha a tag → Publish release*
(ou peça ao Claude Code: “lança a versão”).

**3. Aprovar a publicação**
A Release dispara a automação, que **para e espera sua aprovação**: você recebe um aviso do
GitHub (e-mail/app). Abra *Actions → a execução → Review deployments → producao → Approve*.
Só então o link oficial muda.

**Voltar para uma versão anterior**
*Actions → Publicar (teste e produção) → Run workflow* e informe a versão (ex.: `v0.1.0`).
Também pede aprovação.

## Login e níveis de acesso

| | Administrador | Profissional | Responsável (usuário comum) |
|---|---|---|---|
| Pacientes | vê, cria, edita, exclui | vê todos, cria e edita | vê só os vinculados a ele |
| Sessões | registra e edita todas | registra em seu nome; edita só as próprias | vê atividades, orientações e nível nas metas (**sem** notas clínicas) |
| Metas, progressão, relatórios | tudo | tudo | só leitura |
| Equipe | gerencia | só vê | — |
| Usuários e backup | gerencia | — | — |

As regras valem **no servidor** (Row Level Security em [`supabase/schema.sql`](supabase/schema.sql)),
não só na tela: mesmo quem tentar acessar o banco diretamente só recebe o que o papel permite.

**Como as pessoas entram**
1. O **primeiro** usuário a criar conta vira **administrador** automaticamente.
2. O administrador vai em **Usuários → Convidar pessoa**, informa e-mail e nível de acesso
   (e o vínculo: qual profissional da equipe é, ou quais pacientes o responsável acompanha).
3. A pessoa abre o app → **Primeiro acesso: criar conta** com o mesmo e-mail → confirma pelo link do e-mail.
4. Quem criar conta **sem convite** entra como **usuário comum** (o nível mais baixo), sem paciente vinculado:
   não vê nenhum dado até o administrador vincular pacientes ou mudar o nível. Para bloquear
   uma conta, use o nível **Bloqueado** ou desmarque **Conta ativa**.

Sem Supabase configurado, o app roda em **modo demonstração**: sem login, dados no navegador
e um seletor **“Ver como”** no menu para experimentar cada nível de acesso.

## Configurar o servidor (Supabase)

Use **dois projetos**: um para teste e outro para produção (o plano gratuito permite 2).

1. Crie a conta em https://supabase.com e um projeto (ex.: `atendimentos-teste`, região *South America (São Paulo)*).
   Guarde a senha do banco num local seguro.
2. **SQL Editor → New query**: cole todo o conteúdo de `supabase/schema.sql` e clique em **Run**.
3. **Authentication → URL Configuration**:
   - *Site URL*: o link do ambiente (teste: `https://raphadev9.github.io/app-atendimentos/teste/`)
   - *Redirect URLs*: adicione o mesmo link e `http://localhost:5173/`
4. **Project Settings → API**: copie a *Project URL* e a chave *publishable* (ou *anon public*).
   Nunca use a chave *secret*/*service_role* no app.
5. No GitHub: **Settings → Secrets and variables → Actions → Variables**, crie
   `SUPABASE_URL_TESTE` e `SUPABASE_CHAVE_TESTE` (e depois `SUPABASE_URL_PRODUCAO` e `SUPABASE_CHAVE_PRODUCAO`).
6. Para o `npm run dev` usar o servidor de teste: copie `.env.example` para `.env.local` e preencha.
7. Abra o link e crie a primeira conta: ela será a de administrador.

> O envio de e-mails do plano gratuito é limitado (poucos por hora). Para uso real,
> configure um SMTP próprio em *Authentication → Emails → SMTP Settings*.

## O que já existe

| Tela | Conteúdo |
|---|---|
| Painel | Indicadores, últimos registros e pacientes sem atendimento há mais de 14 dias |
| Pacientes | Cadastro (diagnósticos, responsável, escola, observações) e busca |
| Ficha do paciente | Abas **Resumo**, **Sessões** (linha do tempo), **Metas** e **Progressão** (gráficos) |
| Nova sessão | Presença, atividades, comportamento, evolução, orientações, engajamento e nível em cada meta |
| Equipe | Profissionais por área, com registro e volume de atendimentos |
| Relatórios | Consolidado por período (frequência, gráfico, metas, orientações, assinaturas), imprimível em PDF |

**Como a progressão é medida:** cada meta recebe, a cada sessão, um nível de apoio de 0 a 4
(não realizou → ajuda física total → ajuda física parcial → dica verbal/gestual → independente).
Os gráficos e a coluna “variação” comparam a média das 3 primeiras com a das 3 últimas avaliações.

## Estrutura

```
src/
  types.ts              modelo de dados (Paciente, Profissional, Meta, Sessao)
  constants.ts          áreas, escala de níveis, rótulos
  data/repository.ts    CONTRATO de acesso a dados (interface)
  data/localRepository.ts  implementação atual: localStorage do navegador
  data/index.ts         ponto único onde se escolhe a implementação
  data/seed.ts          dados de demonstração
  store.tsx             estado global (React context) que usa o repositório
  analise.ts            cálculos de progresso e frequência
  pages/                telas
  components/           UI e gráfico SVG
```

## Migrando para uma estrutura robusta

As telas **nunca** acessam o armazenamento diretamente; elas usam `Repository`
(`src/data/repository.ts`), cujos métodos já são assíncronos. Para migrar:

1. **Backend + banco**: criar uma API (ex.: Node/NestJS, ou um BaaS como Supabase) com um banco
   relacional (PostgreSQL). As tabelas saem direto de `types.ts`: `pacientes`, `profissionais`,
   `metas`, `sessoes` e `avaliacoes_meta` (hoje embutida em `Sessao.avaliacoes`).
2. **Novo repositório**: escrever `ApiRepository implements Repository` chamando a API e trocar a
   linha em `src/data/index.ts`. Nenhuma tela precisa mudar.
3. **Importar dados**: o backup `.json` (tela Dados) tem exatamente o formato `Db` e pode ser
   importado no novo banco por um script.
4. **Login e permissões**: usuários vinculados a `Profissional`, com perfis (ex.: coordenação vê
   tudo; terapeuta vê os próprios pacientes; responsável só lê relatórios).
5. Opcional: transformar em **PWA** (instalável no celular/tablet, com uso offline).

## Antes de usar com pacientes reais (LGPD)

Dados de saúde de crianças são **dados pessoais sensíveis** (LGPD, arts. 11 e 14).
Já existem: login individual, controle de acesso por perfil validado no servidor e criptografia
em trânsito (HTTPS) e em repouso (Supabase). Antes de cadastrar pacientes reais, ainda faltam:

- revisar o contrato/termos do Supabase como operador de dados e a região do servidor;
- **trilha de auditoria** (quem viu/alterou cada registro) e prontuário sem exclusão definitiva
  (as normas dos conselhos profissionais exigem guarda do prontuário por anos);
- termo de consentimento do responsável legal e política de privacidade;
- backups automáticos e um procedimento para pedidos de acesso/correção dos titulares.
