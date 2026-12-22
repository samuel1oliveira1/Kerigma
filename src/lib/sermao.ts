// Modelo do sermão segundo a Homilética:
// Título, Introdução, Texto bíblico, Proposição (frase tema), Sentença interrogativa,
// Divisões (explicação, ilustração, aplicação e subdivisões, com sentenças de transição
// entre elas) e Conclusão (recapitulação, aplicação e apelo/ministração).
// A aplicação é opcional e pode aparecer em cada divisão, em cada subdivisão e na conclusão.

/** Id da pasta: as quatro de sempre ou uma criada pela pessoa (ex.: "p-depressao-x1"). */
export type Pasta = string;

export interface PastaInfo {
  id: Pasta;
  nome: string;
}
export type TipoSermao = "tematico" | "textual" | "expositivo";
export type Abordagem = "dedutiva" | "indutiva" | "mista";

/** Pastas iniciais (a pessoa pode renomear, apagar e criar outras). */
export const PASTAS: PastaInfo[] = [
  { id: "cultos", nome: "Cultos" },
  { id: "jovens", nome: "Jovens" },
  { id: "ebd", nome: "EBD" },
  { id: "celulas", nome: "Células" },
];

export const TIPOS: { id: TipoSermao; nome: string; descricao: string; dicaDivisao: string }[] = [
  {
    id: "tematico",
    nome: "Temático",
    descricao: "As divisões nascem do tema. Os textos de apoio podem vir de várias passagens da Bíblia.",
    dicaDivisao: "Desenvolva um aspecto do tema, com um texto de apoio.",
  },
  {
    id: "textual",
    nome: "Textual",
    descricao: "As divisões saem do próprio texto base, normalmente de 1 a 3 versículos.",
    dicaDivisao: "Tire a divisão do próprio texto (ex.: v.1, v.2a).",
  },
  {
    id: "expositivo",
    nome: "Expositivo",
    descricao: "Explica uma passagem mais longa, seguindo a ordem do texto e o seu contexto.",
    dicaDivisao: "Siga a ordem da passagem, bloco por bloco (ex.: vv.1-11).",
  },
];

export const ABORDAGENS: { id: Abordagem; nome: string; descricao: string }[] = [
  {
    id: "dedutiva",
    nome: "Dedutiva",
    descricao: "A proposição vem logo depois do texto bíblico, e as divisões a desenvolvem.",
  },
  {
    id: "indutiva",
    nome: "Indutiva",
    descricao: "Você parte de perguntas e observações e revela a proposição antes da conclusão.",
  },
  {
    id: "mista",
    nome: "Mista",
    descricao: "Começa com perguntas, revela a proposição no meio e desenvolve o restante a partir dela.",
  },
];

export interface Subdivisao {
  id: string;
  titulo: string;
  referencia: string;
  texto: string;
  aplicacao: string;
}

export interface Divisao {
  id: string;
  titulo: string;
  referencia: string;
  explicacao: string;
  ilustracao: string;
  aplicacao: string;
  subdivisoes: Subdivisao[];
  /** Sentença de transição que liga esta divisão à próxima. */
  transicao: string;
}

export interface Estrutura {
  introducao: string;
  /** Texto bíblico lido (a referência fica em Mensagem.textoBase). */
  leitura: string;
  proposicao: string;
  interrogativa: string;
  divisoes: Divisao[];
  /** Recapitulação da conclusão. */
  conclusao: string;
  /** Aplicação final (opcional). */
  aplicacao: string;
  apelo: string;
}

export interface Mensagem {
  id: string;
  titulo: string;
  textoBase: string;
  pasta: Pasta;
  tipo: TipoSermao;
  abordagem: Abordagem;
  estrutura: Estrutura;
  criadoEm: string;
  atualizadoEm: string;
}

export type TipoCompromisso = "pregacao" | "aula" | "ministracao" | "outro";

export const TIPOS_COMPROMISSO: { id: TipoCompromisso; nome: string }[] = [
  { id: "pregacao", nome: "Pregação" },
  { id: "aula", nome: "Aula EBD" },
  { id: "ministracao", nome: "Ministração" },
  { id: "outro", nome: "Outro" },
];

