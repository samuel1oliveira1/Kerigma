"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useSessao } from "@/lib/sessao";

export default function Entrar() {
  const s = useSessao();
  const router = useRouter();
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [enviado, setEnviado] = useState(false);
  const [erro, setErro] = useState("");

  useEffect(() => {
    if (!s.carregando && s.modo) router.replace("/");
  }, [s.carregando, s.modo, router]);

  useEffect(() => {
    if (s.nome && !nome) setNome(s.nome);
  }, [s.nome, nome]);

  async function entrar(e: React.FormEvent) {
    e.preventDefault();
    setErro("");
    setEnviando(true);
    try {
      await s.entrarComEmail(email.trim(), nome.trim());
      setEnviado(true);
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Não foi possível enviar o link.");
    } finally {
      setEnviando(false);
    }
  }

  function usarSemConta() {
    s.usarNoAparelho(nome.trim());
    router.replace("/");
  }

  return (
    <main className="app" style={{ paddingBottom: 40, justifyContent: "center" }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 12 }}>
        <div className="logo" style={{ fontSize: 30 }}>
          KERIGMA
        </div>
        <p className="versiculo" style={{ margin: 0 }}>
          “Prega a palavra, insta a tempo e fora de tempo” · 2Tm 4:2
        </p>
        <h1 className="titulo" style={{ fontSize: 24, marginTop: 14 }}>
          Seu púlpito no bolso
        </h1>
        <p className="secundario" style={{ margin: 0, lineHeight: 1.5 }}>
          Prepare sermões com a estrutura da Homilética e organize suas aulas de EBD.
        </p>
      </div>

      <div className="cartao" style={{ display: "flex", flexDirection: "column", gap: 14, padding: 18 }}>
        <label style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <span className="rotulo">Como devemos te chamar?</span>
          <input
            className="campo"
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            placeholder="Ex.: Pr. Samuel, Ev. Ana, Prof. João"
            autoComplete="nickname"
          />
        </label>

        {s.supabaseConfigurado ? (
          enviado ? (
            <p className="aviso" role="status">
              Enviamos um link de acesso para <strong>{email}</strong>. Abra seu e-mail neste aparelho e toque no
              link para entrar.
            </p>
          ) : (
            <form onSubmit={entrar} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <label style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                <span className="rotulo">E-mail</span>
                <input
                  className="campo"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="seu@email.com"
                  autoComplete="email"
                  inputMode="email"
                />
              </label>
              {erro && (
                <p className="aviso erro" role="alert">
                  {erro}
                </p>
              )}
              <button className="botao-ouro" type="submit" disabled={enviando || !email}>
                {enviando ? "Enviando…" : "Receber link de acesso"}
              </button>
              <p className="secundario" style={{ margin: 0, fontSize: 13, lineHeight: 1.45 }}>
                Com uma conta, suas mensagens ficam guardadas na nuvem e aparecem em qualquer aparelho.
              </p>
            </form>
          )
        ) : (
          <p className="aviso">
            A conta na nuvem ainda não foi ativada neste app. Por enquanto, suas mensagens ficam salvas só neste
            aparelho.
          </p>
        )}

        <button
          type="button"
          className={s.supabaseConfigurado ? "botao-fantasma" : "botao-ouro"}
          onClick={usarSemConta}
        >
          {s.supabaseConfigurado ? "Usar sem conta, só neste aparelho" : "Começar"}
        </button>
      </div>
    </main>
  );
}
