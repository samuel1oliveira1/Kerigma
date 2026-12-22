// Avisos (webhooks) do Mercado Pago sobre assinaturas.
// A situação é sempre relida na API do Mercado Pago; o conteúdo do aviso só diz qual assinatura mudou.
import { NextResponse } from "next/server";
import { avisoAutentico, preapprovalDoPagamento, processarPagamento, sincronizarAssinatura } from "@/lib/servidor/assinatura";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const url = new URL(req.url);
  const corpo = (await req.json().catch(() => ({}))) as { type?: string; topic?: string; data?: { id?: string | number } };
  const tipo = corpo.type ?? corpo.topic ?? url.searchParams.get("type") ?? url.searchParams.get("topic") ?? "";
  const id = String(corpo.data?.id ?? url.searchParams.get("data.id") ?? url.searchParams.get("id") ?? "");
  if (!id) return NextResponse.json({ ok: true });
  if (!avisoAutentico(req, url.searchParams.get("data.id") ?? id))
    return NextResponse.json({ erro: "assinatura inválida" }, { status: 401 });

  try {
    if (tipo.includes("authorized_payment")) {
      const pre = await preapprovalDoPagamento(id);
      if (pre) await sincronizarAssinatura(pre);
    } else if (tipo.includes("preapproval")) {
      await sincronizarAssinatura(id);
    } else if (tipo === "payment") {
      await processarPagamento(id);
    }
  } catch (e) {
    console.error("aviso do Mercado Pago", tipo, id, e);
    // 500 faz o Mercado Pago tentar de novo mais tarde.
    return NextResponse.json({ ok: false }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}

export async function GET() {
  return NextResponse.json({ ok: true });
}
