"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSessao } from "@/lib/sessao";
import { PRECOS, PRECO_ANUAL_PIX, formatarPreco, type Plano } from "@/lib/acesso";
import { chamarAssinatura } from "@/lib/assinatura-cliente";
import { PROJETO } from "@/lib/projeto";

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
  const [opcao, setOpcao] = useState<"pix" | "cartao" | "mensal">("pix");
  const plano: Plano = opcao === "mensal" ? "mensal" : "anual";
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
  const economiaPix = Math.round((1 - PRECO_ANUAL_PIX / (PRECOS.mensal * 12)) * 100);
  const OPCOES = [
    {
      id: "pix" as const,
      nome: "Anual no Pix",
      preco: PRECO_ANUAL_PIX,
      selo: economiaPix > 0 ? `Melhor preço · −${economiaPix}%` : "",
      detalhe: <>por ano, à vista · sai {formatarPreco(PRECO_ANUAL_PIX / 12)}/mês</>,
    },
    {
      id: "cartao" as const,
      nome: "Anual no cartão",
      preco: PRECOS.anual,
      selo: "",
      detalhe: <>por ano · em até 12x de {formatarPreco(PRECOS.anual / 12)}</>,
    },
    {
      id: "mensal" as const,
      nome: "Mensal",
      preco: PRECOS.mensal,
      selo: "",
      detalhe: <>todo mês no cartão · não ocupa o limite do ano · encerre quando quiser</>,
    },
  ];

  const assinar = async () => {
    setErro("");
    setEnviando(true);
    try {
      const { url } = await chamarAssinatura<{ url: string }>("POST", { plano, forma: opcao === "pix" ? "pix" : "cartao", email: email.trim() });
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
          {PROJETO.titulo}
        </h1>
        {sit?.tipo === "vencido" && (
          <p className="aviso" style={{ margin: 0 }}>
            {sit.motivo === "teste" ? "Seus 7 dias grátis terminaram." : "Seu período de apoio terminou."} Suas mensagens e
            aulas continuam guardadas: torne-se apoiador para continuar usando o Kerigma.
          </p>
        )}
        {sit?.tipo === "teste" && (
          <p className="secundario" style={{ margin: 0, lineHeight: 1.5 }}>
            Você ainda tem {sit.dias} dia{sit.dias > 1 ? "s" : ""} grátis. Apoie quando quiser, sem perder nada.
          </p>
        )}
      </header>

      <section className="cartao projeto" aria-label="Sobre o projeto">
        <p style={{ margin: 0, lineHeight: 1.6 }}>{PROJETO.chamada}</p>
        <div className="frentes">
          {PROJETO.frentes.map((f) => (
            <div key={f.titulo} className="frente">
              <strong>{f.titulo}</strong>
              <span className="secundario">{f.texto}</span>
            </div>
          ))}
        </div>
        <p className="versiculo" style={{ margin: 0 }}>
          {PROJETO.versiculo}
        </p>
        <p className="secundario" style={{ margin: 0, lineHeight: 1.55, fontSize: 14 }}>
          {PROJETO.convite}
        </p>
      </section>

      <details className="cartao" style={{ padding: "12px 16px" }}>
        <summary style={{ cursor: "pointer", fontWeight: 600, fontSize: 14 }}>O que o apoiador usa no Kerigma</summary>
        <ul className="lista-vantagens" style={{ padding: "10px 0 0" }}>
          {VANTAGENS.map((v) => (
            <li key={v}>{v}</li>
          ))}
        </ul>
      </details>

      <span className="rotulo">Escolha como apoiar</span>

      <div className="planos tres" role="radiogroup" aria-label="Forma de apoio">
        {OPCOES.map((o) => (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={opcao === o.id}
            className={`plano${opcao === o.id ? " escolhido" : ""}`}
            onClick={() => setOpcao(o.id)}
          >
            {o.selo && <span className="selo-economia">{o.selo}</span>}
            <span className="rotulo" style={{ fontSize: 11 }}>
              {o.nome}
            </span>
            <span className="preco">{formatarPreco(o.preco)}</span>
            <span className="secundario" style={{ fontSize: 12, lineHeight: 1.45 }}>
              {o.detalhe}
            </span>
          </button>
        ))}
      </div>

      {plano === "anual" ? (
        <p className="secundario" style={{ margin: 0, fontSize: 13, lineHeight: 1.5 }}>
          {opcao === "pix"
            ? "Pagamento único no Pix pelo Mercado Pago: aparece um QR Code ou código copia-e-cola para pagar no app do seu banco."
            : "Pagamento único no cartão pelo Mercado Pago, à vista ou em até 12x (o parcelamento pode ter juros da operadora)."}{" "}
          Não renova sozinho: perto de vencer, o app avisa.
        </p>
      ) : (
      <label style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        <span className="rotulo">E-mail da sua conta do Mercado Pago</span>
        <input className="campo" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" inputMode="email" />
        <span className="secundario" style={{ fontSize: 12, lineHeight: 1.4 }}>
          Use o mesmo e-mail com que você entra no Mercado Pago. A contribuição é no cartão de crédito, renovada
          automaticamente. Você pode encerrar quando quiser.
        </span>
      </label>
      )}

      {erro && (
        <p className="aviso erro" role="alert" style={{ margin: 0 }}>
          {erro}
        </p>
      )}

      <button className="botao-ouro" style={{ minHeight: 54 }} onClick={assinar} disabled={enviando || (plano === "mensal" && !email)}>
        {enviando ? "Abrindo o Mercado Pago…" : `Quero apoiar · ${formatarPreco(OPCOES.find((o) => o.id === opcao)!.preco)}${opcao === "pix" ? " no Pix" : plano === "anual" ? " por ano" : " por mês"}`}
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
