// Lição da EBD: modelo de dados e reconhecimento automático do texto da revista.
import { novoId } from "./sermao";

export interface SubtopicoLicao {
  titulo: string;
  texto: string;
}

export interface TopicoLicao {
  id: string;
  /** "I", "II", "III"… */
  numero: string;
  titulo: string;
  objetivo: string;
  subtopicos: SubtopicoLicao[];
  sinopse: string;
  /** Anotações do professor. */
  nota: string;
}

export interface PerguntaLicao {
  pergunta: string;
  resposta: string;
}

export interface ItemLevar {
  id: string;
  nome: string;
  ok: boolean;
}

export interface Dinamica {
  titulo: string;
  duracao: number;
  /** "abertura", "fim" ou o número do tópico ("I", "II"…). */
  momento: string;
  descricao: string;
}

/** Traço do marca-texto, em coordenadas de 0 a 1 da página. */
export interface Traco {
  cor: CorMarca;
  pontos: number[]; // x0,y0,x1,y1…
}
export interface NotaPdf {
  id: string;
  pagina: number;
  x: number;
  y: number;
  texto: string;
}
export type CorMarca = "amarelo" | "verde" | "azul";
export const CORES_MARCA: Record<CorMarca, string> = {
  amarelo: "#FDE68A",
  verde: "#BBF7D0",
  azul: "#BFDBFE",
};

export type OrigemLicao = "pdf" | "texto" | "link" | "manual";

export interface Licao {
  id: string;
  titulo: string;
  numero: number | null;
  /** AAAA-MM-DD */
  data: string | null;
  trimestre: string;
  tema: string;
  textoAureo: string;
  textoAureoRef: string;
  verdadePratica: string;
  leituraDiaria: string[];
  leituraRef: string;
  leituraTexto: string;
  hinos: string[];
  motivoOracao: string;
  objetivoGeral: string;
  palavraChave: string;
  palavraChaveDef: string;
  introducao: string;
  topicos: TopicoLicao[];
  conclusao: string;
  perguntas: PerguntaLicao[];
  origem: { tipo: OrigemLicao; url?: string; arquivo?: string; temPdf?: boolean };
  dinamica: Dinamica;
  levar: ItemLevar[];
  marcas: Record<string, Traco[]>;
  notasPdf: NotaPdf[];
  duracaoAula: number;
  criadoEm: string;
  atualizadoEm: string;
}

export const ROMANOS_LICAO = ["I", "II", "III", "IV", "V"];

export function novoTopicoLicao(parcial: Partial<TopicoLicao> = {}): TopicoLicao {
  return { numero: "I", titulo: "", objetivo: "", subtopicos: [], sinopse: "", nota: "", ...parcial, id: parcial.id ?? novoId() };
}

export function itensLevarPadrao(hinos: string[] = []): ItemLevar[] {
  const nomes = [
    "Revista do professor",
    "Bíblia",
    hinos.length ? `Harpa Cristã · hinos ${juntarLista(hinos)}` : "Harpa Cristã",
    "Lista de chamada",
    "Envelope da oferta",
    "Pincel e apagador",
  ];
  return nomes.map((nome) => ({ id: novoId(), nome, ok: false }));
}

export function juntarLista(itens: string[]): string {
  if (itens.length <= 1) return itens.join("");
  return `${itens.slice(0, -1).join(", ")} e ${itens[itens.length - 1]}`;
}

export function novaLicao(parcial: Partial<Licao> = {}): Licao {
  const agora = new Date().toISOString();
  const base: Licao = {
    id: novoId(),
    titulo: "",
    numero: null,
    data: null,
    trimestre: "",
    tema: "",
    textoAureo: "",
    textoAureoRef: "",
    verdadePratica: "",
    leituraDiaria: [],
    leituraRef: "",
    leituraTexto: "",
    hinos: [],
    motivoOracao: "",
    objetivoGeral: "",
    palavraChave: "",
    palavraChaveDef: "",
    introducao: "",
    topicos: [],
    conclusao: "",
    perguntas: [],
    origem: { tipo: "manual" },
    dinamica: { titulo: "", duracao: 10, momento: "abertura", descricao: "" },
    levar: [],
    marcas: {},
    notasPdf: [],
    duracaoAula: 45,
    criadoEm: agora,
    atualizadoEm: agora,
  };
  const l = { ...base, ...parcial, id: parcial.id ?? base.id };
  if (!parcial.levar) l.levar = itensLevarPadrao(l.hinos);
  return l;
}

