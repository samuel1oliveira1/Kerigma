// Só no servidor (rotas /api). Usa chaves secretas guardadas nas variáveis da Vercel.
import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { PRECOS, type Plano } from "@/lib/acesso";

const MP = "https://api.mercadopago.com";

export class ErroServidor extends Error {
  constructor(
    message: string,
    public status = 500,
  ) {
    super(message);
  }
}

export function supabaseAdmin(): SupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const chave = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !chave) throw new ErroServidor("O apoio pelo app ainda não foi ativado.", 503);
  return createClient(url, chave, { auth: { persistSession: false, autoRefreshToken: false } });
}

/** Confere o token de quem chamou e devolve o usuário. */
export async function usuarioDaRequisicao(req: Request) {
  const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) throw new ErroServidor("Entre na sua conta.", 401);
  const { data, error } = await supabaseAdmin().auth.getUser(token);
  if (error || !data.user) throw new ErroServidor("Sessão expirada. Entre de novo.", 401);
  return data.user;
}

async function mp<T>(caminho: string, init: RequestInit = {}): Promise<T> {
  const token = process.env.MP_ACCESS_TOKEN;
  if (!token) throw new ErroServidor("O apoio pelo app ainda não foi ativado (Mercado Pago).", 503);
  const r = await fetch(`${MP}${caminho}`, {
    ...init,
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", ...init.headers },
    cache: "no-store",
  });
  const corpo = await r.json().catch(() => ({}));
  if (!r.ok) {
    console.error("Mercado Pago", r.status, caminho, corpo);
    throw new ErroServidor((corpo as { message?: string }).message ?? "O Mercado Pago recusou o pedido.", 502);
  }
  return corpo as T;
}

interface Preapproval {
  id: string;
  status: "pending" | "authorized" | "paused" | "cancelled";
  external_reference?: string;
  init_point?: string;
  next_payment_date?: string;
  auto_recurring?: { frequency: number; frequency_type: string };
}

/** Cria a assinatura no Mercado Pago e devolve o endereço de pagamento. */
export async function criarAssinatura(opc: {
  usuarioId: string;
  emailPagador: string;
  plano: Plano;
  origem: string;
}) {
  const anual = opc.plano === "anual";
  const p = await mp<Preapproval>("/preapproval", {
    method: "POST",
    body: JSON.stringify({
      reason: anual ? "Apoio anual ao projeto Kerigma" : "Apoio mensal ao projeto Kerigma",
      external_reference: opc.usuarioId,
      payer_email: opc.emailPagador,
      back_url: `${opc.origem}/conta?assinatura=retorno`,
      status: "pending",
      auto_recurring: {
        frequency: anual ? 12 : 1,
        frequency_type: "months",
        transaction_amount: PRECOS[opc.plano],
        currency_id: "BRL",
      },
    }),
  });
  await supabaseAdmin()
    .from("perfis")
    .update({ mp_assinatura_id: p.id, assinatura: "pendente", plano: opc.plano })
    .eq("id", opc.usuarioId)
    .in("assinatura", ["nenhuma", "pendente", "cancelada"]);
  if (!p.init_point) throw new ErroServidor("O Mercado Pago não devolveu o link de pagamento.", 502);
  return p.init_point;
}

export async function cancelarAssinatura(id: string) {
  await mp(`/preapproval/${id}`, { method: "PUT", body: JSON.stringify({ status: "cancelled" }) });
  return sincronizarAssinatura(id);
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Lê a assinatura no Mercado Pago (fonte da verdade) e atualiza o perfil. */
export async function sincronizarAssinatura(id: string) {
  const p = await mp<Preapproval>(`/preapproval/${encodeURIComponent(id)}`);
  const usuario = p.external_reference;
  if (!usuario || !UUID.test(usuario)) return null;
  const sb = supabaseAdmin();
  const { data: atual } = await sb.from("perfis").select("mp_assinatura_id,assinatura").eq("id", usuario).maybeSingle();
  if (!atual) return null;
  const outra = atual.mp_assinatura_id && atual.mp_assinatura_id !== p.id;
  const plano: Plano = (p.auto_recurring?.frequency ?? 1) >= 12 ? "anual" : "mensal";

  let mudanca: Record<string, unknown> | null = null;
  if (p.status === "authorized") {
    const ate = p.next_payment_date
      ? new Date(p.next_payment_date)
      : new Date(Date.now() + (plano === "anual" ? 366 : 31) * 86400000);
    mudanca = { assinatura: "ativa", plano, pago_ate: ate.toISOString(), mp_assinatura_id: p.id };
  } else if (!outra || atual.assinatura !== "ativa") {
    // Pausa/cancelamento só valem para a assinatura atual (não para uma tentativa antiga).
    const status = { pending: "pendente", paused: "pausada", cancelled: "cancelada" }[p.status];
    if (status) mudanca = { assinatura: status, mp_assinatura_id: p.id };
  }
  if (mudanca) await sb.from("perfis").update(mudanca).eq("id", usuario);
  return p.status;
}

export async function preapprovalDoPagamento(id: string) {
  const a = await mp<{ preapproval_id?: string }>(`/authorized_payments/${encodeURIComponent(id)}`);
  return a.preapproval_id ?? null;
}

/** Confere a assinatura digital do aviso do Mercado Pago (se a chave foi configurada). */
export function avisoAutentico(req: Request, dataId: string) {
  const segredo = process.env.MP_WEBHOOK_SECRET;
  if (!segredo) return true;
  const cab = req.headers.get("x-signature") ?? "";
  const partes = Object.fromEntries(cab.split(",").map((p) => p.trim().split("=", 2) as [string, string]));
  if (!partes.ts || !partes.v1) return false;
  const modelo = `id:${dataId.toLowerCase()};request-id:${req.headers.get("x-request-id") ?? ""};ts:${partes.ts};`;
  const esperado = createHmac("sha256", segredo).update(modelo).digest("hex");
  const a = Buffer.from(esperado);
  const b = Buffer.from(partes.v1);
  return a.length === b.length && timingSafeEqual(a, b);
}
