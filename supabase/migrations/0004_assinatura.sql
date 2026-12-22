-- Acesso pago: 7 dias grátis e assinatura mensal ou anual (Mercado Pago).
alter table public.perfis
  add column if not exists email            text,
  add column if not exists teste_ate        timestamptz not null default (now() + interval '7 days'),
  add column if not exists plano            text check (plano in ('mensal', 'anual')),
  add column if not exists assinatura       text not null default 'nenhuma'
                                             check (assinatura in ('nenhuma', 'pendente', 'ativa', 'pausada', 'cancelada')),
  add column if not exists pago_ate         timestamptz,
  add column if not exists mp_assinatura_id text,
  -- Acesso liberado sem pagar (o dono do app, convidados). Marque à mão no painel do Supabase.
  add column if not exists cortesia         boolean not null default false;

-- A pessoa só pode mudar o próprio nome. Os campos da assinatura são gravados pelo servidor
-- (aviso do Mercado Pago), com a chave secreta.
revoke update on public.perfis from authenticated, anon;
grant update (nome) on public.perfis to authenticated;

-- Novo usuário: guarda o nome (do cadastro ou do Google) e o e-mail.
create or replace function public.criar_perfil_novo_usuario()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  insert into public.perfis (id, nome, email)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'nome', new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', ''),
    new.email
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

update public.perfis p set email = u.email from auth.users u where u.id = p.id and p.email is null;