/** Completa campos que faltem (lições gravadas por versões antigas). */
export function normalizarLicao(l: Partial<Licao>): Licao {
  const n = novaLicao({ ...l, levar: l.levar ?? [] });
  n.topicos = (l.topicos ?? []).map((t) => novoTopicoLicao(t));
  n.dinamica = { ...novaLicao().dinamica, ...(l.dinamica ?? {}) };
  return n;
}

// ─── Datas ────────────────────────────────────────────────────

const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

export function formatarDataLicao(iso: string | null, comDiaSemana = true): string {
  if (!iso) return "";
  const [a, m, d] = iso.split("-").map(Number);
  const data = new Date(a, m - 1, d);
  const dia = d === 1 ? "1º" : String(d);
  const semana = data.toLocaleDateString("pt-BR", { weekday: "long" });
  const texto = `${dia} de ${MESES[m - 1]}`;
  return comDiaSemana ? `${semana[0].toUpperCase()}${semana.slice(1)}, ${texto}` : texto;
}

// ─── Reconhecimento do texto ──────────────────────────────────

const semAcento = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const chave = (s: string) => semAcento(s).toUpperCase();

/** "Dt 6.5" → "Dt 6:5" (as revistas usam ponto entre capítulo e versículo). */
export function ajustarReferencia(ref: string): string {
  return ref
    .replace(/(\d+)\s*\.\s*(\d+)/g, "$1:$2")
    .replace(/\s+/g, " ")
    .trim();
}

const PALAVRAS_MAIUSCULAS = new Set([
  "deus", "senhor", "jesus", "cristo", "espírito", "santo", "pai", "filho", "igreja", "bíblia", "palavra",
  "israel", "moisés", "abraão", "davi", "paulo", "pedro", "jerusalém", "egito", "deuteronômio", "êxodo",
  "gênesis", "salmos", "evangelho", "messias", "jeová", "yahweh", "sião", "ebd",
]);

/** "O GRANDE MANDAMENTO" → "O grande mandamento". Mantém o texto se já não estiver todo em maiúsculas. */
export function capitalizar(t: string): string {
  const letras = t.replace(/[^A-Za-zÀ-ÿ]/g, "");
  if (!letras || letras !== letras.toUpperCase()) return t.trim();
  return t
    .toLowerCase()
    .split(/(\s+)/)
    .map((p, i) => {
      const limpo = p.replace(/[^a-zà-ÿ]/g, "");
      if (i === 0 || PALAVRAS_MAIUSCULAS.has(limpo)) return p.charAt(0).toUpperCase() + p.slice(1);
      return p;
    })
    .join("")
    .replace(/([.:?!]\s+)([a-zà-ÿ])/g, (_, a, b) => a + b.toUpperCase())
    .trim();
}

type Secao =
  | "cabecalho"
  | "textoAureo"
  | "verdadePratica"
  | "leituraDiaria"
  | "leituraClasse"
  | "hinos"
  | "motivoOracao"
  | "objetivoGeral"
  | "objetivos"
  | "ignorar"
  | "palavraChave"
  | "introducao"
  | "topico"
  | "sinopse"
  | "conclusao"
  | "revisando";

