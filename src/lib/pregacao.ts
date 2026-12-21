// Transforma a mensagem em uma sequência de tópicos para o púlpito e o telão.
import { ROMANOS, ordemDasPartes, type Mensagem } from "./sermao";
import { lerReferencia } from "./biblia";

/** "v.1", "vv. 2-3" ou "2b" viram "Romanos 12:1" usando o texto-base da mensagem. */
export function completarReferencia(ref: string, base: string | undefined): string | undefined {
  const r = ref.trim();
  if (!r) return undefined;
  const so = r.match(/^v{1,2}\.?\s*(\d+[ab]?(?:\s*[-–,]\s*\d+[ab]?)*)$/i) ?? r.match(/^(\d+[ab]?(?:\s*[-–]\s*\d+[ab]?)?)$/);
  if (!so || !base) return r;
  const b = lerReferencia(base);
  if (!b) return r;
  return `${b.livro.nome} ${b.cap}:${so[1].replace(/\s+/g, "")}`;
}

export interface Nota {
  rotulo?: string;
  texto: string;
  aplicacao?: boolean;
}

export interface Slide {
  titulo: string;
  ref?: string;
  /** Texto maior (ex.: a leitura bíblica). */
  corpo?: string;
}

export interface Topico {
  id: string;
  /** Ex.: "Introdução", "Divisão I", "Subdivisão I.2". */
  rotulo: string;
  titulo: string;
  notas: Nota[];
  slide: Slide;
}

const limpo = (s: string | undefined | null) => (s ?? "").trim();

