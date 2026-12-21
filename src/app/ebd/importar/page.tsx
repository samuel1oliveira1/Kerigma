"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useExigirSessao } from "@/lib/sessao";
import {
  TEXTO_EXEMPLO,
  formatarDataLicao,
  itensLevarPadrao,
  novaLicao,
  novoTopicoLicao,
  reconhecerLicao,
  type Licao,
  type OrigemLicao,
} from "@/lib/licao";
import { guardarPdf } from "@/lib/arquivos";
import { IconeVoltar } from "@/components/Icones";

type Origem = "pdf" | "texto" | "link";

const OPCOES: { id: Origem; sigla: string; nome: string; ajuda: string }[] = [
  { id: "pdf", sigla: "PDF", nome: "Enviar PDF", ajuda: "Envie o PDF da revista. O Kerigma separa os tópicos e você ainda pode marcar o próprio PDF." },
  { id: "texto", sigla: "Aa", nome: "Colar texto", ajuda: "Cole o texto da lição. O Kerigma reconhece Texto Áureo, leitura, hinos, objetivos, tópicos I, II, III e as perguntas." },
  { id: "link", sigla: "www", nome: "Abrir link", ajuda: "Cole o link da lição no site Estudantes da Bíblia. O Kerigma busca a página e organiza o conteúdo." },
];

