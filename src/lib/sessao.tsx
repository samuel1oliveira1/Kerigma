"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { Session } from "@supabase/supabase-js";
import { obterSupabase, supabaseConfigurado } from "./supabase";
import { repositorioLocal, repositorioSupabase, type Repositorio } from "./dados";
import { situacaoDoPerfil, type Perfil, type Situacao } from "./acesso";

type Modo = "local" | "nuvem";

interface Sessao {
  carregando: boolean;
  modo: Modo | null;
  nome: string;
  email: string | null;
  repo: Repositorio;
  supabaseConfigurado: boolean;
  /** Situação do acesso pago (null no modo aparelho). */
  situacao: Situacao | null;
  recarregarPerfil(): Promise<void>;
  entrarComSenha(email: string, senha: string): Promise<void>;
  /** Devolve true se precisa confirmar o e-mail antes de entrar. */
  criarConta(email: string, senha: string, nome: string): Promise<boolean>;
  entrarComGoogle(): Promise<void>;
  recuperarSenha(email: string): Promise<void>;
  trocarSenha(senha: string): Promise<void>;
  /** Quantos itens guardados só neste aparelho ainda não foram para a conta. */
  itensNoAparelho(): number;
  importarDoAparelho(): Promise<number>;
  usarNoAparelho(nome: string): void;
  atualizarNome(nome: string): Promise<void>;
  sair(): Promise<void>;
}

const CHAVE_MODO = "kerigma:modo";
const CHAVE_NOME = "kerigma:nome";

const CHAVE_IMPORTADO = "kerigma:importado-para-conta";

const Contexto = createContext<Sessao | null>(null);

function exigirSupabase() {
  const sb = obterSupabase();
  if (!sb) throw new Error("As contas ainda não foram ativadas neste app.");
  return sb;
}

async function lerPerfil(s: Session): Promise<Perfil | null> {
  const sb = obterSupabase();
  if (!sb) return null;
  const { data } = await sb
    .from("perfis")
    .select("nome,teste_ate,plano,assinatura,pago_ate,cortesia")
    .eq("id", s.user.id)
    .maybeSingle();
  return (data as Perfil | null) ?? null;
}

function traduzirErro(m: string) {
  const t = m.toLowerCase();
  if (t.includes("invalid login")) return "E-mail ou senha incorretos.";
  if (t.includes("already registered") || t.includes("already been registered"))
    return "Este e-mail já tem conta. Use “Entrar” ou “Esqueci a senha”.";
  if (t.includes("email not confirmed")) return "Confirme seu e-mail: abra a mensagem que enviamos e toque no link.";
  if (t.includes("password should be") || t.includes("at least")) return "A senha precisa ter pelo menos 6 caracteres.";
  if (t.includes("rate limit") || t.includes("too many")) return "Muitas tentativas. Espere um minuto e tente de novo.";
  if (t.includes("provider is not enabled")) return "O login com Google ainda não foi ativado.";
  if (t.includes("same") && t.includes("password")) return "A nova senha precisa ser diferente da anterior.";
  return m;
}

