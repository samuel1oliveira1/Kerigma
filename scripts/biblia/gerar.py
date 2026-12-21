#!/usr/bin/env python3
"""
Gera os dados do Estudo do texto (tela 3) a partir de fontes abertas:

  * Bíblia Livre (CC BY 3.0) — texto em português
      https://github.com/blivre/BibliaLivre  (JSON via https://github.com/Projeto-Euaggelion/biblia.publica)
  * STEPBible TAGNT/TAHOT e léxicos TBESG/TBESH (CC BY 4.0, Tyndale House, Cambridge)
      https://github.com/STEPBible/STEPBible-Data

A ligação palavra-a-palavra português → original é feita por alinhamento
estatístico (eflomal) sobre a Bíblia inteira. É automática: pode errar em
algumas palavras, por isso o app mostra sempre o versículo original completo.

Uso:
  python3 -m venv venv && venv/bin/pip install eflomal
  venv/bin/python scripts/biblia/gerar.py --blivre <pasta com blivre-*.json> --step <pasta STEPBible-Data>

Saída:
  public/biblia/<livro>/<capitulo>.json   texto + original + ligações
  public/biblia/lexico/<G|H><centena>.json léxico por número Strong
  src/lib/biblia-livros.json              lista de livros
"""
import argparse
import collections
import glob
import html
import json
import os
import re
import tempfile
import unicodedata

# (sigla Bíblia Livre, código STEPBible, slug BibleHub)
LIVROS = [
    ("gn", "Gen", "genesis"), ("ex", "Exo", "exodus"), ("lv", "Lev", "leviticus"), ("nm", "Num", "numbers"),
    ("dt", "Deu", "deuteronomy"), ("js", "Jos", "joshua"), ("jz", "Jdg", "judges"), ("rt", "Rut", "ruth"),
    ("1sm", "1Sa", "1_samuel"), ("2sm", "2Sa", "2_samuel"), ("1rs", "1Ki", "1_kings"), ("2rs", "2Ki", "2_kings"),
    ("1cr", "1Ch", "1_chronicles"), ("2cr", "2Ch", "2_chronicles"), ("ed", "Ezr", "ezra"), ("ne", "Neh", "nehemiah"),
    ("et", "Est", "esther"), ("job", "Job", "job"), ("sl", "Psa", "psalms"), ("pv", "Pro", "proverbs"),
    ("ec", "Ecc", "ecclesiastes"), ("ct", "Sng", "songs"), ("is", "Isa", "isaiah"), ("jr", "Jer", "jeremiah"),
    ("lm", "Lam", "lamentations"), ("ez", "Ezk", "ezekiel"), ("dn", "Dan", "daniel"), ("os", "Hos", "hosea"),
    ("jl", "Jol", "joel"), ("am", "Amo", "amos"), ("ob", "Oba", "obadiah"), ("jn", "Jon", "jonah"),
    ("mq", "Mic", "micah"), ("na", "Nam", "nahum"), ("hc", "Hab", "habakkuk"), ("sf", "Zep", "zephaniah"),
    ("ag", "Hag", "haggai"), ("zc", "Zec", "zechariah"), ("ml", "Mal", "malachi"),
    ("mt", "Mat", "matthew"), ("mc", "Mrk", "mark"), ("lc", "Luk", "luke"), ("jo", "Jhn", "john"),
    ("at", "Act", "acts"), ("rm", "Rom", "romans"), ("1co", "1Co", "1_corinthians"), ("2co", "2Co", "2_corinthians"),
    ("gl", "Gal", "galatians"), ("ef", "Eph", "ephesians"), ("fp", "Php", "philippians"), ("cl", "Col", "colossians"),
    ("1ts", "1Th", "1_thessalonians"), ("2ts", "2Th", "2_thessalonians"), ("1tm", "1Ti", "1_timothy"),
    ("2tm", "2Ti", "2_timothy"), ("tt", "Tit", "titus"), ("fm", "Phm", "philemon"), ("hb", "Heb", "hebrews"),
    ("tg", "Jas", "james"), ("1pe", "1Pe", "1_peter"), ("2pe", "2Pe", "2_peter"), ("1jo", "1Jn", "1_john"),
    ("2jo", "2Jn", "2_john"), ("3jo", "3Jn", "3_john"), ("jd", "Jud", "jude"), ("ap", "Rev", "revelation"),
]
STEP_PARA_SIGLA = {s: b for b, s, _ in LIVROS}