const CABECALHOS: [RegExp, Secao][] = [
  [/^TEXTO\s+AUREO\b[:.\s]*/, "textoAureo"],
  [/^VERDADE\s+PRATICA\b[:.\s]*/, "verdadePratica"],
  [/^LEITURAS?\s+DIARIAS?\b[:.\s]*/, "leituraDiaria"],
  [/^LEITURA\s+BIBLICA\s+EM\s+CLASSE\b[:.\s]*/, "leituraClasse"],
  [/^HINOS?\s+(SUGERIDOS?|DA\s+HARPA)\b[:.\s]*/, "hinos"],
  [/^MOTIVOS?\s+DE\s+ORACAO\b[:.\s]*/, "motivoOracao"],
  [/^OBJETIVO\s+GERAL\b[:.\s]*/, "objetivoGeral"],
  [/^OBJETIVOS\s+ESPECIFICOS\b[:.\s]*/, "objetivos"],
  [/^OBJETIVOS\b[:.\s]*$/, "objetivos"],
  [/^PALAVRA[\s-]+CHAVE\b[:.\s]*/, "palavraChave"],
  [/^INTRODUCAO\b[:.\s]*/, "introducao"],
  [/^SINOPSE(\s+DO\s+TOPICO)?(\s*\(?(IV|V|I{1,3})\)?(?![A-Za-z]))?[:.\s]*/, "sinopse"],
  [/^CONCLUSAO\b[:.\s]*/, "conclusao"],
  [/^REVISANDO\s+O\s+CONTEUDO\b[:.\s]*/, "revisando"],
  [
    /^(INTERAGINDO\s+COM\s+O\s+PROFESSOR|ORIENTACAO\s+PEDAGOGICA|PONTO\s+CENTRAL|COMENTARIO|AUXILIO\s+BIBLIOGRAFICO|SUBSIDIO|VOCABULARIO|PARA\s+REFLETIR|SAIBA\s+MAIS|AMPLIANDO|BIBLIOGRAFIA|REFERENCIAS?\s+BIBLIOGRAFICAS?|EXERCICIOS|RESUMO\s+DA\s+LICAO|APLICACAO\s+PESSOAL|ESBOCO|COMPARTILHE|PARA\s+PENSAR)\b.*/,
    "ignorar",
  ],
];

const ROMANO = /^(IV|V|I{1,3})\s*[.\-–—)]\s*(.+)$/;
const NUMERADO = /^(\d{1,2})\s*[.\-–—)]\s*(.+)$/;

function ehMaiusculo(t: string) {
  const l = t.replace(/[^A-Za-zÀ-ÿ]/g, "");
  return l.length >= 4 && l === l.toUpperCase();
}

/** Linhas limpas: sem espaços repetidos, sem linhas vazias, sem cabeçalho/rodapé de página. */
export function linhasDoTexto(texto: string): string[] {
  return texto
    .normalize("NFC")
    .replace(/\r/g, "")
    .replace(/[\u00a0\u2007\u202f]/g, " ")
    .replace(/\u00ad/g, "")
    .split("\n")
    .map((l) => l.replace(/[ \t]+/g, " ").trim())
    .filter((l) => l && !/^(p[aá]g(ina)?\.?\s*)?\d{1,3}$/i.test(l));
}

/** Junta linhas quebradas no meio de uma frase (comum em PDF). */
function juntarParagrafos(linhas: string[]): string {
  const saida: string[] = [];
  for (const l of linhas) {
    const ant = saida[saida.length - 1];
    if (ant !== undefined && !/[.:;!?”"»)]$/.test(ant) && /^[a-zà-ÿ(“"]/.test(l)) saida[saida.length - 1] = `${ant} ${l}`;
    else if (ant !== undefined && /-$/.test(ant) && /^[a-zà-ÿ]/.test(l)) saida[saida.length - 1] = ant.slice(0, -1) + l;
    else saida.push(l);
  }
  return saida.join("\n").trim();
}

export interface Reconhecimento {
  licao: Partial<Licao>;
  /** Quantos campos importantes foram achados (para avisar quando o texto não parece uma lição). */
  achados: number;
}

