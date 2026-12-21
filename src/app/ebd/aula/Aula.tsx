"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useExigirSessao } from "@/lib/sessao";
import {
  ROMANOS_LICAO,
  formatarDataLicao,
  juntarLista,
  novoTopicoLicao,
  type Dinamica,
  type Licao,
  type TopicoLicao,
} from "@/lib/licao";
import { apagarPdf } from "@/lib/arquivos";
import { novoId } from "@/lib/sermao";
import { TextoCrescente } from "@/components/TextoCrescente";
import { IconeLixeira, IconeMais, IconeVoltar } from "@/components/Icones";
import { VisorPdf } from "./VisorPdf";

type Aba = "licao" | "pdf" | "dinamica" | "levar";
const ABAS: { id: Aba; nome: string }[] = [
  { id: "licao", nome: "Lição" },
  { id: "pdf", nome: "PDF" },
  { id: "dinamica", nome: "Dinâmica" },
  { id: "levar", nome: "Levar" },
];

type Atualizar = (f: (l: Licao) => Licao) => void;

export function Aula() {
  const s = useExigirSessao();
  const router = useRouter();
  const params = useSearchParams();
  const id = params.get("id");
  const [l, setL] = useState<Licao | null>(null);
  const [erro, setErro] = useState("");
  const [aba, setAba] = useState<Aba>("licao");
  const [editar, setEditar] = useState(params.get("editar") === "1");
  const [status, setStatus] = useState<"salvo" | "pendente" | "erro">("salvo");

  useEffect(() => {
    if (!s.modo || !id) return;
    let vivo = true;
    s.repo
      .obterLicao(id)
      .then((r) => {
        if (!vivo) return;
        if (r) setL(r);
        else setErro("Lição não encontrada.");
      })
      .catch((e) => vivo && setErro(e instanceof Error ? e.message : "Erro ao abrir a lição."));
    return () => {
      vivo = false;
    };
  }, [s.modo, s.repo, id]);

  // ─── Salvamento automático (igual ao editor de mensagens) ───
  const pendente = useRef<Licao | null>(null);
  const relogio = useRef<ReturnType<typeof setTimeout> | null>(null);
  const repo = s.repo;
  const salvarAgora = useCallback(async () => {
    if (relogio.current) clearTimeout(relogio.current);
    relogio.current = null;
    const alvo = pendente.current;
    if (!alvo) return;
    pendente.current = null;
    try {
      await repo.salvarLicao(alvo);
      setStatus(pendente.current ? "pendente" : "salvo");
    } catch {
      pendente.current = pendente.current ?? alvo;
      setStatus("erro");
    }
  }, [repo]);

  const atualizar: Atualizar = useCallback(
    (f) =>
      setL((atual) => {
        if (!atual) return atual;
        const nova = f(atual);
        pendente.current = nova;
        setStatus("pendente");
        if (relogio.current) clearTimeout(relogio.current);
        relogio.current = setTimeout(salvarAgora, 800);
        return nova;
      }),
    [salvarAgora],
  );

  useEffect(() => {
    const guardar = () => {
      if (pendente.current) salvarAgora();
    };
    const visivel = () => document.visibilityState === "hidden" && guardar();
    window.addEventListener("pagehide", guardar);
    document.addEventListener("visibilitychange", visivel);
    return () => {
      guardar();
      window.removeEventListener("pagehide", guardar);
      document.removeEventListener("visibilitychange", visivel);
    };
  }, [salvarAgora]);

  if (erro)
    return (
      <main className="app">
        <p className="aviso erro">{erro}</p>
        <Link href="/ebd" className="botao-contorno">
          Voltar para EBD
        </Link>
      </main>
    );
  if (!l) return <div className="carregando">Abrindo a lição…</div>;

  const excluir = async () => {
    if (!confirm("Excluir esta lição e as suas anotações?")) return;
    pendente.current = null;
    await s.repo.excluirLicao(l.id);
    await apagarPdf(l.id).catch(() => {});
    router.replace("/ebd");
  };

  return (
    <>
      <div className="topo-aula">
        <div className="linha" style={{ gap: 6, maxWidth: 760, margin: "0 auto" }}>
          <Link href="/ebd" className="botao-icone" aria-label="Voltar para EBD">
            <IconeVoltar />
          </Link>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="secundario" style={{ fontSize: 12 }}>
              {[l.numero ? `Lição ${l.numero}` : "", formatarDataLicao(l.data)].filter(Boolean).join(" · ") || "EBD"}
              <span aria-live="polite" style={{ marginLeft: 8, color: status === "erro" ? "var(--perigo)" : "var(--placeholder)" }}>
                {status === "pendente" ? "· salvando…" : status === "erro" ? "· não salvou" : ""}
              </span>
            </div>
            <h1 className="titulo" style={{ fontSize: 18, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {l.titulo || "Lição sem título"}
            </h1>
          </div>
        </div>
        <div role="tablist" aria-label="Partes do preparo" className="abas" style={{ maxWidth: 760, margin: "6px auto 0" }}>
          {ABAS.map((a) => (
            <button key={a.id} role="tab" aria-selected={aba === a.id} onClick={() => setAba(a.id)}>
              {a.nome}
            </button>
          ))}
        </div>
      </div>

      <main className="app largo" style={{ paddingTop: 14, paddingBottom: 120, gap: 12 }}>
        {aba === "licao" && (
          <AbaLicao l={l} atualizar={atualizar} editar={editar} setEditar={setEditar} excluir={excluir} />
        )}
        {aba === "pdf" && <VisorPdf licao={l} atualizar={atualizar} />}
        {aba === "dinamica" && <AbaDinamica l={l} atualizar={atualizar} />}
        {aba === "levar" && <AbaLevar l={l} atualizar={atualizar} />}
      </main>

      <footer className="rodape-fixo">
        <div style={{ maxWidth: 760, margin: "0 auto" }}>
          <Link
            href={`/pregar?l=${l.id}`}
            className="botao-ouro"
            style={{ width: "100%", minHeight: 52 }}
            onClick={() => {
              if (pendente.current) salvarAgora();
            }}
          >
            Dar aula · {l.duracaoAula} min
          </Link>
        </div>
      </footer>
    </>
  );
}

// ─── Aba Lição ────────────────────────────────────────────────

function AbaLicao({
  l,
  atualizar,
  editar,
  setEditar,
  excluir,
}: {
  l: Licao;
  atualizar: Atualizar;
  editar: boolean;
  setEditar: (v: boolean) => void;
  excluir: () => void;
}) {
  const campo = <K extends keyof Licao>(k: K) => (v: Licao[K]) => atualizar((x) => ({ ...x, [k]: v }));
  const mudarTopico = (id: string, f: (t: TopicoLicao) => TopicoLicao) =>
    atualizar((x) => ({ ...x, topicos: x.topicos.map((t) => (t.id === id ? f(t) : t)) }));
  const voltaAula = encodeURIComponent(`/ebd/aula?id=${l.id}`);
  const linkBiblia = (ref: string) => `/biblia?ref=${encodeURIComponent(ref)}&volta=${voltaAula}`;

  return (
    <>
      <div className="linha entre">
        <span className="secundario" style={{ fontSize: 12 }}>
          {l.origem.tipo === "link" && l.origem.url ? (
            <a href={l.origem.url} target="_blank" rel="noopener noreferrer" style={{ textDecoration: "underline" }}>
              Lição no site ↗
            </a>
          ) : l.origem.arquivo ? (
            `PDF: ${l.origem.arquivo}`
          ) : (
            ""
          )}
        </span>
        <button className="pilula" aria-pressed={editar} onClick={() => setEditar(!editar)}>
          {editar ? "Pronto" : "Corrigir dados"}
        </button>
      </div>

      {editar ? (
        <section className="cartao" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <Rotulo texto="Título da lição">
            <TextoCrescente valor={l.titulo} aoMudar={campo("titulo")} aria-label="Título da lição" />
          </Rotulo>
          <div style={{ display: "grid", gridTemplateColumns: "90px 1fr", gap: 8 }}>
            <Rotulo texto="Nº">
              <input
                className="campo"
                inputMode="numeric"
                aria-label="Número da lição"
                value={l.numero ?? ""}
                onChange={(e) => campo("numero")(e.target.value.replace(/\D/g, "") ? Number(e.target.value.replace(/\D/g, "")) : null)}
              />
            </Rotulo>
            <Rotulo texto="Data da aula">
              <input className="campo" type="date" aria-label="Data da aula" value={l.data ?? ""} onChange={(e) => campo("data")(e.target.value || null)} />
            </Rotulo>
          </div>
          <Rotulo texto="Trimestre">
            <input className="campo" aria-label="Trimestre" placeholder="Ex.: 1º Trimestre de 2027" value={l.trimestre} onChange={(e) => campo("trimestre")(e.target.value)} />
          </Rotulo>
          <Rotulo texto="Texto Áureo">
            <TextoCrescente valor={l.textoAureo} aoMudar={campo("textoAureo")} aria-label="Texto Áureo" />
          </Rotulo>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
            <Rotulo texto="Referência do Texto Áureo">
              <input className="campo" aria-label="Referência do Texto Áureo" placeholder="Dt 6:5" value={l.textoAureoRef} onChange={(e) => campo("textoAureoRef")(e.target.value)} />
            </Rotulo>
            <Rotulo texto="Leitura em classe">
              <input className="campo" aria-label="Leitura em classe" placeholder="Dt 6:1-9" value={l.leituraRef} onChange={(e) => campo("leituraRef")(e.target.value)} />
            </Rotulo>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
            <Rotulo texto="Hinos da Harpa">
              <input
                className="campo"
                aria-label="Hinos da Harpa"
                placeholder="217, 385, 432"
                value={l.hinos.join(", ")}
                onChange={(e) => campo("hinos")(e.target.value.split(/[,;\s]+/).filter(Boolean))}
              />
            </Rotulo>
            <Rotulo texto="Palavra-chave">
              <input className="campo" aria-label="Palavra-chave" value={l.palavraChave} onChange={(e) => campo("palavraChave")(e.target.value)} />
            </Rotulo>
          </div>
        </section>
      ) : (
        <section className="cartao" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {l.textoAureo || l.textoAureoRef ? (
            <div>
              <div className="rotulo" style={{ fontSize: 11 }}>
                TEXTO ÁUREO
              </div>
              {l.textoAureo && <p className="versiculo" style={{ margin: "4px 0 2px" }}>“{l.textoAureo}”</p>}
              {l.textoAureoRef && (
                <Link href={linkBiblia(l.textoAureoRef)} className="botao-link" style={{ fontSize: 13 }}>
                  {l.textoAureoRef} · estudar no original
                </Link>
              )}
            </div>
          ) : null}
          {l.verdadePratica && (
            <div>
              <div className="rotulo" style={{ fontSize: 11 }}>
                VERDADE PRÁTICA
              </div>
              <p style={{ margin: "4px 0 0", fontSize: 14, lineHeight: 1.5 }}>{l.verdadePratica}</p>
            </div>
          )}
          <dl className="grade-dados">
            <Dado rotulo="Leitura em classe">
              {l.leituraRef ? <Link href={linkBiblia(l.leituraRef)}>{l.leituraRef}</Link> : "—"}
            </Dado>
            <Dado rotulo="Hinos (Harpa)">{l.hinos.length ? juntarLista(l.hinos) : "—"}</Dado>
            <Dado rotulo="Palavra-chave">{l.palavraChave || "—"}</Dado>
            <Dado rotulo="Perguntas">{l.perguntas.length ? `${l.perguntas.length} no fim` : "—"}</Dado>
          </dl>
          {l.palavraChaveDef && (
            <p className="secundario" style={{ margin: 0, fontSize: 13, lineHeight: 1.5 }}>
              <strong style={{ color: "var(--ouro-claro)" }}>{l.palavraChave}:</strong> {l.palavraChaveDef}
            </p>
          )}
          {l.leituraTexto && (
            <details className="sub-licao">
              <summary>Ler {l.leituraRef || "a leitura em classe"}</summary>
              <p style={{ fontFamily: "var(--fonte-leitura)" }}>{l.leituraTexto}</p>
            </details>
          )}
          {!!l.leituraDiaria.length && (
            <details className="sub-licao">
              <summary>Leitura diária</summary>
              <p>{l.leituraDiaria.join("\n")}</p>
            </details>
          )}
          {l.objetivoGeral && (
            <div className="objetivo">
              <b>Objetivo geral:</b> {l.objetivoGeral}
            </div>
          )}
          {l.introducao && (
            <details className="sub-licao">
              <summary>Introdução</summary>
              <p>{l.introducao}</p>
            </details>
          )}
        </section>
      )}

      {l.topicos.map((t, i) => (
        <section key={t.id} className="cartao" aria-label={`Tópico ${t.numero}`} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <div className="linha" style={{ gap: 10, alignItems: "flex-start" }}>
            <span className="numero-topico cheio">{t.numero}</span>
            {editar ? (
              <TextoCrescente
                valor={t.titulo}
                aoMudar={(v) => mudarTopico(t.id, (x) => ({ ...x, titulo: v }))}
                aria-label={`Título do tópico ${t.numero}`}
                placeholder="Título do tópico"
              />
            ) : (
              <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600, lineHeight: 1.35, paddingTop: 3, flex: 1 }}>{t.titulo || `Tópico ${t.numero}`}</h2>
            )}
            {editar && (
              <button
                className="botao-icone"
                aria-label={`Excluir tópico ${t.numero}`}
                onClick={() => confirm("Excluir este tópico?") && atualizar((x) => ({ ...x, topicos: x.topicos.filter((y) => y.id !== t.id) }))}
              >
                <IconeLixeira tamanho={18} />
              </button>
            )}
          </div>
          {editar ? (
            <Rotulo texto="Objetivo">
              <TextoCrescente valor={t.objetivo} aoMudar={(v) => mudarTopico(t.id, (x) => ({ ...x, objetivo: v }))} aria-label={`Objetivo do tópico ${t.numero}`} />
            </Rotulo>
          ) : (
            t.objetivo && (
              <div className="objetivo">
                <b>Objetivo:</b> {t.objetivo}
              </div>
            )
          )}

          {t.subtopicos.map((sub, j) =>
            editar ? (
              <div key={j} style={{ display: "flex", flexDirection: "column", gap: 6, paddingLeft: 8, borderLeft: "2px solid var(--borda-suave)" }}>
                <input
                  className="campo"
                  aria-label={`Subtópico ${j + 1} do tópico ${t.numero}`}
                  placeholder={`${j + 1}. Título do subtópico`}
                  value={sub.titulo}
                  onChange={(e) =>
                    mudarTopico(t.id, (x) => ({ ...x, subtopicos: x.subtopicos.map((y, k) => (k === j ? { ...y, titulo: e.target.value } : y)) }))
                  }
                />
                <TextoCrescente
                  valor={sub.texto}
                  aoMudar={(v) => mudarTopico(t.id, (x) => ({ ...x, subtopicos: x.subtopicos.map((y, k) => (k === j ? { ...y, texto: v } : y)) }))}
                  aria-label={`Texto do subtópico ${j + 1}`}
                  placeholder="Texto (opcional)"
                />
              </div>
            ) : (
              <details key={j} className="sub-licao">
                <summary>
                  {j + 1}. {sub.titulo || "Subtópico"}
                </summary>
                {sub.texto ? <p>{sub.texto}</p> : <p className="secundario">Sem texto.</p>}
              </details>
            ),
          )}
          {editar && (
            <button
              className="pilula"
              style={{ alignSelf: "flex-start" }}
              onClick={() => mudarTopico(t.id, (x) => ({ ...x, subtopicos: [...x.subtopicos, { titulo: "", texto: "" }] }))}
            >
              <IconeMais tamanho={14} /> Subtópico
            </button>
          )}
          {!editar && t.sinopse && (
            <details className="sub-licao">
              <summary>Sinopse do tópico</summary>
              <p>{t.sinopse}</p>
            </details>
          )}

          <label htmlFor={`nota-${t.id}`} className="rotulo" style={{ fontSize: 11, color: "var(--ouro-claro)" }}>
            MINHAS ANOTAÇÕES
          </label>
          <TextoCrescente
            id={`nota-${t.id}`}
            valor={t.nota}
            aoMudar={(v) => mudarTopico(t.id, (x) => ({ ...x, nota: v }))}
            placeholder={i === 0 ? "Ex.: começar lendo o texto em voz alta com a classe…" : "Escreva aqui…"}
            style={{ minHeight: 70 }}
          />
        </section>
      ))}

      {editar && (
        <button
          className="botao-contorno"
          onClick={() =>
            atualizar((x) => ({ ...x, topicos: [...x.topicos, novoTopicoLicao({ numero: ROMANOS_LICAO[x.topicos.length] ?? String(x.topicos.length + 1) })] }))
          }
        >
          <IconeMais tamanho={16} /> Adicionar tópico
        </button>
      )}

      {(l.conclusao || editar) && (
        <section className="cartao" style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <div className="rotulo" style={{ fontSize: 11 }}>
            CONCLUSÃO
          </div>
          {editar ? (
            <TextoCrescente valor={l.conclusao} aoMudar={campo("conclusao")} aria-label="Conclusão" />
          ) : (
            <p style={{ margin: 0, fontSize: 14, lineHeight: 1.6, color: "var(--texto-3)", whiteSpace: "pre-line" }}>{l.conclusao}</p>
          )}
        </section>
      )}

      {(l.perguntas.length > 0 || editar) && (
        <section className="cartao" style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <div className="rotulo" style={{ fontSize: 11 }}>
            REVISANDO O CONTEÚDO
          </div>
          {l.perguntas.map((p, k) =>
            editar ? (
              <div key={k} style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                <TextoCrescente
                  valor={p.pergunta}
                  aoMudar={(v) => campo("perguntas")(l.perguntas.map((q, z) => (z === k ? { ...q, pergunta: v } : q)))}
                  aria-label={`Pergunta ${k + 1}`}
                  placeholder={`${k + 1}. Pergunta`}
                />
                <TextoCrescente
                  valor={p.resposta}
                  aoMudar={(v) => campo("perguntas")(l.perguntas.map((q, z) => (z === k ? { ...q, resposta: v } : q)))}
                  aria-label={`Resposta ${k + 1}`}
                  placeholder="Resposta"
                />
              </div>
            ) : (
              <details key={k} className="sub-licao">
                <summary>
                  {k + 1}. {p.pergunta}
                </summary>
                <p>{p.resposta || "Sem resposta na lição."}</p>
              </details>
            ),
          )}
          {editar && (
            <button className="pilula" style={{ alignSelf: "flex-start" }} onClick={() => campo("perguntas")([...l.perguntas, { pergunta: "", resposta: "" }])}>
              <IconeMais tamanho={14} /> Pergunta
            </button>
          )}
        </section>
      )}

      {editar && (
        <button className="botao-fantasma" style={{ color: "var(--perigo)" }} onClick={excluir}>
          <IconeLixeira tamanho={16} /> Excluir esta lição
        </button>
      )}
    </>
  );
}

