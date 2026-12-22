"use client";

import { useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import type { MensagemTelao, Slide } from "@/lib/pregacao";
import { abrirCanalTelao, gerarCodigoTelao, telaoRemotoDisponivel, type CanalTelao } from "@/lib/canal-telao";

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

const CHAVE_MEU_CODIGO = "kerigma:telao-meu-codigo";

export function Telao() {
  const [slide, setSlide] = useState<Slide | null>(null);
  const [preto, setPreto] = useState(false);
  const [controles, setControles] = useState(true);
  const [codigo, setCodigo] = useState<string | null>(null);
  const [qr, setQr] = useState("");
  const [mostrarQr, setMostrarQr] = useState(false);
  const esconder = useRef<ReturnType<typeof setTimeout> | null>(null);
  const canal = useRef<CanalTelao | null>(null);

  // Código deste telão (continua o mesmo se a página for recarregada)
  useEffect(() => {
    if (!telaoRemotoDisponivel) return;
    let c = sessionStorage.getItem(CHAVE_MEU_CODIGO);
    if (!c) {
      c = gerarCodigoTelao();
      sessionStorage.setItem(CHAVE_MEU_CODIGO, c);
    }
    setCodigo(c);
    QRCode.toDataURL(`${location.origin}/conectar?c=${c}`, {
      margin: 1,
      width: 480,
      color: { dark: "#070E2A", light: "#F7F1E1" },
    }).then(setQr);
  }, []);

  useEffect(() => {
    if (telaoRemotoDisponivel && !codigo) return;
    const c = abrirCanalTelao(codigo, (d) => {
      if (d.tipo === "slide") {
        setSlide(d.slide);
        setPreto(d.preto);
        setMostrarQr(false);
      } else if (d.tipo === "ola" && d.de === "pulpito") {
        // Um púlpito chegou: responde para ele saber que o telão está aqui.
        c.enviar({ tipo: "ola", de: "telao" });
      }
    });
    canal.current = c;
    const ola = () => c.enviar({ tipo: "ola", de: "telao" });
    ola();
    const t = setInterval(ola, 2500);
    const fim = () => c.enviar({ tipo: "fim" });
    window.addEventListener("pagehide", fim);
    return () => {
      clearInterval(t);
      window.removeEventListener("pagehide", fim);
      fim();
      c.fechar();
      canal.current = null;
    };
  }, [codigo]);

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

  const convite = (
    <div className="convite-telao">
      {qr && <img src={qr} alt={`QR Code para ligar o púlpito a este telão. Código ${codigo}`} className="qr-telao" />}
      <div style={{ display: "flex", flexDirection: "column", gap: "1.6vh", textAlign: "left", maxWidth: "52ch" }}>
        <div className="logo" style={{ fontSize: "6vh", letterSpacing: "0.8vh" }}>
          KERIGMA
        </div>
        {codigo ? (
          <>
            <p style={{ fontSize: "2.8vh", margin: 0, lineHeight: 1.4 }}>
              Aponte a câmera do celular ou tablet para o QR Code, <br />
              ou no Kerigma toque em <b>Pregar → Telão</b> e digite o código:
            </p>
            <div className="codigo-telao" aria-label={`Código ${codigo.split("").join(" ")}`}>
              {codigo}
            </div>
          </>
        ) : (
          <p style={{ fontSize: "2.6vh", margin: 0 }}>Aguardando a pregação… Abra o modo pregação neste mesmo navegador.</p>
        )}
      </div>
    </div>
  );

  return (
    <main className={`telao${preto ? " preto" : ""}`} onDoubleClick={telaCheia}>
      <div className={`telao-controles${controles ? "" : " escondido"}`}>
        {codigo && slide && (
          <button type="button" className="botao-contorno" onClick={() => setMostrarQr((v) => !v)}>
            {mostrarQr ? "Voltar ao slide" : `Código ${codigo}`}
          </button>
        )}
        <button type="button" className="botao-contorno" onClick={telaCheia}>
          Tela cheia
        </button>
      </div>

      {slide && !mostrarQr ? (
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
        convite
      )}
    </main>
  );
}
