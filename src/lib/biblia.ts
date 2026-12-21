// Bíblia para o Estudo do texto: livros, referências, capítulos e léxico.
// Dados gerados por scripts/biblia/gerar.py (Bíblia Livre + STEPBible).
import LIVROS_JSON from "./biblia-livros.json";

export interface Livro {
  id: string;
  nome: string;
  step: string;
  /** Slug do livro no BibleHub. */
  bh: string;
  /** Antigo Testamento? */
  at: boolean;
  /** Quantidade de versículos de cada capítulo. */
  caps: number[];
}

export const LIVROS = LIVROS_JSON as Livro[];
export const livroPorId = (id: string) => LIVROS.find((l) => l.id === id);

/** Palavra original: [superfície, transliteração, Strong, morfologia, glosa em inglês]. */
export type PalavraOriginal = [string, string, string, string, string];
/** Trecho do texto português: texto solto ou [palavra, índice(s) da palavra original]. */
export type TrechoPt = string | [string, number | number[]];

export interface Versiculo {
  n: number;
  pt: TrechoPt[];
  o: PalavraOriginal[];
}

export interface EntradaLexico {
  /** Lema (forma de dicionário) */
  l: string;
  /** Transliteração */
  t: string;
  /** Classe (STEPBible) */
  c: string;
  /** Glosa curta em inglês */
  g: string;
  /** Definição (inglês) */
  d: string;
  /** Como a Bíblia Livre traduz: [palavra, vezes] */
  pt: [string, number][];
}

export interface Referencia {
  livro: Livro;
  cap: number;
  vIni?: number;
  vFim?: number;
}

// ─── Leitura de referências ("Rm 12:1-2", "1 Coríntios 13", "Jó 1") ─────────

const semAcento = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const chave = (s: string) => s.toLowerCase().replace(/[\s.]/g, "");

const APELIDOS: Record<string, string> = {
  salmo: "sl",
  sal: "sl",
  slm: "sl",
  canticos: "ct",
  canticodoscanticos: "ct",
  cantaresdesalomao: "ct",
  cantico: "ct",
  atosdosapostolos: "at",
  apoc: "ap",
  joao: "jo",
  job: "job",
  exodo: "ex",
  ex: "ex",
  ecle: "ec",
  qo: "ec",
  eclesiastes: "ec",
  lucas: "lc",
  lu: "lc",
  mr: "mc",
  mar: "mc",
};

/** Converte "I", "II", "III" iniciais em 1, 2, 3. */
function numeroInicial(s: string) {
  return s.replace(/^\s*(iii|ii|i)\s+(?=[a-zà-ú])/i, (m) => String(m.trim().length) + " ");
}

export function acharLivro(nome: string): Livro | undefined {
  const bruto = chave(numeroInicial(nome));
  if (bruto === "jó") return livroPorId("job");
  const k = semAcento(bruto);
  const direto =
    livroPorId(k) ??
    (APELIDOS[k] ? livroPorId(APELIDOS[k]) : undefined) ??
    LIVROS.find((l) => semAcento(chave(l.nome)) === k);
  if (direto) return direto;
  if (k.length >= 3) {
    const candidatos = LIVROS.filter((l) => semAcento(chave(l.nome)).startsWith(k));
    if (candidatos.length === 1) return candidatos[0];
  }
  return undefined;
}

export function lerReferencia(texto: string): Referencia | null {
  const t = numeroInicial(texto.trim());
  const m = t.match(/^([1-3]?\s*[^\d]+?)\s*(\d+)(?:\s*[:.,]\s*(\d+)(?:\s*[-–]\s*(\d+))?)?/);
  if (!m) {
    const so = acharLivro(t);
    return so ? { livro: so, cap: 1 } : null;
  }
  const livro = acharLivro(m[1]);
  if (!livro) return null;
  const cap = Math.min(Math.max(1, Number(m[2])), livro.caps.length);
  const max = livro.caps[cap - 1];
  const vIni = m[3] ? Math.min(Math.max(1, Number(m[3])), max) : undefined;
  const vFim = m[4] ? Math.min(Math.max(vIni ?? 1, Number(m[4])), max) : vIni;
  return { livro, cap, vIni, vFim };
}

export function formatarReferencia(r: Referencia) {
  const base = `${r.livro.nome} ${r.cap}`;
  if (!r.vIni) return base;
  return r.vFim && r.vFim !== r.vIni ? `${base}:${r.vIni}-${r.vFim}` : `${base}:${r.vIni}`;
}

// ─── Carregamento (com cache em memória; o service worker guarda offline) ────

const capitulos = new Map<string, Promise<Versiculo[]>>();
export function carregarCapitulo(livro: string, cap: number): Promise<Versiculo[]> {
  const k = `${livro}/${cap}`;
  if (!capitulos.has(k)) {
    const p = fetch(`/biblia/${k}.json`)
      .then((r) => {
        if (!r.ok) throw new Error("Capítulo não encontrado.");
        return r.json() as Promise<{ v: Versiculo[] }>;
      })
      .then((d) => d.v);
    p.catch(() => capitulos.delete(k));
    capitulos.set(k, p);
  }
  return capitulos.get(k)!;
}

const blocos = new Map<string, Promise<Record<string, EntradaLexico>>>();
export async function carregarLexico(strong: string): Promise<EntradaLexico | null> {
  const m = strong.match(/^([GH])(\d+)([A-Za-z]?)$/);
  if (!m) return null;
  const bloco = `${m[1]}${Math.floor(Number(m[2]) / 100)}`;
  if (!blocos.has(bloco)) {
    const p = fetch(`/biblia/lexico/${bloco}.json`).then((r) => (r.ok ? r.json() : {}));
    p.catch(() => blocos.delete(bloco));
    blocos.set(bloco, p);
  }
  const dados = await blocos.get(bloco)!;
  return dados[strong] ?? dados[`${m[1]}${m[2]}`] ?? null;
}

/** Texto corrido de um intervalo de versículos (para a leitura do sermão). */
export async function textoDosVersiculos(r: Referencia) {
  const vs = await carregarCapitulo(r.livro.id, r.cap);
  const ini = r.vIni ?? 1;
  const fim = r.vFim ?? (r.vIni ? r.vIni : vs.length);
  return vs
    .filter((v) => v.n >= ini && v.n <= fim)
    .map((v) => `${ini === fim ? "" : `${v.n} `}${v.pt.map((t) => (typeof t === "string" ? t : t[0])).join("")}`)
    .join(" ");
}

// ─── Links externos ───────────────────────────────────────────

export const numeroStrong = (s: string) => Number(s.replace(/\D/g, ""));
export const ehHebraico = (s: string) => s.startsWith("H");

export function linkBibleHubLexico(strong: string) {
  return `https://biblehub.com/${ehHebraico(strong) ? "hebrew" : "greek"}/${numeroStrong(strong)}.htm`;
}

export function linkBibleHubInterlinear(livro: Livro, cap: number, v: number) {
  return `https://biblehub.com/interlinear/${livro.bh}/${cap}-${v}.htm`;
}

/** Dicionário em português do Hebraico Pró (palavras hebraicas). */
export function linkHebraicoPro(strong: string) {
  return `https://www.hebraico.pro.br/strong/H${String(numeroStrong(strong)).padStart(4, "0")}/pt-BR/1/pt-BR`;
}

/** Remove pontuação colada na palavra original (ex.: "θεοῦ," → "θεοῦ"). */
export const limparOriginal = (s: string) => s.replace(/[,.;:·׃־\s]+$/u, "").replace(/^[\s]+/, "");
