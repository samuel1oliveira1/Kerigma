"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useExigirSessao } from "@/lib/sessao";
import { formatarDataLicao, type Licao } from "@/lib/licao";
import { IconeEbd, IconeMais } from "@/components/Icones";

function hojeIso() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export default function PaginaEbd() {
  const s = useExigirSessao();
  const [licoes, setLicoes] = useState<Licao[] | null>(null);
  const [erro, setErro] = useState("");

  useEffect(() => {
    if (!s.modo) return;
    s.repo
      .listarLicoes()
      .then(setLicoes)
      .catch((e) => {
        setErro(e instanceof Error ? e.message : "Não foi possível carregar as lições.");
        setLicoes([]);
      });
  }, [s.modo, s.repo]);

  if (s.carregando || !s.modo) return <div className="carregando">Carregando…</div>;

  const hoje = hojeIso();
  // A próxima aula: a lição com data mais próxima a partir de hoje.
  const proxima = (licoes ?? []).filter((l) => l.data && l.data >= hoje).sort((a, b) => a.data!.localeCompare(b.data!))[0];
  const outras = (licoes ?? []).filter((l) => l !== proxima);

  return (
    <main className="app">
      <header>
        <div className="rotulo" style={{ fontSize: 11 }}>
          Escola Bíblica Dominical
        </div>
        <h1 className="titulo" style={{ fontSize: 26 }}>
          Minhas aulas
        </h1>
      </header>

      {proxima && (
        <Link href={`/ebd/aula?id=${proxima.id}`} className="cartao" style={{ borderColor: "var(--ouro)", display: "flex", flexDirection: "column", gap: 6 }}>
          <span className="etiqueta ouro" style={{ alignSelf: "flex-start" }}>
            Próxima aula · {formatarDataLicao(proxima.data)}
          </span>
          <span className="titulo" style={{ fontSize: 20 }}>
            {proxima.numero ? `Lição ${proxima.numero} · ` : ""}
            {proxima.titulo || "Lição sem título"}
          </span>
          {proxima.textoAureoRef && (
            <span className="secundario" style={{ fontSize: 13 }}>
              Texto Áureo: {proxima.textoAureoRef}
              {proxima.leituraRef ? ` · Leitura: ${proxima.leituraRef}` : ""}
            </span>
          )}
          <Progresso l={proxima} />
        </Link>
      )}

      <Link href="/ebd/importar" className="botao-ouro" style={{ minHeight: 52 }}>
        <IconeMais tamanho={18} />
        Nova lição
      </Link>

      {erro && (
        <p className="aviso erro" role="alert" style={{ margin: 0 }}>
          {erro}
        </p>
      )}

      <section aria-labelledby="t-licoes" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <h2 id="t-licoes" className="rotulo" style={{ margin: 0 }}>
          {proxima ? "Outras lições" : "Lições"}
        </h2>
        {licoes === null && <div className="secundario">Carregando…</div>}
        {licoes?.length === 0 && (
          <div className="cartao" style={{ borderStyle: "dashed", display: "flex", flexDirection: "column", gap: 8 }}>
            <span style={{ fontWeight: 600 }}>Nenhuma lição ainda</span>
            <span className="secundario" style={{ fontSize: 13, lineHeight: 1.5 }}>
              Traga a lição da revista (PDF, texto copiado ou link do site Estudantes da Bíblia). O Kerigma separa Texto
              Áureo, leitura, hinos, tópicos, objetivos e perguntas para você preparar a aula.
            </span>
          </div>
        )}
        {outras.map((l) => (
          <Link key={l.id} href={`/ebd/aula?id=${l.id}`} className="cartao linha" style={{ gap: 12 }}>
            <span style={{ color: "var(--ouro)", display: "flex" }}>
              <IconeEbd />
            </span>
            <span style={{ flex: 1, minWidth: 0 }}>
              <span style={{ display: "block", fontWeight: 600 }}>
                {l.numero ? `Lição ${l.numero} · ` : ""}
                {l.titulo || "Lição sem título"}
              </span>
              <span className="secundario" style={{ fontSize: 12 }}>
                {[l.data ? formatarDataLicao(l.data, false) : "", l.trimestre].filter(Boolean).join(" · ") || "Sem data"}
              </span>
            </span>
          </Link>
        ))}
      </section>

      <a
        href="https://www.estudantesdabiblia.com.br/cpad_sumario_geral.htm"
        target="_blank"
        rel="noopener noreferrer"
        className="cartao-suave linha"
        style={{ gap: 12, fontSize: 13 }}
      >
        <span style={{ flex: 1 }}>
          <strong style={{ display: "block", fontSize: 14 }}>Lições online · Estudantes da Bíblia</strong>
          <span className="secundario">Lições da EBD por trimestre. Copie o link da lição e cole em “Nova lição”.</span>
        </span>
        <span aria-hidden="true">↗</span>
      </a>
    </main>
  );
}

function Progresso({ l }: { l: Licao }) {
  const notas = l.topicos.filter((t) => t.nota.trim()).length;
  const levar = l.levar.filter((i) => i.ok).length;
  const partes = [
    l.topicos.length ? `${notas} de ${l.topicos.length} tópicos anotados` : "",
    l.dinamica.descricao.trim() ? "dinâmica pronta" : "",
    l.levar.length ? `levar: ${levar}/${l.levar.length}` : "",
  ].filter(Boolean);
  return partes.length ? (
    <span className="secundario" style={{ fontSize: 12 }}>
      {partes.join(" · ")}
    </span>
  ) : null;
}
