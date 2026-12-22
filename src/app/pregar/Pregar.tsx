"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useExigirSessao } from "@/lib/sessao";
import { usePastas } from "@/lib/pastas";
import { nomePasta, type Mensagem } from "@/lib/sermao";
import type { Licao } from "@/lib/licao";
import {
  abrirCanalTelao,
  guardarCodigoLigado,
  lerCodigoLigado,
  normalizarCodigo,
  telaoRemotoDisponivel,
  type CanalTelao,
} from "@/lib/canal-telao";
import {
  corDoTempo,
  formatarTempo,
  montarTopicos,
  montarTopicosLicao,
  type MensagemTelao,
  type Topico,
} from "@/lib/pregacao";
import { IconeBiblia, IconePregar } from "@/components/Icones";

// ─── Estado guardado no aparelho (sobrevive a ir na Bíblia e voltar) ───
interface EstadoPregacao {
  indice: number;
  /** Milissegundos já corridos antes do último "Iniciar". */
  acumulado: number;
  /** Date.now() do último "Iniciar"; null quando pausado. */
  inicio: number | null;
  duracao: number; // minutos
  fonte: number; // tamanho da letra das notas
  preto: boolean;
}

const CHAVE_DURACAO = "kerigma:duracao";
const CHAVE_DURACAO_AULA = "kerigma:duracao-aula";
const CHAVE_FONTE = "kerigma:fonte-pregacao";
const chaveEstado = (id: string) => `kerigma:pregacao:${id}`;

function lerEstado(id: string, duracaoPadrao: number, chaveDuracao: string): EstadoPregacao {
  const padrao: EstadoPregacao = {
    indice: 0,
    acumulado: 0,
    inicio: null,
    duracao: Number(localStorage.getItem(chaveDuracao)) || duracaoPadrao,
    fonte: Number(localStorage.getItem(CHAVE_FONTE)) || 17,
    preto: false,
  };
  try {
    const bruto = localStorage.getItem(chaveEstado(id));
    return bruto ? { ...padrao, ...(JSON.parse(bruto) as Partial<EstadoPregacao>) } : padrao;
  } catch {
    return padrao;
  }
}

const DURACOES = [10, 15, 20, 25, 30, 35, 40, 45, 50, 60, 75, 90, 120];
const CORES = { normal: "var(--texto)", metade: "#FBBF24", final: "#F87171" } as const;