export function reconhecerLicao(texto: string): Reconhecimento {
  const linhas = linhasDoTexto(texto);
  const buf: Record<string, string[]> = {};
  const topicos: { numero: string; titulo: string; linhas: string[]; sinopse: string[] }[] = [];
  const cabecalho: string[] = [];
  let secao: Secao = "cabecalho";
  let corpoIniciado = false;

  const empurrar = (s: Secao, l: string) => {
    if (!l) return;
    if (s === "cabecalho") cabecalho.push(l);
    else if (s === "topico") topicos[topicos.length - 1]?.linhas.push(l);
    else if (s === "sinopse") topicos[topicos.length - 1]?.sinopse.push(l);
    else (buf[s] ??= []).push(l);
  };

  for (const linha of linhas) {
    const k = chave(linha);
    let achou: Secao | null = null;
    let resto = "";
    for (const [re, s] of CABECALHOS) {
      const m = k.match(re);
      if (m) {
        achou = s;
        resto = linha.slice(m[0].length).trim();
        break;
      }
    }
    if (achou) {
      // "Sinopse" sem tópico aberto e "conclusão" dentro de um parágrafo não são cabeçalhos.
      if (achou === "sinopse" && !topicos.length) achou = "ignorar";
      if (achou === "introducao" || achou === "palavraChave") corpoIniciado = corpoIniciado || achou === "introducao";
      secao = achou;
      empurrar(secao, resto);
      continue;
    }
    const r = linha.match(ROMANO);
    if (r && linha.length < 140 && (ehMaiusculo(r[2]) || (corpoIniciado && secao !== "objetivos" && secao !== "revisando"))) {
      if (ehMaiusculo(r[2]) || /^(topico|sinopse|introducao|conclusao|ignorar|palavraChave)$/.test(secao)) {
        corpoIniciado = true;
        topicos.push({ numero: r[1], titulo: capitalizar(r[2].replace(/[.:]$/, "")), linhas: [], sinopse: [] });
        secao = "topico";
        continue;
      }
    }
    if (secao === "ignorar") continue;
    empurrar(secao, linha);
  }

  const l: Partial<Licao> = {};
  let achados = 0;
  const todo = linhas.slice(0, 40).join("\n");

  // Cabeçalho: número, data, trimestre e título
  const num = todo.match(/\bli[cç][aã]o\s*(?:n[ºo°.]?\s*)?(\d{1,2})\b/i);
  if (num) {
    l.numero = Number(num[1]);
    achados++;
  }
  const dt = todo.match(/(\d{1,2})\s*[º°o]?\s*de\s+(janeiro|fevereiro|mar[cç]o|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro)\s+de\s+(\d{4})/i);
  if (dt) {
    const mes = MESES.findIndex((m) => semAcento(m) === semAcento(dt[2].toLowerCase())) + 1;
    l.data = `${dt[3]}-${String(mes).padStart(2, "0")}-${dt[1].padStart(2, "0")}`;
  }
  const tri = todo.match(/(\d)\s*[º°o]?\s*trimestre\s*(?:de\s*)?(\d{4})?/i);
  if (tri) l.trimestre = `${tri[1]}º Trimestre${tri[2] ? ` de ${tri[2]}` : ""}`;

  const candidatos = cabecalho.filter(
    (c) =>
      !/li[cç][aã]o\s*\d/i.test(c) &&
      !/\d{4}/.test(c) &&
      !/trimestre|li[cç][oõ]es b[ií]blicas|cpad|escola dominical|professor|aluno|adultos|jovens|www\.|http/i.test(c) &&
      c.replace(/[^A-Za-zÀ-ÿ]/g, "").length >= 3,
  );
  const tituloBruto = candidatos.find(ehMaiusculo) ?? candidatos[candidatos.length - 1];
  const tituloNaLinha = todo.match(/\bli[cç][aã]o\s*\d{1,2}\s*[-–—:.]\s*([^\n]{4,})/i);
  if (tituloNaLinha && !/\d{4}/.test(tituloNaLinha[1])) l.titulo = capitalizar(tituloNaLinha[1]);
  else if (tituloBruto) l.titulo = capitalizar(tituloBruto);
  if (l.titulo) achados++;

  // Texto Áureo
  const aureo = (buf.textoAureo ?? []).join(" ").trim();
  if (aureo) {
    const ref = aureo.match(/\(([^()]*\d+\s*[.:]\s*\d+[^()]*)\)\s*\.?$/);
    l.textoAureo = (ref ? aureo.slice(0, ref.index) : aureo).trim().replace(/^["“]|["”]$/g, "");
    l.textoAureoRef = ref ? ajustarReferencia(ref[1]) : "";
    achados++;
  }
  if (buf.verdadePratica) l.verdadePratica = juntarParagrafos(buf.verdadePratica);
  if (buf.leituraDiaria) l.leituraDiaria = buf.leituraDiaria.map(ajustarDiaria).filter(Boolean);

  // Leitura em classe: a primeira linha é a referência
  const classe = buf.leituraClasse ?? [];
  if (classe.length) {
    const primeira = classe[0];
    if (/\d+\s*[.:]\s*\d+/.test(primeira) && primeira.length < 80) {
      l.leituraRef = ajustarReferencia(primeira.replace(/[.;]$/, ""));
      l.leituraTexto = juntarVersiculos(classe.slice(1));
    } else l.leituraTexto = juntarVersiculos(classe);
    achados++;
  }

  // Hinos (números da Harpa)
  const hinos = (buf.hinos ?? []).slice(0, 3).join(" ");
  if (hinos) {
    l.hinos = [...new Set(hinos.match(/\b\d{1,3}\b/g) ?? [])].slice(0, 6);
    if (l.hinos.length) achados++;
  }
  if (buf.motivoOracao) l.motivoOracao = juntarParagrafos(buf.motivoOracao);
  if (buf.objetivoGeral) l.objetivoGeral = juntarParagrafos(buf.objetivoGeral);

  // Objetivos específicos: um por tópico
  const objetivos: string[] = [];
  for (const o of juntarParagrafos(buf.objetivos ?? []).split("\n")) {
    const m = o.match(ROMANO);
    if (m) objetivos.push(m[2].trim().replace(/[;.]$/, "."));
    else if (objetivos.length && !/^abaixo|refere-se|respectivos/i.test(o)) objetivos[objetivos.length - 1] += ` ${o}`;
  }
  if (objetivos.length) achados++;

  // Palavra-chave
  const pc = juntarParagrafos(buf.palavraChave ?? []);
  if (pc) {
    const m = pc.match(/^([^:\n]{1,40}):\s*([\s\S]*)$/);
    l.palavraChave = (m ? m[1] : pc.split(/[\n.]/)[0]).trim();
    l.palavraChaveDef = m ? m[2].trim() : pc.slice(l.palavraChave.length).replace(/^[.\s]+/, "");
    achados++;
  }
  if (buf.introducao) l.introducao = juntarParagrafos(buf.introducao);
  if (buf.conclusao) l.conclusao = juntarParagrafos(buf.conclusao);

  // Tópicos e subtópicos
  l.topicos = topicos.map((t, i) => {
    const subs: SubtopicoLicao[] = [];
    let solto: string[] = [];
    for (const linha of t.linhas) {
      const m = linha.match(NUMERADO);
      if (m && Number(m[1]) === subs.length + 1) {
        const resto = m[2];
        // "O propósito dos mandamentos. Texto do parágrafo…" → título até o primeiro ponto
        const corte = resto.search(/[.:]\s+\S/);
        const dividir = corte > 0 && corte < 110;
        const titulo = dividir ? resto.slice(0, corte) : resto.replace(/[.:]$/, "");
        subs.push({ titulo: capitalizar(titulo.trim()), texto: dividir ? resto.slice(corte + 1).trim() : "" });
        solto = [];
      } else if (subs.length) {
        const s = subs[subs.length - 1];
        s.texto = s.texto ? `${s.texto}\n${linha}` : linha;
      } else solto.push(linha);
    }
    subs.forEach((s) => (s.texto = juntarParagrafos(s.texto.split("\n"))));
    if (!subs.length && solto.length) subs.push({ titulo: "", texto: juntarParagrafos(solto) });
    return novoTopicoLicao({
      numero: t.numero,
      titulo: t.titulo,
      objetivo: objetivos[i] ?? "",
      subtopicos: subs,
      sinopse: juntarParagrafos(t.sinopse),
    });
  });
  if (l.topicos.length) achados += 2;

  // Revisando o conteúdo: perguntas numeradas, resposta logo abaixo
  const perguntas: PerguntaLicao[] = [];
  for (const linha of buf.revisando ?? []) {
    const m = linha.match(NUMERADO);
    if (m && Number(m[1]) === perguntas.length + 1) {
      const [p, ...r] = m[2].split(/(?<=\?)\s+/);
      perguntas.push({ pergunta: p.trim(), resposta: r.join(" ").replace(/^R(esp(osta)?)?[.:]\s*/i, "").trim() });
    } else if (perguntas.length) {
      const q = perguntas[perguntas.length - 1];
      const limpo = linha.replace(/^R(esp(osta)?)?[.:]\s*/i, "");
      if (!q.resposta && !q.pergunta.endsWith("?") && !/^R(esp(osta)?)?[.:]/i.test(linha)) q.pergunta += ` ${limpo}`;
      else q.resposta = q.resposta ? `${q.resposta} ${limpo}` : limpo;
    }
  }
  if (perguntas.length) {
    l.perguntas = perguntas;
    achados++;
  }
  if (l.textoAureoRef === "" && l.textoAureo) delete l.textoAureoRef;
  return { licao: l, achados };
}

