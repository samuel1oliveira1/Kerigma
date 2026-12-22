"use client";

import { useState } from "react";
import { novaPasta, type Mensagem, type Pasta, type PastaInfo } from "@/lib/sermao";
import { IconeDescer, IconeLixeira, IconeMais, IconePasta, IconeSubir } from "./Icones";

const SUGESTOES = ["Espírito Santo", "Renovo", "Depressão e ansiedade", "Família", "Missões", "Santa Ceia", "Batismo", "Casamentos", "Funerais", "Datas especiais"];

export function SecaoPastas({
  pastas,
  mensagens,
  filtro,
  aoFiltrar,
  aoSalvar,
  aoMover,
}: {
  pastas: PastaInfo[];
  mensagens: Mensagem[] | null;
  filtro: Pasta | null;
  aoFiltrar: (p: Pasta | null) => void;
  aoSalvar: (lista: PastaInfo[]) => Promise<void>;
  /** Passa as mensagens de uma pasta apagada para outra. */
  aoMover: (de: Pasta, para: Pasta) => Promise<void>;
}) {
  const [editando, setEditando] = useState(false);
  const [criando, setCriando] = useState(false);
  const contagem = (p: Pasta) => (mensagens ?? []).filter((m) => m.pasta === p).length;
  const conhecidas = new Set(pastas.map((p) => p.id));
  const semPasta = (mensagens ?? []).filter((m) => !conhecidas.has(m.pasta)).length;

  return (
    <section aria-labelledby="t-pastas" style={{ display: "flex", flexDirection: "column", gap: 10, paddingTop: 4 }}>
      <div className="linha entre">
        <h2 id="t-pastas" className="rotulo" style={{ margin: 0 }}>
          Pastas
        </h2>
        <button className="botao-fantasma" style={{ minHeight: 32, fontSize: 13 }} onClick={() => setEditando(true)}>
          Organizar
        </button>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))", gap: 8 }}>
        {pastas.map((p) => (
          <BotaoPasta key={p.id} nome={p.nome} n={mensagens ? contagem(p.id) : null} ativa={filtro === p.id} aoClicar={() => aoFiltrar(filtro === p.id ? null : p.id)} />
        ))}
        {semPasta > 0 && <BotaoPasta nome="Sem pasta" n={semPasta} ativa={filtro === "__sem"} aoClicar={() => aoFiltrar(filtro === "__sem" ? null : "__sem")} />}
        <button className="cartao linha pasta-nova" onClick={() => setCriando(true)}>
          <IconeMais tamanho={16} /> Nova pasta
        </button>
      </div>

      {criando && (
        <NovaPasta
          existentes={pastas}
          aoCriar={async (nome) => {
            const p = novaPasta(nome);
            await aoSalvar([...pastas, p]);
            setCriando(false);
            aoFiltrar(p.id);
          }}
          aoFechar={() => setCriando(false)}
        />
      )}
      {editando && (
        <OrganizarPastas
          pastas={pastas}
          contagem={contagem}
          aoSalvar={aoSalvar}
          aoMover={aoMover}
          aoFechar={() => setEditando(false)}
          aoApagada={(id) => filtro === id && aoFiltrar(null)}
        />
      )}
    </section>
  );
}