PALAVRA = re.compile(r"[0-9A-Za-zÀ-ÖØ-öø-ÿ]+")
REF = re.compile(r"^([1-3]?[A-Za-z]{2,3})\.(\d+)\.(\d+)(?:\([^)]*\))?#(\d+)=(\S*)$")
# Palavras de ligação: só entram no "traduzido como" se a palavra original não tiver outra tradução.
COMUNS = set(
    """a o as os de do da dos das e em no na nos nas num numa um uma uns umas que se por pelo pela pelos pelas
    para pra com como ao aos à às ali aí lá cá isso isto este esta estes estas esse essa esses essas aquele aquela
    aqueles aquelas aquilo ele ela eles elas eu tu nós vós lhe lhes me te nos vos seu sua seus suas meu minha meus
    minhas teu tua teus tuas nosso nossa nossos nossas vosso vossa vossos vossas dele dela deles delas não nem mas
    pois porque quando então também já mais muito muitos tão estava estavam estão está estar é foi era eram ser são
    sou somos havia há houve tem tinha ter sobre até entre""".split()
)
CANTILACAO = re.compile(r"[\u0591-\u05AF\u05BD\u05C0\u05C3-\u05C7]")


def strong_normal(s):
    """G0040G → ('G40G', 'G40'): forma estendida e forma base, sem zeros à esquerda."""
    m = re.match(r"^([GH])0*(\d+)([A-Za-z]?)", s.strip())
    if not m:
        return None, None
    letra, num, suf = m.groups()
    return f"{letra}{num}{suf}", f"{letra}{num}"


# ─── Leitura do original ──────────────────────────────────────

def ler_step(pasta_step):
    """Retorna {(sigla, cap, vers): [palavra, ...]}; palavra = dict."""
    versos = collections.defaultdict(list)
    arquivos = sorted(glob.glob(os.path.join(pasta_step, "Translators Amalgamated OT+NT", "*.txt")))
    for caminho in arquivos:
        hebraico = "TAHOT" in os.path.basename(caminho)
        with open(caminho, encoding="utf-8") as f:
            for linha in f:
                if not linha or linha[0] in "#\t \n":
                    continue
                campos = linha.rstrip("\n").split("\t")
                m = REF.match(campos[0])
                if not m:
                    continue
                livro, cap, vers, _n, tipo = m.groups()
                sigla = STEP_PARA_SIGLA.get(livro)
                if not sigla:
                    continue
                cap, vers = int(cap), int(vers)
                if hebraico:
                    superficie = CANTILACAO.sub("", campos[1]).replace("/", "").replace("\\", "")
                    translit = re.sub(r"[./\\'\-]", "", campos[2]).lower()
                    glosa = campos[3].replace("/ ", " ").replace("/", " ").strip()
                    morfemas = re.findall(r"H\d+[A-Za-z]?", campos[4])
                    principal = re.search(r"\{(H\d+[A-Za-z]?)\}", campos[4])
                    principal = principal.group(1) if principal else (morfemas[-1] if morfemas else "")
                    morf = campos[5]
                else:
                    if "K" not in tipo and "k" not in tipo:  # só palavras do Texto Recebido (base da Bíblia Livre)
                        continue
                    sm = re.match(r"^(.*?)\s*\((.*)\)\s*$", campos[1])
                    superficie, translit = (sm.group(1), sm.group(2)) if sm else (campos[1], "")
                    glosa = campos[2].strip()
                    st, _, morf = campos[3].partition("=")
                    morfemas = [st]
                    principal = st
                ext, _base = strong_normal(principal)
                if not ext:
                    continue
                versos[(sigla, cap, vers)].append(
                    {
                        "s": superficie.strip(),
                        "t": translit.strip(),
                        "g": ext,
                        "m": morf.strip(),
                        "e": glosa,
                        "alinhar": [strong_normal(x)[1] for x in morfemas if strong_normal(x)[1]],
                    }
                )
    return versos


def ler_lexico(pasta_step):
    lex = {}
    for caminho in glob.glob(os.path.join(pasta_step, "Lexicons", "TBES*.txt")):
        with open(caminho, encoding="utf-8") as f:
            for linha in f:
                c = linha.rstrip("\n").split("\t")
                if len(c) < 8 or not re.match(r"^[GH]\d+", c[0]):
                    continue
                # c[0] = Strong base; c[1] = "H0430G = a Name of…" (Strong estendido); c[2] = verbete relacionado
                ext, base = strong_normal(c[1].split("=")[0] or c[0])
                if not ext:
                    continue
                definicao = c[7]
                definicao = re.sub(r"<ref='[^']*'>([^<]*)</ref>", r"\1", definicao)
                definicao = re.sub(r"(?i)<br\s*/?>", "\n", definicao)
                definicao = re.sub(r"<[^>]+>", "", definicao)
                definicao = html.unescape(definicao)
                definicao = re.sub(r"[ \t]+", " ", definicao)
                definicao = re.sub(r"\n\s*", "\n", definicao).strip(" :\n")
                definicao = definicao.replace("__", "")
                entrada = {
                    "l": c[3].strip(),
                    "t": c[4].strip().replace(".", "") if c[0].startswith("H") else c[4].strip(),
                    "c": c[5].strip(),
                    "g": c[6].strip(),
                    "d": definicao[:2500],
                }
                lex.setdefault(ext, entrada)
                lex.setdefault(base, entrada)
    return lex


