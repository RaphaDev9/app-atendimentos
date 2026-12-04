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

Dados de saúde de crianças são **dados pessoais sensíveis** (LGPD, arts. 11 e 14). Este protótipo
**não deve** guardar dados reais, porque não tem login, não criptografa e fica só no navegador. Na versão
de produção, preveja:

- autenticação individual e controle de acesso por perfil;
- criptografia em trânsito (HTTPS) e em repouso; hospedagem com servidores adequados;
- **trilha de auditoria** (quem viu/alterou cada registro) e prontuário sem exclusão definitiva
  (as normas dos conselhos profissionais exigem guarda do prontuário por anos);
- termo de consentimento do responsável legal e política de privacidade;
- backups automáticos e um procedimento para pedidos de acesso/correção dos titulares.
