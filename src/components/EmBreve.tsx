"use client";

import Link from "next/link";
import { useExigirSessao } from "@/lib/sessao";

/** Página provisória para as telas das próximas etapas. */
export function EmBreve({ titulo, descricao }: { titulo: string; descricao: string }) {
  const s = useExigirSessao();
  if (s.carregando || !s.modo) return <div className="carregando">Carregando…</div>;
  return (
    <main className="app">
      <div className="logo">KERIGMA</div>
      <div style={{ paddingTop: 24, display: "flex", flexDirection: "column", gap: 12 }}>
        <span className="rotulo">Em preparo</span>
        <h1 className="titulo" style={{ fontSize: 26 }}>
          {titulo}
        </h1>
        <p className="secundario" style={{ margin: 0, lineHeight: 1.5 }}>
          {descricao}
        </p>
        <Link href="/" className="botao-contorno" style={{ alignSelf: "flex-start", marginTop: 8 }}>
          Voltar para as mensagens
        </Link>
      </div>
    </main>
  );
}