# ─── Leitura do português ─────────────────────────────────────

def ler_blivre(pasta):
    livros = {}
    for sigla, _step, _bh in LIVROS:
        with open(os.path.join(pasta, f"blivre-{sigla}.json"), encoding="utf-8") as f:
            livros[sigla] = json.load(f)
    return livros


def tokenizar(texto):
    """Lista de (texto, é_palavra)."""
    partes, pos = [], 0
    for m in PALAVRA.finditer(texto):
        if m.start() > pos:
            partes.append((texto[pos : m.start()], False))
        partes.append((m.group(0), True))
        pos = m.end()
    if pos < len(texto):
        partes.append((texto[pos:], False))
    return partes


def normal_pt(p):
    return unicodedata.normalize("NFC", p.lower())


# ─── Alinhamento ──────────────────────────────────────────────

def ler_links(caminho):
    with open(caminho) as f:
        for linha in f:
            yield {tuple(map(int, par.split("-"))) for par in linha.split()}


def grow_diag_final_and(fwd, rev, n_src, n_trg):
    alin = fwd & rev
    uniao = fwd | rev
    vizinhos = [(-1, 0), (0, -1), (1, 0), (0, 1), (-1, -1), (-1, 1), (1, -1), (1, 1)]
    mudou = True
    while mudou:
        mudou = False
        for (i, j) in sorted(alin):
            for di, dj in vizinhos:
                ni, nj = i + di, j + dj
                if (ni, nj) in uniao and (ni, nj) not in alin:
                    src_livre = all(a != ni for a, _ in alin)
                    trg_livre = all(b != nj for _, b in alin)
                    if src_livre or trg_livre:
                        alin.add((ni, nj))
                        mudou = True
    for (i, j) in sorted(uniao):
        src_livre = all(a != i for a, _ in alin)
        trg_livre = all(b != j for _, b in alin)
        if src_livre and trg_livre:
            alin.add((i, j))
    return alin


def alinhar(pares):
    """pares: lista de (tokens_origem, tokens_portugues). Retorna lista de sets (i_origem, j_pt)."""
    import eflomal

    with tempfile.TemporaryDirectory() as tmp:
        src = os.path.join(tmp, "src.txt")
        trg = os.path.join(tmp, "trg.txt")
        fwd = os.path.join(tmp, "fwd.txt")
        rev = os.path.join(tmp, "rev.txt")
        with open(src, "w") as fs, open(trg, "w") as ft:
            for o, p in pares:
                fs.write(" ".join(o) + "\n")
                ft.write(" ".join(p) + "\n")
        aligner = eflomal.Aligner(target_prefix_len=5)
        with open(src) as fs, open(trg) as ft:
            aligner.align(fs, ft, links_filename_fwd=fwd, links_filename_rev=rev, quiet=False)
        return [
            grow_diag_final_and(a, b, len(o), len(p))
            for a, b, (o, p) in zip(ler_links(fwd), ler_links(rev), pares)
        ]