export interface Compromisso {
  id: string;
  titulo: string;
  /** Igreja ou local. */
  local: string;
  /** Data e hora (ISO). */
  inicio: string;
  tipo: TipoCompromisso;
  /** Quem convidou / contato. */
  contato: string;
  observacoes: string;
  mensagemId: string | null;
  licaoId: string | null;
}

export function novoCompromisso(parcial: Partial<Compromisso> = {}): Compromisso {
  return {
    titulo: "",
    local: "",
    inicio: new Date().toISOString(),
    tipo: "pregacao",
    contato: "",
    observacoes: "",
    mensagemId: null,
    licaoId: null,
    ...parcial,
    id: parcial.id ?? novoId(),
  };
}

export function novoId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
  });
}

export function novaSubdivisao(parcial: Partial<Subdivisao> = {}): Subdivisao {
  return { titulo: "", referencia: "", texto: "", aplicacao: "", ...parcial, id: parcial.id ?? novoId() };
}

type DivisaoAntiga = Partial<Divisao> & { desenvolvimento?: string };

export function novaDivisao(parcial: DivisaoAntiga = {}): Divisao {
  const { desenvolvimento, ...resto } = parcial;
  return {
    titulo: "",
    referencia: "",
    ilustracao: "",
    aplicacao: "",
    transicao: "",
    ...resto,
    // Mensagens antigas tinham um único campo "desenvolvimento": vira a explicação.
    explicacao: resto.explicacao ?? desenvolvimento ?? "",
    subdivisoes: Array.isArray(resto.subdivisoes) ? resto.subdivisoes.map((x) => novaSubdivisao(x)) : [],
    id: resto.id ?? novoId(),
  };
}

export function novaEstrutura(): Estrutura {
  return {
    introducao: "",
    leitura: "",
    proposicao: "",
    interrogativa: "",
    divisoes: [novaDivisao(), novaDivisao(), novaDivisao()],
    conclusao: "",
    aplicacao: "",
    apelo: "",
  };
}

/** Garante que uma estrutura vinda do banco tenha todos os campos. */
export function normalizarEstrutura(e: Partial<Estrutura> | null | undefined): Estrutura {
  const base = novaEstrutura();
  if (!e) return base;
  return {
    ...base,
    ...e,
    divisoes: Array.isArray(e.divisoes) ? e.divisoes.map((d) => novaDivisao(d)) : base.divisoes,
  };
}

export function novaMensagem(parcial: Partial<Mensagem> = {}): Mensagem {
  const agora = new Date().toISOString();
  return {
    titulo: "",
    textoBase: "",
    pasta: "cultos",
    tipo: "textual",
    abordagem: "dedutiva",
    estrutura: novaEstrutura(),
    criadoEm: agora,
    atualizadoEm: agora,
    ...parcial,
    id: parcial.id ?? novoId(),
  };
}

// ─── Ordem das partes ────────────────────────────────────────

export type Bloco =
  | { tipo: "titulo" }
  | { tipo: "introducao" }
  | { tipo: "texto" }
  | { tipo: "proposicao" }
  | { tipo: "interrogativa" }
  | { tipo: "divisao"; indice: number }
  | { tipo: "transicao"; indice: number }
  | { tipo: "conclusao" };

/**
 * Monta a ordem das partes conforme a abordagem:
 *  - Dedutiva: proposição logo após o texto bíblico;
 *  - Indutiva: proposição antes da conclusão;
 *  - Mista: proposição no meio das divisões.
 */
export function ordemDasPartes(abordagem: Abordagem, totalDivisoes: number): Bloco[] {
  const n = Math.max(0, totalDivisoes);
  // Na mista, a proposição entra depois da divisão que fica no meio (mínimo: depois da 1ª).
  const posicaoMista = n <= 1 ? n : Math.floor(n / 2);

  const corpo: Bloco[] = [];
  if (abordagem === "mista" && posicaoMista === 0) corpo.push({ tipo: "proposicao" });
  for (let i = 0; i < n; i++) {
    corpo.push({ tipo: "divisao", indice: i });
    if (abordagem === "mista" && i === posicaoMista - 1) corpo.push({ tipo: "proposicao" });
    if (i < n - 1) corpo.push({ tipo: "transicao", indice: i });
  }

  const inicio: Bloco[] = [{ tipo: "titulo" }, { tipo: "introducao" }, { tipo: "texto" }];
  const fim: Bloco[] = [{ tipo: "conclusao" }];

  if (abordagem === "dedutiva") {
    return [...inicio, { tipo: "proposicao" }, { tipo: "interrogativa" }, ...corpo, ...fim];
  }
  if (abordagem === "indutiva") {
    return [...inicio, { tipo: "interrogativa" }, ...corpo, { tipo: "proposicao" }, ...fim];
  }
  return [...inicio, { tipo: "interrogativa" }, ...corpo, ...fim];
}

