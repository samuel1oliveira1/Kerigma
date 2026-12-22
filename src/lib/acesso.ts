// Situação do acesso pago de quem entrou com conta.
export type Plano = "mensal" | "anual";

export interface Perfil {
  nome: string;
  teste_ate: string | null;
  plano: Plano | null;
  assinatura: "nenhuma" | "pendente" | "ativa" | "pausada" | "cancelada";
  pago_ate: string | null;
  cortesia: boolean;
}

export type Situacao =
  | { tipo: "cortesia" }
  | { tipo: "assinante"; plano: Plano | null; ate: Date | null; cancelada: boolean }
  | { tipo: "teste"; ate: Date; dias: number }
  | { tipo: "vencido"; motivo: "teste" | "assinatura" };

export const PRECOS: Record<Plano, number> = {
  mensal: Number(process.env.NEXT_PUBLIC_PRECO_MENSAL ?? 19.9),
  anual: Number(process.env.NEXT_PUBLIC_PRECO_ANUAL ?? 174.9),
};

/** Apoio anual pago no Pix (à vista, com desconto). */
export const PRECO_ANUAL_PIX = Number(process.env.NEXT_PUBLIC_PRECO_ANUAL_PIX ?? 149.9);
export type FormaAnual = "pix" | "cartao";

export const formatarPreco = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

/** Dias de tolerância depois do vencimento (atraso na cobrança do cartão). */
const TOLERANCIA = 3 * 86400000;

export function situacaoDoPerfil(p: Perfil, agora = Date.now()): Situacao {
  if (p.cortesia) return { tipo: "cortesia" };
  const pagoAte = p.pago_ate ? new Date(p.pago_ate) : null;
  if (pagoAte && pagoAte.getTime() + TOLERANCIA > agora)
    return { tipo: "assinante", plano: p.plano, ate: pagoAte, cancelada: p.assinatura === "cancelada" };
  if (p.assinatura === "ativa" && !pagoAte) return { tipo: "assinante", plano: p.plano, ate: null, cancelada: false };
  const teste = p.teste_ate ? new Date(p.teste_ate) : null;
  if (teste && teste.getTime() > agora)
    return { tipo: "teste", ate: teste, dias: Math.max(1, Math.ceil((teste.getTime() - agora) / 86400000)) };
  return { tipo: "vencido", motivo: pagoAte ? "assinatura" : "teste" };
}

export const temAcesso = (s: Situacao | null) => !s || s.tipo !== "vencido";