# ─── Principal ────────────────────────────────────────────────

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--blivre", required=True)
    ap.add_argument("--step", required=True)
    ap.add_argument("--saida", default=os.path.join(os.path.dirname(__file__), "..", ".."))
    a = ap.parse_args()

    raiz = os.path.abspath(a.saida)
    print("lendo STEPBible…")
    original = ler_step(a.step)
    lexico = ler_lexico(a.step)
    print("lendo Bíblia Livre…")
    blivre = ler_blivre(a.blivre)

    # Monta o corpus paralelo
    chaves, pares, mapas = [], [], []
    for sigla, _s, _b in LIVROS:
        for cap in blivre[sigla]["chapters"]:
            for v in cap["verses"]:
                k = (sigla, cap["number"], v["number"])
                palavras = original.get(k)
                if not palavras:
                    continue
                src, mapa = [], []
                for i, p in enumerate(palavras):
                    for st in p["alinhar"]:
                        src.append(st)
                        mapa.append(i)
                trg = [normal_pt(t) for t, eh in tokenizar(v["text"]) if eh]
                if not src or not trg:
                    continue
                chaves.append(k)
                pares.append((src, trg))
                mapas.append(mapa)
    print(f"alinhando {len(pares)} versículos…")
    links = alinhar(pares)

    # Nomes de livros (citações como "Oseias 6:6" dentro do texto) não contam como tradução.
    nomes_livros = {normal_pt(w) for l in blivre.values() for w in PALAVRA.findall(l["name"])}

    ligacoes = {}  # (sigla,cap,vers) -> {j_pt: set(i_palavra)}
    traducoes = collections.defaultdict(collections.Counter)
    for k, (src, trg), mapa, ls in zip(chaves, pares, mapas, links):
        por_pt = collections.defaultdict(set)
        for i, j in ls:
            por_pt[j].add(mapa[i])
            st = src[i]
            if not re.match(r"^H9\d\d\d$", st) and not trg[j].isdigit() and trg[j] not in nomes_livros:  # prefixos hebraicos (e, em, o…) não entram no "traduzido como"
                traducoes[st][trg[j]] += 1
        ligacoes[k] = por_pt

    # Capítulos
    saida_biblia = os.path.join(raiz, "public", "biblia")
    lista_livros = []
    total = 0
    for sigla, step, bh in LIVROS:
        livro = blivre[sigla]
        lista_livros.append(
            {
                "id": sigla,
                "nome": livro["name"],
                "step": step,
                "bh": bh,
                "at": LIVROS.index((sigla, step, bh)) < 39,
                "caps": [len(c["verses"]) for c in livro["chapters"]],
            }
        )
        os.makedirs(os.path.join(saida_biblia, sigla), exist_ok=True)
        for cap in livro["chapters"]:
            versos = []
            for v in cap["verses"]:
                k = (sigla, cap["number"], v["number"])
                palavras = original.get(k, [])
                por_pt = ligacoes.get(k, {})
                pt, j, texto_livre = [], 0, ""
                for t, eh in tokenizar(v["text"]):
                    if eh:
                        idx = sorted(por_pt.get(j, ()))
                        j += 1
                        if idx:
                            if texto_livre:
                                pt.append(texto_livre)
                                texto_livre = ""
                            pt.append([t, idx[0] if len(idx) == 1 else idx])
                            continue
                    texto_livre += t
                if texto_livre:
                    pt.append(texto_livre)
                versos.append(
                    {
                        "n": v["number"],
                        "pt": pt,
                        "o": [[p["s"], p["t"], p["g"], p["m"], p["e"]] for p in palavras],
                    }
                )
            with open(os.path.join(saida_biblia, sigla, f"{cap['number']}.json"), "w", encoding="utf-8") as f:
                json.dump({"v": versos}, f, ensure_ascii=False, separators=(",", ":"))
            total += 1

    # Léxico em blocos de 100
    usados = set()
    for palavras in original.values():
        for p in palavras:
            usados.add(p["g"])
            usados.add(strong_normal(p["g"])[1])
    blocos = collections.defaultdict(dict)
    for st in usados:
        ent = lexico.get(st) or lexico.get(strong_normal(st)[1])
        if not ent:
            continue
        base = strong_normal(st)[1]
        trad = traducoes.get(base, collections.Counter())
        soma = sum(trad.values()) or 1
        candidatos = [[w, n] for w, n in trad.most_common(30) if n >= 2 or n / soma >= 0.2]
        plenas = [c for c in candidatos if c[0] not in COMUNS]
        # Se as palavras "cheias" são minoria (ex.: artigo grego), a palavra original é mesmo de ligação.
        usar_plenas = sum(n for _, n in plenas) >= 0.3 * sum(n for _, n in candidatos)
        pt_mais = (plenas if plenas and usar_plenas else candidatos)[:6]
        num = int(re.sub(r"\D", "", base))
        blocos[f"{base[0]}{num // 100}"][st] = {**ent, "pt": pt_mais}
    os.makedirs(os.path.join(saida_biblia, "lexico"), exist_ok=True)
    for nome, entradas in blocos.items():
        with open(os.path.join(saida_biblia, "lexico", f"{nome}.json"), "w", encoding="utf-8") as f:
            json.dump(entradas, f, ensure_ascii=False, separators=(",", ":"))

    with open(os.path.join(raiz, "src", "lib", "biblia-livros.json"), "w", encoding="utf-8") as f:
        json.dump(lista_livros, f, ensure_ascii=False, indent=1)

    sem = [k for k in chaves if not ligacoes.get(k)]
    print(f"capítulos: {total} · blocos de léxico: {len(blocos)} · versículos sem ligação: {len(sem)}")


if __name__ == "__main__":
    main()
