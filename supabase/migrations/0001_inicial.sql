-- Kerigma · esquema inicial
-- Rode no Supabase: SQL Editor → cole este arquivo → Run.
-- (ou: supabase db push, se usar a CLI)

-- ─────────────────────────────────────────────────────────────
-- Perfis: um por usuário, criado automaticamente no cadastro
-- ─────────────────────────────────────────────────────────────
create table if not exists public.perfis (
  id          uuid primary key references auth.users (id) on delete cascade,
  nome        text not null default '',
  papel       text not null default 'usuario' check (papel in ('usuario', 'admin')),
  criado_em   timestamptz not null default now()
);

create or replace function public.criar_perfil_novo_usuario()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  insert into public.perfis (id, nome)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'nome', ''))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists ao_criar_usuario on auth.users;
create trigger ao_criar_usuario
  after insert on auth.users
  for each row execute function public.criar_perfil_novo_usuario();

-- Atualiza "atualizado_em" sozinho
create or replace function public.tocar_atualizado_em()
returns trigger
language plpgsql
as $$
begin
  new.atualizado_em = now();
  return new;
end;
$$;

-- ─────────────────────────────────────────────────────────────
-- Mensagens (sermões)
-- estrutura (jsonb): introducao, leitura (texto lido), proposicao,
--   interrogativa,
--   divisoes[{id,titulo,referencia,explicacao,ilustracao,aplicacao,transicao,
--             subdivisoes[{id,titulo,referencia,texto,aplicacao}]}],
--   conclusao (recapitulação), aplicacao, apelo
-- ─────────────────────────────────────────────────────────────
create table if not exists public.mensagens (
  id             uuid primary key default gen_random_uuid(),
  usuario_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  titulo         text not null default '',
  texto_base     text not null default '',
  pasta          text not null default 'cultos'
                   check (pasta in ('cultos', 'jovens', 'ebd', 'celulas')),
  tipo           text not null default 'textual'
                   check (tipo in ('tematico', 'textual', 'expositivo')),
  abordagem      text not null default 'dedutiva'
                   check (abordagem in ('dedutiva', 'indutiva', 'mista')),
  estrutura      jsonb not null default '{}'::jsonb,
  criado_em      timestamptz not null default now(),
  atualizado_em  timestamptz not null default now()
);

create index if not exists mensagens_usuario_atualizado_idx
  on public.mensagens (usuario_id, atualizado_em desc);

drop trigger if exists mensagens_atualizado_em on public.mensagens;
create trigger mensagens_atualizado_em
  before update on public.mensagens
  for each row execute function public.tocar_atualizado_em();

-- ─────────────────────────────────────────────────────────────
-- Compromissos (agenda) — usado no "Próximo compromisso" da tela inicial
-- ─────────────────────────────────────────────────────────────
create table if not exists public.compromissos (
  id           uuid primary key default gen_random_uuid(),
  usuario_id   uuid not null default auth.uid() references auth.users (id) on delete cascade,
  titulo       text not null,
  local        text not null default '',
  inicio       timestamptz not null,
  mensagem_id  uuid references public.mensagens (id) on delete set null,
  criado_em    timestamptz not null default now()
);

create index if not exists compromissos_usuario_inicio_idx
  on public.compromissos (usuario_id, inicio);

-- ─────────────────────────────────────────────────────────────
-- Segurança por linha: cada um só vê e altera o que é seu
-- ─────────────────────────────────────────────────────────────
alter table public.perfis       enable row level security;
alter table public.mensagens    enable row level security;
alter table public.compromissos enable row level security;

drop policy if exists "perfil: ler o próprio" on public.perfis;
create policy "perfil: ler o próprio" on public.perfis
  for select to authenticated using (id = (select auth.uid()));

drop policy if exists "perfil: alterar o próprio" on public.perfis;
create policy "perfil: alterar o próprio" on public.perfis
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()) and papel = (select p.papel from public.perfis p where p.id = (select auth.uid())));

drop policy if exists "mensagens: dono" on public.mensagens;
create policy "mensagens: dono" on public.mensagens
  for all to authenticated
  using (usuario_id = (select auth.uid()))
  with check (usuario_id = (select auth.uid()));

drop policy if exists "compromissos: dono" on public.compromissos;
create policy "compromissos: dono" on public.compromissos
  for all to authenticated
  using (usuario_id = (select auth.uid()))
  with check (usuario_id = (select auth.uid()));
