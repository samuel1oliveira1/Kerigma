// POST: começa uma assinatura (devolve o link do Mercado Pago).
// PUT: confere a situação da assinatura (ao voltar do Mercado Pago).
// DELETE: cancela a assinatura.
import { NextResponse } from "next/server";
import {
  ErroServidor,
  cancelarAssinatura,
  criarAssinatura,
  processarPagamento,
  sincronizarAssinatura,
  supabaseAdmin,
  usuarioDaRequisicao,
} from "@/lib/servidor/assinatura";

export const dynamic = "force-dynamic";

function responderErro(e: unknown) {
  const status = e instanceof ErroServidor ? e.status : 500;
  const msg = e instanceof ErroServidor ? e.message : "Algo deu errado. Tente de novo.";
  if (!(e instanceof ErroServidor)) console.error(e);
  return NextResponse.json({ erro: msg }, { status });
}

async function assinaturaAtual(usuarioId: string) {
  const { data } = await supabaseAdmin().from("perfis").select("mp_assinatura_id").eq("id", usuarioId).maybeSingle();
  return (data?.mp_assinatura_id as string | null) ?? null;
}

export async function POST(req: Request) {
  try {
    const u = await usuarioDaRequisicao(req);
    const corpo = (await req.json().catch(() => ({}))) as { plano?: string; email?: string; forma?: string };
    if (corpo.plano !== "mensal" && corpo.plano !== "anual") throw new ErroServidor("Escolha um plano.", 400);
    const email = (corpo.email || u.email || "").trim();
    if (corpo.plano === "mensal" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new ErroServidor("Informe o e-mail da sua conta do Mercado Pago.", 400);
    const url = await criarAssinatura({
      usuarioId: u.id,
      emailPagador: email,
      plano: corpo.plano,
      forma: corpo.forma === "pix" ? "pix" : "cartao",
      origem: new URL(req.url).origin,
    });
    return NextResponse.json({ url });
  } catch (e) {
    return responderErro(e);
  }
}

export async function PUT(req: Request) {
  try {
    const u = await usuarioDaRequisicao(req);
    const corpo = (await req.json().catch(() => ({}))) as { pagamento?: string };
    if (corpo.pagamento && /^\d+$/.test(corpo.pagamento))
      return NextResponse.json({ status: await processarPagamento(corpo.pagamento, u.id) });
    const id = await assinaturaAtual(u.id);
    const status = id ? await sincronizarAssinatura(id) : null;
    return NextResponse.json({ status });
  } catch (e) {
    return responderErro(e);
  }
}

export async function DELETE(req: Request) {
  try {
    const u = await usuarioDaRequisicao(req);
    const id = await assinaturaAtual(u.id);
    if (!id) throw new ErroServidor("Nenhum apoio ativo encontrado.", 404);
    return NextResponse.json({ status: await cancelarAssinatura(id) });
  } catch (e) {
    return responderErro(e);
  }
}
