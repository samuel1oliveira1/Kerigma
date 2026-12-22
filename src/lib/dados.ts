import type { SupabaseClient } from "@supabase/supabase-js";
import {
  normalizarEstrutura,
  novaMensagem,
  novoCompromisso,
  PASTAS,
  type PastaInfo,
  type Compromisso,
  type Mensagem,
} from "./sermao";
import { normalizarLicao, type Licao } from "./licao";

/** Tudo o que as telas precisam ler e gravar. */
export interface Repositorio {
  listarMensagens(): Promise<Mensagem[]>;
  obterMensagem(id: string): Promise<Mensagem | null>;
  criarMensagem(parcial?: Partial<Mensagem>): Promise<Mensagem>;
  salvarMensagem(m: Mensagem): Promise<void>;
  excluirMensagem(id: string): Promise<void>;
  proximoCompromisso(): Promise<Compromisso | null>;
  listarCompromissos(): Promise<Compromisso[]>;
  /** Cria ou atualiza. */
  salvarCompromisso(c: Compromisso): Promise<void>;
  excluirCompromisso(id: string): Promise<void>;
  listarPastas(): Promise<PastaInfo[]>;
  salvarPastas(lista: PastaInfo[]): Promise<void>;
  listarLicoes(): Promise<Licao[]>;
  obterLicao(id: string): Promise<Licao | null>;
  /** Cria ou atualiza. */
  salvarLicao(l: Licao): Promise<void>;
  excluirLicao(id: string): Promise<void>;
}

/** Lições: a próxima aula primeiro, depois as mais recentes. */
export function ordenarLicoes(lista: Licao[]): Licao[] {
  return [...lista].sort((a, b) => (b.data ?? b.criadoEm).localeCompare(a.data ?? a.criadoEm));
}

// ─── Modo aparelho (localStorage) ────────────────────────────

const CHAVE_MENSAGENS = "kerigma:mensagens";
const CHAVE_COMPROMISSOS = "kerigma:compromissos";
const CHAVE_LICOES = "kerigma:licoes";
const CHAVE_PASTAS = "kerigma:pastas";

function ler<T>(chave: string): T[] {
  try {
    const bruto = localStorage.getItem(chave);
    return bruto ? (JSON.parse(bruto) as T[]) : [];
  } catch {
    return [];
  }
}
function gravar<T>(chave: string, itens: T[]) {
  localStorage.setItem(chave, JSON.stringify(itens));
}

