// Ligação púlpito ↔ telão.
//  • No mesmo aparelho: BroadcastChannel (sem internet).
//  • Em aparelhos diferentes (tablet no altar, computador no data show): canal em tempo real
//    do Supabase, identificado por um código curto que o telão mostra em QR Code.
import type { RealtimeChannel } from "@supabase/supabase-js";
import { CANAL_TELAO, type MensagemTelao } from "./pregacao";
import { obterSupabase, supabaseConfigurado } from "./supabase";

export const telaoRemotoDisponivel = supabaseConfigurado;

const LETRAS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export function gerarCodigoTelao(): string {
  const n = new Uint32Array(6);
  crypto.getRandomValues(n);
  return Array.from(n, (x) => LETRAS[x % LETRAS.length]).join("");
}
export const normalizarCodigo = (c: string) => c.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);

// Código do telão a que este aparelho (púlpito) está ligado. Vale por 12 horas.
const CHAVE_CODIGO = "kerigma:telao-codigo";
export function lerCodigoLigado(): string | null {
  try {
    const bruto = localStorage.getItem(CHAVE_CODIGO);
    if (!bruto) return null;
    const { codigo, em } = JSON.parse(bruto) as { codigo: string; em: number };
    return Date.now() - em < 12 * 3600 * 1000 ? codigo : null;
  } catch {
    return null;
  }
}
export function guardarCodigoLigado(codigo: string | null) {
  if (codigo) localStorage.setItem(CHAVE_CODIGO, JSON.stringify({ codigo, em: Date.now() }));
  else localStorage.removeItem(CHAVE_CODIGO);
}

export interface CanalTelao {
  enviar(m: MensagemTelao): void;
  fechar(): void;
}

/** Abre o canal local e, se houver código, também o canal pela internet. */
export function abrirCanalTelao(codigo: string | null, aoReceber: (m: MensagemTelao) => void): CanalTelao {
  const local = typeof BroadcastChannel !== "undefined" ? new BroadcastChannel(CANAL_TELAO) : null;
  if (local) local.onmessage = (ev: MessageEvent<MensagemTelao>) => ev.data && aoReceber(ev.data);

  let remoto: RealtimeChannel | null = null;
  let pronto = false;
  const fila: MensagemTelao[] = [];
  const sb = codigo ? obterSupabase() : null;
  if (sb && codigo) {
    remoto = sb.channel(`telao-${codigo}`, { config: { broadcast: { self: false } } });
    remoto.on("broadcast", { event: "telao" }, ({ payload }) => payload && aoReceber(payload as MensagemTelao));
    remoto.subscribe((estado) => {
      if (estado === "SUBSCRIBED") {
        pronto = true;
        for (const m of fila.splice(0)) remoto?.send({ type: "broadcast", event: "telao", payload: m });
      }
    });
  }
  return {
    enviar(m) {
      local?.postMessage(m);
      if (!remoto) return;
      if (pronto) remoto.send({ type: "broadcast", event: "telao", payload: m });
      else {
        // Antes de conectar, guarda só a última mensagem de cada tipo.
        const i = fila.findIndex((x) => x.tipo === m.tipo);
        if (i >= 0) fila.splice(i, 1);
        fila.push(m);
      }
    },
    fechar() {
      local?.close();
      if (remoto && sb) sb.removeChannel(remoto);
    },
  };
}
