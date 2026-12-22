-- Agenda: convites para pregar, aulas da EBD, ministrações.
alter table public.compromissos
  add column if not exists tipo        text not null default 'pregacao'
                                        check (tipo in ('pregacao', 'aula', 'ministracao', 'outro')),
  add column if not exists contato     text not null default '',
  add column if not exists observacoes text not null default '',
  add column if not exists licao_id    uuid references public.licoes (id) on delete set null;
