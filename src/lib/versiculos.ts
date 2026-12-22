// Versículo do dia: um por dia, em ciclo. Texto da Bíblia Livre (carregado dos dados da Bíblia).

export type Tema = "pregacao" | "oracao" | "palavra" | "espirito" | "fe" | "servico" | "consolo";

export const CONVITES: Record<Tema, string> = {
  pregacao: "Leve a Palavra hoje: alguém precisa ouvir o que Deus colocou no seu coração.",
  oracao: "Antes de falar aos homens a respeito de Deus, fale com Deus a respeito dos homens.",
  palavra: "Separe um tempo hoje para ler, meditar e guardar a Palavra no coração.",
  espirito: "Busque a presença do Espírito Santo: é Ele quem dá poder à mensagem.",
  fe: "Confie: Aquele que chamou você é fiel para completar a obra.",
  servico: "Sirva com alegria: o seu trabalho no Senhor não é em vão.",
  consolo: "Descanse no Senhor: Ele sustenta quem sustenta o rebanho.",
};

/** [referência, tema] */
export const VERSICULOS: [string, Tema][] = [
  ["2Tm 4:2", "pregacao"], ["Sl 119:105", "palavra"], ["At 1:8", "espirito"], ["1Ts 5:17", "oracao"],
  ["Is 40:8", "palavra"], ["Rm 10:14", "pregacao"], ["Jr 33:3", "oracao"], ["Js 1:8", "palavra"],
  ["Zc 4:6", "espirito"], ["Hb 11:6", "fe"], ["1Co 15:58", "servico"], ["Mt 11:28", "consolo"],
  ["Mc 16:15", "pregacao"], ["Fp 4:6", "oracao"], ["Hb 4:12", "palavra"], ["At 2:4", "espirito"],
  ["Is 41:10", "consolo"], ["Rm 1:16", "pregacao"], ["Mt 6:6", "oracao"], ["Sl 119:11", "palavra"],
  ["Jo 14:26", "espirito"], ["Fp 1:6", "fe"], ["Cl 3:23", "servico"], ["Sl 46:1", "consolo"],
  ["Is 52:7", "pregacao"], ["Tg 5:16", "oracao"], ["2Tm 3:16", "palavra"], ["Ef 5:18", "espirito"],
  ["Rm 8:28", "fe"], ["1Pe 4:10", "servico"], ["Sl 23:1", "consolo"], ["1Co 2:4", "pregacao"],
  ["Lc 18:1", "oracao"], ["Sl 1:2", "palavra"], ["Gl 5:22", "espirito"], ["Pv 3:5", "fe"],
  ["Gl 6:9", "servico"], ["2Co 12:9", "consolo"], ["Mt 28:19", "pregacao"], ["Mt 26:41", "oracao"],
  ["Jo 17:17", "palavra"], ["Rm 8:26", "espirito"], ["Mc 9:23", "fe"], ["Mc 10:45", "servico"],
  ["Is 40:31", "consolo"], ["1Co 9:16", "pregacao"], ["Sl 5:3", "oracao"], ["Mt 4:4", "palavra"],
  ["Lc 11:13", "espirito"], ["2Co 5:7", "fe"], ["Jo 13:15", "servico"], ["Sl 121:2", "consolo"],
  ["At 4:31", "pregacao"], ["Fp 4:7", "oracao"], ["Tg 1:22", "palavra"], ["Jo 16:13", "espirito"],
  ["Rm 10:17", "fe"], ["1Pe 5:2", "servico"], ["Mt 5:4", "consolo"], ["Jr 20:9", "pregacao"],
  ["1Jo 5:14", "oracao"], ["Sl 19:7", "palavra"], ["At 2:17", "espirito"], ["Hb 10:23", "fe"],
  ["Ef 2:10", "servico"], ["Sl 34:18", "consolo"], ["Ez 3:17", "pregacao"], ["2Cr 7:14", "oracao"],
  ["Dt 6:6", "palavra"], ["1Co 3:16", "espirito"], ["Is 26:3", "fe"], ["Rm 12:11", "servico"],
  ["2Co 1:3", "consolo"], ["At 20:24", "pregacao"], ["Sl 145:18", "oracao"], ["Cl 3:16", "palavra"],
  ["2Tm 1:7", "espirito"], ["Rm 15:13", "fe"], ["Mt 25:21", "servico"], ["Na 1:7", "consolo"],
  ["1Pe 3:15", "pregacao"], ["Mt 7:7", "oracao"], ["Sl 119:130", "palavra"], ["Ef 3:16", "espirito"],
  ["Mt 17:20", "fe"], ["Gl 5:13", "servico"], ["Jo 14:27", "consolo"], ["Is 6:8", "pregacao"],
  ["Ef 6:18", "oracao"], ["Pv 30:5", "palavra"], ["Ef 4:30", "espirito"], ["Sl 37:5", "fe"],
  ["1Co 4:2", "servico"], ["Sl 55:22", "consolo"], ["At 5:42", "pregacao"], ["Mc 1:35", "oracao"],
  ["Jo 8:31", "palavra"], ["Rm 8:14", "espirito"], ["Hb 12:2", "fe"], ["Mt 5:16", "servico"],
  ["1Pe 5:7", "consolo"], ["1Tm 4:13", "pregacao"], ["Sl 62:8", "oracao"], ["Lc 11:28", "palavra"],
  ["1Co 12:7", "espirito"], ["Mc 11:24", "fe"], ["2Tm 2:15", "servico"], ["Is 43:2", "consolo"],
  ["Lc 4:18", "pregacao"], ["Jo 15:7", "oracao"], ["Sl 33:4", "palavra"], ["At 10:44", "espirito"],
  ["Rm 4:21", "fe"], ["Ef 4:11", "servico"], ["Sl 27:1", "consolo"], ["1Tm 4:12", "pregacao"],
];

/** Índice do dia no ciclo (muda à meia-noite local). */
export function versiculoDoDia(data = new Date()): { ref: string; tema: Tema; convite: string } {
  const dia = Math.floor(Date.UTC(data.getFullYear(), data.getMonth(), data.getDate()) / 86400000);
  const [ref, tema] = VERSICULOS[dia % VERSICULOS.length];
  return { ref, tema, convite: CONVITES[tema] };
}
