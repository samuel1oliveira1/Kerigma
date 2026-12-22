"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { useExigirSessao } from "@/lib/sessao";
import { TIPOS_COMPROMISSO, novoCompromisso, type Compromisso, type Mensagem } from "@/lib/sermao";
import type { Licao } from "@/lib/licao";
import { TextoCrescente } from "@/components/TextoCrescente";
import { IconeLixeira, IconeMais } from "@/components/Icones";

const MESES = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
const SEMANA = ["D", "S", "T", "Q", "Q", "S", "S"];

const doisDigitos = (n: number) => String(n).padStart(2, "0");
const chaveDia = (d: Date) => `${d.getFullYear()}-${doisDigitos(d.getMonth() + 1)}-${doisDigitos(d.getDate())}`;
const hora = (iso: string) => {
  const d = new Date(iso);
  return `${doisDigitos(d.getHours())}h${doisDigitos(d.getMinutes())}`;
};
const nomeTipo = (t: Compromisso["tipo"]) => TIPOS_COMPROMISSO.find((x) => x.id === t)?.nome ?? "";

function diaPorExtenso(chave: string) {
  const [a, m, d] = chave.split("-").map(Number);
  const data = new Date(a, m - 1, d);
  const s = data.toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" });
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** Link para colocar o compromisso no Google Agenda do celular. */
function linkGoogleAgenda(c: Compromisso) {
  const ini = new Date(c.inicio);
  const fim = new Date(ini.getTime() + 2 * 3600 * 1000);
  const f = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const p = new URLSearchParams({
    action: "TEMPLATE",
    text: `${nomeTipo(c.tipo)}: ${c.titulo || "Compromisso"}`,
    dates: `${f(ini)}/${f(fim)}`,
    location: c.local,
    details: [c.contato && `Contato: ${c.contato}`, c.observacoes].filter(Boolean).join("\n"),
  });
  return `https://calendar.google.com/calendar/render?${p.toString()}`;
}

function Agenda() {
  const s = useExigirSessao();
  const params = useSearchParams();
  const hoje = chaveDia(new Date());
  const [lista, setLista] = useState<Compromisso[] | null>(null);
  const [mensagens, setMensagens] = useState<Mensagem[]>([]);
  const [licoes, setLicoes] = useState<Licao[]>([]);
  const [mes, setMes] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const [diaSel, setDiaSel] = useState(hoje);
  const [editando, setEditando] = useState<Compromisso | null>(null);
  const [erro, setErro] = useState("");

  const carregar = useCallback(async () => {
    try {
      const [c, m, l] = await Promise.all([s.repo.listarCompromissos(), s.repo.listarMensagens(), s.repo.listarLicoes()]);
      setLista(c);
      setMensagens(m);
      setLicoes(l);
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível carregar a agenda.");
      setLista([]);
    }
  }, [s.repo]);

  useEffect(() => {
    if (s.modo) carregar();
  }, [s.modo, carregar]);

  // Atalho: /agenda?nova=1&mensagem=<id> (vindo do editor)
  useEffect(() => {
    if (!lista || params.get("nova") !== "1") return;
    const d = new Date();
    d.setDate(d.getDate() + ((7 - d.getDay()) % 7 || 7));
    d.setHours(19, 0, 0, 0);
    setEditando(novoCompromisso({ inicio: d.toISOString(), mensagemId: params.get("mensagem") }));
    window.history.replaceState(null, "", "/agenda");
  }, [lista, params]);

  const porDia = useMemo(() => {
    const m = new Map<string, Compromisso[]>();
    for (const c of lista ?? []) {
      const k = chaveDia(new Date(c.inicio));
      m.set(k, [...(m.get(k) ?? []), c]);
    }
    return m;
  }, [lista]);

  if (s.carregando || !s.modo) return <div className="carregando">Carregando…</div>;

  // Grade do mês: começa no domingo da primeira semana
  const primeiro = new Date(mes);
  const inicioGrade = new Date(primeiro);
  inicioGrade.setDate(1 - primeiro.getDay());
  const dias = Array.from({ length: 42 }, (_, i) => {
    const d = new Date(inicioGrade);
    d.setDate(inicioGrade.getDate() + i);
    return d;
  });
  const ultimaSemanaUsada = dias.slice(35).some((d) => d.getMonth() === mes.getMonth()) ? 42 : 35;

  const doDia = porDia.get(diaSel) ?? [];
  const proximos = (lista ?? []).filter((c) => c.inicio >= new Date().toISOString()).slice(0, 8);

  const novoNoDia = () => {
    const [a, m, d] = diaSel.split("-").map(Number);
    setEditando(novoCompromisso({ inicio: new Date(a, m - 1, d, 19, 0).toISOString() }));
  };

  const salvar = async (c: Compromisso) => {
    try {
      await s.repo.salvarCompromisso(c);
      setEditando(null);
      setDiaSel(chaveDia(new Date(c.inicio)));
      const d = new Date(c.inicio);
      setMes(new Date(d.getFullYear(), d.getMonth(), 1));
      await carregar();
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível salvar.");
    }
  };
  const excluir = async (c: Compromisso) => {
    if (!confirm("Excluir este compromisso?")) return;
    await s.repo.excluirCompromisso(c.id);
    setEditando(null);
    await carregar();
  };

  return (
    <main className="app" style={{ gap: 14 }}>
      <header className="linha entre">
        <div>
          <div className="rotulo" style={{ fontSize: 11 }}>
            Convites e aulas
          </div>
          <h1 className="titulo" style={{ fontSize: 26 }}>
            Agenda
          </h1>
        </div>
        <button className="botao-ouro" onClick={novoNoDia} style={{ minHeight: 44 }}>
          <IconeMais tamanho={16} /> Novo
        </button>
      </header>

      {erro && (
        <p className="aviso erro" role="alert" style={{ margin: 0 }}>
          {erro}
        </p>
      )}

      <section className="cartao calendario" aria-label="Calendário">
        <div className="linha entre">
          <button className="botao-icone" aria-label="Mês anterior" onClick={() => setMes(new Date(mes.getFullYear(), mes.getMonth() - 1, 1))}>
            ‹
          </button>
          <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600 }} aria-live="polite">
            {MESES[mes.getMonth()]} de {mes.getFullYear()}
          </h2>
          <button className="botao-icone" aria-label="Próximo mês" onClick={() => setMes(new Date(mes.getFullYear(), mes.getMonth() + 1, 1))}>
            ›
          </button>
        </div>
        <div className="grade-calendario" role="grid">
          {SEMANA.map((d, i) => (
            <span key={i} className="dia-semana" aria-hidden="true">
              {d}
            </span>
          ))}
          {dias.slice(0, ultimaSemanaUsada).map((d) => {
            const k = chaveDia(d);
            const itens = porDia.get(k) ?? [];
            const fora = d.getMonth() !== mes.getMonth();
            return (
              <button
                key={k}
                role="gridcell"
                aria-selected={k === diaSel}
                aria-label={`${diaPorExtenso(k)}${itens.length ? `, ${itens.length} compromisso${itens.length > 1 ? "s" : ""}` : ""}`}
                className={`dia${fora ? " fora" : ""}${k === hoje ? " hoje" : ""}${k === diaSel ? " selecionado" : ""}`}
                onClick={() => {
                  setDiaSel(k);
                  if (fora) setMes(new Date(d.getFullYear(), d.getMonth(), 1));
                }}
              >
                {d.getDate()}
                {itens.length > 0 && (
                  <span className="pontos" aria-hidden="true">
                    {itens.slice(0, 3).map((c) => (
                      <i key={c.id} className={`ponto ${c.tipo}`} />
                    ))}
                  </span>
                )}
              </button>
            );
          })}
        </div>
        <button
          className="botao-fantasma"
          style={{ minHeight: 34, fontSize: 13, alignSelf: "center" }}
          onClick={() => {
            const d = new Date();
            setMes(new Date(d.getFullYear(), d.getMonth(), 1));
            setDiaSel(hoje);
          }}
        >
          Hoje
        </button>
      </section>

      <section aria-labelledby="t-dia" style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        <div className="linha entre">
          <h2 id="t-dia" className="rotulo" style={{ margin: 0 }}>
            {diaPorExtenso(diaSel)}
          </h2>
          <button className="pilula" onClick={novoNoDia}>
            <IconeMais tamanho={14} /> Neste dia
          </button>
        </div>
        {doDia.length === 0 && <p className="secundario" style={{ margin: 0, fontSize: 13 }}>Nenhum compromisso neste dia.</p>}
        {doDia.map((c) => (
          <ItemCompromisso key={c.id} c={c} mensagens={mensagens} licoes={licoes} aoEditar={() => setEditando(c)} />
        ))}
      </section>

      <section aria-labelledby="t-prox" style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        <h2 id="t-prox" className="rotulo" style={{ margin: 0 }}>
          Próximos compromissos
        </h2>
        {lista && proximos.length === 0 && (
          <p className="secundario" style={{ margin: 0, fontSize: 13 }}>
            Nada marcado. Quando receber um convite para pregar ou dar aula, toque em “Novo”.
          </p>
        )}
        {proximos.map((c) => (
          <ItemCompromisso key={c.id} c={c} mensagens={mensagens} licoes={licoes} comData aoEditar={() => setEditando(c)} />
        ))}
      </section>

      {editando && (
        <Formulario
          inicial={editando}
          mensagens={mensagens}
          licoes={licoes}
          aoSalvar={salvar}
          aoExcluir={lista?.some((c) => c.id === editando.id) ? () => excluir(editando) : undefined}
          aoFechar={() => setEditando(null)}
        />
      )}
    </main>
  );
}

