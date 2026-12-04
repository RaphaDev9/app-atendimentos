-- =====================================================================
-- Trilha – estrutura do banco e regras de acesso (Supabase / PostgreSQL)
--
-- Como usar: Supabase → SQL Editor → New query → cole este arquivo → Run.
-- Pode ser executado de novo sem perder dados (usa "if not exists"/"or replace").
--
-- Papéis:
--   admin         → tudo
--   profissional  → vê todos os pacientes; cria/edita pacientes e metas;
--                   registra sessões e edita só as próprias
--   responsavel   → (usuário comum, PADRÃO para contas sem convite) vê só os pacientes
--                   vinculados, sem notas clínicas. Sem vínculo, não vê nenhum paciente.
--   pendente      → bloqueado manualmente pelo admin: não vê nada
--
-- O PRIMEIRO usuário a se cadastrar vira administrador automaticamente.
-- Os demais entram como USUÁRIO COMUM, ou com o papel do CONVITE: o admin cadastra o e-mail e o papel na tela
-- "Usuários"; quando a pessoa cria a conta com esse e-mail, recebe o papel.
-- =====================================================================

-- ---------- Tabelas ----------------------------------------------------

create table if not exists public.profissionais (
  id        text primary key default gen_random_uuid()::text,
  nome      text not null,
  area      text not null default 'outra',
  registro  text not null default '',
  email     text not null default '',
  ativo     boolean not null default true
);

create table if not exists public.pacientes (
  id                    text primary key default gen_random_uuid()::text,
  nome                  text not null,
  data_nascimento       text not null default '',
  diagnosticos          text not null default '',
  responsavel           text not null default '',
  telefone_responsavel  text not null default '',
  escola                text not null default '',
  observacoes           text not null default '',
  ativo                 boolean not null default true,
  criado_em             text not null default now()::text
);

create table if not exists public.metas (
  id            text primary key default gen_random_uuid()::text,
  paciente_id   text not null references public.pacientes(id) on delete cascade,
  area          text not null default 'outra',
  titulo        text not null,
  descricao     text not null default '',
  criterio      text not null default '',
  status        text not null default 'ativa' check (status in ('ativa', 'alcancada', 'pausada')),
  criada_em     text not null default '',
  alcancada_em  text
);

create table if not exists public.sessoes (
  id               text primary key default gen_random_uuid()::text,
  paciente_id      text not null references public.pacientes(id) on delete cascade,
  profissional_id  text not null references public.profissionais(id),
  area             text not null default 'outra',
  data             text not null,
  duracao_min      integer not null default 45,
  presenca         text not null default 'presente' check (presenca in ('presente', 'falta', 'falta_justificada')),
  engajamento      integer not null default 0,
  atividades       text not null default '',
  comportamento    text not null default '',
  evolucao         text not null default '',
  orientacoes      text not null default '',
  avaliacoes       jsonb not null default '[]'::jsonb,
  criado_em        text not null default now()::text,
  criado_por       uuid default auth.uid()
);

create index if not exists metas_paciente_idx on public.metas (paciente_id);
create index if not exists sessoes_paciente_idx on public.sessoes (paciente_id, data);

-- Perfil de cada usuário do login (1:1 com auth.users)
create table if not exists public.perfis (
  id               uuid primary key references auth.users(id) on delete cascade,
  email            text not null,
  nome             text not null default '',
  papel            text not null default 'responsavel' check (papel in ('admin', 'profissional', 'responsavel', 'pendente')),
  profissional_id  text references public.profissionais(id) on delete set null,
  pacientes_ids    text[] not null default '{}',
  ativo            boolean not null default true,
  criado_em        timestamptz not null default now()
);

alter table public.perfis alter column papel set default 'responsavel';

-- Convites: o admin pré-cadastra e-mail + papel; o papel é aplicado quando a conta é criada
create table if not exists public.convites (
  email            text primary key,
  nome             text not null default '',
  papel            text not null check (papel in ('admin', 'profissional', 'responsavel')),
  profissional_id  text references public.profissionais(id) on delete set null,
  pacientes_ids    text[] not null default '{}',
  criado_em        timestamptz not null default now()
);

