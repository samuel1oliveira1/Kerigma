"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { PDFDocumentProxy } from "pdfjs-dist";
import { CORES_MARCA, type CorMarca, type Licao, type NotaPdf, type Traco } from "@/lib/licao";
import { guardarPdf, lerPdf } from "@/lib/arquivos";
import { novoId } from "@/lib/sermao";

type Ferramenta = "mao" | CorMarca | "nota";

export function VisorPdf({ licao, atualizar }: { licao: Licao; atualizar: (f: (l: Licao) => Licao) => void }) {
  const [doc, setDoc] = useState<PDFDocumentProxy | null>(null);
  const [estado, setEstado] = useState<"carregando" | "sem-pdf" | "pronto" | "erro">("carregando");
  const [pagina, setPagina] = useState(1);
  const [ferramenta, setFerramenta] = useState<Ferramenta>("mao");
  const [proporcao, setProporcao] = useState(1.414);
  const [desenho, setDesenho] = useState<Traco | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const caixa = useRef<HTMLDivElement>(null);

  const abrir = useCallback(async (dados: ArrayBuffer) => {
    const { abrirPdf } = await import("@/lib/pdf");
    const d = await abrirPdf(dados);
    setDoc(d);
    setEstado("pronto");
  }, []);

  useEffect(() => {
    let vivo = true;
    lerPdf(licao.id)
      .then((dados) => {
        if (!vivo) return;
        if (dados) abrir(dados).catch(() => setEstado("erro"));
        else setEstado("sem-pdf");
      })
      .catch(() => vivo && setEstado("sem-pdf"));
    return () => {
      vivo = false;
    };
  }, [licao.id, abrir]);

  useEffect(() => () => void doc?.loadingTask.destroy(), [doc]);

  // Desenha a página na largura disponível
  useEffect(() => {
    if (!doc || !canvas.current || !caixa.current) return;
    let tarefa: { cancel(): void; promise: Promise<void> } | null = null;
    let vivo = true;
    (async () => {
      const p = await doc.getPage(pagina);
      if (!vivo || !canvas.current || !caixa.current) return;
      const base = p.getViewport({ scale: 1 });
      const largura = caixa.current.clientWidth;
      const escala = (largura / base.width) * Math.min(window.devicePixelRatio || 1, 2.5);
      const vp = p.getViewport({ scale: escala });
      const c = canvas.current;
      c.width = Math.floor(vp.width);
      c.height = Math.floor(vp.height);
      setProporcao(vp.height / vp.width);
      tarefa = p.render({ canvas: c, viewport: vp });
      await tarefa.promise.catch(() => {});
    })();
    return () => {
      vivo = false;
      tarefa?.cancel();
    };
  }, [doc, pagina]);

  const enviarPdf = async (f: File) => {
    setEstado("carregando");
    try {
      const dados = await f.arrayBuffer();
      await guardarPdf(licao.id, dados);
      atualizar((l) => ({ ...l, origem: { ...l.origem, temPdf: true, arquivo: f.name } }));
      await abrir(dados);
    } catch {
      setEstado("erro");
    }
  };

  // ─── Marca-texto ───
  const ponto = (e: React.PointerEvent) => {
    const r = (e.currentTarget as SVGElement).getBoundingClientRect();
    return [Math.round(((e.clientX - r.left) / r.width) * 1000) / 1000, Math.round(((e.clientY - r.top) / r.height) * 1000) / 1000];
  };
  const tracos = licao.marcas[String(pagina)] ?? [];
  const notas = licao.notasPdf.filter((n) => n.pagina === pagina);
  const H = 1000 * proporcao;

  const aoTocar = (e: React.PointerEvent<SVGSVGElement>) => {
    if (ferramenta === "mao") return;
    const [x, y] = ponto(e);
    if (ferramenta === "nota") {
      const texto = window.prompt("Anotação nesta parte da página:");
      if (texto?.trim()) {
        const nota: NotaPdf = { id: novoId(), pagina, x, y, texto: texto.trim() };
        atualizar((l) => ({ ...l, notasPdf: [...l.notasPdf, nota] }));
      }
      return;
    }
    e.currentTarget.setPointerCapture(e.pointerId);
    setDesenho({ cor: ferramenta, pontos: [x, y] });
  };
  const aoMover = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!desenho) return;
    const [x, y] = ponto(e);
    setDesenho((d) => (d ? { ...d, pontos: [...d.pontos, x, y] } : d));
  };
  const aoSoltar = () => {
    if (!desenho) return;
    const t = desenho.pontos.length === 2 ? { ...desenho, pontos: [...desenho.pontos, desenho.pontos[0] + 0.01, desenho.pontos[1]] } : desenho;
    atualizar((l) => ({ ...l, marcas: { ...l.marcas, [String(pagina)]: [...(l.marcas[String(pagina)] ?? []), t] } }));
    setDesenho(null);
  };
  const desfazer = () =>
    atualizar((l) => ({ ...l, marcas: { ...l.marcas, [String(pagina)]: (l.marcas[String(pagina)] ?? []).slice(0, -1) } }));
  const editarNota = (n: NotaPdf) => {
    const t = window.prompt("Editar anotação (deixe vazio para apagar):", n.texto);
    if (t === null) return;
    atualizar((l) => ({
      ...l,
      notasPdf: t.trim() ? l.notasPdf.map((x) => (x.id === n.id ? { ...x, texto: t.trim() } : x)) : l.notasPdf.filter((x) => x.id !== n.id),
    }));
  };

  if (estado === "carregando") return <div className="carregando">Abrindo o PDF…</div>;
  if (estado === "sem-pdf" || estado === "erro")
    return (
      <div className="cartao" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <strong>{estado === "erro" ? "Não consegui abrir o PDF" : "Esta lição ainda não tem PDF neste aparelho"}</strong>
        <span className="secundario" style={{ fontSize: 13, lineHeight: 1.5 }}>
          Envie o PDF da revista para ler aqui, marcar com o marca-texto e colar anotações. O PDF fica guardado só neste
          aparelho.
        </span>
        <label className="botao-contorno" style={{ cursor: "pointer" }}>
          <input
            type="file"
            accept="application/pdf,.pdf"
            className="sr-only"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) enviarPdf(f);
              e.target.value = "";
            }}
          />
          Escolher o PDF
        </label>
      </div>
    );

  const total = doc?.numPages ?? 1;
  const ferramentas: { id: Ferramenta; rotulo: string }[] = [
    { id: "mao", rotulo: "Rolar a página" },
    { id: "amarelo", rotulo: "Marca-texto amarelo" },
    { id: "verde", rotulo: "Marca-texto verde" },
    { id: "azul", rotulo: "Marca-texto azul" },
    { id: "nota", rotulo: "Adicionar nota" },
  ];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      <div className="ferramentas-pdf" role="toolbar" aria-label="Ferramentas do PDF">
        {ferramentas.map((f) => (
          <button
            key={f.id}
            type="button"
            aria-label={f.rotulo}
            title={f.rotulo}
            aria-pressed={ferramenta === f.id}
            className={`ferramenta${ferramenta === f.id ? " ativa" : ""}`}
            style={f.id in CORES_MARCA ? { background: CORES_MARCA[f.id as CorMarca] } : undefined}
            onClick={() => setFerramenta(f.id)}
          >
            {f.id === "mao" ? "✋" : f.id === "nota" ? "+" : ""}
          </button>
        ))}
        <button type="button" className="botao-fantasma" style={{ minHeight: 40, padding: "0 6px", fontSize: 13 }} onClick={desfazer} disabled={!tracos.length}>
          Desfazer
        </button>
      </div>

      <div className="linha entre">
        <button type="button" className="botao-icone" aria-label="Página anterior" disabled={pagina <= 1} onClick={() => setPagina((p) => p - 1)}>
          ‹
        </button>
        <span className="secundario" style={{ fontSize: 13 }}>
          Página {pagina} de {total}
        </span>
        <button type="button" className="botao-icone" aria-label="Próxima página" disabled={pagina >= total} onClick={() => setPagina((p) => p + 1)}>
          ›
        </button>
      </div>

      <div ref={caixa} className="pagina-pdf" style={{ aspectRatio: `1 / ${proporcao}` }}>
        <canvas ref={canvas} aria-label={`Página ${pagina} do PDF da lição`} />
        <svg
          viewBox={`0 0 1000 ${H}`}
          preserveAspectRatio="none"
          className={`camada-marcas${ferramenta === "mao" ? "" : " desenhando"}`}
          onPointerDown={aoTocar}
          onPointerMove={aoMover}
          onPointerUp={aoSoltar}
          onPointerCancel={aoSoltar}
        >
          {[...tracos, ...(desenho ? [desenho] : [])].map((t, i) => (
            <polyline
              key={i}
              points={pares(t.pontos, H)}
              fill="none"
              stroke={CORES_MARCA[t.cor]}
              strokeWidth={16}
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity={0.55}
            />
          ))}
        </svg>
        {notas.map((n) => (
          <button
            key={n.id}
            type="button"
            className="nota-pdf"
            style={{ left: `${Math.min(n.x, 0.6) * 100}%`, top: `${n.y * 100}%` }}
            onClick={() => editarNota(n)}
          >
            {n.texto}
          </button>
        ))}
      </div>
      <p className="secundario" style={{ margin: 0, fontSize: 12 }}>
        {ferramenta === "mao"
          ? "Escolha uma cor para marcar com o dedo, ou + para colar uma anotação."
          : ferramenta === "nota"
            ? "Toque no lugar da página onde quer a anotação."
            : "Passe o dedo sobre o texto para marcar. Para rolar a página, toque em ✋."}
      </p>
    </div>
  );
}

function pares(p: number[], H: number) {
  const s: string[] = [];
  for (let i = 0; i + 1 < p.length; i += 2) s.push(`${(p[i] * 1000).toFixed(1)},${(p[i + 1] * H).toFixed(1)}`);
  return s.join(" ");
}