function ItemCompromisso({
  c,
  mensagens,
  licoes,
  comData,
  aoEditar,
}: {
  c: Compromisso;
  mensagens: Mensagem[];
  licoes: Licao[];
  comData?: boolean;
  aoEditar: () => void;
}) {
  const m = mensagens.find((x) => x.id === c.mensagemId);
  const l = licoes.find((x) => x.id === c.licaoId);
  const d = new Date(c.inicio);
  return (
    <article className="cartao item-agenda">
      <button className="item-agenda-corpo" onClick={aoEditar} aria-label={`Editar ${c.titulo || nomeTipo(c.tipo)}`}>
        <span className={`faixa-tipo ${c.tipo}`} aria-hidden="true" />
        <span style={{ flex: 1, minWidth: 0, textAlign: "left" }}>
          <span className="secundario" style={{ display: "block", fontSize: 12 }}>
            {comData ? `${d.toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: "short" })} · ` : ""}
            {hora(c.inicio)} · {nomeTipo(c.tipo)}
          </span>
          <span style={{ display: "block", fontWeight: 600, fontSize: 15 }}>{c.titulo || nomeTipo(c.tipo)}</span>
          {c.local && (
            <span className="secundario" style={{ display: "block", fontSize: 13 }}>
              {c.local}
            </span>
          )}
        </span>
      </button>
      {(m || l) && (
        <div className="linha" style={{ gap: 8, flexWrap: "wrap" }}>
          {m && (
            <>
              <Link className="pilula" href={`/mensagem?id=${m.id}`}>
                Mensagem: {m.titulo || "sem título"}
              </Link>
              <Link className="pilula" href={`/pregar?m=${m.id}`}>
                Pregar
              </Link>
            </>
          )}
          {l && (
            <>
              <Link className="pilula" href={`/ebd/aula?id=${l.id}`}>
                Aula: {l.titulo || "sem título"}
              </Link>
              <Link className="pilula" href={`/pregar?l=${l.id}`}>
                Dar aula
              </Link>
            </>
          )}
        </div>
      )}
    </article>
  );
}

