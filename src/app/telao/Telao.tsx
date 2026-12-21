"use client";

import { useEffect, useRef, useState } from "react";
import { CANAL_TELAO, type MensagemTelao, type Slide } from "@/lib/pregacao";

// Tamanho da letra conforme a quantidade de texto, para caber na projeção.
function tamanhoTitulo(t: string, comCorpo: boolean) {
  const n = t.length;
  const base = n < 24 ? 10 : n < 48 ? 8 : n < 90 ? 6.2 : n < 160 ? 5 : 4;
  return `${comCorpo ? Math.min(base, 6) : base}vh`;
}
function tamanhoCorpo(t: string) {
  const n = t.length;
  return `${n < 200 ? 4.6 : n < 400 ? 3.8 : n < 700 ? 3.2 : n < 1100 ? 2.6 : 2.1}vh`;
}

export function Telao() {
  const [slide, setSlide] = useState<Slide | null>(null);
  const [preto, setPreto] = useState(false);
  const [semCanal, setSemCanal] = useState(false);
  const [controles, setControles] = useState(true);
  const esconder = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (typeof BroadcastChannel === "undefined") {
      setSemCanal(true);
      return;
    }
    const c = new BroadcastChannel(CANAL_TELAO);
    c.onmessage = (ev: MessageEvent<MensagemTelao>) => {
      const d = ev.data;
      if (d?.tipo === "slide") {
        setSlide(d.slide);
        setPreto(d.preto);
      } else if (d?.tipo === "ola") {
        // O púlpito acabou de abrir: avisa que o telão está aqui.
        c.postMessage({ tipo: "ola" } satisfies MensagemTelao);
      }
    };
    const ola = () => c.postMessage({ tipo: "ola" } satisfies MensagemTelao);
    ola();
    const t = setInterval(ola, 2500);
    const fim = () => c.postMessage({ tipo: "fim" } satisfies MensagemTelao);
    window.addEventListener("pagehide", fim);
    return () => {
      clearInterval(t);
      window.removeEventListener("pagehide", fim);
      fim();
      c.close();
    };
  }, []);

  // Botões somem depois de alguns segundos sem mexer o mouse.
  useEffect(() => {
    const mostrar = () => {
      setControles(true);
      if (esconder.current) clearTimeout(esconder.current);
      esconder.current = setTimeout(() => setControles(false), 3000);
    };
    mostrar();
    window.addEventListener("pointermove", mostrar);
    window.addEventListener("pointerdown", mostrar);
    return () => {
      window.removeEventListener("pointermove", mostrar);
      window.removeEventListener("pointerdown", mostrar);
      if (esconder.current) clearTimeout(esconder.current);
    };
  }, []);

  const telaCheia = () => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else document.documentElement.requestFullscreen?.().catch(() => {});
  };

  return (
    <main className={`telao${preto ? " preto" : ""}`} onDoubleClick={telaCheia}>
      <div className={`telao-controles${controles ? "" : " escondido"}`}>
        <button type="button" className="botao-contorno" onClick={telaCheia}>
          Tela cheia
        </button>
      </div>

      {slide ? (
        <>
          <h1 className="telao-titulo" style={{ fontSize: tamanhoTitulo(slide.titulo, !!slide.corpo), margin: 0 }}>
            {slide.titulo}
          </h1>
          {slide.corpo && (
            <p className="telao-corpo" style={{ fontSize: tamanhoCorpo(slide.corpo), margin: 0 }}>
              {slide.corpo}
            </p>
          )}
          {slide.ref && <div className="telao-ref">{slide.ref}</div>}
        </>
      ) : (
        <>
          <div className="logo" style={{ fontSize: "8vh", letterSpacing: "1vh" }}>
            KERIGMA
          </div>
          <p className="secundario" style={{ fontSize: "2.6vh", margin: 0, cursor: "default" }}>
            {semCanal
              ? "Este navegador não consegue ligar o telão ao púlpito."
              : "Aguardando a pregação… Abra o modo pregação neste mesmo navegador."}
          </p>
        </>
      )}
    </main>
  );
}
