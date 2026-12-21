-- ─────────────────────────────────────────────────────────────
-- Lições da EBD
-- dados (jsonb): a lição inteira como o app a usa (src/lib/licao.ts):
--   titulo, numero, data, trimestre, textoAureo, leituraRef, hinos, palavraChave,
--   topicos[{id,numero,titulo,objetivo,subtopicos[{titulo,texto}],sinopse,nota}],
--   perguntas[{pergunta,resposta}], dinamica, levar[{id,nome,ok}], marcas, notasPdf…
-- O PDF da revista fica guardado só no aparelho (IndexedDB), não aqui.
-- ─────────────────────────────────────────────────────────────
create table if not exists public.licoes (
  id             uuid primary key default gen_random_uuid(),
  usuario_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  titulo         text not null default '',
  data           date,
  dados          jsonb not null default '{}'::jsonb,
  criado_em      timestamptz not null default now(),
  atualizado_em  timestamptz not null default now()
);

create index if not exists licoes_usuario_data_idx on public.licoes (usuario_id, data desc);

drop trigger if exists licoes_atualizado_em on public.licoes;
create trigger licoes_atualizado_em
  before update on public.licoes
  for each row execute function public.tocar_atualizado_em();

alter table public.licoes enable row level security;

drop policy if exists "licoes: dono" on public.licoes;
create policy "licoes: dono" on public.licoes
  for all to authenticated
  using (usuario_id = (select auth.uid()))
  with check (usuario_id = (select auth.uid()));
