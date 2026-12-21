// Converte uma página HTML em texto simples, uma linha por bloco (para reconhecer a lição).

const ENTIDADES: Record<string, string> = {
  nbsp: " ", amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", ordm: "º", ordf: "ª", deg: "°",
  ldquo: "“", rdquo: "”", lsquo: "‘", rsquo: "’", ndash: "–", mdash: "—", hellip: "…", middot: "·",
  laquo: "«", raquo: "»", shy: "",
};

export function decodificarEntidades(t: string): string {
  return t.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (todo, e: string) => {
    if (e[0] === "#") {
      const n = e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(n) && n > 0 && n < 0x110000 ? String.fromCodePoint(n) : todo;
    }
    const nome = e.toLowerCase();
    if (nome in ENTIDADES) return ENTIDADES[nome];
    // Letras acentuadas: &aacute; &ccedil; &atilde; …
    const m = e.match(/^([a-zA-Z])(acute|grave|circ|tilde|uml|cedil)$/);
    if (m) {
      const marca = { acute: "\u0301", grave: "\u0300", circ: "\u0302", tilde: "\u0303", uml: "\u0308", cedil: "\u0327" }[m[2]]!;
      return (m[1] + marca).normalize("NFC");
    }
    return todo;
  });
}

export function htmlParaTexto(html: string): { texto: string; titulo: string } {
  const titulo = decodificarEntidades((html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? "").replace(/\s+/g, " ").trim());
  const corpo = html
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<(script|style|noscript|head|nav|iframe|svg)\b[\s\S]*?<\/\1>/gi, "")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/?(p|div|h[1-6]|li|ul|ol|tr|table|blockquote|section|article|center|dd|dt)\b[^>]*>/gi, "\n")
    .replace(/<\/t[dh]>/gi, " ")
    .replace(/<[^>]+>/g, "");
  const texto = decodificarEntidades(corpo)
    .split("\n")
    .map((l) => l.replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .join("\n");
  return { texto, titulo };
}

/** Descobre a codificação (muitos sites antigos usam windows-1252) e decodifica. */
export function decodificarPagina(bytes: ArrayBuffer, contentType: string | null): string {
  const doCabecalho = contentType?.match(/charset=([\w-]+)/i)?.[1];
  const inicio = new TextDecoder("latin1").decode(bytes.slice(0, 4096));
  const daMeta = inicio.match(/<meta[^>]+charset=["']?([\w-]+)/i)?.[1];
  const rotulo = (doCabecalho || daMeta || "utf-8").toLowerCase();
  try {
    return new TextDecoder(rotulo === "iso-8859-1" ? "windows-1252" : rotulo).decode(bytes);
  } catch {
    return new TextDecoder("utf-8").decode(bytes);
  }
}
