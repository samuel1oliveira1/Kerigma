-- Apoio anual por pagamento único (Pix ou cartão parcelado): guarda o último pagamento já contado,
-- para o mesmo aviso do Mercado Pago não somar o ano duas vezes.
alter table public.perfis add column if not exists mp_ultimo_pagamento text;