// ─── Lista para escolher a mensagem ───────────────────────────
function Escolher() {
  const s = useExigirSessao();
  const [pastas] = usePastas(s.repo, !!s.modo);
  const [lista, setLista] = useState<Mensagem[] | null>(null);
  useEffect(() => {
    if (!s.modo) return;
    s.repo.listarMensagens().then(setLista).catch(() => setLista([]));
  }, [s.modo, s.repo]);

  return (
    <main className="app" style={{ gap: 16 }}>
      <header>
        <div className="rotulo" style={{ fontSize: 11 }}>
          Modo pregação
        </div>
        <h1 className="titulo" style={{ fontSize: 24 }}>
          O que vamos pregar?
        </h1>
        <p className="secundario" style={{ margin: "6px 0 0", fontSize: 14 }}>
          Escolha a mensagem. No púlpito você terá o cronômetro, o tópico atual e o que está no telão.
        </p>
      </header>

      {lista === null && <div className="carregando">Carregando mensagens…</div>}
      {lista?.length === 0 && (
        <div className="cartao" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <span>Você ainda não tem mensagens.</span>
          <Link href="/" className="botao-ouro">
            Criar uma mensagem
          </Link>
        </div>
      )}
      <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: 10 }}>
        {lista?.map((m) => (
          <li key={m.id}>
            <Link href={`/pregar?m=${m.id}`} className="cartao" style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <span style={{ color: "var(--ouro)" }}>
                <IconePregar />
              </span>
              <span style={{ flex: 1, minWidth: 0 }}>
                <span style={{ display: "block", fontWeight: 600 }}>{m.titulo || "Mensagem sem título"}</span>
                <span className="secundario" style={{ fontSize: 13 }}>
                  {[m.textoBase, nomePasta(m.pasta, pastas)].filter(Boolean).join(" · ")}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>

      <div className="cartao-suave" style={{ fontSize: 13, lineHeight: 1.5 }}>
        <strong style={{ color: "var(--ouro-claro)" }}>Dica do telão:</strong> num computador ligado ao projetor, abra a
        pregação e toque em <em>Telão</em>. Uma segunda janela abre com os slides: arraste-a para a tela do projetor e
        coloque em tela cheia. Ela acompanha cada tópico que você avançar.
      </div>
    </main>
  );
}

// ─── O que vai para o púlpito: uma mensagem ou uma aula da EBD ───
interface Fonte {
  /** Chave do estado guardado (tópico atual e cronômetro). */
  chave: string;
  titulo: string;
  subtitulo: string;
  topicos: Topico[];
  sairHref: string;
  /** Endereço do estudo da Bíblia para uma referência. */
  bibliaHref: (ref: string) => string;
  refPadrao: string;
  duracaoPadrao: number;
  chaveDuracao: string;
}

function Carregando({ erro, voltar }: { erro: string; voltar: { href: string; rotulo: string } }) {
  if (!erro) return <div className="carregando">Preparando o púlpito…</div>;
  return (
    <main className="app">
      <div className="aviso erro">{erro}</div>
      <Link href={voltar.href} className="botao-contorno">
        {voltar.rotulo}
      </Link>
    </main>
  );
}

function PulpitoMensagem({ id }: { id: string }) {
  const s = useExigirSessao();
  const [m, setM] = useState<Mensagem | null>(null);
  const [erro, setErro] = useState("");
  useEffect(() => {
    if (!s.modo) return;
    let vivo = true;
    s.repo
      .obterMensagem(id)
      .then((r) => {
        if (!vivo) return;
        if (r) setM(r);
        else setErro("Mensagem não encontrada neste aparelho.");
      })
      .catch((e) => vivo && setErro(e instanceof Error ? e.message : "Erro ao abrir a mensagem."));
    return () => {
      vivo = false;
    };
  }, [s.modo, s.repo, id]);
  const fonte = useMemo<Fonte | null>(
    () =>
      m && {
        chave: m.id,
        titulo: m.titulo || "Mensagem sem título",
        subtitulo: m.textoBase,
        topicos: montarTopicos(m),
        sairHref: `/mensagem?id=${m.id}`,
        bibliaHref: (ref) => `/biblia?m=${m.id}&volta=pregar${ref ? `&ref=${encodeURIComponent(ref)}` : ""}`,
        refPadrao: m.textoBase,
        duracaoPadrao: 30,
        chaveDuracao: CHAVE_DURACAO,
      },
    [m],
  );
  return fonte ? <Pulpito fonte={fonte} /> : <Carregando erro={erro} voltar={{ href: "/pregar", rotulo: "Escolher outra mensagem" }} />;
}

function PulpitoLicao({ id }: { id: string }) {
  const s = useExigirSessao();
  const [l, setL] = useState<Licao | null>(null);
  const [erro, setErro] = useState("");
  useEffect(() => {
    if (!s.modo) return;
    let vivo = true;
    s.repo
      .obterLicao(id)
      .then((r) => {
        if (!vivo) return;
        if (r) setL(r);
        else setErro("Lição não encontrada neste aparelho.");
      })
      .catch((e) => vivo && setErro(e instanceof Error ? e.message : "Erro ao abrir a lição."));
    return () => {
      vivo = false;
    };
  }, [s.modo, s.repo, id]);
  const fonte = useMemo<Fonte | null>(
    () =>
      l && {
        chave: `licao:${l.id}`,
        titulo: `${l.numero ? `Lição ${l.numero} · ` : ""}${l.titulo || "Lição sem título"}`,
        subtitulo: l.leituraRef,
        topicos: montarTopicosLicao(l),
        sairHref: `/ebd/aula?id=${l.id}`,
        bibliaHref: (ref) =>
          `/biblia?volta=${encodeURIComponent(`/pregar?l=${l.id}`)}${ref ? `&ref=${encodeURIComponent(ref)}` : ""}`,
        refPadrao: l.leituraRef || l.textoAureoRef,
        duracaoPadrao: l.duracaoAula,
        chaveDuracao: CHAVE_DURACAO_AULA,
      },
    [l],
  );
  return fonte ? <Pulpito fonte={fonte} /> : <Carregando erro={erro} voltar={{ href: "/ebd", rotulo: "Voltar para EBD" }} />;
}

// ─── Púlpito ──────────────────────────────────────────────────
function Pulpito({ fonte }: { fonte: Fonte }) {
  const id = fonte.chave;
  const [est, setEst] = useState<EstadoPregacao | null>(null);
  const [agora, setAgora] = useState(() => Date.now());
  const [telaoVisto, setTelaoVisto] = useState(0);
  const canal = useRef<CanalTelao | null>(null);
  const [codigoTelao, setCodigoTelao] = useState<string | null>(null);
  const [painelTelao, setPainelTelao] = useState(false);
  const areaNotas = useRef<HTMLDivElement>(null);

  // Estado guardado (tópico e cronômetro)
  useEffect(() => {
    setEst(lerEstado(id, fonte.duracaoPadrao, fonte.chaveDuracao));
  }, [id, fonte.duracaoPadrao, fonte.chaveDuracao]);

  const topicos = fonte.topicos;
  const indice = est ? Math.min(est.indice, Math.max(0, topicos.length - 1)) : 0;
  const atual = topicos[indice];
  const proximo = topicos[indice + 1];

  const mudar = useCallback(
    (f: (e: EstadoPregacao) => EstadoPregacao) =>
      setEst((e) => {
        if (!e) return e;
        const n = f(e);
        localStorage.setItem(chaveEstado(id), JSON.stringify(n));
        return n;
      }),
    [id],
  );

  // Relógio: usa a hora real, então não atrasa se a tela apagar.
  const rodando = !!est?.inicio;
  // Parado, atualiza devagar só para saber se o telão continua aberto.
  useEffect(() => {
    setAgora(Date.now());
    const t = setInterval(() => setAgora(Date.now()), rodando ? 250 : 2000);
    return () => clearInterval(t);
  }, [rodando]);

  // Mantém a tela acesa enquanto prega (quando o navegador permite).
  useEffect(() => {
    if (!("wakeLock" in navigator)) return;
    let trava: WakeLockSentinel | null = null;
    const pedir = () => {
      if (document.visibilityState !== "visible") return;
      navigator.wakeLock
        .request("screen")
        .then((t) => (trava = t))
        .catch(() => {});
    };
    pedir();
    document.addEventListener("visibilitychange", pedir);
    return () => {
      document.removeEventListener("visibilitychange", pedir);
      trava?.release().catch(() => {});
    };
  }, []);

  // Canal com o telão
  const enviar = useCallback(() => {
    if (!canal.current || !atual || !est) return;
    const msg: MensagemTelao = { tipo: "slide", slide: atual.slide, preto: est.preto, mensagem: fonte.titulo };
    canal.current.enviar(msg);
  }, [atual, est, fonte.titulo]);
  const enviarRef = useRef(enviar);
  enviarRef.current = enviar;

  // Telão ligado por código (outro aparelho) — lido ao abrir o púlpito.
  useEffect(() => {
    setCodigoTelao(lerCodigoLigado());
    // Guarda onde está a pregação, para voltar depois de ler o QR Code do telão.
    localStorage.setItem("kerigma:ultimo-pulpito", window.location.pathname + window.location.search);
  }, []);

  useEffect(() => {
    const c = abrirCanalTelao(codigoTelao, (m) => {
      if (m.tipo === "ola" && m.de === "telao") {
        setTelaoVisto(Date.now());
        enviarRef.current();
      } else if (m.tipo === "fim") setTelaoVisto(0);
    });
    canal.current = c;
    c.enviar({ tipo: "ola", de: "pulpito" });
    // Pergunta de novo de tempos em tempos (o telão pode ter sido aberto depois).
    const t = setInterval(() => c.enviar({ tipo: "ola", de: "pulpito" }), 5000);
    return () => {
      clearInterval(t);
      c.fechar();
      canal.current = null;
    };
  }, [codigoTelao]);
  useEffect(() => enviar(), [enviar]);

  // Atalhos de teclado e passador de slides (setas, PageUp/PageDown, espaço)
  const irPara = useCallback(
    (delta: number) => {
      mudar((e) => ({ ...e, indice: Math.max(0, Math.min(topicos.length - 1, e.indice + delta)) }));
      areaNotas.current?.scrollTo({ top: 0 });
    },
    [mudar, topicos.length],
  );
  useEffect(() => {
    const tecla = (ev: KeyboardEvent) => {
      const alvo = ev.target as HTMLElement | null;
      if (alvo && ["INPUT", "SELECT", "TEXTAREA"].includes(alvo.tagName)) return;
      if (["ArrowRight", "PageDown", " ", "ArrowDown"].includes(ev.key)) {
        ev.preventDefault();
        irPara(1);
      } else if (["ArrowLeft", "PageUp", "ArrowUp"].includes(ev.key)) {
        ev.preventDefault();
        irPara(-1);
      } else if (ev.key.toLowerCase() === "b" || ev.key === ".") {
        mudar((e) => ({ ...e, preto: !e.preto }));
      }
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [irPara, mudar]);

  if (!est || !atual) return <div className="carregando">Preparando o púlpito…</div>;

  const totalSeg = est.duracao * 60;
  const passadoSeg = (est.acumulado + (est.inicio ? agora - est.inicio : 0)) / 1000;
  const restante = totalSeg - passadoSeg;
  const excedido = restante < 0;
  const faixa = excedido ? "final" : corDoTempo(restante, totalSeg);
  const cor = CORES[faixa];
  const progresso = Math.min(100, (passadoSeg / totalSeg) * 100);
  const conectado = telaoVisto > 0 && agora - telaoVisto < 7000;

  const alternar = () =>
    mudar((e) =>
      e.inicio ? { ...e, acumulado: e.acumulado + (Date.now() - e.inicio), inicio: null } : { ...e, inicio: Date.now() },
    );
  const zerar = () => {
    if (passadoSeg > 5 && !confirm("Zerar o cronômetro?")) return;
    mudar((e) => ({ ...e, acumulado: 0, inicio: null }));
  };
  const abrirTelaoAqui = () => {
    const w = window.open("/telao", "kerigma-telao", "popup,width=1280,height=720");
    if (!w) alert("O navegador bloqueou a janela do telão. Permita janelas (pop-ups) para o Kerigma e tente de novo.");
    setPainelTelao(false);
  };
  const ligarCodigo = (c: string | null) => {
    guardarCodigoLigado(c);
    setTelaoVisto(0);
    setCodigoTelao(c);
  };
  const refBiblia = atual.slide.ref || fonte.refPadrao;

  return (
    <div className="pulpito">
      <header className="pulpito-topo">
        <Link href={fonte.sairHref} className="botao-icone" aria-label="Sair do modo pregação">
          <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </Link>
        <div style={{ flex: 1, minWidth: 0, fontSize: 13, color: "var(--texto-3)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
          {[fonte.titulo, fonte.subtitulo].filter(Boolean).join(" · ")}
        </div>
        <button
          type="button"
          className={`selo-telao${conectado ? " ligado" : ""}`}
          aria-haspopup="dialog"
          onClick={() => (telaoRemotoDisponivel ? setPainelTelao(true) : abrirTelaoAqui())}
        >
          <span aria-hidden="true" />
          {conectado ? "Telão conectado" : codigoTelao ? `Telão ${codigoTelao}…` : "Telão"}
        </button>
      </header>

      <section className="pulpito-tempo" aria-label="Cronômetro">
        <div className="tempo" style={{ color: cor }} role="timer" aria-live="off">
          {excedido ? "+" : ""}
          {formatarTempo(Math.abs(restante))}
        </div>
        <div className="barra-tempo" aria-hidden="true">
          <div style={{ width: `${progresso}%`, background: cor }} />
        </div>
        <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap", justifyContent: "center" }}>
          <button type="button" className="botao-ouro" style={{ minWidth: 112 }} onClick={alternar}>
            {est.inicio ? "Pausar" : passadoSeg > 0 ? "Continuar" : "Iniciar"}
          </button>
          <button type="button" className="botao-contorno" onClick={zerar}>
            Zerar
          </button>
          <label className="pilula" style={{ gap: 4, paddingRight: 6 }}>
            <span className="sr-only">Duração</span>
            <select
              aria-label="Duração da pregação"
              value={est.duracao}
              onChange={(e) => {
                const d = Number(e.target.value);
                localStorage.setItem(fonte.chaveDuracao, String(d));
                mudar((x) => ({ ...x, duracao: d }));
              }}
            >
              {DURACOES.map((d) => (
                <option key={d} value={d}>
                  {d} min
                </option>
              ))}
            </select>
          </label>
        </div>
        {excedido && <div style={{ fontSize: 13, color: CORES.final }}>Tempo esgotado. Hora de concluir.</div>}
      </section>

      <section className="pulpito-topico" ref={areaNotas} aria-live="polite">
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span className="rotulo" style={{ fontSize: 12, flex: 1 }}>
            TÓPICO {indice + 1} DE {topicos.length} · {atual.rotulo.toUpperCase()}
          </span>
          <button
            type="button"
            className="botao-icone pequeno"
            aria-label="Diminuir letra"
            onClick={() =>
              mudar((e) => {
                const f = Math.max(13, e.fonte - 2);
                localStorage.setItem(CHAVE_FONTE, String(f));
                return { ...e, fonte: f };
              })
            }
          >
            A−
          </button>
          <button
            type="button"
            className="botao-icone pequeno"
            aria-label="Aumentar letra"
            onClick={() => {
              mudar((e) => {
                const f = Math.min(32, e.fonte + 2);
                localStorage.setItem(CHAVE_FONTE, String(f));
                return { ...e, fonte: f };
              });
            }}
          >
            A+
          </button>
        </div>
        <h1 className="titulo" style={{ fontSize: Math.round(est.fonte * 1.5), lineHeight: 1.2, margin: 0 }}>
          {atual.titulo}
        </h1>
        {atual.notas.length === 0 && (
          <p className="secundario" style={{ margin: 0, fontSize: 14 }}>
            Sem anotações neste tópico.
          </p>
        )}
        {atual.notas.map((n, i) => (
          <div key={i} className="nota-pulpito" style={{ fontSize: est.fonte }}>
            {n.rotulo && (
              <div className="rotulo" style={{ fontSize: 11, color: n.aplicacao ? "var(--ouro-claro)" : undefined }}>
                {n.rotulo.toUpperCase()}
              </div>
            )}
            <div style={{ whiteSpace: "pre-line" }}>{n.texto}</div>
          </div>
        ))}
        {proximo && (
          <p className="secundario" style={{ margin: "4px 0 0", fontSize: 13 }}>
            A seguir: <span style={{ color: "var(--texto-3)" }}>{proximo.titulo}</span>
          </p>
        )}
      </section>

      <section className="pulpito-telao">
        <div className="linha" style={{ justifyContent: "space-between" }}>
          <span className="secundario" style={{ fontSize: 12 }}>
            {conectado ? "No telão agora" : "Prévia do telão"}
          </span>
          <button
            type="button"
            className="botao-link"
            aria-pressed={est.preto}
            onClick={() => mudar((e) => ({ ...e, preto: !e.preto }))}
          >
            {est.preto ? "Mostrar slide" : "Tela preta"}
          </button>
        </div>
        <div className={`previa-slide${est.preto ? " preto" : ""}`}>
          {!est.preto && (
            <>
              <div className="previa-titulo">{atual.slide.titulo}</div>
              {atual.slide.corpo && <div className="previa-corpo">{atual.slide.corpo}</div>}
              {atual.slide.ref && <div className="previa-ref">{atual.slide.ref}</div>}
            </>
          )}
        </div>
      </section>

      <nav className="pulpito-base" aria-label="Navegar nos tópicos">
        <button type="button" className="botao-contorno" onClick={() => irPara(-1)} disabled={indice === 0} aria-label="Tópico anterior">
          Anterior
        </button>
        <Link
          href={fonte.bibliaHref(refBiblia)}
          className="botao-fantasma"
          style={{ background: "rgba(255,255,255,.1)" }}
        >
          <IconeBiblia tamanho={18} /> Bíblia
        </Link>
        <button
          type="button"
          className="botao-ouro"
          onClick={() => irPara(1)}
          disabled={indice >= topicos.length - 1}
          aria-label="Próximo tópico"
        >
          Próximo
        </button>
      </nav>

      {painelTelao && (
        <PainelTelao
          codigo={codigoTelao}
          conectado={conectado}
          aoLigar={ligarCodigo}
          aoAbrirAqui={abrirTelaoAqui}
          aoFechar={() => setPainelTelao(false)}
        />
      )}
    </div>
  );
}

function PainelTelao({
  codigo,
  conectado,
  aoLigar,
  aoAbrirAqui,
  aoFechar,
}: {
  codigo: string | null;
  conectado: boolean;
  aoLigar: (c: string | null) => void;
  aoAbrirAqui: () => void;
  aoFechar: () => void;
}) {
  const [texto, setTexto] = useState("");
  const valido = normalizarCodigo(texto).length === 6;
  return (
    <div className="fundo-modal" onClick={aoFechar}>
      <div className="folha-formulario" role="dialog" aria-modal="true" aria-label="Telão" onClick={(e) => e.stopPropagation()}>
        <div className="linha entre">
          <h2 className="titulo" style={{ fontSize: 18, margin: 0 }}>
            Telão
          </h2>
          <button type="button" className="botao-icone" aria-label="Fechar" onClick={aoFechar}>
            ✕
          </button>
        </div>

        {codigo && (
          <div className="cartao-suave linha entre" style={{ gap: 10 }}>
            <span style={{ fontSize: 14 }}>
              {conectado ? "✓ Ligado ao telão " : "Procurando o telão "}
              <b style={{ letterSpacing: 2 }}>{codigo}</b>
              {!conectado && "…"}
            </span>
            <button type="button" className="pilula" onClick={() => aoLigar(null)}>
              Desligar
            </button>
          </div>
        )}

        <p className="secundario" style={{ margin: 0, fontSize: 13, lineHeight: 1.55 }}>
          <b style={{ color: "var(--texto)" }}>Telão em outro aparelho</b> (computador do data show): abra{" "}
          <b style={{ color: "var(--ouro-claro)" }}>{typeof location !== "undefined" ? `${location.host}/telao` : "/telao"}</b> no
          computador. Vai aparecer um QR Code: aponte a câmera deste aparelho para ele, ou digite o código abaixo.
        </p>
        <form
          className="linha"
          style={{ gap: 8 }}
          onSubmit={(e) => {
            e.preventDefault();
            if (valido) {
              aoLigar(normalizarCodigo(texto));
              setTexto("");
            }
          }}
        >
          <input
            className="campo"
            aria-label="Código do telão"
            placeholder="Código (6 letras)"
            autoCapitalize="characters"
            autoComplete="off"
            value={texto}
            onChange={(e) => setTexto(normalizarCodigo(e.target.value))}
            style={{ flex: 1, letterSpacing: 3, fontWeight: 700, textTransform: "uppercase" }}
          />
          <button className="botao-ouro" disabled={!valido}>
            Ligar
          </button>
        </form>

        <button type="button" className="botao-contorno" onClick={aoAbrirAqui}>
          Abrir o telão neste aparelho
        </button>
        <p className="secundario" style={{ margin: 0, fontSize: 12 }}>
          Use “neste aparelho” quando o próprio computador ou tablet estiver ligado ao projetor (janela extra).
        </p>
      </div>
    </div>
  );
}

export function Pregar() {
  const params = useSearchParams();
  const m = params.get("m");
  const l = params.get("l");
  if (l) return <PulpitoLicao key={l} id={l} />;
  return m ? <PulpitoMensagem key={m} id={m} /> : <Escolher />;
}
