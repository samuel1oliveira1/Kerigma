-- Pastas criadas pela própria pessoa (Depressão, Espírito Santo, Renovo…).
alter table public.mensagens drop constraint if exists mensagens_pasta_check;
alter table public.perfis add column if not exists pastas jsonb;
grant update (nome, pastas) on public.perfis to authenticated;