export function ProvedorSessao({ children }: { children: React.ReactNode }) {
  const [carregando, setCarregando] = useState(true);
  const [sessao, setSessao] = useState<Session | null>(null);
  const [modoLocal, setModoLocal] = useState(false);
  const [nome, setNome] = useState("");
  const [perfil, setPerfil] = useState<Perfil | null>(null);

  useEffect(() => {
    setModoLocal(localStorage.getItem(CHAVE_MODO) === "local");
    setNome(localStorage.getItem(CHAVE_NOME) ?? "");

    const sb = obterSupabase();
    if (!sb) {
      setCarregando(false);
      return;
    }
    const carregarNome = async (s: Session | null) => {
      if (!s) {
        setPerfil(null);
        return;
      }
      const p = await lerPerfil(s);
      const meta = s.user.user_metadata ?? {};
      const n = p?.nome || (meta.nome as string | undefined) || (meta.full_name as string | undefined) || "";
      if (p) setPerfil(p);
      if (n) {
        setNome(n);
        localStorage.setItem(CHAVE_NOME, n);
      }
    };
    sb.auth.getSession().then(({ data }) => {
      setSessao(data.session);
      carregarNome(data.session).finally(() => setCarregando(false));
    });
    const { data: escuta } = sb.auth.onAuthStateChange((_evento, s) => {
      setSessao(s);
      if (s) carregarNome(s);
    });
    return () => escuta.subscription.unsubscribe();
  }, []);

  const repo = useMemo<Repositorio>(() => {
    const sb = obterSupabase();
    return sessao && sb ? repositorioSupabase(sb) : repositorioLocal;
  }, [sessao]);

  // Com contas ativadas, o "modo aparelho" deixa de valer: é preciso entrar.
  const modo: Modo | null = sessao ? "nuvem" : modoLocal && !supabaseConfigurado ? "local" : null;
  const situacao = sessao && perfil ? situacaoDoPerfil(perfil) : null;

  const recarregarPerfil = useCallback(async () => {
    if (!sessao) return;
    const p = await lerPerfil(sessao);
    if (p) setPerfil(p);
  }, [sessao]);

  const entrarComSenha = useCallback(async (email: string, senha: string) => {
    const { error } = await exigirSupabase().auth.signInWithPassword({ email, password: senha });
    if (error) throw new Error(traduzirErro(error.message));
  }, []);

  const criarConta = useCallback(async (email: string, senha: string, n: string) => {
    localStorage.setItem(CHAVE_NOME, n);
    const { data, error } = await exigirSupabase().auth.signUp({
      email,
      password: senha,
      options: { emailRedirectTo: `${window.location.origin}/`, data: { nome: n } },
    });
    if (error) throw new Error(traduzirErro(error.message));
    return !data.session;
  }, []);

  const entrarComGoogle = useCallback(async () => {
    const { error } = await exigirSupabase().auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/` },
    });
    if (error) throw new Error(traduzirErro(error.message));
  }, []);

  const recuperarSenha = useCallback(async (email: string) => {
    const { error } = await exigirSupabase().auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/conta?nova-senha=1`,
    });
    if (error) throw new Error(traduzirErro(error.message));
  }, []);

  const trocarSenha = useCallback(async (senha: string) => {
    const { error } = await exigirSupabase().auth.updateUser({ password: senha });
    if (error) throw new Error(traduzirErro(error.message));
  }, []);

  const itensNoAparelho = useCallback(() => {
    if (localStorage.getItem(CHAVE_IMPORTADO)) return 0;
    return ["kerigma:mensagens", "kerigma:licoes", "kerigma:compromissos"].reduce((n, k) => {
      try {
        return n + (JSON.parse(localStorage.getItem(k) ?? "[]") as unknown[]).length;
      } catch {
        return n;
      }
    }, 0);
  }, []);

  const importarDoAparelho = useCallback(async () => {
    const sb = obterSupabase();
    if (!sb || !sessao) throw new Error("Entre na sua conta primeiro.");
    const nuvem = repositorioSupabase(sb);
    const local = repositorioLocal;
    let n = 0;
    for (const m of await local.listarMensagens()) {
      if (!(await nuvem.obterMensagem(m.id))) {
        await nuvem.criarMensagem(m);
        n++;
      }
    }
    if (localStorage.getItem("kerigma:pastas")) {
      const daqui = await local.listarPastas();
      const la = await nuvem.listarPastas();
      await nuvem.salvarPastas([...la, ...daqui.filter((p) => !la.some((x) => x.id === p.id))]);
    }
    for (const l of await local.listarLicoes()) {
      await nuvem.salvarLicao(l);
      n++;
    }
    for (const c of await local.listarCompromissos()) {
      await nuvem.salvarCompromisso(c);
      n++;
    }
    localStorage.setItem(CHAVE_IMPORTADO, new Date().toISOString());
    return n;
  }, [sessao]);

  const usarNoAparelho = useCallback((n: string) => {
    localStorage.setItem(CHAVE_MODO, "local");
    localStorage.setItem(CHAVE_NOME, n);
    setModoLocal(true);
    setNome(n);
  }, []);

  const atualizarNome = useCallback(
    async (n: string) => {
      localStorage.setItem(CHAVE_NOME, n);
      setNome(n);
      const sb = obterSupabase();
      if (sb && sessao) await sb.from("perfis").update({ nome: n }).eq("id", sessao.user.id);
    },
    [sessao],
  );

  const sair = useCallback(async () => {
    localStorage.removeItem(CHAVE_MODO);
    setModoLocal(false);
    const sb = obterSupabase();
    if (sb) await sb.auth.signOut();
  }, []);

  const valor: Sessao = {
    carregando,
    modo,
    nome,
    email: sessao?.user.email ?? null,
    repo,
    supabaseConfigurado,
    situacao,
    recarregarPerfil,
    entrarComSenha,
    criarConta,
    entrarComGoogle,
    recuperarSenha,
    trocarSenha,
    itensNoAparelho,
    importarDoAparelho,
    usarNoAparelho,
    atualizarNome,
    sair,
  };

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function useSessao() {
  const s = useContext(Contexto);
  if (!s) throw new Error("useSessao precisa estar dentro de <ProvedorSessao>");
  return s;
}

/** Envia para /entrar quem ainda não escolheu como usar o app. */
export function useExigirSessao() {
  const s = useSessao();
  const router = useRouter();
  const vencido = s.situacao?.tipo === "vencido";
  useEffect(() => {
    if (s.carregando) return;
    if (!s.modo) router.replace("/entrar");
    else if (vencido) router.replace("/assinar");
  }, [s.carregando, s.modo, vencido, router]);
  return s;
}
