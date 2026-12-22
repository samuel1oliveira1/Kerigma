import { obterSupabase } from "./supabase";

/** Chama /api/assinatura com o token de quem está na conta. */
export async function chamarAssinatura<T = Record<string, unknown>>(metodo: "POST" | "PUT" | "DELETE", corpo?: object): Promise<T> {
  const sb = obterSupabase();
  const { data } = sb ? await sb.auth.getSession() : { data: { session: null } };
  if (!data.session) throw new Error("Entre na sua conta primeiro.");
  const r = await fetch("/api/assinatura", {
    method: metodo,
    headers: { Authorization: `Bearer ${data.session.access_token}`, "Content-Type": "application/json" },
    body: corpo ? JSON.stringify(corpo) : undefined,
  });
  const j = (await r.json().catch(() => ({}))) as T & { erro?: string };
  if (!r.ok) throw new Error(j.erro ?? "Não foi possível falar com o servidor.");
  return j;
}