export function montarTopicos(m: Mensagem): Topico[] {
  const e = m.estrutura;
  const titulo = limpo(m.titulo) || "Mensagem sem título";
  const refBase = limpo(m.textoBase) || undefined;
  const topicos: Topico[] = [];

  // Frases-ponte (interrogativa e transições) entram como nota do tópico anterior.
  const ponte = (rotulo: string, texto: string) => {
    const t = limpo(texto);
    if (!t) return;
    const alvo = topicos[topicos.length - 1];
    if (alvo) alvo.notas.push({ rotulo, texto: t });
    else pendentes.push({ rotulo, texto: t });
  };
  const pendentes: Nota[] = [];
  const adicionar = (t: Topico) => {
    if (pendentes.length) t.notas.unshift(...pendentes.splice(0));
    topicos.push(t);
  };

  for (const b of ordemDasPartes(m.abordagem, e.divisoes.length)) {
    switch (b.tipo) {
      case "titulo":
        break;
      case "introducao":
        if (limpo(e.introducao))
          adicionar({
            id: "introducao",
            rotulo: "Introdução",
            titulo: "Introdução",
            notas: [{ texto: limpo(e.introducao) }],
            slide: { titulo, ref: refBase },
          });
        break;
      case "texto":
        if (refBase || limpo(e.leitura))
          adicionar({
            id: "texto",
            rotulo: "Leitura bíblica",
            titulo: refBase ?? "Leitura bíblica",
            notas: limpo(e.leitura) ? [{ texto: limpo(e.leitura) }] : [],
            slide: { titulo: refBase ?? "Leitura bíblica", corpo: limpo(e.leitura) || undefined },
          });
        break;
      case "proposicao":
        if (limpo(e.proposicao))
          adicionar({
            id: "proposicao",
            rotulo: "Proposição",
            titulo: "Ideia central",
            notas: [{ texto: limpo(e.proposicao) }],
            slide: { titulo: limpo(e.proposicao), ref: refBase },
          });
        break;
      case "interrogativa":
        ponte("Sentença interrogativa", e.interrogativa);
        break;
      case "transicao":
        ponte("Transição", e.divisoes[b.indice]?.transicao ?? "");
        break;
      case "divisao": {
        const d = e.divisoes[b.indice];
        if (!d) break;
        const rom = ROMANOS[b.indice] ?? String(b.indice + 1);
        const tituloDiv = limpo(d.titulo) || `Divisão ${rom}`;
        const notas: Nota[] = [];
        if (limpo(d.explicacao)) notas.push({ rotulo: "Explicação", texto: limpo(d.explicacao) });
        if (limpo(d.ilustracao)) notas.push({ rotulo: "Ilustração", texto: limpo(d.ilustracao) });
        if (limpo(d.aplicacao)) notas.push({ rotulo: "Aplicação", texto: limpo(d.aplicacao), aplicacao: true });
        if (d.subdivisoes.length)
          notas.push({
            rotulo: "Subdivisões",
            texto: d.subdivisoes.map((s, j) => `${rom}.${j + 1}  ${limpo(s.titulo) || "Subdivisão"}`).join("\n"),
          });
        adicionar({
          id: `div-${d.id}`,
          rotulo: `Divisão ${rom}`,
          titulo: `${rom}. ${tituloDiv}`,
          notas,
          slide: { titulo: tituloDiv, ref: completarReferencia(d.referencia, refBase) || refBase },
        });
        d.subdivisoes.forEach((s, j) => {
          const n: Nota[] = [];
          if (limpo(s.texto)) n.push({ texto: limpo(s.texto) });
          if (limpo(s.aplicacao)) n.push({ rotulo: "Aplicação", texto: limpo(s.aplicacao), aplicacao: true });
          const t = limpo(s.titulo) || `Subdivisão ${rom}.${j + 1}`;
          adicionar({
            id: `sub-${s.id}`,
            rotulo: `Subdivisão ${rom}.${j + 1}`,
            titulo: `${rom}.${j + 1}  ${t}`,
            notas: n,
            slide: { titulo: t, ref: completarReferencia(s.referencia || d.referencia, refBase) || refBase },
          });
        });
        break;
      }
      case "conclusao": {
        const notas: Nota[] = [];
        if (limpo(e.conclusao)) notas.push({ rotulo: "Recapitulação", texto: limpo(e.conclusao) });
        if (limpo(e.aplicacao)) notas.push({ rotulo: "Aplicação", texto: limpo(e.aplicacao), aplicacao: true });
        if (notas.length || !limpo(e.apelo))
          adicionar({ id: "conclusao", rotulo: "Conclusão", titulo: "Conclusão", notas, slide: { titulo, ref: refBase } });
        if (limpo(e.apelo))
          adicionar({
            id: "apelo",
            rotulo: "Apelo",
            titulo: "Apelo e ministração",
            notas: [{ texto: limpo(e.apelo) }],
            slide: { titulo, ref: refBase },
          });
        break;
      }
    }
  }

  if (!topicos.length) adicionar({ id: "titulo", rotulo: "Mensagem", titulo, notas: [], slide: { titulo, ref: refBase } });
  else if (pendentes.length) topicos[topicos.length - 1].notas.push(...pendentes);
  return topicos;
}

// ─── Cronômetro ───────────────────────────────────────────────

/** Cor do tempo restante: amarelo da metade em diante, vermelho nos 10% finais. */
export function corDoTempo(restanteSeg: number, totalSeg: number): "normal" | "metade" | "final" {
  const frac = totalSeg > 0 ? restanteSeg / totalSeg : 0;
  if (frac <= 0.1) return "final";
  if (frac <= 0.5) return "metade";
  return "normal";
}

export function formatarTempo(seg: number): string {
  const s = Math.max(0, Math.floor(seg));
  const h = Math.floor(s / 3600);
  const mm = String(Math.floor((s % 3600) / 60)).padStart(2, "0");
  const ss = String(s % 60).padStart(2, "0");
  return h ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

// ─── Telão (outra janela/aba no mesmo aparelho) ───────────────

export const CANAL_TELAO = "kerigma:telao";

export type MensagemTelao =
  | { tipo: "slide"; slide: Slide; preto: boolean; mensagem: string }
  | { tipo: "ola" }
  | { tipo: "fim" };