export const repositorioLocal: Repositorio = {
  async listarMensagens() {
    return ler<Mensagem>(CHAVE_MENSAGENS)
      .map((m) => ({ ...m, estrutura: normalizarEstrutura(m.estrutura) }))
      .sort((a, b) => b.atualizadoEm.localeCompare(a.atualizadoEm));
  },
  async obterMensagem(id) {
    const m = ler<Mensagem>(CHAVE_MENSAGENS).find((x) => x.id === id);
    return m ? { ...m, estrutura: normalizarEstrutura(m.estrutura) } : null;
  },
  async criarMensagem(parcial) {
    const m = novaMensagem(parcial);
    gravar(CHAVE_MENSAGENS, [m, ...ler<Mensagem>(CHAVE_MENSAGENS)]);
    return m;
  },
  async salvarMensagem(m) {
    const todas = ler<Mensagem>(CHAVE_MENSAGENS);
    const atual = { ...m, atualizadoEm: new Date().toISOString() };
    const i = todas.findIndex((x) => x.id === m.id);
    if (i >= 0) todas[i] = atual;
    else todas.unshift(atual);
    gravar(CHAVE_MENSAGENS, todas);
  },
  async excluirMensagem(id) {
    gravar(CHAVE_MENSAGENS, ler<Mensagem>(CHAVE_MENSAGENS).filter((x) => x.id !== id));
  },
  async proximoCompromisso() {
    const agora = new Date().toISOString();
    return (
      ler<Compromisso>(CHAVE_COMPROMISSOS)
        .map((c) => novoCompromisso(c))
        .filter((c) => c.inicio >= agora)
        .sort((a, b) => a.inicio.localeCompare(b.inicio))[0] ?? null
    );
  },
  async listarPastas() {
    const salvas = localStorage.getItem(CHAVE_PASTAS);
    return salvas ? ler<PastaInfo>(CHAVE_PASTAS) : PASTAS;
  },
  async salvarPastas(lista) {
    gravar(CHAVE_PASTAS, lista);
  },
  async listarCompromissos() {
    return ler<Compromisso>(CHAVE_COMPROMISSOS)
      .map((c) => novoCompromisso(c))
      .sort((a, b) => a.inicio.localeCompare(b.inicio));
  },
  async salvarCompromisso(c) {
    const todos = ler<Compromisso>(CHAVE_COMPROMISSOS);
    const i = todos.findIndex((x) => x.id === c.id);
    if (i >= 0) todos[i] = c;
    else todos.push(c);
    gravar(CHAVE_COMPROMISSOS, todos);
  },
  async excluirCompromisso(id) {
    gravar(CHAVE_COMPROMISSOS, ler<Compromisso>(CHAVE_COMPROMISSOS).filter((x) => x.id !== id));
  },
  async listarLicoes() {
    return ordenarLicoes(ler<Licao>(CHAVE_LICOES).map(normalizarLicao));
  },
  async obterLicao(id) {
    const l = ler<Licao>(CHAVE_LICOES).find((x) => x.id === id);
    return l ? normalizarLicao(l) : null;
  },
  async salvarLicao(l) {
    const todas = ler<Licao>(CHAVE_LICOES);
    const atual = { ...l, atualizadoEm: new Date().toISOString() };
    const i = todas.findIndex((x) => x.id === l.id);
    if (i >= 0) todas[i] = atual;
    else todas.unshift(atual);
    gravar(CHAVE_LICOES, todas);
  },
  async excluirLicao(id) {
    gravar(CHAVE_LICOES, ler<Licao>(CHAVE_LICOES).filter((x) => x.id !== id));
  },
};

// ─── Modo nuvem (Supabase) ───────────────────────────────────

interface LinhaMensagem {
  id: string;
  titulo: string;
  texto_base: string;
  pasta: Mensagem["pasta"];
  tipo: Mensagem["tipo"];
  abordagem: Mensagem["abordagem"];
  estrutura: Mensagem["estrutura"];
  criado_em: string;
  atualizado_em: string;
}

const deLinha = (l: LinhaMensagem): Mensagem => ({
  id: l.id,
  titulo: l.titulo,
  textoBase: l.texto_base,
  pasta: l.pasta,
  tipo: l.tipo,
  abordagem: l.abordagem,
  estrutura: normalizarEstrutura(l.estrutura),
  criadoEm: l.criado_em,
  atualizadoEm: l.atualizado_em,
});

const paraLinha = (m: Mensagem) => ({
  id: m.id,
  titulo: m.titulo,
  texto_base: m.textoBase,
  pasta: m.pasta,
  tipo: m.tipo,
  abordagem: m.abordagem,
  estrutura: m.estrutura,
});

const COLUNAS = "id,titulo,texto_base,pasta,tipo,abordagem,estrutura,criado_em,atualizado_em";

interface LinhaCompromisso {
  id: string;
  titulo: string;
  local: string;
  inicio: string;
  tipo: Compromisso["tipo"];
  contato: string;
  observacoes: string;
  mensagem_id: string | null;
  licao_id: string | null;
}
const COLUNAS_COMPROMISSO = "id,titulo,local,inicio,tipo,contato,observacoes,mensagem_id,licao_id";
const deLinhaCompromisso = (l: LinhaCompromisso): Compromisso =>
  novoCompromisso({
    id: l.id,
    titulo: l.titulo,
    local: l.local,
    inicio: l.inicio,
    tipo: l.tipo,
    contato: l.contato ?? "",
    observacoes: l.observacoes ?? "",
    mensagemId: l.mensagem_id,
    licaoId: l.licao_id,
  });