export default function Importar() {
  const s = useExigirSessao();
  const router = useRouter();
  const [origem, setOrigem] = useState<Origem>("pdf");
  const [texto, setTexto] = useState("");
  const [link, setLink] = useState("");
  const [trabalhando, setTrabalhando] = useState("");
  const [erro, setErro] = useState("");
  const [resultado, setResultado] = useState<{ licao: Partial<Licao>; achados: number; tipo: OrigemLicao; url?: string; arquivo?: string } | null>(null);
  const pdf = useRef<ArrayBuffer | null>(null);
  const [salvando, setSalvando] = useState(false);

  const reconhecer = (t: string, tipo: OrigemLicao, extra: { url?: string; arquivo?: string } = {}) => {
    const r = reconhecerLicao(t);
    setResultado({ ...r, tipo, ...extra });
    if (r.achados < 3) setErro("Não reconheci bem esta lição. Você pode seguir assim e completar à mão, ou tentar outra forma.");
  };

  const lerArquivo = async (f: File) => {
    setErro("");
    setResultado(null);
    if (f.type !== "application/pdf" && !/\.pdf$/i.test(f.name)) {
      setErro("Escolha um arquivo PDF.");
      return;
    }
    setTrabalhando("Abrindo o PDF…");
    try {
      const dados = await f.arrayBuffer();
      const { abrirPdf, textoDoPdf } = await import("@/lib/pdf");
      const doc = await abrirPdf(dados);
      const t = await textoDoPdf(doc, (p, n) => setTrabalhando(`Lendo a página ${p} de ${n}…`));
      await doc.loadingTask.destroy();
      pdf.current = dados;
      if (t.replace(/\s/g, "").length < 50)
        setErro("Este PDF parece ser só imagem (escaneado), então não consigo ler o texto. Você ainda pode usá-lo para marcar na aba PDF.");
      reconhecer(t, "pdf", { arquivo: f.name });
    } catch {
      setErro("Não consegui abrir este PDF. Ele pode estar protegido ou danificado.");
    } finally {
      setTrabalhando("");
    }
  };

  const buscarLink = async () => {
    setErro("");
    setResultado(null);
    setTrabalhando("Buscando a lição no site…");
    try {
      const r = await fetch(`/api/licao?url=${encodeURIComponent(link.trim())}`);
      const j = (await r.json()) as { texto?: string; erro?: string; url?: string };
      if (!r.ok || !j.texto) throw new Error(j.erro || "Não foi possível buscar a lição.");
      reconhecer(j.texto, "link", { url: j.url });
    } catch (e) {
      setErro(
        e instanceof TypeError
          ? "Sem internet agora. Conecte-se ou cole o texto da lição."
          : e instanceof Error
            ? e.message
            : "Não foi possível buscar a lição.",
      );
    } finally {
      setTrabalhando("");
    }
  };

  const preparar = async (manual = false) => {
    setSalvando(true);
    setErro("");
    try {
      const p = manual ? {} : (resultado?.licao ?? {});
      const l = novaLicao({
        ...p,
        topicos: p.topicos?.length ? p.topicos : ["I", "II", "III"].map((numero) => novoTopicoLicao({ numero })),
        levar: itensLevarPadrao(p.hinos ?? []),
        origem: manual
          ? { tipo: "manual" }
          : { tipo: resultado!.tipo, url: resultado!.url, arquivo: resultado!.arquivo, temPdf: !!pdf.current && resultado!.tipo === "pdf" },
      });
      if (!manual && pdf.current && resultado?.tipo === "pdf") await guardarPdf(l.id, pdf.current);
      await s.repo.salvarLicao(l);
      router.push(`/ebd/aula?id=${l.id}${manual ? "&editar=1" : ""}`);
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível guardar a lição.");
      setSalvando(false);
    }
  };

  const l = resultado?.licao;
  const achados: [string, string][] = l
    ? [
        ["Texto Áureo", l.textoAureoRef || (l.textoAureo ? "encontrado" : "")],
        ["Leitura em classe", l.leituraRef || (l.leituraTexto ? "encontrada" : "")],
        ["Hinos (Harpa)", l.hinos?.join(" · ") ?? ""],
        ["Palavra-chave", l.palavraChave ?? ""],
        ["Objetivos", (() => {
          const n = l.topicos?.filter((t) => t.objetivo).length ?? 0;
          return n ? `${n} encontrado${n > 1 ? "s" : ""}` : "";
        })()],
        ["Revisando o conteúdo", l.perguntas?.length ? `${l.perguntas.length} pergunta${l.perguntas.length > 1 ? "s" : ""}` : ""],
      ]
    : [];

  return (
    <main className="app" style={{ gap: 14 }}>
      <header className="linha" style={{ gap: 6 }}>
        <Link href="/ebd" className="botao-icone" aria-label="Voltar para EBD" style={{ marginLeft: -10 }}>
          <IconeVoltar />
        </Link>
        <div>
          <div className="rotulo" style={{ fontSize: 11 }}>
            EBD · Nova lição
          </div>
          <h1 className="titulo" style={{ fontSize: 20 }}>
            Como você quer trazer a lição?
          </h1>
        </div>
      </header>

      <div role="radiogroup" aria-label="Origem da lição" style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0,1fr))", gap: 8 }}>
        {OPCOES.map((o) => (
          <button
            key={o.id}
            role="radio"
            aria-checked={origem === o.id}
            className={`opcao-grande${origem === o.id ? " ativa" : ""}`}
            onClick={() => {
              setOrigem(o.id);
              setErro("");
            }}
          >
            <span className="sigla">{o.sigla}</span>
            {o.nome}
          </button>
        ))}
      </div>
      <p className="secundario" style={{ margin: 0, fontSize: 13, lineHeight: 1.5 }}>
        {OPCOES.find((o) => o.id === origem)!.ajuda}
      </p>

      {origem === "pdf" && (
        <label className="botao-contorno" style={{ cursor: "pointer" }}>
          <input
            type="file"
            accept="application/pdf,.pdf"
            className="sr-only"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) lerArquivo(f);
              e.target.value = "";
            }}
          />
          Escolher o PDF da lição
        </label>
      )}

      {origem === "texto" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <textarea
            className="campo"
            aria-label="Texto da lição"
            rows={8}
            placeholder="Cole aqui o texto da lição (de Lição… até Revisando o conteúdo)"
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            style={{ minHeight: 180 }}
          />
          <div className="linha" style={{ gap: 8 }}>
            <button className="botao-contorno" style={{ flex: 1 }} disabled={!texto.trim()} onClick={() => { setErro(""); reconhecer(texto, "texto"); }}>
              Reconhecer a lição
            </button>
            <button className="botao-fantasma" onClick={() => setTexto(TEXTO_EXEMPLO)}>
              Ver exemplo
            </button>
          </div>
        </div>
      )}

      {origem === "link" && (
        <form
          className="linha"
          style={{ gap: 8 }}
          onSubmit={(e) => {
            e.preventDefault();
            if (link.trim()) buscarLink();
          }}
        >
          <input
            className="campo"
            type="url"
            inputMode="url"
            aria-label="Link da lição"
            placeholder="https://www.estudantesdabiblia.com.br/…"
            value={link}
            onChange={(e) => setLink(e.target.value)}
            style={{ flex: 1, minWidth: 0 }}
          />
          <button className="botao-contorno" disabled={!link.trim() || !!trabalhando}>
            Buscar
          </button>
        </form>
      )}
      {origem === "link" && (
        <a
          href="https://www.estudantesdabiblia.com.br/cpad_sumario_geral.htm"
          target="_blank"
          rel="noopener noreferrer"
          className="cartao-suave"
          style={{ fontSize: 13 }}
        >
          <strong>Lições online · Estudantes da Bíblia ↗</strong>
          <span className="secundario" style={{ display: "block" }}>
            Abra a lição no site, copie o endereço e cole acima.
          </span>
        </a>
      )}

      {trabalhando && (
        <div className="aviso" role="status">
          {trabalhando}
        </div>
      )}
      {erro && (
        <p className="aviso erro" role="alert" style={{ margin: 0 }}>
          {erro}
        </p>
      )}

      {l && (
        <section className="cartao" aria-label="Lição reconhecida" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <div className="linha" style={{ gap: 8 }}>
            <span className={`selo-ok${resultado!.achados >= 3 ? "" : " fraco"}`} aria-hidden="true">
              {resultado!.achados >= 3 ? "✓" : "!"}
            </span>
            <span style={{ fontSize: 13, fontWeight: 600, color: resultado!.achados >= 3 ? "#86efac" : "#fbbf24" }}>
              {resultado!.achados >= 3 ? "Lição reconhecida" : "Reconhecida em parte"}
            </span>
          </div>
          <div>
            {(l.trimestre || l.tema) && (
              <div className="secundario" style={{ fontSize: 12 }}>
                {[l.trimestre, l.tema].filter(Boolean).join(" · ")}
              </div>
            )}
            <div className="titulo" style={{ fontSize: 19, marginTop: 2 }}>
              {l.numero ? `Lição ${l.numero} · ` : ""}
              {l.titulo || "Sem título"}
            </div>
            {l.data && (
              <div className="secundario" style={{ fontSize: 12, marginTop: 2 }}>
                {formatarDataLicao(l.data)}
              </div>
            )}
          </div>
          <dl style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0,1fr))", gap: 8, margin: 0 }}>
            {achados.map(([r, v]) => (
              <div key={r} style={{ padding: "6px 2px" }}>
                <dt className="secundario" style={{ fontSize: 11 }}>
                  {r}
                </dt>
                <dd style={{ margin: 0, fontSize: 13, fontWeight: 600, color: v ? undefined : "var(--placeholder)" }}>{v || "não achei"}</dd>
              </div>
            ))}
          </dl>
          {!!l.topicos?.length && (
            <>
              <div className="rotulo" style={{ fontSize: 11 }}>
                OS {l.topicos.length} TÓPICOS
              </div>
              {l.topicos.map((t) => (
                <div key={t.id} className="linha" style={{ gap: 10, alignItems: "flex-start" }}>
                  <span className="numero-topico">{t.numero}</span>
                  <span style={{ fontSize: 14, lineHeight: 1.35, paddingTop: 3 }}>{t.titulo}</span>
                </div>
              ))}
            </>
          )}
        </section>
      )}

      {l && (
        <button className="botao-ouro" style={{ minHeight: 52 }} disabled={salvando} onClick={() => preparar()}>
          {salvando ? "Guardando…" : "Preparar a aula"}
        </button>
      )}
      <button className="botao-fantasma" style={{ fontSize: 13 }} disabled={salvando} onClick={() => preparar(true)}>
        Prefiro preencher à mão
      </button>
    </main>
  );
}
