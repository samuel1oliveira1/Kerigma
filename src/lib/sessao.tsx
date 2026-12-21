"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { Session } from "@supabase/supabase-js";
import { obterSupabase, supabaseConfigurado } from "./supabase";
import { repositorioLocal, repositorioSupabase, type Repositorio } from "./dados";

type Modo = "local" | "nuvem";

interface Sessao {
  carregando: boolean;
  modo: Modo | null;
  nome: string;
  email: string | null;
  repo: Repositorio;
  supabaseConfigurado: boolean;
  entrarComEmail(email: string, nome: string): Promise<void>;
  usarNoAparelho(nome: string): void;
  atualizarNome(nome: string): Promise<void>;
  sair(): Promise<void>;
}

const CHAVE_MODO = "kerigma:modo";
const CHAVE_NOME = "kerigma:nome";

const Contexto = createContext<Sessao | null>(null);

export function ProvedorSessao({ children }: { children: React.ReactNode }) {
  const [carregando, setCarregando] = useState(true);
  const [sessao, setSessao] = useState<Session | null>(null);
  const [modoLocal, setModoLocal] = useState(false);
  const [nome, setNome] = useState("");

  useEffect(() => {
    setModoLocal(localStorage.getItem(CHAVE_MODO) === "local");
    setNome(localStorage.getItem(CHAVE_NOME) ?? "");

    const sb = obterSupabase();
    if (!sb) {
      setCarregando(false);
      return;
    }
    const carregarNome = async (s: Session | null) => {
      if (!s) return;
      const { data } = await sb.from("perfis").select("nome").eq("id", s.user.id).maybeSingle();
      const n = (data?.nome as string | undefined) || (s.user.user_metadata?.nome as string | undefined) || "";
      if (n) setNome(n);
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

  const modo: Modo | null = sessao ? "nuvem" : modoLocal ? "local" : null;

  const entrarComEmail = useCallback(async (email: string, n: string) => {
    const sb = obterSupabase();
    if (!sb) throw new Error("O Supabase ainda não foi configurado neste app.");
    localStorage.setItem(CHAVE_NOME, n);
    const { error } = await sb.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${window.location.origin}/`, data: { nome: n } },
    });
    if (error) throw new Error(error.message);
  }, []);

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
    entrarComEmail,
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
  useEffect(() => {
    if (!s.carregando && !s.modo) router.replace("/entrar");
  }, [s.carregando, s.modo, router]);
  return s;
}