export function repositorioSupabase(sb: SupabaseClient): Repositorio {
  const falhar = (e: { message: string } | null) => {
    if (e) throw new Error(e.message);
  };
  return {
    async listarMensagens() {
      const { data, error } = await sb
        .from("mensagens")
        .select(COLUNAS)
        .order("atualizado_em", { ascending: false });
      falhar(error);
      return (data as LinhaMensagem[]).map(deLinha);
    },
    async obterMensagem(id) {
      const { data, error } = await sb.from("mensagens").select(COLUNAS).eq("id", id).maybeSingle();
      falhar(error);
      return data ? deLinha(data as LinhaMensagem) : null;
    },
    async criarMensagem(parcial) {
      const m = novaMensagem(parcial);
      const { data, error } = await sb.from("mensagens").insert(paraLinha(m)).select(COLUNAS).single();
      falhar(error);
      return deLinha(data as LinhaMensagem);
    },
    async salvarMensagem(m) {
      const { error } = await sb.from("mensagens").update(paraLinha(m)).eq("id", m.id);
      falhar(error);
    },
    async excluirMensagem(id) {
      const { error } = await sb.from("mensagens").delete().eq("id", id);
      falhar(error);
    },
    async proximoCompromisso() {
      const { data, error } = await sb
        .from("compromissos")
        .select(COLUNAS_COMPROMISSO)
        .gte("inicio", new Date().toISOString())
        .order("inicio", { ascending: true })
        .limit(1)
        .maybeSingle();
      falhar(error);
      return data ? deLinhaCompromisso(data as LinhaCompromisso) : null;
    },
    async listarPastas() {
      const { data: u } = await sb.auth.getUser();
      if (!u.user) return PASTAS;
      const { data, error } = await sb.from("perfis").select("pastas").eq("id", u.user.id).maybeSingle();
      falhar(error);
      const l = data?.pastas as PastaInfo[] | null | undefined;
      return Array.isArray(l) ? l : PASTAS;
    },
    async salvarPastas(lista) {
      const { data: u } = await sb.auth.getUser();
      if (!u.user) return;
      const { error } = await sb.from("perfis").update({ pastas: lista }).eq("id", u.user.id);
      falhar(error);
    },
    async listarCompromissos() {
      const { data, error } = await sb.from("compromissos").select(COLUNAS_COMPROMISSO).order("inicio", { ascending: true });
      falhar(error);
      return (data as LinhaCompromisso[]).map(deLinhaCompromisso);
    },
    async salvarCompromisso(c) {
      const { error } = await sb.from("compromissos").upsert(
        {
          id: c.id,
          titulo: c.titulo,
          local: c.local,
          inicio: c.inicio,
          tipo: c.tipo,
          contato: c.contato,
          observacoes: c.observacoes,
          mensagem_id: c.mensagemId,
          licao_id: c.licaoId,
        },
        { onConflict: "id" },
      );
      falhar(error);
    },
    async excluirCompromisso(id) {
      const { error } = await sb.from("compromissos").delete().eq("id", id);
      falhar(error);
    },
    async listarLicoes() {
      const { data, error } = await sb.from("licoes").select("id,dados").order("data", { ascending: false });
      falhar(error);
      return ordenarLicoes((data as { id: string; dados: Licao }[]).map((r) => normalizarLicao({ ...r.dados, id: r.id })));
    },
    async obterLicao(id) {
      const { data, error } = await sb.from("licoes").select("id,dados").eq("id", id).maybeSingle();
      falhar(error);
      return data ? normalizarLicao({ ...(data.dados as Licao), id: data.id as string }) : null;
    },
    async salvarLicao(l) {
      const dados = { ...l, atualizadoEm: new Date().toISOString() };
      const { error } = await sb
        .from("licoes")
        .upsert({ id: l.id, titulo: l.titulo, data: l.data, dados }, { onConflict: "id" });
      falhar(error);
    },
    async excluirLicao(id) {
      const { error } = await sb.from("licoes").delete().eq("id", id);
      falhar(error);
    },
  };
}
