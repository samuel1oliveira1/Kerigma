"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useExigirSessao } from "@/lib/sessao";
import { usePastas } from "@/lib/pastas";
import { NovaPasta } from "@/components/Pastas";
import {
  ABORDAGENS,
  nomePasta,
  novaPasta,
  ROMANOS,
  TIPOS,
  novaDivisao,
  novaSubdivisao,
  ordemDasPartes,
  type Bloco,
  type Divisao,
  type Subdivisao,
  type Estrutura,
  type Mensagem,
} from "@/lib/sermao";
import { formatarReferencia, lerReferencia, textoDosVersiculos } from "@/lib/biblia";
import { IconeDescer, IconeLixeira, IconeMais, IconeSubir, IconeVoltar } from "@/components/Icones";

type Status = "salvo" | "pendente" | "salvando" | "erro";

// ─── Campo de texto que cresce com o conteúdo ────────────────
function Texto({
  valor,
  aoMudar,
  className = "campo",
  style,
  ...resto
}: {
  valor: string;
  aoMudar: (v: string) => void;
} & Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, "value" | "onChange">) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight + 2}px`;
  }, [valor]);
  return (
    <textarea
      ref={ref}
      rows={1}
      className={className}
      style={style}
      value={valor}
      onChange={(e) => aoMudar(e.target.value)}
      {...resto}
    />
  );
}

// ─── Rótulo pequeno de um campo dentro de uma parte ──────────
function Campo({
  rotulo,
  aplicacao,
  children,
}: {
  rotulo: string;
  aplicacao?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
      <span
        style={{
          fontSize: 11,
          fontWeight: 600,
          letterSpacing: 0.5,
          color: aplicacao ? "var(--ouro-claro)" : "var(--texto-2)",
        }}
      >
        {rotulo}
        {aplicacao && <span style={{ fontWeight: 500, color: "var(--texto-2)" }}> · opcional</span>}
      </span>
      {children}
    </div>
  );
}

const estiloAplicacao: React.CSSProperties = {
  fontSize: 14,
  borderColor: "rgba(232,194,106,.4)",
  background: "rgba(232,194,106,.06)",
};

// ─── Cartão de uma parte do sermão ───────────────────────────
function Parte({
  numero,
  rotulo,
  dica,
  destaque,
  acoes,
  children,
}: {
  numero: number;
  rotulo: string;
  dica: string;
  destaque?: boolean;
  acoes?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section
      className="cartao cartao-suave"
      aria-label={rotulo}
      style={{
        display: "flex",
        gap: 12,
        padding: "12px 14px",
        borderColor: destaque ? "var(--ouro)" : undefined,
        boxShadow: destaque ? "0 0 18px rgba(232,194,106,.18)" : undefined,
      }}
    >
      <span
        aria-hidden="true"
        style={{
          width: 28,
          height: 28,
          flex: "none",
          borderRadius: 14,
          background: destaque ? "var(--ouro)" : "var(--ouro-veu)",
          color: destaque ? "var(--texto-no-ouro)" : "var(--ouro-claro)",
          fontSize: 12,
          fontWeight: 700,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          marginTop: 2,
        }}
      >
        {numero}
      </span>
      <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 8 }}>
        <div className="linha entre" style={{ minHeight: 28 }}>
          <span style={{ fontSize: 11, fontWeight: 600, color: "var(--texto-2)", letterSpacing: 0.5 }}>{rotulo}</span>
          {acoes}
        </div>
        {children}
        <span style={{ fontSize: 12, lineHeight: 1.4, color: "var(--texto-2)" }}>{dica}</span>
      </div>
    </section>
  );
}

export function Editor() {
  const s = useExigirSessao();
  const [pastas, salvarPastas] = usePastas(s.repo, !!s.modo);
  const [criandoPasta, setCriandoPasta] = useState(false);
  const router = useRouter();
  const id = useSearchParams().get("id");
  const [m, setM] = useState<Mensagem | null>(null);
  const [naoEncontrada, setNaoEncontrada] = useState(false);
  const [status, setStatus] = useState<Status>("salvo");
  const [erro, setErro] = useState("");

  // ─── Carregar ─────────────────────────────────────────────
  useEffect(() => {
    if (!s.modo || !id) return;
    let vivo = true;
    s.repo
      .obterMensagem(id)
      .then((r) => {
        if (!vivo) return;
        if (r) setM(r);
        else setNaoEncontrada(true);
      })
      .catch((e) => vivo && setErro(e instanceof Error ? e.message : "Erro ao abrir a mensagem."));
    return () => {
      vivo = false;
    };
  }, [s.modo, s.repo, id]);

  // ─── Salvamento automático ────────────────────────────────
  const pendente = useRef<Mensagem | null>(null);
  const temporizador = useRef<ReturnType<typeof setTimeout> | null>(null);
  const repo = s.repo;

  const salvarAgora = useCallback(async () => {
    if (temporizador.current) clearTimeout(temporizador.current);
    temporizador.current = null;
    const alvo = pendente.current;
    if (!alvo) return;
    pendente.current = null;
    setStatus("salvando");
    try {
      await repo.salvarMensagem(alvo);
      setStatus(pendente.current ? "pendente" : "salvo");
      setErro("");
    } catch (e) {
      pendente.current = pendente.current ?? alvo;
      setStatus("erro");
      setErro(e instanceof Error ? e.message : "Não foi possível salvar.");
    }
  }, [repo]);

  const agendar = useCallback(
    (nova: Mensagem) => {
      pendente.current = nova;
      setStatus("pendente");
      if (temporizador.current) clearTimeout(temporizador.current);
      temporizador.current = setTimeout(salvarAgora, 800);
    },
    [salvarAgora],
  );

  useEffect(() => {
    const aoSair = () => {
      if (pendente.current) salvarAgora();
    };
    const aoOcultar = () => document.visibilityState === "hidden" && aoSair();
    window.addEventListener("pagehide", aoSair);
    document.addEventListener("visibilitychange", aoOcultar);
    return () => {
      window.removeEventListener("pagehide", aoSair);
      document.removeEventListener("visibilitychange", aoOcultar);
      aoSair();
    };
  }, [salvarAgora]);

  const mudar = useCallback(
    (f: (atual: Mensagem) => Mensagem) => {
      setM((atual) => {
        if (!atual) return atual;
        const nova = f(atual);
        agendar(nova);
        return nova;
      });
    },
    [agendar],
  );

  const mudarEstrutura = (parcial: Partial<Estrutura>) =>
    mudar((a) => ({ ...a, estrutura: { ...a.estrutura, ...parcial } }));

  const mudarDivisao = (i: number, parcial: Partial<Divisao>) =>
    mudar((a) => ({
      ...a,
      estrutura: {
        ...a.estrutura,
        divisoes: a.estrutura.divisoes.map((d, j) => (j === i ? { ...d, ...parcial } : d)),
      },
    }));

  const moverDivisao = (i: number, passo: -1 | 1) =>
    mudar((a) => {
      const ds = [...a.estrutura.divisoes];
      const j = i + passo;
      if (j < 0 || j >= ds.length) return a;
      [ds[i], ds[j]] = [ds[j], ds[i]];
      return { ...a, estrutura: { ...a.estrutura, divisoes: ds } };
    });

  const removerDivisao = (i: number) => {
    if (!m) return;
    const d = m.estrutura.divisoes[i];
    const temConteudo =
      d.titulo || d.referencia || d.explicacao || d.ilustracao || d.aplicacao || d.transicao || d.subdivisoes.length;
    if (temConteudo && !window.confirm(`Excluir a divisão ${ROMANOS[i] ?? i + 1}${d.titulo ? ` “${d.titulo}”` : ""}?`))
      return;
    mudar((a) => ({
      ...a,
      estrutura: { ...a.estrutura, divisoes: a.estrutura.divisoes.filter((_, j) => j !== i) },
    }));
  };

  const mudarSub = (i: number, k: number, parcial: Partial<Subdivisao>) =>
    mudar((a) => ({
      ...a,
      estrutura: {
        ...a.estrutura,
        divisoes: a.estrutura.divisoes.map((d, j) =>
          j === i ? { ...d, subdivisoes: d.subdivisoes.map((x, y) => (y === k ? { ...x, ...parcial } : x)) } : d,
        ),
      },
    }));

  const adicionarSub = (i: number) =>
    mudar((a) => ({
      ...a,
      estrutura: {
        ...a.estrutura,
        divisoes: a.estrutura.divisoes.map((d, j) =>
          j === i ? { ...d, subdivisoes: [...d.subdivisoes, novaSubdivisao()] } : d,
        ),
      },
    }));

  const removerSub = (i: number, k: number) => {
    if (!m) return;
    const x = m.estrutura.divisoes[i].subdivisoes[k];
    if ((x.titulo || x.texto || x.aplicacao) && !window.confirm(`Excluir a subdivisão ${k + 1}${x.titulo ? ` “${x.titulo}”` : ""}?`))
      return;
    mudar((a) => ({
      ...a,
      estrutura: {
        ...a.estrutura,
        divisoes: a.estrutura.divisoes.map((d, j) =>
          j === i ? { ...d, subdivisoes: d.subdivisoes.filter((_, y) => y !== k) } : d,
        ),
      },
    }));
  };

  const adicionarDivisao = () =>
    mudar((a) => ({ ...a, estrutura: { ...a.estrutura, divisoes: [...a.estrutura.divisoes, novaDivisao()] } }));

  const [trazendo, setTrazendo] = useState(false);
  const refTexto = m?.textoBase ? lerReferencia(m.textoBase) : null;
  async function trazerLeitura() {
    if (!refTexto || !m) return;
    if (m.estrutura.leitura.trim() && !window.confirm("Substituir o texto da leitura pelo da Bíblia Livre?")) return;
    setTrazendo(true);
    try {
      const texto = await textoDosVersiculos(refTexto);
      mudarEstrutura({ leitura: texto });
    } catch {
      setErro("Não foi possível buscar o texto. Verifique a conexão.");
    } finally {
      setTrazendo(false);
    }
  }

  async function excluirMensagem() {
    if (!m || !window.confirm(`Excluir a mensagem “${m.titulo || "sem título"}”? Isso não pode ser desfeito.`)) return;
    pendente.current = null;
    if (temporizador.current) clearTimeout(temporizador.current);
    try {
      await s.repo.excluirMensagem(m.id);
      router.replace("/");
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível excluir.");
    }
  }

  // ─── Estados de carregamento ──────────────────────────────
  if (s.carregando || !s.modo) return <div className="carregando">Carregando…</div>;
  if (naoEncontrada || !id)
    return (
      <main className="app">
        <h1 className="titulo" style={{ fontSize: 22 }}>
          Mensagem não encontrada
        </h1>
        <p className="secundario">Ela pode ter sido excluída ou estar em outra conta.</p>
        <Link href="/" className="botao-contorno" style={{ alignSelf: "flex-start" }}>
          Voltar para o início
        </Link>
      </main>
    );
  if (!m) return <div className="carregando">{erro || "Abrindo mensagem…"}</div>;

  const e = m.estrutura;
  const tipo = TIPOS.find((t) => t.id === m.tipo)!;
  const abordagem = ABORDAGENS.find((a) => a.id === m.abordagem)!;
  const blocos = ordemDasPartes(m.abordagem, e.divisoes.length);
  const textoStatus = {
    salvo: "Salvo",
    pendente: "Editando…",
    salvando: "Salvando…",
    erro: "Erro ao salvar",
  }[status];

  let numero = 0;
  const renderizar = (b: Bloco) => {
    if (b.tipo !== "transicao") numero += 1;
    switch (b.tipo) {
      case "titulo":
        return (
          <Parte key="titulo" numero={numero} rotulo="TÍTULO" dica="Curto, fiel ao texto e fácil de lembrar.">
            <input
              className="campo"
              aria-label="Título da mensagem"
              value={m.titulo}
              onChange={(ev) => mudar((a) => ({ ...a, titulo: ev.target.value }))}
              placeholder="Ex.: Culto racional"
              style={{ fontWeight: 600 }}
            />
          </Parte>
        );
      case "introducao":
        return (
          <Parte
            key="introducao"
            numero={numero}
            rotulo="INTRODUÇÃO"
            dica="Ganhe a atenção: uma pergunta, um fato ou uma ilustração que leve ao texto."
          >
            <Texto
              aria-label="Introdução"
              valor={e.introducao}
              aoMudar={(v) => mudarEstrutura({ introducao: v })}
              placeholder="Como você vai começar?"
            />
          </Parte>
        );
      case "texto":
        return (
          <Parte key="texto" numero={numero} rotulo="TEXTO BÍBLICO" dica="Leitura em voz alta com a igreja.">
            <input
              className="campo"
              aria-label="Referência do texto bíblico"
              value={m.textoBase}
              onChange={(ev) => mudar((a) => ({ ...a, textoBase: ev.target.value }))}
              placeholder="Ex.: Romanos 12:1-2"
              style={{ fontWeight: 600 }}
            />
            <Texto
              aria-label="Texto da leitura"
              valor={e.leitura}
              aoMudar={(v) => mudarEstrutura({ leitura: v })}
              placeholder="Cole aqui o texto da leitura, ou traga da Bíblia Livre"
              style={{ fontSize: 14, color: "var(--texto-3)" }}
            />
            {refTexto && (
              <button className="pilula" style={{ alignSelf: "flex-start" }} onClick={trazerLeitura} disabled={trazendo}>
                {trazendo ? "Buscando…" : `Trazer ${formatarReferencia(refTexto)} da Bíblia Livre`}
              </button>
            )}
          </Parte>
        );
      case "proposicao":
        return (
          <Parte
            key="proposicao"
            numero={numero}
            rotulo="PROPOSIÇÃO · FRASE TEMA"
            destaque
            dica={
              m.abordagem === "dedutiva"
                ? "Anunciada logo no começo: a ideia central em uma frase."
                : m.abordagem === "indutiva"
                  ? "Revelada aqui, depois do caminho percorrido, antes da conclusão."
                  : "Revelada no meio: o restante da mensagem se desenvolve a partir dela."
            }
          >
            <Texto
              aria-label="Proposição"
              valor={e.proposicao}
              aoMudar={(v) => mudarEstrutura({ proposicao: v })}
              placeholder="Ex.: Deus pede a vida inteira no altar."
              style={{ fontWeight: 600 }}
            />
          </Parte>
        );
      case "interrogativa":
        return (
          <Parte
            key="interrogativa"
            numero={numero}
            rotulo="SENTENÇA INTERROGATIVA"
            dica="A pergunta que abre caminho para as divisões. Use uma palavra-chave no plural (marcas, razões, passos…)."
          >
            <Texto
              aria-label="Sentença interrogativa"
              valor={e.interrogativa}
              aoMudar={(v) => mudarEstrutura({ interrogativa: v })}
              placeholder="Ex.: Quais são as marcas de uma vida apresentada a Deus?"
            />
          </Parte>
        );
      case "divisao": {
        const i = b.indice;
        const d = e.divisoes[i];
        const rom = ROMANOS[i] ?? String(i + 1);
        return (
          <Parte
            key={d.id}
            numero={numero}
            rotulo={`DIVISÃO ${rom}`}
            dica={tipo.dicaDivisao}
            acoes={
              <span className="linha" style={{ gap: 0, margin: "-8px -8px -8px 0" }}>
                <button
                  className="botao-icone"
                  aria-label={`Subir divisão ${rom}`}
                  disabled={i === 0}
                  onClick={() => moverDivisao(i, -1)}
                >
                  <IconeSubir tamanho={18} />
                </button>
                <button
                  className="botao-icone"
                  aria-label={`Descer divisão ${rom}`}
                  disabled={i === e.divisoes.length - 1}
                  onClick={() => moverDivisao(i, 1)}
                >
                  <IconeDescer tamanho={18} />
                </button>
                <button
                  className="botao-icone"
                  aria-label={`Excluir divisão ${rom}`}
                  disabled={e.divisoes.length <= 1}
                  onClick={() => removerDivisao(i)}
                >
                  <IconeLixeira tamanho={18} />
                </button>
              </span>
            }
          >
            <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) 84px", gap: 8, alignItems: "start" }}>
              <Texto
                aria-label={`Título da divisão ${rom}`}
                valor={d.titulo}
                aoMudar={(v) => mudarDivisao(i, { titulo: v.replace(/\n/g, " ") })}
                placeholder="Título da divisão"
                style={{ fontWeight: 600 }}
              />
              <input
                className="campo"
                aria-label={`Referência da divisão ${rom}`}
                value={d.referencia}
                onChange={(ev) => mudarDivisao(i, { referencia: ev.target.value })}
                placeholder={m.tipo === "tematico" ? "Texto" : "v.1"}
              />
            </div>
            <Campo rotulo="EXPLICAÇÃO">
              <Texto
                aria-label={`Explicação da divisão ${rom}`}
                valor={d.explicacao}
                aoMudar={(v) => mudarDivisao(i, { explicacao: v })}
                placeholder="O que o texto diz e significa"
                style={{ fontSize: 14 }}
              />
            </Campo>
            <Campo rotulo="ILUSTRAÇÃO">
              <Texto
                aria-label={`Ilustração da divisão ${rom}`}
                valor={d.ilustracao}
                aoMudar={(v) => mudarDivisao(i, { ilustracao: v })}
                placeholder="Uma história, um exemplo ou uma imagem"
                style={{ fontSize: 14 }}
              />
            </Campo>
            <Campo rotulo="APLICAÇÃO" aplicacao>
              <Texto
                aria-label={`Aplicação da divisão ${rom}`}
                valor={d.aplicacao}
                aoMudar={(v) => mudarDivisao(i, { aplicacao: v })}
                placeholder="O que isso muda na vida de quem ouve?"
                style={estiloAplicacao}
              />
            </Campo>

            {d.subdivisoes.length > 0 && (
              <ol
                aria-label={`Subdivisões da divisão ${rom}`}
                style={{ listStyle: "none", margin: "4px 0 0", padding: 0, display: "flex", flexDirection: "column", gap: 10 }}
              >
                {d.subdivisoes.map((x, k) => (
                  <li
                    key={x.id}
                    style={{
                      borderLeft: "2px solid var(--borda)",
                      paddingLeft: 12,
                      display: "flex",
                      flexDirection: "column",
                      gap: 8,
                    }}
                  >
                    <div className="linha entre" style={{ minHeight: 28 }}>
                      <span style={{ fontSize: 11, fontWeight: 600, color: "var(--texto-2)", letterSpacing: 0.5 }}>
                        SUBDIVISÃO {rom}.{k + 1}
                      </span>
                      <button
                        className="botao-icone"
                        style={{ margin: "-8px -8px -8px 0" }}
                        aria-label={`Excluir subdivisão ${rom}.${k + 1}`}
                        onClick={() => removerSub(i, k)}
                      >
                        <IconeLixeira tamanho={16} />
                      </button>
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) 84px", gap: 8, alignItems: "start" }}>
                      <Texto
                        aria-label={`Título da subdivisão ${rom}.${k + 1}`}
                        valor={x.titulo}
                        aoMudar={(v) => mudarSub(i, k, { titulo: v.replace(/\n/g, " ") })}
                        placeholder={`${k + 1}. Título`}
                        style={{ fontSize: 14, fontWeight: 600 }}
                      />
                      <input
                        className="campo"
                        aria-label={`Referência da subdivisão ${rom}.${k + 1}`}
                        value={x.referencia}
                        onChange={(ev) => mudarSub(i, k, { referencia: ev.target.value })}
                        placeholder="Ref."
                        style={{ fontSize: 14 }}
                      />
                    </div>
                    <Texto
                      aria-label={`Texto da subdivisão ${rom}.${k + 1}`}
                      valor={x.texto}
                      aoMudar={(v) => mudarSub(i, k, { texto: v })}
                      placeholder="Explicação e ilustração"
                      style={{ fontSize: 14 }}
                    />
                    <Campo rotulo="APLICAÇÃO" aplicacao>
                      <Texto
                        aria-label={`Aplicação da subdivisão ${rom}.${k + 1}`}
                        valor={x.aplicacao}
                        aoMudar={(v) => mudarSub(i, k, { aplicacao: v })}
                        placeholder="Aplicação deste ponto"
                        style={estiloAplicacao}
                      />
                    </Campo>
                  </li>
                ))}
              </ol>
            )}
            <button
              className="pilula"
              style={{ alignSelf: "flex-start" }}
              onClick={() => adicionarSub(i)}
              aria-label={`Adicionar subdivisão na divisão ${rom}`}
            >
              <IconeMais tamanho={14} /> Subdivisão
            </button>
          </Parte>
        );
      }
      case "transicao": {
        const i = b.indice;
        const d = e.divisoes[i];
        return (
          <div
            key={`t-${d.id}`}
            style={{
              marginLeft: 26,
              borderLeft: "2px dashed var(--borda-suave)",
              padding: "4px 0 4px 16px",
              display: "flex",
              flexDirection: "column",
              gap: 4,
            }}
          >
            <span style={{ fontSize: 11, fontWeight: 600, color: "var(--texto-2)", letterSpacing: 0.5 }}>
              SENTENÇA DE TRANSIÇÃO
            </span>
            <Texto
              className="campo-limpo"
              aria-label={`Sentença de transição da divisão ${ROMANOS[i]} para a ${ROMANOS[i + 1]}`}
              valor={d.transicao}
              aoMudar={(v) => mudarDivisao(i, { transicao: v })}
              placeholder="Uma frase que liga esta divisão à próxima"
              style={{ fontSize: 14, lineHeight: 1.45, fontStyle: "italic", color: "var(--texto-3)" }}
            />
          </div>
        );
      }
      case "conclusao":
        return (
          <Parte
            key="conclusao"
            numero={numero}
            rotulo="CONCLUSÃO"
            dica="Recapitule, retome a proposição e aplique. Termine com o apelo e a ministração."
          >
            <Campo rotulo="RECAPITULAÇÃO">
              <Texto
                aria-label="Recapitulação"
                valor={e.conclusao}
                aoMudar={(v) => mudarEstrutura({ conclusao: v })}
                placeholder="Retome a proposição e as divisões"
              />
            </Campo>
            <Campo rotulo="APLICAÇÃO" aplicacao>
              <Texto
                aria-label="Aplicação da conclusão"
                valor={e.aplicacao}
                aoMudar={(v) => mudarEstrutura({ aplicacao: v })}
                placeholder="O que a igreja deve fazer a partir de hoje?"
                style={estiloAplicacao}
              />
            </Campo>
            <Campo rotulo="APELO / MINISTRAÇÃO">
              <Texto
                aria-label="Apelo e ministração"
                valor={e.apelo}
                aoMudar={(v) => mudarEstrutura({ apelo: v })}
                placeholder="Convite, oração, momento de ministração"
              />
            </Campo>
          </Parte>
        );
    }
  };

  return (
    <>
      <header
        style={{
          position: "sticky",
          top: 0,
          zIndex: 10,
          background: "rgba(7,14,42,.86)",
          borderBottom: "1px solid var(--borda-suave)",
          backdropFilter: "blur(10px)",
          WebkitBackdropFilter: "blur(10px)",
          paddingTop: "env(safe-area-inset-top)",
        }}
      >
        <div className="linha" style={{ maxWidth: 760, margin: "0 auto", height: 60, padding: "0 12px", gap: 6 }}>
          <Link href="/" className="botao-icone" aria-label="Voltar para as mensagens">
            <IconeVoltar />
          </Link>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontWeight: 600, fontSize: 16 }}>Editar mensagem</div>
            <div
              role="status"
              style={{ fontSize: 11, color: status === "erro" ? "var(--perigo)" : "var(--texto-2)" }}
            >
              {textoStatus}
              {s.modo === "local" && status === "salvo" ? " neste aparelho" : ""}
            </div>
          </div>
          <Link
            href={`/biblia?m=${m.id}${m.textoBase ? `&ref=${encodeURIComponent(m.textoBase)}` : ""}`}
            className="pilula" style={{ background: "var(--ouro-veu)", borderColor: "transparent" }}>
            Estudar texto
          </Link>
          <button className="botao-icone" aria-label="Excluir mensagem" onClick={excluirMensagem}>
            <IconeLixeira tamanho={20} />
          </button>
        </div>
      </header>

      <main className="app largo" style={{ paddingTop: 16, paddingBottom: 120, gap: 14 }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          <h1 className="titulo" style={{ fontSize: 22, fontWeight: 600, overflowWrap: "anywhere" }}>
            {m.titulo || "Nova mensagem"}
          </h1>
          <div className="secundario" style={{ fontSize: 13 }}>
            {m.textoBase ? `Texto base: ${m.textoBase}` : "Sem texto base ainda"} ·{" "}
            {nomePasta(m.pasta, pastas)}
          </div>
        </div>

        {erro && (
          <p className="aviso erro" role="alert" style={{ margin: 0 }}>
            {erro}
          </p>
        )}

        <section
          className="cartao cartao-suave"
          aria-label="Estrutura do sermão"
          style={{ display: "flex", flexDirection: "column", gap: 10, padding: 14 }}
        >
          <span className="rotulo" id="r-pasta">
            Pasta
          </span>
          <div role="group" aria-labelledby="r-pasta" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(110px,1fr))", gap: 6 }}>
            {pastas.map((p) => (
              <button
                key={p.id}
                className="opcao"
                aria-pressed={m.pasta === p.id}
                onClick={() => mudar((a) => ({ ...a, pasta: p.id }))}
              >
                {p.nome}
              </button>
            ))}
            <button className="opcao" onClick={() => setCriandoPasta(true)}>
              + Nova
            </button>
          </div>
          {criandoPasta && (
            <NovaPasta
              existentes={pastas}
              aoCriar={async (nome) => {
                const p = novaPasta(nome);
                await salvarPastas([...pastas, p]);
                mudar((a) => ({ ...a, pasta: p.id }));
                setCriandoPasta(false);
              }}
              aoFechar={() => setCriandoPasta(false)}
            />
          )}

          <span className="rotulo" id="r-tipo" style={{ marginTop: 4 }}>
            Estrutura do sermão
          </span>
          <div className="grade-3" role="group" aria-labelledby="r-tipo">
            {TIPOS.map((t) => (
              <button
                key={t.id}
                className="opcao"
                aria-pressed={m.tipo === t.id}
                onClick={() => mudar((a) => ({ ...a, tipo: t.id }))}
              >
                {t.nome}
              </button>
            ))}
          </div>
          <p style={{ margin: 0, fontSize: 13, lineHeight: 1.45, color: "var(--texto-3)" }}>{tipo.descricao}</p>

          <span className="rotulo" id="r-abordagem" style={{ marginTop: 4 }}>
            Abordagem
          </span>
          <div className="segmentado" role="group" aria-labelledby="r-abordagem">
            {ABORDAGENS.map((a) => (
              <button
                key={a.id}
                aria-pressed={m.abordagem === a.id}
                onClick={() => mudar((x) => ({ ...x, abordagem: a.id }))}
              >
                {a.nome}
              </button>
            ))}
          </div>
          <p style={{ margin: 0, fontSize: 13, lineHeight: 1.45, color: "var(--texto-3)" }}>{abordagem.descricao}</p>
        </section>

        <div className="linha entre" style={{ marginTop: 4 }}>
          <h2 style={{ margin: 0, fontSize: 15, fontWeight: 600 }}>Partes do sermão</h2>
          <button className="pilula" onClick={adicionarDivisao} aria-label="Adicionar divisão">
            <IconeMais tamanho={14} /> Divisão
          </button>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>{blocos.map(renderizar)}</div>
      </main>

      <footer
        style={{
          position: "fixed",
          left: 0,
          right: 0,
          bottom: 0,
          zIndex: 10,
          background: "rgba(7,14,42,.9)",
          borderTop: "1px solid var(--borda-suave)",
          backdropFilter: "blur(10px)",
          WebkitBackdropFilter: "blur(10px)",
          padding: "12px 18px calc(14px + env(safe-area-inset-bottom))",
        }}
      >
        <div style={{ maxWidth: 760, margin: "0 auto", display: "grid", gridTemplateColumns: "repeat(2,minmax(0,1fr))", gap: 10 }}>
          <button className="botao-contorno" disabled title="Chega numa próxima etapa">
            Gerar slides
          </button>
          <Link
            href={`/pregar?m=${m.id}`}
            className="botao-ouro"
            onClick={() => {
              if (pendente.current) salvarAgora();
            }}
          >
            Pregar
          </Link>
        </div>
      </footer>
    </>
  );
}