function Rotulo({ texto, children }: { texto: string; children: React.ReactNode }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
      <span style={{ fontSize: 11, fontWeight: 600, letterSpacing: 0.5, color: "var(--texto-2)" }}>{texto.toUpperCase()}</span>
      {children}
    </div>
  );
}

function Dado({ rotulo, children }: { rotulo: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="secundario" style={{ fontSize: 11 }}>
        {rotulo}
      </dt>
      <dd style={{ margin: 0, fontSize: 14, fontWeight: 600 }}>{children}</dd>
    </div>
  );
}

// ─── Aba Dinâmica ─────────────────────────────────────────────

interface Ideia extends Dinamica {
  id: string;
}

export function sugerirDinamicas(l: Licao): Ideia[] {
  const ideias: Ideia[] = [];
  if (l.textoAureo || l.textoAureoRef)
    ideias.push({
      id: "aureo",
      titulo: "Texto Áureo de memória",
      duracao: 5,
      momento: "abertura",
      descricao: `Escreva o Texto Áureo${l.textoAureoRef ? ` (${l.textoAureoRef})` : ""} no quadro deixando algumas palavras em branco. A classe completa de memória e depois lê junto, em voz alta.`,
    });
  if (l.palavraChave)
    ideias.push({
      id: "palavra",
      titulo: `Palavra-chave: “${l.palavraChave}”`,
      duracao: 5,
      momento: "abertura",
      descricao: `Escreva “${l.palavraChave}” no centro do quadro. Cada aluno diz, em uma frase, o que essa palavra significa na vida dele. No fim, leia a definição da lição e ligue com o tema.`,
    });
  if (l.leituraRef)
    ideias.push({
      id: "jogral",
      titulo: "Leitura em jogral",
      duracao: 5,
      momento: "abertura",
      descricao: `Leia ${l.leituraRef} em jogral: o professor lê os versículos ímpares e a classe responde com os pares. Peça que cada um sublinhe na Bíblia o versículo que mais falou ao coração.`,
    });
  const ultimo = l.topicos[l.topicos.length - 1];
  if (ultimo)
    ideias.push({
      id: "caso",
      titulo: "Caso para conversar",
      duracao: 10,
      momento: ultimo.numero,
      descricao: `Conte uma situação do dia a dia ligada ao tópico ${ultimo.numero}${ultimo.titulo ? ` (“${ultimo.titulo}”)` : ""} e pergunte à classe: o que a Bíblia nos orienta a fazer aqui? Deixe dois ou três alunos responderem com um versículo.`,
    });
  if (l.perguntas.length)
    ideias.push({
      id: "duplas",
      titulo: "Perguntas em duplas",
      duracao: 10,
      momento: "fim",
      descricao: `Divida a classe em duplas e entregue a cada dupla uma das ${l.perguntas.length} perguntas do “Revisando o conteúdo”. Elas respondem com a Bíblia aberta e compartilham com todos.`,
    });
  ideias.push({
    id: "compromisso",
    titulo: "Compromisso da semana",
    duracao: 5,
    momento: "fim",
    descricao: "Cada aluno escreve num papel um compromisso prático para a semana com base na lição. Ore pela classe e peça que guardem o papel dentro da Bíblia.",
  });
  return ideias;
}

