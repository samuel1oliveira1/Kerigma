// Traduz os códigos de morfologia do STEPBible para o português.
// Grego: códigos no estilo Robinson (V-PAI-1S, N-GSM, P-2AP…).
// Hebraico/aramaico: códigos do OpenScriptures (HR/Ncfsa, HVqp3ms…).

const CASO: Record<string, string> = { N: "nominativo", G: "genitivo", D: "dativo", A: "acusativo", V: "vocativo" };
const NUMERO: Record<string, string> = { S: "singular", P: "plural" };
const GENERO: Record<string, string> = { M: "masculino", F: "feminino", N: "neutro" };

const CLASSE_GREGO: Record<string, string> = {
  V: "verbo",
  N: "substantivo",
  A: "adjetivo",
  T: "artigo",
  P: "pronome pessoal",
  R: "pronome relativo",
  C: "pronome recíproco",
  D: "pronome demonstrativo",
  K: "pronome correlativo",
  I: "pronome interrogativo",
  X: "pronome indefinido",
  Q: "pronome correlativo/interrogativo",
  F: "pronome reflexivo",
  S: "pronome possessivo",
  ADV: "advérbio",
  CONJ: "conjunção",
  COND: "conjunção condicional",
  PREP: "preposição",
  PRT: "partícula",
  INJ: "interjeição",
  ARAM: "palavra aramaica",
  HEB: "palavra hebraica",
};

const TEMPO: Record<string, string> = {
  P: "presente",
  I: "imperfeito",
  F: "futuro",
  A: "aoristo",
  R: "perfeito",
  L: "mais-que-perfeito",
};
const VOZ: Record<string, string> = {
  A: "ativa",
  M: "média",
  P: "passiva",
  E: "média ou passiva",
  D: "média depoente",
  O: "passiva depoente",
  N: "média ou passiva depoente",
  Q: "ativa impessoal",
  X: "sem voz",
};
const MODO: Record<string, string> = {
  I: "indicativo",
  S: "subjuntivo",
  O: "optativo",
  M: "imperativo",
  N: "infinitivo",
  P: "particípio",
  R: "particípio imperativo",
};

function nominalGrego(s: string) {
  if (s === "PRI") return ["nome próprio indeclinável"];
  if (s === "NUI") return ["numeral indeclinável"];
  if (s === "LI") return ["letra indeclinável"];
  if (s === "OI") return ["indeclinável"];
  const out: string[] = [];
  let i = 0;
  if (/\d/.test(s[i] ?? "")) out.push(`${s[i++]}ª pessoa`);
  if (CASO[s[i]]) out.push(CASO[s[i++]]);
  if (NUMERO[s[i]]) out.push(NUMERO[s[i++]]);
  if (GENERO[s[i]]) out.push(GENERO[s[i++]]);
  return out;
}

function grego(codigo: string) {
  const partes = codigo.split("-");
  const cabeca = partes[0];
  const classe = CLASSE_GREGO[cabeca] ?? cabeca.toLowerCase();
  const det: string[] = [];
  if (cabeca === "V" && partes[1]) {
    const m = partes[1].match(/^(2?)([PIFARL])([AMPEDONQX])([ISOMNPR])$/);
    if (m) {
      det.push(`${TEMPO[m[2]]}${m[1] ? " (2º)" : ""}`, `voz ${VOZ[m[3]]}`, MODO[m[4]]);
      if (partes[2]) {
        const p = partes[2];
        if (m[4] === "P" || m[4] === "R") det.push(...nominalGrego(p));
        else {
          const pm = p.match(/^(\d)([SP])/);
          if (pm) det.push(`${pm[1]}ª pessoa`, NUMERO[pm[2]]);
        }
      }
    }
  } else if (partes[1]) {
    det.push(...nominalGrego(partes[1]));
  }
  const suf = partes[2];
  if (cabeca !== "V" && suf === "C") det.push("comparativo");
  if (cabeca !== "V" && suf === "S") det.push("superlativo");
  if (cabeca === "PRT" && partes[1] === "N") det.push("negação");
  if (cabeca === "PRT" && partes[1] === "I") det.push("interrogativa");
  return { classe, detalhes: det };
}

// ─── Hebraico / aramaico ──────────────────────────────────────

const RADICAL_HEB: Record<string, string> = {
  q: "Qal", N: "Nifal", p: "Piel", P: "Pual", h: "Hifil", H: "Hofal", t: "Hitpael", o: "Polel", O: "Polal",
  r: "Hitpolel", m: "Poel", M: "Poal", k: "Palel", K: "Pulal", Q: "Qal passivo", l: "Pilpel", L: "Polpal",
  f: "Hitpalpel", D: "Nitpael", j: "Pealal", i: "Pilel", u: "Hotpaal", c: "Tiftil", v: "Hishtafel",
  w: "Nitpalel", y: "Nitpoel", z: "Hitpoel",
};
const RADICAL_ARAM: Record<string, string> = {
  q: "Peal", Q: "Peil", u: "Hitpeel", p: "Pael", P: "Itpaal", M: "Hitpaal", a: "Afel", h: "Hafel",
  s: "Safel", e: "Shafel", H: "Hofal", i: "Itpeel", t: "Hishtafel", v: "Ishtafel", w: "Hitafel",
  o: "Polel", z: "Itpoel", r: "Hitpolel", f: "Hitpalpel", b: "Hofal", c: "Tifel", m: "Poel", l: "Palpel",
  L: "Itpalpel", O: "Itpolel", G: "Itafal",
};
const CONJUGACAO: Record<string, string> = {
  p: "perfeito",
  q: "perfeito consecutivo",
  i: "imperfeito",
  w: "imperfeito consecutivo",
  h: "coortativo",
  j: "jussivo",
  v: "imperativo",
  r: "particípio ativo",
  s: "particípio passivo",
  a: "infinitivo absoluto",
  c: "infinitivo construto",
};
const GEN_H: Record<string, string> = { m: "masculino", f: "feminino", b: "comum de dois", c: "comum" };
const NUM_H: Record<string, string> = { s: "singular", p: "plural", d: "dual" };
const ESTADO: Record<string, string> = { a: "absoluto", c: "construto", d: "determinado" };