-- ---------- Funções auxiliares (usadas nas regras) ---------------------

create or replace function public.meu_papel() returns text
language sql stable security definer set search_path = public as $$
  select papel from perfis where id = auth.uid() and ativo
$$;

create or replace function public.meu_profissional_id() returns text
language sql stable security definer set search_path = public as $$
  select profissional_id from perfis where id = auth.uid() and ativo
$$;

create or replace function public.meus_pacientes() returns text[]
language sql stable security definer set search_path = public as $$
  select coalesce((select pacientes_ids from perfis where id = auth.uid() and ativo and papel = 'responsavel'), '{}')
$$;

create or replace function public.eh_equipe() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.meu_papel() in ('admin', 'profissional'), false)
$$;

-- ---------- Acesso pela API --------------------------------------------
-- Libera as tabelas para usuários logados (o QUE cada um vê é decidido pelas regras abaixo).
-- Explícito para funcionar mesmo se "Grant API access to new tables automatically" estiver desligado.
-- Visitantes sem login (anon) não recebem acesso a nada.
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on
  public.profissionais, public.pacientes, public.metas, public.sessoes, public.perfis, public.convites
  to authenticated;
revoke all on
  public.profissionais, public.pacientes, public.metas, public.sessoes, public.perfis, public.convites
  from anon;
grant execute on function public.meu_papel(), public.meu_profissional_id(), public.meus_pacientes(), public.eh_equipe()
  to authenticated;

-- ---------- Regras de acesso (Row Level Security) ----------------------

alter table public.profissionais enable row level security;
alter table public.pacientes     enable row level security;
alter table public.metas         enable row level security;
alter table public.sessoes       enable row level security;
alter table public.perfis        enable row level security;
alter table public.convites      enable row level security;

-- Recria as regras (para poder rodar o arquivo de novo)
do $$
declare r record;
begin
  for r in select policyname, tablename from pg_policies
           where schemaname = 'public' and tablename in ('profissionais','pacientes','metas','sessoes','perfis','convites')
  loop
    execute format('drop policy %I on public.%I', r.policyname, r.tablename);
  end loop;
end $$;

-- Profissionais: equipe e responsáveis com vínculo veem (nomes aparecem nos relatórios); só admin altera
-- (usuário comum só vê a equipe depois de ter algum paciente vinculado)
create policy prof_ver on public.profissionais for select
  using (public.eh_equipe() or cardinality(public.meus_pacientes()) > 0);
create policy prof_admin on public.profissionais for all
  using (public.meu_papel() = 'admin') with check (public.meu_papel() = 'admin');

-- Pacientes: equipe vê todos; responsável só os vinculados. Equipe cria/edita; só admin exclui
create policy pac_ver on public.pacientes for select
  using (public.eh_equipe() or id = any (public.meus_pacientes()));
create policy pac_criar on public.pacientes for insert with check (public.eh_equipe());
create policy pac_editar on public.pacientes for update using (public.eh_equipe()) with check (public.eh_equipe());
create policy pac_excluir on public.pacientes for delete using (public.meu_papel() = 'admin');

-- Metas: equipe gerencia; responsável vê as dos vinculados
create policy meta_ver on public.metas for select
  using (public.eh_equipe() or paciente_id = any (public.meus_pacientes()));
create policy meta_criar on public.metas for insert with check (public.eh_equipe());
create policy meta_editar on public.metas for update using (public.eh_equipe()) with check (public.eh_equipe());
create policy meta_excluir on public.metas for delete using (public.eh_equipe());

