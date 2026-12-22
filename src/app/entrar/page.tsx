"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useSessao } from "@/lib/sessao";

type Aba = "entrar" | "criar" | "esqueci";

function IconeGoogle() {
  return (
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 48 48">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}

export default function Entrar() {
  const s = useSessao();
  const router = useRouter();
  const [aba, setAba] = useState<Aba>("criar");
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [verSenha, setVerSenha] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [aviso, setAviso] = useState("");
  const [erro, setErro] = useState("");

  useEffect(() => {
    if (!s.carregando && s.modo) router.replace("/");
  }, [s.carregando, s.modo, router]);

  useEffect(() => {
    if (s.nome && !nome) setNome(s.nome);
  }, [s.nome, nome]);

  const trocarAba = (a: Aba) => {
    setAba(a);
    setErro("");
    setAviso("");
  };

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setErro("");
    setAviso("");
    setEnviando(true);
    try {
      if (aba === "entrar") await s.entrarComSenha(email.trim(), senha);
      else if (aba === "criar") {
        const confirmar = await s.criarConta(email.trim(), senha, nome.trim());
        if (confirmar)
          setAviso(`Quase lá! Enviamos uma mensagem para ${email.trim()}. Abra seu e-mail e toque no link para ativar a conta.`);
      } else {
        await s.recuperarSenha(email.trim());
        setAviso(`Enviamos um link para ${email.trim()}. Abra seu e-mail neste aparelho para criar uma nova senha.`);
      }
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Não foi possível continuar.");
    } finally {
      setEnviando(false);
    }
  }

  async function google() {
    setErro("");
    try {
      if (nome.trim()) localStorage.setItem("kerigma:nome", nome.trim());
      await s.entrarComGoogle();
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Não foi possível entrar com o Google.");
    }
  }

  function usarSemConta() {
    s.usarNoAparelho(nome.trim());
    router.replace("/");
  }

  const cabecalho = (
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
        Prepare sermões com a estrutura da Homilética, organize suas aulas de EBD e projete no telão.
      </p>
    </div>
  );

  // Sem contas ativadas (versão de demonstração): usa só o aparelho.
  if (!s.supabaseConfigurado)
    return (
      <main className="app" style={{ paddingBottom: 40, justifyContent: "center" }}>
        {cabecalho}
        <div className="cartao" style={{ display: "flex", flexDirection: "column", gap: 14, padding: 18 }}>
          <label style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <span className="rotulo">Como devemos te chamar?</span>
            <input className="campo" value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Ex.: Pr. Samuel, Ev. Ana, Prof. João" autoComplete="nickname" />
          </label>
          <p className="aviso">As contas ainda não foram ativadas neste app. Por enquanto, tudo fica salvo só neste aparelho.</p>
          <button type="button" className="botao-ouro" onClick={usarSemConta}>
            Começar
          </button>
        </div>
      </main>
    );

  return (
    <main className="app" style={{ paddingBottom: 40, justifyContent: "center" }}>
      {cabecalho}

      <div className="cartao" style={{ display: "flex", flexDirection: "column", gap: 14, padding: 18 }}>
        {aba !== "esqueci" && (
          <div className="segmentado" role="tablist" aria-label="Conta">
            <button type="button" role="tab" aria-selected={aba === "criar"} aria-pressed={aba === "criar"} onClick={() => trocarAba("criar")}>
              Criar conta
            </button>
            <button type="button" role="tab" aria-selected={aba === "entrar"} aria-pressed={aba === "entrar"} onClick={() => trocarAba("entrar")}>
              Já tenho conta
            </button>
          </div>
        )}

        {aba === "criar" && (
          <p className="selo-teste" style={{ margin: 0 }}>
            ✦ 7 dias grátis para conhecer tudo. Sem cartão para começar.
          </p>
        )}

        {aba !== "esqueci" && (
          <>
            <button type="button" className="botao-google" onClick={google}>
              <IconeGoogle /> {aba === "criar" ? "Criar conta com o Google" : "Entrar com o Google"}
            </button>
            <div className="separador-ou" aria-hidden="true">
              ou com e-mail
            </div>
          </>
        )}

        {aviso ? (
          <p className="aviso" role="status">
            {aviso}
          </p>
        ) : (
          <form onSubmit={enviar} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {aba === "esqueci" && (
              <p className="secundario" style={{ margin: 0, fontSize: 14, lineHeight: 1.5 }}>
                Digite o e-mail da sua conta. Vamos enviar um link para você criar uma nova senha.
              </p>
            )}
            {aba === "criar" && (
              <label style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                <span className="rotulo">Como devemos te chamar?</span>
                <input className="campo" required value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Ex.: Pr. Samuel, Ev. Ana, Prof. João" autoComplete="nickname" />
              </label>
            )}
            <label style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <span className="rotulo">E-mail</span>
              <input className="campo" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="seu@email.com" autoComplete="email" inputMode="email" />
            </label>
            {aba !== "esqueci" && (
              <label style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                <span className="rotulo">Senha</span>
                <div className="linha" style={{ gap: 6 }}>
                  <input
                    className="campo"
                    style={{ flex: 1 }}
                    type={verSenha ? "text" : "password"}
                    required
                    minLength={6}
                    value={senha}
                    onChange={(e) => setSenha(e.target.value)}
                    placeholder={aba === "criar" ? "Pelo menos 6 caracteres" : "Sua senha"}
                    autoComplete={aba === "criar" ? "new-password" : "current-password"}
                  />
                  <button type="button" className="pilula" onClick={() => setVerSenha((v) => !v)} aria-pressed={verSenha}>
                    {verSenha ? "Ocultar" : "Ver"}
                  </button>
                </div>
              </label>
            )}
            {erro && (
              <p className="aviso erro" role="alert">
                {erro}
              </p>
            )}
            <button className="botao-ouro" type="submit" disabled={enviando}>
              {enviando ? "Aguarde…" : aba === "criar" ? "Criar minha conta" : aba === "entrar" ? "Entrar" : "Enviar link"}
            </button>
          </form>
        )}

        {aba === "entrar" && !aviso && (
          <button type="button" className="botao-fantasma" onClick={() => trocarAba("esqueci")}>
            Esqueci a senha
          </button>
        )}
        {aba === "esqueci" && (
          <button type="button" className="botao-fantasma" onClick={() => trocarAba("entrar")}>
            Voltar
          </button>
        )}
      </div>
    </main>
  );
}