function Formulario({
  inicial,
  mensagens,
  licoes,
  aoSalvar,
  aoExcluir,
  aoFechar,
}: {
  inicial: Compromisso;
  mensagens: Mensagem[];
  licoes: Licao[];
  aoSalvar: (c: Compromisso) => void;
  aoExcluir?: () => void;
  aoFechar: () => void;
}) {
  const [c, setC] = useState(inicial);
  const d = new Date(c.inicio);
  const [data, setData] = useState(chaveDia(d));
  const [horaTxt, setHoraTxt] = useState(`${doisDigitos(d.getHours())}:${doisDigitos(d.getMinutes())}`);
  const mudar = (p: Partial<Compromisso>) => setC((x) => ({ ...x, ...p }));

  useEffect(() => {
    const fechar = (e: KeyboardEvent) => e.key === "Escape" && aoFechar();
    window.addEventListener("keydown", fechar);
    return () => window.removeEventListener("keydown", fechar);
  }, [aoFechar]);

  const inicioAtual = () => {
    const [a, m, dia] = data.split("-").map(Number);
    const [h, min] = horaTxt.split(":").map(Number);
    const d = new Date(a, m - 1, dia, h || 0, min || 0);
    return Number.isNaN(d.getTime()) ? c.inicio : d.toISOString();
  };
  const salvar = (e: React.FormEvent) => {
    e.preventDefault();
    aoSalvar({ ...c, inicio: inicioAtual() });
  };

  return (
    <div className="fundo-modal" onClick={aoFechar}>
      <form
        className="folha-formulario"
        role="dialog"
        aria-modal="true"
        aria-label={aoExcluir ? "Editar compromisso" : "Novo compromisso"}
        onClick={(e) => e.stopPropagation()}
        onSubmit={salvar}
      >
        <div className="linha entre">
          <h2 className="titulo" style={{ fontSize: 18, margin: 0 }}>
            {aoExcluir ? "Editar compromisso" : "Novo compromisso"}
          </h2>
          <button type="button" className="botao-icone" aria-label="Fechar" onClick={aoFechar}>
            ✕
          </button>
        </div>
        <div className="segmentado" role="radiogroup" aria-label="Tipo de compromisso">
          {TIPOS_COMPROMISSO.map((t) => (
            <button key={t.id} type="button" role="radio" aria-checked={c.tipo === t.id} aria-pressed={c.tipo === t.id} onClick={() => mudar({ tipo: t.id })}>
              {t.nome}
            </button>
          ))}
        </div>
        <input className="campo" aria-label="Título ou tema" placeholder="Ex.: Culto de jovens, Congresso de missões" value={c.titulo} onChange={(e) => mudar({ titulo: e.target.value })} />
        <input className="campo" aria-label="Igreja ou local" placeholder="Igreja / local" value={c.local} onChange={(e) => mudar({ local: e.target.value })} />
        <div style={{ display: "grid", gridTemplateColumns: "1.4fr 1fr", gap: 8 }}>
          <input className="campo" type="date" aria-label="Data" required value={data} onChange={(e) => setData(e.target.value)} />
          <input className="campo" type="time" aria-label="Hora" required value={horaTxt} onChange={(e) => setHoraTxt(e.target.value)} />
        </div>
        <input className="campo" aria-label="Quem convidou" placeholder="Quem convidou / contato" value={c.contato} onChange={(e) => mudar({ contato: e.target.value })} />
        {c.tipo === "aula" ? (
          <select className="campo" aria-label="Lição" value={c.licaoId ?? ""} onChange={(e) => mudar({ licaoId: e.target.value || null })}>
            <option value="">Lição da aula (opcional)</option>
            {licoes.map((l) => (
              <option key={l.id} value={l.id}>
                {l.numero ? `Lição ${l.numero} · ` : ""}
                {l.titulo || "sem título"}
              </option>
            ))}
          </select>
        ) : (
          <select className="campo" aria-label="Mensagem" value={c.mensagemId ?? ""} onChange={(e) => mudar({ mensagemId: e.target.value || null })}>
            <option value="">Mensagem que vou pregar (opcional)</option>
            {mensagens.map((m) => (
              <option key={m.id} value={m.id}>
                {m.titulo || "Mensagem sem título"}
              </option>
            ))}
          </select>
        )}
        <TextoCrescente valor={c.observacoes} aoMudar={(v) => mudar({ observacoes: v })} aria-label="Observações" placeholder="Observações (traje, tempo de pregação, endereço…)" />
        <button className="botao-ouro" style={{ minHeight: 50 }}>
          Salvar
        </button>
        <div className="linha entre">
          <a className="botao-fantasma" style={{ fontSize: 13 }} href={linkGoogleAgenda({ ...c, inicio: inicioAtual() })} target="_blank" rel="noopener noreferrer">
            Pôr no Google Agenda ↗
          </a>
          {aoExcluir && (
            <button type="button" className="botao-fantasma" style={{ color: "var(--perigo)", fontSize: 13 }} onClick={aoExcluir}>
              <IconeLixeira tamanho={16} /> Excluir
            </button>
          )}
        </div>
      </form>
    </div>
  );
}

export default function Pagina() {
  return (
    <Suspense fallback={<div className="carregando">Carregando…</div>}>
      <Agenda />
    </Suspense>
  );
}
