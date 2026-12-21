# Dados bíblicos do Kerigma

Gerados por `scripts/biblia/gerar.py`. Não edite à mão: rode o script de novo.

| Conteúdo | Fonte | Licença |
|----------|-------|---------|
| Texto em português | **Bíblia Livre** — https://github.com/blivre/BibliaLivre (JSON organizado pelo projeto biblia.publica) | CC BY 3.0 BR |
| Grego (Texto Recebido), hebraico, Strong, morfologia | **STEPBible TAGNT / TAHOT** — Tyndale House, Cambridge — https://github.com/STEPBible/STEPBible-Data | CC BY 4.0 |
| Léxico (definições em inglês) | **STEPBible TBESG / TBESH** (Abbott-Smith; Brown-Driver-Briggs resumido) | CC BY 4.0 |
| Ligação português ↔ original e "traduzida como" | Gerados pelo Kerigma com alinhamento estatístico (eflomal) | — |

A ligação palavra a palavra é automática e pode errar em algumas palavras.
O app sempre mostra o versículo completo no original para conferência.

## Formato

`<livro>/<capítulo>.json`:

```json
{ "v": [ { "n": 1,
           "pt": ["texto solto", ["palavra", 0], ["outra", [1, 2]]],
           "o":  [["superfície", "transliteração", "G3870", "V-PAI-1S", "glosa em inglês"]] } ] }
```

`lexico/<G|H><centena>.json`: `{ "G3870": { "l": lema, "t": translit., "c": classe, "g": glosa, "d": definição, "pt": [["rogo", 11], …] } }`
