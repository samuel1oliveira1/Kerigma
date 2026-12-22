"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSessao } from "@/lib/sessao";
import { PRECOS, formatarPreco, type Plano } from "@/lib/acesso";
import { chamarAssinatura } from "@/lib/assinatura-cliente";

const VANTAGENS = [
  "Editor de sermões com a estrutura da Homilética",
  "Estudo do texto: Bíblia, palavras originais e comentários",
  "Modo pregação com cronômetro e telão por QR Code",
  "Preparo das aulas da EBD a partir da sua revista",
  "Agenda de convites e compromissos",
  "Tudo guardado na nuvem, em qualquer aparelho",
];

export default function Assinar() {
  const s = useSessao();
  const router = useRouter();
  const [plano, setPlano] = useState<Plano>("anual");
  const [email, setEmail] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");

  useEffect(() => {
    if (!s.carregando && !s.modo) router.replace("/entrar");
  }, [s.carregando, s.modo, router]);
  useEffect(() => {
    if (s.email && !email) setEmail(s.email);
  }, [s.email, email]);

  if (s.carregando || !s.modo) return <div className="carregando">Carregando…</div>;

  const sit = s.situacao;
  const economia = Math.round((1 - PRECOS.anual / (PRECOS.mensal * 12)) * 100);

  const assinar = async () => {
    setErro("");
    setEnviando(true);
    try {
      const { url } = await chamarAssinatura<{ url: string }>("POST", { plano, email: email.trim() });
      window.location.href = url;
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível abrir o pagamento.");
      setEnviando(false);
    }
  };

  return (
    <main className="app" style={{ gap: 16 }}>
      <header style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        <div className="logo" style={{ fontSize: 22 }}>
          KERIGMA
        </div>
        <h1 className="titulo" style={{ fontSize: 24 }}>
          {sit?.tipo === "vencido"
            ? sit.motivo === "teste"
              ? "Seus 7 dias grátis terminaram"
              : "Sua assinatura venceu"
            : "Assine o Kerigma"}
        </h1>
        <p className="secundario" style={{ margin: 0, lineHeight: 1.5 }}>
          {sit?.tipo === "vencido"
            ? "Suas mensagens e aulas continuam guardadas. Assine para continuar preparando e pregando com o Kerigma."
            : sit?.tipo === "teste"
              ? `Você ainda tem ${sit.dias} dia${sit.dias > 1 ? "s" : ""} grátis. Assine quando quiser, sem perder nada.`
              : "Continue preparando e pregando com o Kerigma."}
        </p>
      </header>

      <ul className="cartao lista-vantagens">
        {VANTAGENS.map((v) => (
          <li key={v}>{v}</li>
        ))}
      </ul>

      <div className="planos" role="radiogroup" aria-label="Plano">
        {(["anual", "mensal"] as Plano[]).map((p) => (
          <button
            key={p}
            type="button"
            role="radio"
            aria-checked={plano === p}
            className={`plano${plano === p ? " escolhido" : ""}`}
            onClick={() => setPlano(p)}
          >
            {p === "anual" && economia > 0 && <span className="selo-economia">Economize {economia}%</span>}
            <span className="rotulo" style={{ fontSize: 11 }}>
              {p === "anual" ? "Anual" : "Mensal"}
            </span>
            <span className="preco">{formatarPreco(PRECOS[p])}</span>
            <span className="secundario" style={{ fontSize: 12 }}>
              {p === "anual" ? `por ano · ${formatarPreco(PRECOS.anual / 12)}/mês` : "por mês"}
            </span>
          </button>
        ))}
      </div>

      <label style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        <span className="rotulo">E-mail da sua conta do Mercado Pago</span>
        <input className="campo" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" inputMode="email" />
        <span className="secundario" style={{ fontSize: 12, lineHeight: 1.4 }}>
          Use o mesmo e-mail com que você entra no Mercado Pago. O pagamento é no cartão de crédito, renovado
          automaticamente. Você pode cancelar quando quiser.
        </span>
      </label>

      {erro && (
        <p className="aviso erro" role="alert" style={{ margin: 0 }}>
          {erro}
        </p>
      )}

      <button className="botao-ouro" style={{ minHeight: 54 }} onClick={assinar} disabled={enviando || !email}>
        {enviando ? "Abrindo o Mercado Pago…" : `Assinar plano ${plano} · ${formatarPreco(PRECOS[plano])}`}
      </button>

      <div className="linha entre">
        {sit?.tipo !== "vencido" ? (
          <Link href="/" className="botao-fantasma">
            Agora não
          </Link>
        ) : (
          <span />
        )}
        <Link href="/conta" className="botao-fantasma">
          Minha conta
        </Link>
      </div>
    </main>
  );
}
