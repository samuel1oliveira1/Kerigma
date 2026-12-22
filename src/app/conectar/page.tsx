"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { guardarCodigoLigado, normalizarCodigo } from "@/lib/canal-telao";

// Aberta pela câmera ao ler o QR Code do telão: liga este aparelho ao telão e volta à pregação.
function Conectar() {
  const params = useSearchParams();
  const codigo = normalizarCodigo(params.get("c") ?? "");
  const [voltar, setVoltar] = useState<string | null>(null);

  useEffect(() => {
    if (codigo.length !== 6) return;
    guardarCodigoLigado(codigo);
    const ultimo = localStorage.getItem("kerigma:ultimo-pulpito");
    if (ultimo?.startsWith("/pregar?")) setVoltar(ultimo);
  }, [codigo]);

  if (codigo.length !== 6)
    return (
      <main className="app">
        <p className="aviso erro">Código do telão inválido. Leia o QR Code de novo.</p>
      </main>
    );

  return (
    <main className="app" style={{ justifyContent: "center", gap: 16 }}>
      <div className="cartao" style={{ display: "flex", flexDirection: "column", gap: 12, textAlign: "center" }}>
        <span className="selo-ok" style={{ alignSelf: "center", width: 40, height: 40, borderRadius: 20, fontSize: 20 }} aria-hidden="true">
          ✓
        </span>
        <h1 className="titulo" style={{ fontSize: 22 }}>
          Telão {codigo} ligado
        </h1>
        <p className="secundario" style={{ margin: 0, fontSize: 14, lineHeight: 1.5 }}>
          Agora é só abrir a pregação ou a aula. Cada vez que você passar de tópico, o telão acompanha.
        </p>
        {voltar && (
          <Link href={voltar} className="botao-ouro">
            Voltar para a pregação
          </Link>
        )}
        <Link href="/pregar" className={voltar ? "botao-contorno" : "botao-ouro"}>
          Escolher uma mensagem
        </Link>
        <Link href="/ebd" className="botao-contorno">
          Dar uma aula da EBD
        </Link>
      </div>
    </main>
  );
}

export default function Pagina() {
  return (
    <Suspense fallback={<div className="carregando">Ligando ao telão…</div>}>
      <Conectar />
    </Suspense>
  );
}
