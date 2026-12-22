"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useExigirSessao } from "@/lib/sessao";
import {
  PASTAS,
  TIPOS_COMPROMISSO,
  mensagemExemplo,
  nomePasta,
  nomeTipo,
  type Compromisso,
  type Mensagem,
  type Pasta,
} from "@/lib/sermao";
import { IconeMais, IconePasta, IconeSair } from "@/components/Icones";
import { VersiculoDoDia } from "@/components/VersiculoDoDia";

const DIAS = ["DOM", "SEG", "TER", "QUA", "QUI", "SEX", "SÁB"];

function formatarHora(d: Date) {
  return d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }).replace(":", "h");
}

function formatarAtualizado(iso: string) {
  const d = new Date(iso);
  const hoje = new Date();
  if (d.toDateString() === hoje.toDateString()) return `hoje, ${formatarHora(d)}`;
  return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "short" });
}

export default function Inicio() {
  const s = useExigirSessao();
  const router = useRouter();
  const [mensagens, setMensagens] = useState<Mensagem[] | null>(null);
  const [compromisso, setCompromisso] = useState<Compromisso | null>(null);
  const [filtro, setFiltro] = useState<Pasta | null>(null);
  const [criando, setCriando] = useState(false);
  const [menu, setMenu] = useState(false);
  const [erro, setErro] = useState("");

  const carregar = useCallback(async () => {
    try {
      const [lista, prox] = await Promise.all([s.repo.listarMensagens(), s.repo.proximoCompromisso()]);
      setMensagens(lista);
      setCompromisso(prox);
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível carregar suas mensagens.");
      setMensagens([]);
    }
  }, [s.repo]);

  useEffect(() => {
    if (s.modo) carregar();
  }, [s.modo, carregar]);

  const novaMensagem = useCallback(
    async (exemplo = false) => {
      setCriando(true);
      setErro("");
      try {
        const m = await s.repo.criarMensagem(exemplo ? mensagemExemplo() : filtro ? { pasta: filtro } : {});
        router.push(`/mensagem?id=${m.id}`);
      } catch (e) {
        setErro(e instanceof Error ? e.message : "Não foi possível criar a mensagem.");
        setCriando(false);
      }
    },
    [s.repo, router, filtro],
  );

  // Atalho do app instalado: /?nova=1
  useEffect(() => {
    if (s.modo && new URLSearchParams(window.location.search).get("nova") === "1") {
      window.history.replaceState(null, "", "/");
      novaMensagem();
    }
  }, [s.modo, novaMensagem]);

  if (s.carregando || !s.modo) return <div className="carregando">Carregando…</div>;

  const visiveis = (mensagens ?? []).filter((m) => !filtro || m.pasta === filtro);
  const contagem = (p: Pasta) => (mensagens ?? []).filter((m) => m.pasta === p).length;
  const dataComp = compromisso ? new Date(compromisso.inicio) : null;

  return (
    <main className="app">
      <header className="linha entre" style={{ position: "relative" }}>
        <div className="logo">KERIGMA</div>
        <button
          className="botao-redondo"
          aria-label="Minha conta"
          aria-expanded={menu}
          onClick={() => setMenu((v) => !v)}
          style={{ fontFamily: "var(--fonte-titulo)", fontWeight: 700, color: "var(--ouro)" }}
        >
          {(s.nome.replace(/^(pr|ev|pb|dc|prof|pra|miss)\.?\s+/i, "")[0] ?? "K").toUpperCase()}
        </button>
        {menu && (
          <div
            className="cartao"
            style={{
              position: "absolute",
              right: 0,
              top: 52,
              zIndex: 30,
              width: 260,
              background: "rgba(10,18,52,.97)",
              display: "flex",
              flexDirection: "column",
              gap: 10,
            }}
          >
            <div style={{ fontSize: 14, fontWeight: 600 }}>{s.nome || "Sem nome"}</div>
            <div className="secundario" style={{ fontSize: 12, lineHeight: 1.4 }}>
              {s.modo === "nuvem" ? `Conta na nuvem · ${s.email}` : "Salvo só neste aparelho"}
            </div>
            <button
              className="pilula"
              onClick={() => {
                const n = window.prompt("Como devemos te chamar?", s.nome);
                if (n !== null) s.atualizarNome(n.trim());
                setMenu(false);
              }}
            >
              Mudar nome
            </button>
            <Link className="pilula" href="/conta">
              Minha conta{s.modo === "nuvem" ? " e assinatura" : ""}
            </Link>
            <button
              className="pilula"
              onClick={async () => {
                await s.sair();
                router.replace("/entrar");
              }}
            >
              <IconeSair tamanho={16} />
              {s.modo === "nuvem" ? "Sair da conta" : "Entrar com uma conta"}
            </button>
          </div>
        )}
      </header>

      <section style={{ paddingTop: 10 }}>
        <h1 className="titulo" style={{ fontSize: 26 }}>
          Paz do Senhor{s.nome ? "," : "!"}
          {s.nome && (
            <>
              <br />
              {s.nome}
            </>
          )}
        </h1>
      </section>

      {s.situacao?.tipo === "teste" && (
        <div className="faixa-teste">
          <span>
            ✦ Teste grátis: {s.situacao.dias} dia{s.situacao.dias > 1 ? "s" : ""} restante{s.situacao.dias > 1 ? "s" : ""}
          </span>
          <Link href="/assinar" className="pilula">
            Assinar
          </Link>
        </div>
      )}

      <VersiculoDoDia />

      {compromisso && dataComp ? (
        <Link href="/agenda" className="cartao linha" style={{ gap: 12 }}>
          <span
            aria-hidden="true"
            style={{
              width: 46,
              height: 46,
              flex: "none",
              borderRadius: 10,
              border: "1px solid var(--ouro)",
              color: "var(--ouro)",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              lineHeight: 1.05,
              boxShadow: "inset 0 0 12px rgba(232,194,106,.14)",
            }}
          >
            <span style={{ fontSize: 10, fontWeight: 600 }}>{DIAS[dataComp.getDay()]}</span>
            <span style={{ fontSize: 18, fontWeight: 700, fontFamily: "var(--fonte-titulo)" }}>
              {dataComp.getDate()}
            </span>
          </span>
          <span style={{ flex: 1, minWidth: 0 }}>
            <span className="secundario" style={{ fontSize: 12, display: "block" }}>
              Próximo compromisso · {dataComp.toLocaleDateString("pt-BR", { day: "2-digit", month: "short" })},{" "}
              {formatarHora(dataComp)}
            </span>
            <span style={{ fontSize: 15, fontWeight: 600, display: "block" }}>
              {compromisso.titulo || TIPOS_COMPROMISSO.find((t) => t.id === compromisso.tipo)?.nome}
            </span>
            {compromisso.local && (
              <span className="secundario" style={{ fontSize: 12, display: "block" }}>
                {compromisso.local}
              </span>
            )}
          </span>
        </Link>
      ) : (
        <Link href="/agenda" className="cartao linha" style={{ gap: 12, borderStyle: "dashed" }}>
          <span className="secundario" style={{ fontSize: 13, flex: 1 }}>
            Nenhum compromisso marcado. Toque para abrir a agenda.
          </span>
        </Link>
      )}

      <button className="botao-ouro" style={{ minHeight: 52 }} onClick={() => novaMensagem()} disabled={criando}>
        <IconeMais tamanho={18} />
        {criando ? "Abrindo…" : "Nova mensagem"}
      </button>

      {erro && (
        <p className="aviso erro" role="alert" style={{ margin: 0 }}>
          {erro}
        </p>
      )}

      <section aria-labelledby="t-pastas" style={{ display: "flex", flexDirection: "column", gap: 10, paddingTop: 4 }}>
        <h2 id="t-pastas" className="rotulo" style={{ margin: 0 }}>
          Pastas
        </h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0,1fr))", gap: 8 }}>
          {PASTAS.map((p) => {
            const ativa = filtro === p.id;
            return (
              <button
                key={p.id}
                aria-pressed={ativa}
                onClick={() => setFiltro(ativa ? null : p.id)}
                className="cartao linha"
                style={{
                  padding: "11px 14px",
                  minHeight: 48,
                  textAlign: "left",
                  borderColor: ativa ? "var(--ouro)" : undefined,
                  background: ativa ? "var(--ouro-veu)" : undefined,
                  color: "var(--texto)",
                }}
              >
                <span style={{ color: "var(--ouro)", display: "flex" }}>
                  <IconePasta tamanho={18} />
                </span>
                <span style={{ flex: 1, fontSize: 14, fontWeight: 600 }}>{p.nome}</span>
                <span className="secundario" style={{ fontSize: 12 }}>
                  {mensagens ? contagem(p.id) : ""}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <section aria-labelledby="t-lista" style={{ display: "flex", flexDirection: "column", gap: 10, paddingTop: 4 }}>
        <div className="linha entre">
          <h2 id="t-lista" className="rotulo" style={{ margin: 0 }}>
            {filtro ? `Mensagens · ${nomePasta(filtro)}` : "Minhas mensagens"}
          </h2>
          {filtro && (
            <button className="botao-fantasma" style={{ minHeight: 32, padding: 0, fontSize: 13 }} onClick={() => setFiltro(null)}>
              Ver todas
            </button>
          )}
        </div>

        {mensagens === null ? (
          <p className="secundario">Carregando…</p>
        ) : visiveis.length === 0 ? (
          <div className="cartao vazio" style={{ borderStyle: "dashed" }}>
            <p style={{ margin: 0, fontWeight: 600 }}>
              {filtro ? `Nenhuma mensagem em ${nomePasta(filtro)} ainda.` : "Nenhuma mensagem ainda."}
            </p>
            <p className="secundario" style={{ margin: 0, fontSize: 13, lineHeight: 1.45 }}>
              Toque em “Nova mensagem” para montar seu esboço: título, texto, proposição, divisões e conclusão.
            </p>
            {!filtro && mensagens.length === 0 && (
              <button className="pilula" onClick={() => novaMensagem(true)} disabled={criando}>
                Ver um exemplo pronto (Rm 12:1-2)
              </button>
            )}
          </div>
        ) : (
          <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: 10 }}>
            {visiveis.map((m) => (
              <li key={m.id}>
                <Link href={`/mensagem?id=${m.id}`} className="cartao" style={{ padding: "13px 15px" }}>
                  <span className="linha entre" style={{ gap: 8, alignItems: "baseline" }}>
                    <span style={{ fontSize: 15, fontWeight: 600, minWidth: 0, overflowWrap: "anywhere" }}>
                      {m.titulo || "Mensagem sem título"}
                    </span>
                    <span className="secundario" style={{ fontSize: 12, whiteSpace: "nowrap" }}>
                      {m.textoBase || formatarAtualizado(m.atualizadoEm)}
                    </span>
                  </span>
                  <span className="linha" style={{ gap: 6, marginTop: 7 }}>
                    <span className="etiqueta ouro">{nomeTipo(m.tipo)}</span>
                    <span className="etiqueta">{nomePasta(m.pasta)}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