function nomeMomento(m: string) {
  return m === "abertura" ? "Abertura" : m === "fim" ? "Encerramento" : `Tópico ${m}`;
}

function AbaDinamica({ l, atualizar }: { l: Licao; atualizar: Atualizar }) {
  const d = l.dinamica;
  const mudar = (p: Partial<Dinamica>) => atualizar((x) => ({ ...x, dinamica: { ...x.dinamica, ...p } }));
  const momentos = ["abertura", ...l.topicos.map((t) => t.numero), "fim"];
  return (
    <>
      <section className="cartao" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div className="rotulo" style={{ fontSize: 11 }}>
          MINHA DINÂMICA
        </div>
        <input className="campo" aria-label="Nome da dinâmica" placeholder="Nome da dinâmica" value={d.titulo} onChange={(e) => mudar({ titulo: e.target.value })} />
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
          <select className="campo" aria-label="Duração da dinâmica" value={d.duracao} onChange={(e) => mudar({ duracao: Number(e.target.value) })}>
            {[3, 5, 10, 15, 20].map((n) => (
              <option key={n} value={n}>
                {n} min
              </option>
            ))}
          </select>
          <select className="campo" aria-label="Momento da dinâmica" value={d.momento} onChange={(e) => mudar({ momento: e.target.value })}>
            {momentos.map((m) => (
              <option key={m} value={m}>
                {nomeMomento(m)}
              </option>
            ))}
          </select>
        </div>
        <TextoCrescente
          valor={d.descricao}
          aoMudar={(v) => mudar({ descricao: v })}
          aria-label="Como fazer a dinâmica"
          placeholder="Como fazer: o que preparar, o que dizer, o que a classe faz…"
          style={{ minHeight: 110 }}
        />
        <p className="secundario" style={{ margin: 0, fontSize: 12 }}>
          Na hora da aula, a dinâmica aparece no momento escolhido.
        </p>
      </section>

      <h2 style={{ margin: "6px 0 0", fontSize: 15, fontWeight: 600 }}>Sugestões para esta lição</h2>
      {sugerirDinamicas(l).map((i) => (
        <article key={i.id} className="cartao" style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <div className="linha entre" style={{ gap: 8 }}>
            <strong style={{ fontSize: 14 }}>{i.titulo}</strong>
            <span className="etiqueta">
              {i.duracao} min · {nomeMomento(i.momento)}
            </span>
          </div>
          <p className="secundario" style={{ margin: 0, fontSize: 13, lineHeight: 1.5 }}>
            {i.descricao}
          </p>
          <button
            className="pilula"
            style={{ alignSelf: "flex-start" }}
            onClick={() => {
              if (d.descricao.trim() && !confirm("Trocar a sua dinâmica por esta sugestão?")) return;
              mudar({ titulo: i.titulo, duracao: i.duracao, momento: i.momento, descricao: i.descricao });
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          >
            Usar esta
          </button>
        </article>
      ))}
    </>
  );
}

// ─── Aba Levar ────────────────────────────────────────────────

function AbaLevar({ l, atualizar }: { l: Licao; atualizar: Atualizar }) {
  const [novo, setNovo] = useState("");
  const feitos = l.levar.filter((i) => i.ok).length;
  const adicionar = () => {
    const nome = novo.trim();
    if (!nome) return;
    atualizar((x) => ({ ...x, levar: [...x.levar, { id: novoId(), nome, ok: false }] }));
    setNovo("");
  };
  return (
    <>
      <div className="linha entre">
        <h2 style={{ margin: 0, fontSize: 15, fontWeight: 600 }}>O que levar no domingo</h2>
        <span className="secundario" style={{ fontSize: 13 }}>
          {feitos} de {l.levar.length}
        </span>
      </div>
      <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: 8 }}>
        {l.levar.map((i) => (
          <li key={i.id} className={`item-levar${i.ok ? " feito" : ""}`}>
            <input
              type="checkbox"
              id={`levar-${i.id}`}
              checked={i.ok}
              onChange={() => atualizar((x) => ({ ...x, levar: x.levar.map((y) => (y.id === i.id ? { ...y, ok: !y.ok } : y)) }))}
            />
            <label htmlFor={`levar-${i.id}`} style={{ flex: 1, padding: "8px 0", cursor: "pointer" }}>
              <span>{i.nome}</span>
            </label>
            <button
              className="botao-icone"
              aria-label={`Tirar “${i.nome}” da lista`}
              onClick={() => atualizar((x) => ({ ...x, levar: x.levar.filter((y) => y.id !== i.id) }))}
            >
              <IconeLixeira tamanho={16} />
            </button>
          </li>
        ))}
      </ul>
      <form
        className="linha"
        style={{ gap: 8 }}
        onSubmit={(e) => {
          e.preventDefault();
          adicionar();
        }}
      >
        <input className="campo" aria-label="Novo item" placeholder="Adicionar item…" value={novo} onChange={(e) => setNovo(e.target.value)} style={{ flex: 1 }} />
        <button className="botao-ouro" aria-label="Adicionar item" style={{ width: 48, padding: 0 }}>
          <IconeMais tamanho={20} />
        </button>
      </form>
      {feitos > 0 && (
        <button
          className="botao-fantasma"
          style={{ fontSize: 13, alignSelf: "flex-start" }}
          onClick={() => atualizar((x) => ({ ...x, levar: x.levar.map((y) => ({ ...y, ok: false })) }))}
        >
          Desmarcar tudo
        </button>
      )}
    </>
  );
}