function ajustarDiaria(l: string): string {
  return l.replace(/\s*[-–—]\s*/, " · ").replace(/(\d+)\s*\.\s*(\d+)/g, "$1:$2");
}

/** Versículos da leitura em classe: um por linha, começando pelo número. */
function juntarVersiculos(linhas: string[]): string {
  const saida: string[] = [];
  for (const l of linhas) {
    if (/^\d{1,3}\s*[-–—]?\s*\D/.test(l) || !saida.length) saida.push(l.replace(/^(\d{1,3})\s*[-–—]\s*/, "$1 "));
    else saida[saida.length - 1] += ` ${l}`;
  }
  return saida.join("\n");
}

/** Lição de exemplo (texto no formato da revista) para mostrar como o reconhecimento funciona. */
export const TEXTO_EXEMPLO = `Lição 5
1º de Novembro de 2026
O GRANDE MANDAMENTO
TEXTO ÁUREO
“Amarás, pois, o SENHOR, teu Deus, de todo o teu coração, e de toda a tua alma, e de todo o teu poder.” (Dt 6.5)
VERDADE PRÁTICA
O amor a Deus é o fundamento de toda a obediência cristã.
LEITURA DIÁRIA
Segunda – Dt 6.1-3 Ouvir para obedecer
Terça – Dt 6.4 O Senhor é o único Deus
Quarta – Mt 22.37,38 O grande mandamento
LEITURA BÍBLICA EM CLASSE
Deuteronômio 6.4-9
4 – Ouve, Israel, o SENHOR, nosso Deus, é o único SENHOR.
5 – Amarás, pois, o SENHOR, teu Deus, de todo o teu coração, e de toda a tua alma, e de todo o teu poder.
6 – E estas palavras que hoje te ordeno estarão no teu coração;
7 – e as intimarás a teus filhos e delas falarás assentado em tua casa.
HINOS SUGERIDOS: 217, 385, 432 da Harpa Cristã
OBJETIVO GERAL
Mostrar que o amor a Deus é a base da vida cristã.
OBJETIVOS ESPECÍFICOS
Abaixo, os objetivos específicos referem-se ao que o professor deve atingir em cada tópico.
I. Apresentar o amor a Deus como base dos mandamentos;
II. Destacar o lugar da Palavra na formação espiritual;
III. Mostrar o amor a Deus e ao próximo na prática.
PALAVRA-CHAVE
Amor: Entrega total do coração a Deus.
INTRODUÇÃO
Nesta lição, estudaremos o chamado de Deus a Israel para amá-lo de todo o coração.
I. O AMOR QUE SUSTENTA OS MANDAMENTOS
1. O propósito dos mandamentos. Deus deu os mandamentos para o bem do seu povo.
2. O chamado ao amor exclusivo. O Senhor não divide o coração do seu povo com outros deuses.
SINOPSE I
O amor a Deus é a base de toda obediência.
II. O AMOR DESPERTADO PELA PALAVRA
1. Avivados pela Palavra no coração. A Palavra precisa estar primeiro no coração do crente.
2. Ensinando a Palavra aos filhos. O lar é a primeira escola da fé.
III. COMO VIVER O AMOR DE DEUS NA PRÁTICA
1. Amar a Deus no dia a dia. O amor se mostra na obediência.
2. Amar o próximo. Quem ama a Deus ama também o seu irmão.
CONCLUSÃO
Amar a Deus de todo o coração é a resposta do crente à graça recebida.
REVISANDO O CONTEÚDO
1. Qual é a base dos mandamentos?
O amor a Deus.
2. Onde a Palavra deve estar primeiro?
No coração do crente.
3. Qual é a primeira escola da fé?
O lar.`;
