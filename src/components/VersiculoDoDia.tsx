"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { formatarReferencia, lerReferencia, textoDosVersiculos } from "@/lib/biblia";
import { versiculoDoDia } from "@/lib/versiculos";

export function VersiculoDoDia() {
  const [dia] = useState(() => versiculoDoDia());
  const ref = lerReferencia(dia.ref);
  const [texto, setTexto] = useState("");
  const [copiado, setCopiado] = useState(false);

  useEffect(() => {
    if (!ref) return;
    textoDosVersiculos(ref)
      .then((t) => setTexto(t.charAt(0).toUpperCase() + t.slice(1)))
      .catch(() => setTexto(""));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dia.ref]);

  if (!ref) return null;
  const nomeRef = formatarReferencia(ref);

  const compartilhar = async () => {
    const msg = `“${texto}” (${nomeRef})\n\n${dia.convite}`;
    try {
      if (navigator.share) await navigator.share({ text: msg });
      else {
        await navigator.clipboard.writeText(msg);
        setCopiado(true);
        setTimeout(() => setCopiado(false), 2000);
      }
    } catch {
      /* a pessoa cancelou */
    }
  };

  return (
    <section className="cartao versiculo-dia" aria-labelledby="t-versiculo">
      <h2 id="t-versiculo" className="rotulo" style={{ margin: 0, fontSize: 11 }}>
        Versículo do dia
      </h2>
      <blockquote style={{ margin: 0 }}>
        <p className="texto-versiculo">{texto ? `“${texto}”` : "…"}</p>
        <footer className="ref-versiculo">{nomeRef} · Bíblia Livre</footer>
      </blockquote>
      <p className="secundario" style={{ margin: 0, fontSize: 13, lineHeight: 1.5 }}>
        {dia.convite}
      </p>
      <div className="linha" style={{ gap: 8, flexWrap: "wrap" }}>
        <Link href={`/biblia?ref=${encodeURIComponent(nomeRef)}`} className="pilula">
          Estudar este texto
        </Link>
        <button className="pilula" onClick={compartilhar} disabled={!texto}>
          {copiado ? "Copiado!" : "Compartilhar"}
        </button>
      </div>
    </section>
  );
}