export const ROMANOS = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];

export function nomeTipo(t: TipoSermao) {
  return TIPOS.find((x) => x.id === t)?.nome ?? t;
}
export function nomePasta(p: Pasta, lista: PastaInfo[] = PASTAS) {
  return lista.find((x) => x.id === p)?.nome ?? PASTAS.find((x) => x.id === p)?.nome ?? "Sem pasta";
}

export function novaPasta(nome: string): PastaInfo {
  const base = nome
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 24);
  return { id: `p-${base || "pasta"}-${Math.random().toString(36).slice(2, 6)}`, nome: nome.trim() };
}

/** Mensagem de exemplo (Rm 12:1-2) para quem quer ver a estrutura preenchida. */
export function mensagemExemplo(): Mensagem {
  return novaMensagem({
    titulo: "Culto racional",
    textoBase: "Romanos 12:1-2",
    pasta: "jovens",
    tipo: "textual",
    abordagem: "dedutiva",
    estrutura: {
      introducao:
        "Pergunte aos jovens: se Deus pedisse uma única coisa sua hoje, o que você entregaria? Paulo responde: tudo.",
      leitura:
        "Rogo-vos, pois, irmãos, pela compaixão de Deus, que apresenteis o vosso corpo em sacrifício vivo, santo e agradável a Deus, que é o vosso culto racional. E não vos conformeis com este mundo, mas transformai-vos pela renovação do vosso entendimento, para que experimenteis qual seja a boa, agradável e perfeita vontade de Deus.",
      proposicao: "Deus pede a vida inteira no altar.",
      interrogativa: "Quais são as marcas de uma vida apresentada a Deus?",
      divisoes: [
        novaDivisao({
          titulo: "Um corpo apresentado",
          referencia: "v.1",
          explicacao: "Paulo usa a linguagem do altar: o crente é um sacrifício vivo, santo e agradável.",
          ilustracao: "O sacrifício do Antigo Testamento morria no altar; o nosso continua vivo e servindo.",
          aplicacao: "Não é morrer por Deus uma vez, é viver para Ele todos os dias.",
          subdivisoes: [
            novaSubdivisao({ titulo: "Vivo", referencia: "v.1", texto: "Entrega contínua, não de um dia só." }),
            novaSubdivisao({ titulo: "Santo", referencia: "v.1", texto: "Separado para Deus." }),
            novaSubdivisao({
              titulo: "Agradável",
              referencia: "v.1",
              texto: "Aceito por Deus.",
              aplicacao: "Pergunte: o que em minha vida ainda não agrada a Deus?",
            }),
          ],
          transicao: "Além do corpo, Paulo fala da mente.",
        }),
        novaDivisao({
          titulo: "Uma mente renovada",
          referencia: "v.2a",
          explicacao: "Não se conformar é recusar o molde do mundo; renovar é deixar a Palavra moldar o pensamento.",
          aplicacao: "O que tem moldado a sua mente: o feed ou a Palavra?",
          transicao: "E quem renova a mente descobre a vontade de Deus.",
        }),
        novaDivisao({
          titulo: "Uma vontade experimentada",
          referencia: "v.2b",
          explicacao: "A vontade de Deus é boa, agradável e perfeita — e se prova na prática.",
        }),
      ],
      conclusao: "Recapitule: corpo apresentado, mente renovada, vontade experimentada. Deus pede a vida inteira.",
      aplicacao: "Esta semana, entregue a Deus uma área concreta: seu tempo, suas telas, seus relacionamentos.",
      apelo: "Convide os jovens a virem à frente e apresentarem a vida no altar. Momento de oração e ministração.",
    },
  });
}