-- Sessões: só a equipe lê a tabela completa. Profissional só grava as próprias.
-- (Responsáveis leem pela visão "sessoes_familia", sem as notas clínicas.)
create policy ses_ver on public.sessoes for select using (public.eh_equipe());
create policy ses_criar on public.sessoes for insert with check (
  public.meu_papel() = 'admin'
  or (public.meu_papel() = 'profissional' and profissional_id = public.meu_profissional_id())
);
create policy ses_editar on public.sessoes for update
  using (public.meu_papel() = 'admin' or (public.meu_papel() = 'profissional' and profissional_id = public.meu_profissional_id()))
  with check (public.meu_papel() = 'admin' or (public.meu_papel() = 'profissional' and profissional_id = public.meu_profissional_id()));
create policy ses_excluir on public.sessoes for delete
  using (public.meu_papel() = 'admin' or (public.meu_papel() = 'profissional' and profissional_id = public.meu_profissional_id()));

-- Perfis: cada um vê o próprio; admin vê e altera todos (criação é feita pelo gatilho abaixo)
create policy perfil_ver on public.perfis for select using (id = auth.uid() or public.meu_papel() = 'admin');
create policy perfil_admin_editar on public.perfis for update
  using (public.meu_papel() = 'admin') with check (public.meu_papel() = 'admin');
create policy perfil_admin_excluir on public.perfis for delete using (public.meu_papel() = 'admin');

-- Convites: só admin
create policy convite_admin on public.convites for all
  using (public.meu_papel() = 'admin') with check (public.meu_papel() = 'admin');

-- ---------- Visão da família (sem notas clínicas) ----------------------
-- Retorna só o que o responsável pode ver: atividades, orientações e nível nas metas.
-- Comportamento, evolução, engajamento e observações por meta ficam de fora.
create or replace view public.sessoes_familia as
  select s.id, s.paciente_id, s.profissional_id, s.area, s.data, s.duracao_min, s.presenca,
         s.atividades, s.orientacoes,
         coalesce((select jsonb_agg(e - 'nota') from jsonb_array_elements(s.avaliacoes) e), '[]'::jsonb) as avaliacoes,
         s.criado_em
  from public.sessoes s
  where s.paciente_id = any (public.meus_pacientes());

revoke all on public.sessoes_familia from anon;
grant select on public.sessoes_familia to authenticated;

-- ---------- Gatilhos ----------------------------------------------------

-- Ao criar conta: 1º usuário = admin; com convite = papel do convite; sem convite = usuário comum (responsavel, sem pacientes)
create or replace function public.ao_criar_usuario() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  c public.convites%rowtype;
  total integer;
begin
  select count(*) into total from public.perfis;
  if total = 0 then
    insert into public.perfis (id, email, nome, papel)
    values (new.id, lower(new.email), coalesce(new.raw_user_meta_data ->> 'nome', ''), 'admin');
    return new;
  end if;

  select * into c from public.convites where email = lower(new.email);
  if found then
    insert into public.perfis (id, email, nome, papel, profissional_id, pacientes_ids)
    values (new.id, lower(new.email), coalesce(nullif(new.raw_user_meta_data ->> 'nome', ''), c.nome),
            c.papel, c.profissional_id, c.pacientes_ids);
    delete from public.convites where email = c.email;
  else
    insert into public.perfis (id, email, nome, papel)
    values (new.id, lower(new.email), coalesce(new.raw_user_meta_data ->> 'nome', ''), 'responsavel');
  end if;
  return new;
end $$;

drop trigger if exists ao_criar_usuario on auth.users;
create trigger ao_criar_usuario after insert on auth.users
  for each row execute function public.ao_criar_usuario();

-- Ao excluir uma meta: remove as avaliações dela nas sessões
create or replace function public.ao_excluir_meta() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update public.sessoes
     set avaliacoes = coalesce((select jsonb_agg(e) from jsonb_array_elements(avaliacoes) e
                                where e ->> 'metaId' <> old.id), '[]'::jsonb)
   where avaliacoes @> jsonb_build_array(jsonb_build_object('metaId', old.id));
  return old;
end $$;

drop trigger if exists ao_excluir_meta on public.metas;
create trigger ao_excluir_meta after delete on public.metas
  for each row execute function public.ao_excluir_meta();
