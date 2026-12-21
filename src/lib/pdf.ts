// Leitura de PDF no navegador (PDF.js). Carregado só quando o professor usa um PDF.
import type { PDFDocumentProxy } from "pdfjs-dist";

let modulo: Promise<typeof import("pdfjs-dist")> | null = null;

function pdfjs() {
  modulo ??= import("pdfjs-dist").then((m) => {
    // O worker é copiado para /public/pdfjs pelo script "pdfjs" (roda antes do dev e do build).
    m.GlobalWorkerOptions.workerSrc = "/pdfjs/pdf.worker.min.mjs";
    return m;
  });
  return modulo;
}

export async function abrirPdf(dados: ArrayBuffer): Promise<PDFDocumentProxy> {
  const m = await pdfjs();
  // O PDF.js toma posse do buffer; passa uma cópia para o original continuar utilizável.
  return m.getDocument({ data: new Uint8Array(dados.slice(0)) }).promise;
}

/** Extrai o texto de todas as páginas, uma linha por linha do PDF. */
export async function textoDoPdf(doc: PDFDocumentProxy, aoAvancar?: (pagina: number, total: number) => void): Promise<string> {
  const paginas: string[] = [];
  for (let p = 1; p <= doc.numPages; p++) {
    aoAvancar?.(p, doc.numPages);
    const pagina = await doc.getPage(p);
    const conteudo = await pagina.getTextContent();
    let linha = "";
    let ultimoY: number | null = null;
    const linhas: string[] = [];
    for (const item of conteudo.items) {
      if (!("str" in item)) continue;
      const y = item.transform[5];
      const altura = Math.abs(item.transform[3]) || 10;
      if (ultimoY !== null && Math.abs(y - ultimoY) > altura * 0.6 && linha.trim()) {
        linhas.push(linha);
        linha = "";
      }
      linha += item.str;
      ultimoY = y;
      if (item.hasEOL) {
        linhas.push(linha);
        linha = "";
        ultimoY = null;
      }
    }
    if (linha.trim()) linhas.push(linha);
    paginas.push(linhas.join("\n"));
    pagina.cleanup();
  }
  return paginas.join("\n");
}
