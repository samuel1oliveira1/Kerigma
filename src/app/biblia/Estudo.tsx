"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useExigirSessao } from "@/lib/sessao";
import {
  LIVROS,
  carregarCapitulo,
  carregarLexico,
  ehHebraico,
  formatarReferencia,
  lerReferencia,
  limparOriginal,
  linkBibleHubInterlinear,
  linkBibleHubLexico,
  linkHebraicoPro,
  livroPorId,
  type EntradaLexico,
  type Referencia,
  type Versiculo,
} from "@/lib/biblia";
import { descreverMorfologia } from "@/lib/morfologia";
import { ROMANOS, type Mensagem } from "@/lib/sermao";
import { IconeDescer, IconeSubir, IconeVoltar } from "@/components/Icones";

const CHAVE_ULTIMA = "kerigma:biblia-ultima";

/** "H7965G" → "H7965" (a letra final do STEPBible só separa sentidos). */
const strongCurto = (s: string) => s.replace(/^([GH])0*(\d+).*$/, "$1$2");

interface Selecao {
  v: number;
  /** Índices das palavras originais ligadas à palavra tocada. */
  idxs: number[];
  /** Palavra original em foco. */
  ativo: number;
  /** Palavra em português tocada (vazio se veio do original). */
  pt: string;
  /** Posição da palavra tocada no texto português. */
  k?: number;
}

/** Destinos para "Adicionar ao sermão". */
function destinosDa(m: Mensagem) {
  const lista: { chave: string; rotulo: string }[] = [{ chave: "introducao", rotulo: "Introdução" }];
  m.estrutura.divisoes.forEach((d, i) => {
    const rom = ROMANOS[i] ?? String(i + 1);
    lista.push({ chave: `div:${i}`, rotulo: `Divisão ${rom}${d.titulo ? ` · ${d.titulo}` : ""}` });
    d.subdivisoes.forEach((x, k) =>
      lista.push({ chave: `sub:${i}:${k}`, rotulo: `   ${rom}.${k + 1}${x.titulo ? ` · ${x.titulo}` : ""}` }),
    );
  });
  lista.push({ chave: "conclusao", rotulo: "Conclusão" });
  return lista;
}

function acrescentar(m: Mensagem, chave: string, nota: string): Mensagem {
  const mais = (t: string) => (t.trim() ? `${t.trimEnd()}\n${nota}` : nota);
  const e = m.estrutura;
  if (chave === "introducao") return { ...m, estrutura: { ...e, introducao: mais(e.introducao) } };
  if (chave === "conclusao") return { ...m, estrutura: { ...e, conclusao: mais(e.conclusao) } };
  const [tipo, a, b] = chave.split(":");
  const i = Number(a);
  const divisoes = e.divisoes.map((d, j) => {
    if (j !== i) return d;
    if (tipo === "div") return { ...d, explicacao: mais(d.explicacao) };
    const k = Number(b);
    return { ...d, subdivisoes: d.subdivisoes.map((x, y) => (y === k ? { ...x, texto: mais(x.texto) } : x)) };
  });
  return { ...m, estrutura: { ...e, divisoes } };
}