function BotaoPasta({ nome, n, ativa, aoClicar }: { nome: string; n: number | null; ativa: boolean; aoClicar: () => void }) {
  return (
    <button
      aria-pressed={ativa}
      onClick={aoClicar}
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
      <span style={{ flex: 1, fontSize: 14, fontWeight: 600, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{nome}</span>
      <span className="secundario" style={{ fontSize: 12 }}>
        {n ?? ""}
      </span>
    </button>
  );
}

export function NovaPasta({
  existentes,
  aoCriar,
  aoFechar,
}: {
  existentes: PastaInfo[];
  aoCriar: (nome: string) => Promise<void>;
  aoFechar: () => void;
}) {
  const [nome, setNome] = useState("");
  const [erro, setErro] = useState("");
  const repetida = (n: string) => existentes.some((p) => p.nome.trim().toLowerCase() === n.trim().toLowerCase());
  const criar = async (n: string) => {
    if (!n.trim()) return;
    if (repetida(n)) return setErro("Já existe uma pasta com esse nome.");
    try {
      await aoCriar(n.trim().slice(0, 40));
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível criar a pasta.");
    }
  };
  return (
    <div className="fundo-modal" onClick={aoFechar}>
      <form
        className="folha-formulario"
        role="dialog"
        aria-modal="true"
        aria-label="Nova pasta"
        onClick={(e) => e.stopPropagation()}
        onSubmit={(e) => {
          e.preventDefault();
          criar(nome);
        }}
      >
        <div className="linha entre">
          <h2 className="titulo" style={{ fontSize: 18, margin: 0 }}>
            Nova pasta
          </h2>
          <button type="button" className="botao-icone" aria-label="Fechar" onClick={aoFechar}>
            ✕
          </button>
        </div>
        <input className="campo" autoFocus aria-label="Nome da pasta" placeholder="Ex.: Espírito Santo, Renovo, Família" maxLength={40} value={nome} onChange={(e) => (setNome(e.target.value), setErro(""))} />
        {erro && (
          <p className="aviso erro" style={{ margin: 0 }}>
            {erro}
          </p>
        )}
        <button className="botao-ouro" disabled={!nome.trim()}>
          Criar pasta
        </button>
        <span className="rotulo" style={{ fontSize: 11 }}>
          Sugestões
        </span>
        <div className="linha" style={{ gap: 6, flexWrap: "wrap" }}>
          {SUGESTOES.filter((s) => !repetida(s)).map((s) => (
            <button key={s} type="button" className="pilula" onClick={() => criar(s)}>
              {s}
            </button>
          ))}
        </div>
      </form>
    </div>
  );
}

function OrganizarPastas({
  pastas,
  contagem,
  aoSalvar,
  aoMover,
  aoFechar,
  aoApagada,
}: {
  pastas: PastaInfo[];
  contagem: (p: Pasta) => number;
  aoSalvar: (lista: PastaInfo[]) => Promise<void>;
  aoMover: (de: Pasta, para: Pasta) => Promise<void>;
  aoFechar: () => void;
  aoApagada: (id: Pasta) => void;
}) {
  const [lista, setLista] = useState(pastas);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");

  const trocar = (i: number, j: number) => {
    if (j < 0 || j >= lista.length) return;
    const l = [...lista];
    [l[i], l[j]] = [l[j], l[i]];
    setLista(l);
  };

  const apagar = async (p: PastaInfo) => {
    const n = contagem(p.id);
    const resto = lista.filter((x) => x.id !== p.id);
    if (resto.length === 0) return setErro("Deixe pelo menos uma pasta.");
    if (n > 0) {
      if (!confirm(`A pasta “${p.nome}” tem ${n} mensage${n > 1 ? "ns" : "m"}. Apagar a pasta e passar as mensagens para “${resto[0].nome}”? Nenhuma mensagem será apagada.`)) return;
      setOcupado(true);
      try {
        await aoMover(p.id, resto[0].id);
      } finally {
        setOcupado(false);
      }
    } else if (!confirm(`Apagar a pasta “${p.nome}”?`)) return;
    setLista(resto);
    await aoSalvar(resto.map((x) => ({ ...x, nome: x.nome.trim() || "Sem nome" })));
    aoApagada(p.id);
  };

  const salvar = async () => {
    setErro("");
    const limpa = lista.map((x) => ({ ...x, nome: x.nome.trim().slice(0, 40) }));
    if (limpa.some((x) => !x.nome)) return setErro("Dê um nome para cada pasta.");
    setOcupado(true);
    try {
      await aoSalvar(limpa);
      aoFechar();
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível salvar.");
    } finally {
      setOcupado(false);
    }
  };

  return (
    <div className="fundo-modal" onClick={aoFechar}>
      <div className="folha-formulario" role="dialog" aria-modal="true" aria-label="Organizar pastas" onClick={(e) => e.stopPropagation()}>
        <div className="linha entre">
          <h2 className="titulo" style={{ fontSize: 18, margin: 0 }}>
            Organizar pastas
          </h2>
          <button type="button" className="botao-icone" aria-label="Fechar" onClick={aoFechar}>
            ✕
          </button>
        </div>
        <p className="secundario" style={{ margin: 0, fontSize: 13 }}>
          Mude o nome, a ordem ou apague. As mensagens nunca são apagadas junto com a pasta.
        </p>
        {lista.map((p, i) => (
          <div key={p.id} className="linha" style={{ gap: 6 }}>
            <input
              className="campo"
              style={{ flex: 1, minWidth: 0 }}
              aria-label={`Nome da pasta ${i + 1}`}
              maxLength={40}
              value={p.nome}
              onChange={(e) => setLista(lista.map((x) => (x.id === p.id ? { ...x, nome: e.target.value } : x)))}
            />
            <button type="button" className="botao-icone" aria-label={`Subir ${p.nome}`} disabled={i === 0} onClick={() => trocar(i, i - 1)}>
              <IconeSubir tamanho={16} />
            </button>
            <button type="button" className="botao-icone" aria-label={`Descer ${p.nome}`} disabled={i === lista.length - 1} onClick={() => trocar(i, i + 1)}>
              <IconeDescer tamanho={16} />
            </button>
            <button type="button" className="botao-icone" aria-label={`Apagar ${p.nome}`} disabled={ocupado} onClick={() => apagar(p)} style={{ color: "var(--perigo)" }}>
              <IconeLixeira tamanho={16} />
            </button>
          </div>
        ))}
        {erro && (
          <p className="aviso erro" style={{ margin: 0 }}>
            {erro}
          </p>
        )}
        <button className="botao-ouro" onClick={salvar} disabled={ocupado}>
          Salvar
        </button>
      </div>
    </div>
  );
}
