"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useSessao } from "@/lib/sessao";
import { chamarAssinatura } from "@/lib/assinatura-cliente";

const dataCurta = (d: Date) => d.toLocaleDateString("pt-BR", { day: "2-digit", month: "long", year: "numeric" });

function Conta() {
  const s = useSessao();
  const router = useRouter();
  const params = useSearchParams();
  const [nome, setNome] = useState("");
  const [aviso, setAviso] = useState("");
  const [erro, setErro] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [novaSenha, setNovaSenha] = useState("");
  const [trocandoSenha, setTrocandoSenha] = useState(false);
  const [noAparelho, setNoAparelho] = useState(0);

  useEffect(() => {
    if (!s.carregando && !s.modo) router.replace("/entrar");
  }, [s.carregando, s.modo, router]);
  useEffect(() => setNome(s.nome), [s.nome]);
  useEffect(() => {
    if (s.modo === "nuvem") setNoAparelho(s.itensNoAparelho());
  }, [s.modo, s]);
  useEffect(() => {
    if (params.get("nova-senha")) setTrocandoSenha(true);
  }, [params]);

  // Voltou do Mercado Pago: confere a assinatura na hora.
  const retorno = params.get("assinatura") === "retorno";
  const retornoAnual = params.get("apoio") === "anual";
  const pagamentoId = params.get("payment_id") ?? params.get("collection_id");
  useEffect(() => {
    if (!retornoAnual || s.modo !== "nuvem") return;
    if (!pagamentoId || pagamentoId === "null") {
      setAviso("O pagamento não foi concluído. Você pode tentar de novo quando quiser.");
      return;
    }
    setAviso("Conferindo o pagamento…");
    let tentativas = 0;
    const conferir = async () => {
      tentativas++;
      try {
        const { status } = await chamarAssinatura<{ status: string | null }>("PUT", { pagamento: pagamentoId });
        await s.recarregarPerfil();
        if (status === "approved") {
          setAviso("Apoio anual confirmado! Muito obrigado por semear neste projeto. Deus abençoe o seu ministério.");
          return;
        }
        if (status === "pending" || status === "in_process") {
          setAviso("Pagamento em processamento (Pix ou análise do cartão). Assim que for aprovado, seu acesso é liberado sozinho.");
          if (tentativas < 20) setTimeout(conferir, 6000);
          return;
        }
        if (status === "rejected" || status === "cancelled") {
          setAviso("O pagamento não foi aprovado. Tente de novo ou escolha outra forma de pagamento.");
          return;
        }
      } catch {
        /* tenta de novo */
      }
      if (tentativas < 6) setTimeout(conferir, 4000);
    };
    conferir();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [retornoAnual, pagamentoId, s.modo]);
  useEffect(() => {
    if (!retorno || s.modo !== "nuvem") return;
    setAviso("Conferindo o pagamento…");
    let tentativas = 0;
    const conferir = async () => {
      tentativas++;
      try {
        const { status } = await chamarAssinatura<{ status: string | null }>("PUT");
        await s.recarregarPerfil();
        if (status === "authorized") {
          setAviso("Apoio confirmado! Muito obrigado por semear neste projeto. Deus abençoe o seu ministério.");
          return;
        }
      } catch {
        /* tenta de novo */
      }
      if (tentativas < 6) setTimeout(conferir, 4000);
      else setAviso("O Mercado Pago ainda está processando. Assim que o pagamento for aprovado, seu acesso é liberado sozinho.");
    };
    conferir();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [retorno, s.modo]);

  if (s.carregando || !s.modo) return <div className="carregando">Carregando…</div>;
  const sit = s.situacao;

  const executar = async (f: () => Promise<void>) => {
    setErro("");
    setOcupado(true);
    try {
      await f();
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível concluir.");
    } finally {
      setOcupado(false);
    }
  };

  return (
    <main className="app" style={{ gap: 14 }}>
      <header className="linha entre">
        <h1 className="titulo" style={{ fontSize: 26 }}>
          Minha conta
        </h1>
        <Link href="/" className="botao-fantasma">
          Início
        </Link>
      </header>

      {aviso && (
        <p className="aviso" role="status" style={{ margin: 0 }}>
          {aviso}
        </p>
      )}
      {erro && (
        <p className="aviso erro" role="alert" style={{ margin: 0 }}>
          {erro}
        </p>
      )}

      <section className="cartao" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <label style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <span className="rotulo">Nome</span>
          <div className="linha" style={{ gap: 8 }}>
            <input className="campo" style={{ flex: 1 }} value={nome} onChange={(e) => setNome(e.target.value)} />
            <button
              className="pilula"
              disabled={!nome.trim() || nome.trim() === s.nome || ocupado}
              onClick={() => executar(async () => {
                await s.atualizarNome(nome.trim());
                setAviso("Nome atualizado.");
              })}
            >
              Salvar
            </button>
          </div>
        </label>
        {s.email && (
          <p className="secundario" style={{ margin: 0, fontSize: 14 }}>
            E-mail: <span style={{ color: "var(--texto)" }}>{s.email}</span>
          </p>
        )}
        {s.modo === "local" && (
          <p className="secundario" style={{ margin: 0, fontSize: 13 }}>
            Você está usando o Kerigma só neste aparelho.
          </p>
        )}
      </section>

      {s.modo === "nuvem" && (
        <section className="cartao" style={{ display: "flex", flexDirection: "column", gap: 10 }} aria-labelledby="t-assinatura">
          <h2 id="t-assinatura" className="rotulo" style={{ margin: 0 }}>
            Apoio ao projeto
          </h2>
          {sit?.tipo === "cortesia" && <p style={{ margin: 0 }}>Acesso liberado (cortesia).</p>}
          {sit?.tipo === "teste" && (
            <p style={{ margin: 0 }}>
              Teste grátis: {sit.dias} dia{sit.dias > 1 ? "s" : ""} restante{sit.dias > 1 ? "s" : ""} (até {dataCurta(sit.ate)}).
            </p>
          )}
          {sit?.tipo === "assinante" && sit.plano === "anual" && (
            <p style={{ margin: 0 }}>
              Apoiador anual ✦ obrigado!{sit.ate ? ` Acesso até ${dataCurta(sit.ate)}.` : ""}
            </p>
          )}
          {sit?.tipo === "assinante" && sit.plano === "anual" && sit.ate && sit.ate.getTime() - Date.now() < 30 * 86400000 && (
            <Link href="/assinar" className="botao-ouro">
              Renovar apoio
            </Link>
          )}
          {sit?.tipo === "assinante" && sit.plano !== "anual" && (
            <p style={{ margin: 0 }}>
              {sit.cancelada ? "Apoio encerrado" : `Apoiador ${sit.plano ?? ""} ✦ obrigado!`}
              {sit.ate ? (sit.cancelada ? ` Acesso até ${dataCurta(sit.ate)}.` : ` Próxima contribuição em ${dataCurta(sit.ate)}.`) : ""}
            </p>
          )}
          {sit?.tipo === "vencido" && <p style={{ margin: 0 }}>Seu acesso venceu.</p>}

          {(sit?.tipo === "teste" || sit?.tipo === "vencido" || (sit?.tipo === "assinante" && sit.plano !== "anual" && sit.cancelada)) && (
            <Link href="/assinar" className="botao-ouro">
              Apoiar o projeto
            </Link>
          )}
          {sit?.tipo === "assinante" && sit.plano !== "anual" && !sit.cancelada && (
            <button
              className="botao-fantasma"
              style={{ color: "var(--perigo)" }}
              disabled={ocupado}
              onClick={() => {
                if (!confirm("Encerrar o apoio? Você continua com acesso até o fim do período já contribuído.")) return;
                executar(async () => {
                  await chamarAssinatura("DELETE");
                  await s.recarregarPerfil();
                  setAviso("Apoio encerrado. Não haverá novas cobranças. Obrigado por ter semeado!");
                });
              }}
            >
              Encerrar apoio
            </button>
          )}
        </section>
      )}

      {s.modo === "nuvem" && noAparelho > 0 && (
        <section className="cartao" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <p style={{ margin: 0, fontSize: 14, lineHeight: 1.5 }}>
            Encontramos {noAparelho} {noAparelho > 1 ? "itens guardados" : "item guardado"} só neste aparelho (mensagens, lições ou
            compromissos). Quer levar para a sua conta?
          </p>
          <button
            className="botao-contorno"
            disabled={ocupado}
            onClick={() => executar(async () => {
              const n = await s.importarDoAparelho();
              setNoAparelho(0);
              setAviso(`${n} ${n === 1 ? "item levado" : "itens levados"} para a sua conta.`);
            })}
          >
            Levar para minha conta
          </button>
        </section>
      )}

      {s.modo === "nuvem" && (
        <section className="cartao" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {trocandoSenha ? (
            <form
              style={{ display: "flex", flexDirection: "column", gap: 10 }}
              onSubmit={(e) => {
                e.preventDefault();
                executar(async () => {
                  await s.trocarSenha(novaSenha);
                  setNovaSenha("");
                  setTrocandoSenha(false);
                  setAviso("Senha alterada.");
                });
              }}
            >
              <label style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                <span className="rotulo">Nova senha</span>
                <input className="campo" type="password" minLength={6} required autoComplete="new-password" value={novaSenha} onChange={(e) => setNovaSenha(e.target.value)} />
              </label>
              <button className="botao-ouro" disabled={ocupado}>
                Salvar nova senha
              </button>
            </form>
          ) : (
            <button className="botao-fantasma" onClick={() => setTrocandoSenha(true)}>
              Trocar senha
            </button>
          )}
        </section>
      )}

      <button
        className="botao-contorno"
        onClick={async () => {
          await s.sair();
          router.replace("/entrar");
        }}
      >
        Sair da conta
      </button>
    </main>
  );
}

export default function Pagina() {
  return (
    <Suspense fallback={<div className="carregando">Carregando…</div>}>
      <Conta />
    </Suspense>
  );
}
