// Busca a página de uma lição em um site de estudo e devolve o texto para o app reconhecer.
// Só aceita os sites da lista: o servidor não serve de "ponte" para qualquer endereço.
import { decodificarPagina, htmlParaTexto } from "@/lib/html-texto";

export const dynamic = "force-dynamic";

const SITES_PERMITIDOS = ["estudantesdabiblia.com.br"];
const LIMITE_BYTES = 3_000_000;

function permitido(u: URL) {
  if (u.protocol !== "https:" && u.protocol !== "http:") return false;
  if (u.port && u.port !== "80" && u.port !== "443") return false;
  const host = u.hostname.toLowerCase();
  return SITES_PERMITIDOS.some((s) => host === s || host.endsWith(`.${s}`));
}

const erro = (mensagem: string, status: number) => Response.json({ erro: mensagem }, { status });

export async function GET(req: Request) {
  const bruto = new URL(req.url).searchParams.get("url") ?? "";
  let alvo: URL;
  try {
    alvo = new URL(bruto);
  } catch {
    return erro("Endereço inválido. Copie o link completo da lição (começando com https://).", 400);
  }
  if (!permitido(alvo)) return erro("Por enquanto o Kerigma busca lições só do site Estudantes da Bíblia.", 400);

  let resposta: Response;
  try {
    resposta = await fetch(alvo, {
      redirect: "manual",
      signal: AbortSignal.timeout(15000),
      headers: { "User-Agent": "Mozilla/5.0 (compatible; Kerigma)" },
    });
    // Segue até 3 redirecionamentos, desde que continuem no mesmo site.
    for (let i = 0; i < 3 && resposta.status >= 300 && resposta.status < 400; i++) {
      const proximo = new URL(resposta.headers.get("location") ?? "", alvo);
      if (!permitido(proximo)) return erro("O site redirecionou para outro endereço.", 502);
      alvo = proximo;
      resposta = await fetch(alvo, { redirect: "manual", signal: AbortSignal.timeout(15000) });
    }
  } catch {
    return erro("Não foi possível abrir o site agora. Tente de novo ou cole o texto da lição.", 502);
  }
  if (!resposta.ok) return erro(`O site respondeu com erro (${resposta.status}).`, 502);
  const tamanho = Number(resposta.headers.get("content-length") ?? 0);
  if (tamanho > LIMITE_BYTES) return erro("A página é grande demais.", 413);
  const bytes = await resposta.arrayBuffer();
  if (bytes.byteLength > LIMITE_BYTES) return erro("A página é grande demais.", 413);

  const { texto, titulo } = htmlParaTexto(decodificarPagina(bytes, resposta.headers.get("content-type")));
  return Response.json({ texto, titulo, url: alvo.toString() }, { headers: { "Cache-Control": "no-store" } });
}