export function Estudo() {
  const s = useExigirSessao();
  const params = useSearchParams();
  const idMensagem = params.get("m");
  // Para onde o botão de voltar leva: o editor, o púlpito ou a aula da EBD (só endereços do próprio app).
  const voltaParam = params.get("volta");
  const voltaPara =
    voltaParam === "pregar" && idMensagem
      ? `/pregar?m=${idMensagem}`
      : voltaParam && voltaParam.startsWith("/") && !voltaParam.startsWith("//")
        ? voltaParam
        : idMensagem
          ? `/mensagem?id=${idMensagem}`
          : null;
  const rotuloVolta = voltaPara?.startsWith("/pregar")
    ? "Voltar para o púlpito"
    : voltaPara?.startsWith("/ebd")
      ? "Voltar para a aula"
      : "Voltar para a mensagem";
  const [ref, setRef] = useState<Referencia | null>(null);
  const [versos, setVersos] = useState<Versiculo[] | null>(null);
  const [erro, setErro] = useState("");
  const [sel, setSel] = useState<Selecao | null>(null);
  const [lex, setLex] = useState<EntradaLexico | null | "carregando">(null);
  const [busca, setBusca] = useState("");
  const [avisoBusca, setAvisoBusca] = useState("");
  const [mensagem, setMensagem] = useState<Mensagem | null>(null);
  const [destino, setDestino] = useState("");
  const [avisoNota, setAvisoNota] = useState("");
  const rolarPara = useRef<number | null>(null);

  // Referência inicial (só ao abrir): ?ref=…, senão a última lida, senão João 3:16.
  const refInicial = useRef(params.get("ref"));
  useEffect(() => {
    const daUrl = refInicial.current;
    const r =
      (daUrl && lerReferencia(daUrl)) ||
      lerReferencia(localStorage.getItem(CHAVE_ULTIMA) ?? "") ||
      lerReferencia("João 3:16");
    setRef(r);
    rolarPara.current = r?.vIni ?? null;
  }, []);

  // Mensagem de origem (para "Adicionar ao sermão")
  useEffect(() => {
    if (!s.modo || !idMensagem) return;
    s.repo
      .obterMensagem(idMensagem)
      .then((m) => {
        setMensagem(m);
        if (m) setDestino(m.estrutura.divisoes.length ? "div:0" : "introducao");
      })
      .catch(() => setMensagem(null));
  }, [s.modo, s.repo, idMensagem]);

  // Carrega o capítulo
  useEffect(() => {
    if (!ref) return;
    let vivo = true;
    setVersos(null);
    setErro("");
    setSel(null);
    carregarCapitulo(ref.livro.id, ref.cap)
      .then((v) => vivo && setVersos(v))
      .catch(() => vivo && setErro("Não foi possível abrir este capítulo. Verifique a conexão e tente de novo."));
    const texto = formatarReferencia(ref);
    localStorage.setItem(CHAVE_ULTIMA, texto);
    const url = new URL(window.location.href);
    url.searchParams.set("ref", texto);
    window.history.replaceState(null, "", url.toString());
    return () => {
      vivo = false;
    };
  }, [ref]);

  // Rola até o versículo pedido
  useEffect(() => {
    if (!versos || rolarPara.current == null) return;
    const alvo = document.getElementById(`v${rolarPara.current}`);
    rolarPara.current = null;
    if (alvo) alvo.scrollIntoView({ block: "center" });
  }, [versos]);

  const versoSel = useMemo(() => (sel && versos ? versos.find((v) => v.n === sel.v) ?? null : null), [sel, versos]);
  const palavraSel = versoSel && sel ? versoSel.o[sel.ativo] : null;

  // Léxico da palavra em foco
  useEffect(() => {
    if (!palavraSel) {
      setLex(null);
      return;
    }
    let vivo = true;
    setLex("carregando");
    carregarLexico(palavraSel[2])
      .then((e) => vivo && setLex(e))
      .catch(() => vivo && setLex(null));
    return () => {
      vivo = false;
    };
  }, [palavraSel]);

  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setSel(null);
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, []);

  const irPara = useCallback((r: Referencia) => {
    rolarPara.current = r.vIni ?? null;
    if (!r.vIni) window.scrollTo({ top: 0 });
    setRef(r);
  }, []);

  function buscar(e: React.FormEvent) {
    e.preventDefault();
    const r = lerReferencia(busca);
    if (!r) {
      setAvisoBusca("Não reconheci essa referência. Tente, por exemplo: Rm 12:1, João 3:16 ou Salmos 23.");
      return;
    }
    setAvisoBusca("");
    setBusca("");
    irPara(r);
  }

  async function adicionarAoSermao() {
    if (!mensagem || !palavraSel || !sel || !ref) return;
    const ent = lex && lex !== "carregando" ? lex : null;
    const strong = strongCurto(palavraSel[2]);
    const trad = ent?.pt.slice(0, 3).map((x) => x[0]).join(", ");
    const nota =
      `${ref.livro.nome} ${ref.cap}:${sel.v} · ` +
      (sel.pt ? `“${sel.pt}” = ` : "") +
      `${limparOriginal(palavraSel[0])} (${ent?.t || palavraSel[1]}, ${strong})` +
      (trad ? ` — traduzido como: ${trad}` : ent?.g ? ` — ${ent.g}` : "");
    try {
      const atual = (await s.repo.obterMensagem(mensagem.id)) ?? mensagem;
      const nova = acrescentar(atual, destino, nota);
      await s.repo.salvarMensagem(nova);
      setMensagem(nova);
      const rot = destinosDa(nova).find((d) => d.chave === destino)?.rotulo.trim() ?? "";
      setAvisoNota(`Adicionado em ${rot}.`);
      setTimeout(() => setAvisoNota(""), 3500);
    } catch (e) {
      setAvisoNota(e instanceof Error ? e.message : "Não foi possível adicionar.");
    }
  }

  if (s.carregando || !s.modo || !ref) return <div className="carregando">Carregando…</div>;

  const livro = ref.livro;
  const totalCaps = livro.caps.length;
  const idxLivro = LIVROS.findIndex((l) => l.id === livro.id);
  const capAnterior =
    ref.cap > 1
      ? { livro, cap: ref.cap - 1 }
      : idxLivro > 0
        ? { livro: LIVROS[idxLivro - 1], cap: LIVROS[idxLivro - 1].caps.length }
        : null;
  const capSeguinte =
    ref.cap < totalCaps
      ? { livro, cap: ref.cap + 1 }
      : idxLivro < LIVROS.length - 1
        ? { livro: LIVROS[idxLivro + 1], cap: 1 }
        : null;
  const hebraico = livro.at;
  const morf = palavraSel ? descreverMorfologia(palavraSel[3]) : null;
  const ent = lex && lex !== "carregando" ? lex : null;
  const destacado = (n: number) => ref.vIni != null && n >= ref.vIni && n <= (ref.vFim ?? ref.vIni);

  return (
    <>
      <main className="app" style={{ gap: 14, paddingBottom: sel ? "62vh" : undefined }}>
        <header className="linha" style={{ gap: 6 }}>
          {voltaPara && (
            <Link
              href={voltaPara}
              className="botao-icone"
              aria-label={rotuloVolta}
              style={{ marginLeft: -10 }}
            >
              <IconeVoltar />
            </Link>
          )}
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="rotulo" style={{ fontSize: 11 }}>
              Estudo do texto
            </div>
            <h1 className="titulo" style={{ fontSize: 22 }}>
              {livro.nome} {ref.cap}
            </h1>
          </div>
        </header>

        {mensagem && (
          <p className="secundario" style={{ margin: 0, fontSize: 13 }}>
            Estudando para: <strong style={{ color: "var(--texto)" }}>{mensagem.titulo || "mensagem sem título"}</strong>
          </p>
        )}

        <div className="cartao cartao-suave" style={{ display: "flex", flexDirection: "column", gap: 10, padding: 12 }}>
          <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) 124px", gap: 8 }}>
            <label>
              <span className="sr-only">Livro</span>
              <select
                className="campo"
                value={livro.id}
                onChange={(e) => irPara({ livro: livroPorId(e.target.value)!, cap: 1 })}
              >
                <optgroup label="Antigo Testamento">
                  {LIVROS.filter((l) => l.at).map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.nome}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Novo Testamento">
                  {LIVROS.filter((l) => !l.at).map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.nome}
                    </option>
                  ))}
                </optgroup>
              </select>
            </label>
            <label>
              <span className="sr-only">Capítulo</span>
              <select className="campo" value={ref.cap} onChange={(e) => irPara({ livro, cap: Number(e.target.value) })}>
                {livro.caps.map((_, i) => (
                  <option key={i} value={i + 1}>
                    Cap. {i + 1}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <form onSubmit={buscar} className="linha" style={{ gap: 8 }}>
            <label style={{ flex: 1 }}>
              <span className="sr-only">Ir para a referência</span>
              <input
                className="campo"
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                placeholder="Ir para… ex.: Rm 12:1"
                enterKeyHint="go"
              />
            </label>
            <button className="pilula" type="submit" style={{ minHeight: 46 }}>
              Ir
            </button>
          </form>
          {avisoBusca && (
            <p className="aviso erro" role="alert" style={{ margin: 0 }}>
              {avisoBusca}
            </p>
          )}
        </div>

        <p className="secundario" style={{ margin: 0, fontSize: 13 }}>
          <span className="etiqueta ouro" style={{ marginRight: 8 }}>
            Bíblia Livre
          </span>
          Toque numa palavra sublinhada para ver o {hebraico ? "hebraico" : "grego"}.
        </p>

        <article
          className="cartao cartao-suave"
          aria-label={`Texto de ${livro.nome} ${ref.cap}`}
          lang="pt-BR"
          style={{ padding: "16px 16px 18px", fontFamily: "var(--fonte-leitura)", fontSize: 18, lineHeight: 1.8 }}
        >
          {erro ? (
            <p className="aviso erro" role="alert" style={{ margin: 0, fontFamily: "var(--fonte-corpo)" }}>
              {erro}
            </p>
          ) : !versos ? (
            <p className="secundario" style={{ margin: 0, fontFamily: "var(--fonte-corpo)", fontSize: 14 }}>
              Abrindo {livro.nome} {ref.cap}…
            </p>
          ) : (
            versos.map((v) => (
              <p
                key={v.n}
                id={`v${v.n}`}
                style={{
                  margin: "0 0 6px",
                  padding: "2px 8px",
                  marginLeft: -8,
                  marginRight: -8,
                  borderRadius: 8,
                  background: destacado(v.n) ? "rgba(232,194,106,.08)" : undefined,
                  boxShadow: destacado(v.n) ? "inset 3px 0 0 var(--ouro)" : undefined,
                  scrollMarginTop: 80,
                }}
              >
                <sup
                  style={{
                    fontFamily: "var(--fonte-corpo)",
                    fontSize: 11,
                    fontWeight: 700,
                    color: "var(--ouro)",
                    marginRight: 4,
                  }}
                >
                  {v.n}
                </sup>
                {v.pt.map((t, k) => {
                  if (typeof t === "string") return <span key={k}>{t}</span>;
                  const idxs = Array.isArray(t[1]) ? t[1] : [t[1]];
                  const ativa = sel?.v === v.n && sel.k === k;
                  return (
                    <button
                      key={k}
                      className={`palavra${ativa ? " ativa" : ""}`}
                      aria-pressed={ativa}
                      onClick={() => setSel({ v: v.n, idxs, ativo: idxs[0], pt: t[0], k })}
                    >
                      {t[0]}
                    </button>
                  );
                })}
              </p>
            ))
          )}
        </article>

        <nav className="linha entre" aria-label="Capítulos">
          {capAnterior ? (
            <button className="pilula" onClick={() => irPara(capAnterior)}>
              <span style={{ display: "inline-flex", transform: "rotate(-90deg)" }}>
                <IconeSubir tamanho={14} />
              </span>
              {capAnterior.livro.id === livro.id ? `Capítulo ${capAnterior.cap}` : `${capAnterior.livro.nome} ${capAnterior.cap}`}
            </button>
          ) : (
            <span />
          )}
          {capSeguinte && (
            <button className="pilula" onClick={() => irPara(capSeguinte)}>
              {capSeguinte.livro.id === livro.id ? `Capítulo ${capSeguinte.cap}` : `${capSeguinte.livro.nome} ${capSeguinte.cap}`}
              <span style={{ display: "inline-flex", transform: "rotate(-90deg)" }}>
                <IconeDescer tamanho={14} />
              </span>
            </button>
          )}
        </nav>

        <p className="secundario" style={{ margin: 0, fontSize: 11, lineHeight: 1.5 }}>
          Texto: Bíblia Livre (CC BY 3.0). Original grego e hebraico, Strong e léxico: STEPBible.org, Tyndale House
          (CC BY 4.0). A ligação entre o português e o original é automática e pode errar em algumas palavras; confira
          sempre o versículo no original.
        </p>
      </main>

      {sel && versoSel && palavraSel && (
        <section className="folha" role="dialog" aria-label="Palavra no original">
          <div className="folha-conteudo">
            <div className="linha entre" style={{ alignItems: "flex-start" }}>
              <div style={{ minWidth: 0 }}>
                <div className="secundario" style={{ fontSize: 12 }}>
                  {livro.nome} {ref.cap}:{sel.v}
                  {sel.pt ? ` · “${sel.pt}”` : ""}
                </div>
                <div
                  lang={hebraico ? "he" : "grc"}
                  dir={hebraico ? "rtl" : "ltr"}
                  className={hebraico ? "texto-hebraico" : "texto-grego"}
                  style={{ fontSize: 30, lineHeight: 1.3, marginTop: 2, textAlign: "left" }}
                >
                  {limparOriginal(palavraSel[0])}
                </div>
              </div>
              <button className="botao-icone" aria-label="Fechar" onClick={() => setSel(null)} style={{ marginRight: -8 }}>
                <span aria-hidden="true" style={{ fontSize: 26, lineHeight: 1 }}>
                  ×
                </span>
              </button>
            </div>

            {sel.idxs.length > 1 && (
              <div className="linha" style={{ gap: 6, flexWrap: "wrap" }} role="group" aria-label="Palavras ligadas">
                {sel.idxs.map((i) => (
                  <button
                    key={i}
                    className="opcao"
                    aria-pressed={sel.ativo === i}
                    onClick={() => setSel({ ...sel, ativo: i })}
                    style={{ minHeight: 36, padding: "0 10px" }}
                  >
                    <span lang={hebraico ? "he" : "grc"} className={hebraico ? "texto-hebraico" : "texto-grego"}>
                      {limparOriginal(versoSel.o[i][0])}
                    </span>
                  </button>
                ))}
              </div>
            )}

            <div className="linha" style={{ gap: 8, flexWrap: "wrap" }}>
              <span className="selo-strong">{strongCurto(palavraSel[2])}</span>
              <span style={{ fontSize: 14, color: "var(--texto-3)" }}>
                {palavraSel[1]}
                {morf?.classe ? ` · ${morf.classe}` : ""}
              </span>
            </div>

            {ent && (
              <div style={{ fontSize: 14, lineHeight: 1.5 }}>
                <span className="secundario">Forma de dicionário: </span>
                <span lang={hebraico ? "he" : "grc"} className={hebraico ? "texto-hebraico" : "texto-grego"} style={{ fontSize: 18 }}>
                  {ent.l}
                </span>{" "}
                <span className="secundario">({ent.t})</span>
              </div>
            )}

            {morf && morf.detalhes.length > 0 && (
              <div style={{ fontSize: 13, lineHeight: 1.5, color: "var(--texto-3)" }}>
                <span className="secundario">Gramática: </span>
                {morf.detalhes.join(", ")}
              </div>
            )}

            {lex === "carregando" ? (
              <p className="secundario" style={{ margin: 0, fontSize: 13 }}>
                Buscando no léxico…
              </p>
            ) : ent && ent.pt.length > 0 ? (
              <div style={{ fontSize: 14, lineHeight: 1.5 }}>
                <div className="rotulo" style={{ fontSize: 11, marginBottom: 4 }}>
                  Na Bíblia Livre é traduzida como
                </div>
                <div className="linha" style={{ gap: 6, flexWrap: "wrap" }}>
                  {ent.pt.map(([w, n]) => (
                    <span key={w} className="etiqueta ouro" style={{ fontSize: 13 }}>
                      {w} <span style={{ opacity: 0.75 }}>· {n}×</span>
                    </span>
                  ))}
                </div>
              </div>
            ) : null}

            {(ent?.g || palavraSel[4]) && (
              <div style={{ fontSize: 13, lineHeight: 1.5, color: "var(--texto-3)" }}>
                <span className="secundario">Sentido (inglês): </span>
                {palavraSel[4] && <span>“{palavraSel[4]}”</span>}
                {ent?.g && ent.g !== palavraSel[4] ? `${palavraSel[4] ? " · " : ""}${ent.g}` : ""}
              </div>
            )}

            {ent?.d && (
              <details className="definicao">
                <summary>Definição completa do léxico (inglês)</summary>
                <div style={{ whiteSpace: "pre-line" }}>{ent.d}</div>
              </details>
            )}

            <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0,1fr))", gap: 8 }}>
              <a className="botao-link" href={linkBibleHubLexico(palavraSel[2])} target="_blank" rel="noopener noreferrer">
                Léxico · BibleHub
              </a>
              <a
                className="botao-link"
                href={linkBibleHubInterlinear(livro, ref.cap, sel.v)}
                target="_blank"
                rel="noopener noreferrer"
              >
                Interlinear · BibleHub
              </a>
              {ehHebraico(palavraSel[2]) && (
                <a
                  className="botao-link"
                  href={linkHebraicoPro(palavraSel[2])}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ gridColumn: "1 / -1" }}
                >
                  Dicionário em português · Hebraico Pró
                </a>
              )}
            </div>

            {mensagem && (
              <div className="cartao" style={{ display: "flex", flexDirection: "column", gap: 8, padding: 12 }}>
                <label style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  <span className="rotulo" style={{ fontSize: 11 }}>
                    Adicionar ao sermão em
                  </span>
                  <select className="campo" value={destino} onChange={(e) => setDestino(e.target.value)}>
                    {destinosDa(mensagem).map((d) => (
                      <option key={d.chave} value={d.chave}>
                        {d.rotulo}
                      </option>
                    ))}
                  </select>
                </label>
                <button className="botao-ouro" onClick={adicionarAoSermao}>
                  Adicionar esta palavra
                </button>
                {avisoNota && (
                  <p className="aviso" role="status" style={{ margin: 0 }}>
                    {avisoNota}
                  </p>
                )}
              </div>
            )}

            <div>
              <div className="rotulo" style={{ fontSize: 11, marginBottom: 6 }}>
                Versículo {sel.v} no original
              </div>
              <div
                className="interlinear"
                dir={hebraico ? "rtl" : "ltr"}
                lang={hebraico ? "he" : "grc"}
                role="group"
                aria-label={`${livro.nome} ${ref.cap}:${sel.v} no original`}
              >
                {versoSel.o.map((p, i) => (
                  <button
                    key={i}
                    className="interlinear-palavra"
                    aria-pressed={sel.ativo === i}
                    onClick={() => setSel({ v: sel.v, idxs: [i], ativo: i, pt: "" })}
                  >
                    <span className={hebraico ? "texto-hebraico" : "texto-grego"} style={{ fontSize: 19 }}>
                      {limparOriginal(p[0])}
                    </span>
                    <span dir="ltr" lang="und" style={{ fontSize: 11, color: "var(--texto-2)" }}>
                      {p[1]}
                    </span>
                    <span dir="ltr" lang="en" style={{ fontSize: 11, color: "var(--texto-3)" }}>
                      {p[4]}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}
    </>
  );
}