function pessoaGeneroNumero(s: string) {
  const out: string[] = [];
  let i = 0;
  if (/[123]/.test(s[i] ?? "")) out.push(`${s[i++]}ª pessoa`);
  if (GEN_H[s[i]]) out.push(GEN_H[s[i++]]);
  if (NUM_H[s[i]]) out.push(NUM_H[s[i++]]);
  if (ESTADO[s[i]]) out.push(ESTADO[s[i++]]);
  return out;
}

function segmentoHebraico(seg: string, aramaico: boolean): { classe: string; detalhes: string[] } {
  const c = seg[0];
  const r = seg.slice(1);
  switch (c) {
    case "N": {
      const tipo = { c: "substantivo", g: "gentílico", p: "nome próprio", x: "substantivo" }[r[0]] ?? "substantivo";
      return { classe: tipo, detalhes: pessoaGeneroNumero(r.slice(1)) };
    }
    case "A": {
      const tipo = { a: "adjetivo", c: "numeral cardinal", g: "adjetivo gentílico", o: "numeral ordinal" }[r[0]] ?? "adjetivo";
      return { classe: tipo, detalhes: pessoaGeneroNumero(r.slice(1)) };
    }
    case "V": {
      const radical = (aramaico ? RADICAL_ARAM : RADICAL_HEB)[r[0]];
      const conj = CONJUGACAO[r[1]];
      return { classe: "verbo", detalhes: [radical, conj, ...pessoaGeneroNumero(r.slice(2))].filter(Boolean) as string[] };
    }
    case "P": {
      const tipo =
        { d: "pronome demonstrativo", f: "pronome indefinido", i: "pronome interrogativo", p: "pronome pessoal", r: "pronome relativo" }[
          r[0]
        ] ?? "pronome";
      return { classe: tipo, detalhes: pessoaGeneroNumero(r.slice(1)) };
    }
    case "R":
      return { classe: r[0] === "d" ? "preposição com artigo" : "preposição", detalhes: [] };
    case "C":
      return { classe: "conjunção", detalhes: [] };
    case "D":
      return { classe: "advérbio", detalhes: [] };
    case "S": {
      if (r[0] === "p") return { classe: "sufixo pronominal", detalhes: pessoaGeneroNumero(r.slice(1)) };
      if (r[0] === "d") return { classe: "sufixo direcional", detalhes: [] };
      return { classe: "sufixo paragógico", detalhes: [] };
    }
    case "T": {
      const tipo =
        {
          a: "partícula afirmativa",
          d: "artigo definido",
          e: "partícula exortativa",
          i: "partícula interrogativa",
          j: "interjeição",
          m: "partícula demonstrativa",
          n: "negação",
          o: "marcador de objeto direto",
          r: "partícula relativa",
        }[r[0]] ?? "partícula";
      return { classe: tipo, detalhes: [] };
    }
    default:
      return { classe: seg, detalhes: [] };
  }
}

function hebraico(codigo: string) {
  const aramaico = codigo[0] === "A";
  const segs = codigo
    .slice(1)
    .split("/")
    .filter(Boolean)
    .map((s) => segmentoHebraico(s, aramaico));
  // A palavra principal é o último segmento que não é sufixo.
  const principal = [...segs].reverse().find((s) => !s.classe.startsWith("sufixo")) ?? segs[segs.length - 1];
  const extras = segs.filter((s) => s !== principal).map((s) => s.classe + (s.detalhes.length ? ` (${s.detalhes.join(", ")})` : ""));
  return {
    classe: principal?.classe ?? "",
    detalhes: [...(principal?.detalhes ?? []), ...(extras.length ? [`com ${extras.join(" + ")}`] : [])],
    aramaico,
  };
}

/** Descreve um código de morfologia em português. */
export function descreverMorfologia(codigo: string): { classe: string; detalhes: string[]; idioma: string } {
  if (!codigo) return { classe: "", detalhes: [], idioma: "" };
  if (/^[HA][A-Z]/.test(codigo) && !/^(ADV|ARAM|HEB)$/.test(codigo.split("-")[0])) {
    const h = hebraico(codigo);
    return { classe: h.classe, detalhes: h.detalhes, idioma: h.aramaico ? "aramaico" : "hebraico" };
  }
  const g = grego(codigo);
  return { ...g, idioma: "grego" };
}
