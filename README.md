# Kerigma

App web (PWA) em português para pregadores e professores de EBD da Assembleia de Deus.
Tema **Shekinah**: azul meia-noite, dourado, Cinzel nos títulos e Inter no texto.

**Prontas:** base em Next.js + Supabase como PWA, o tema e as telas
**1 · Início**, **2 · Editor do sermão** e **3 · Estudo do texto** (Bíblia com grego/hebraico e Strong).

## Rodar no computador

```bash
npm install
npm run dev          # http://localhost:3000
```

Sem configurar o Supabase o app já funciona em **modo aparelho**: as mensagens ficam salvas
no navegador (localStorage). Para testar o PWA (instalar, funcionar sem internet), use a
versão de produção: `npm run build && npm start`.

## Ligar o Supabase (conta na nuvem)

1. Crie um projeto em supabase.com.
2. **SQL Editor** → cole `supabase/migrations/0001_inicial.sql` → **Run**.
   Isso cria as tabelas `perfis`, `mensagens` e `compromissos`, já com segurança por linha
   (cada usuário só vê o que é seu).
3. **Authentication → URL Configuration**: em *Site URL* coloque o endereço do app
   (ex.: `https://kerigma.vercel.app`) e adicione `http://localhost:3000` em *Redirect URLs*.
4. Copie `.env.example` para `.env.local` e preencha com **Project Settings → API**:
   `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
5. Reinicie o `npm run dev`. A tela de entrada passa a oferecer **link de acesso por e-mail**.

## Publicar (Vercel)

Importe o repositório na Vercel, cadastre as duas variáveis do Supabase em
*Environment Variables* e publique. Como PWA, o app pode ser instalado no celular
("Adicionar à tela inicial").

## Estrutura

```
src/app/page.tsx            Tela 1 · Início (compromisso, Nova mensagem, pastas, lista)
src/app/mensagem/Editor.tsx Tela 2 · Editor do sermão (/mensagem?id=...)
src/app/entrar/page.tsx     Entrada: conta por e-mail ou "só neste aparelho"
src/app/biblia/Estudo.tsx   Tela 3 · Estudo do texto (/biblia?ref=Rm+12:1&m=<mensagem>)
src/app/{ebd,agenda,pregar} Páginas provisórias das próximas etapas
src/lib/biblia.ts           Livros, leitura de referências ("Rm 12:1-2"), capítulos e léxico
src/lib/morfologia.ts       Gramática grega e hebraica traduzida para o português
public/biblia/              Bíblia Livre + original + Strong + léxico (ver LEIA-ME.md)
scripts/biblia/gerar.py     Gera public/biblia a partir das fontes abertas
src/lib/sermao.ts           Modelo do sermão e ordem das partes por abordagem
src/lib/dados.ts            Leitura/gravação: localStorage ou Supabase
src/lib/sessao.tsx          Sessão (nuvem / aparelho), nome do usuário
src/app/globals.css         Tema Shekinah (cores, botões, cartões, campos)
src/components/FundoGloria  Círculos e raios de luz dourados do fundo
public/sw.js                Service worker (uso offline)
supabase/migrations/        Esquema do banco
```

### Ordem das partes (Homilética)

Título → Introdução → Texto bíblico → … → Conclusão (com apelo/ministração).

| Abordagem | Onde entra a proposição |
|-----------|-------------------------|
| Dedutiva  | logo após o texto bíblico, antes da sentença interrogativa |
| Indutiva  | depois da última divisão, antes da conclusão |
| Mista     | no meio das divisões (com 3 divisões, depois da I) |

Entre uma divisão e a próxima há sempre uma **sentença de transição**.

### Dentro de cada parte

- **Divisão:** título, referência, **Explicação**, **Ilustração**, **Aplicação** e
  subdivisões (I.1, I.2…), cada subdivisão com título, referência, texto e **Aplicação**.
- **Conclusão:** **Recapitulação**, **Aplicação** e **Apelo / ministração**.
- Todos os campos de aplicação são opcionais: use onde o Espírito e o texto pedirem —
  em cada divisão, em cada subdivisão ou só na conclusão.
- Mensagens antigas (com um único campo "Desenvolvimento") são convertidas sozinhas:
  o texto vai para "Explicação".

## Tela 3 · Estudo do texto

- Texto da **Bíblia Livre** (CC BY 3.0), escolhida por ser aberta e próxima da ARC.
  A ARC e a ACF têm direitos autorais e não podem ser distribuídas no app.
- Toque numa palavra sublinhada → palavra original (grego ou hebraico), número **Strong**,
  transliteração, forma de dicionário, **gramática em português**, como a palavra é
  traduzida na Bíblia Livre, sentido e definição do léxico (inglês).
- Links: **Léxico e Interlinear do BibleHub**; nas palavras hebraicas, **Hebraico Pró**.
- Aberto pelo editor ("Estudar texto"), o botão **Adicionar ao sermão** grava a palavra
  estudada na introdução, numa divisão, subdivisão ou na conclusão.
- No editor, **Trazer … da Bíblia Livre** preenche a leitura do texto bíblico.
- Cada capítulo aberto fica guardado para uso sem internet.

### Regerar os dados

```bash
git clone --depth 1 https://github.com/Projeto-Euaggelion/biblia.publica
git clone --depth 1 https://github.com/STEPBible/STEPBible-Data
python3 -m venv venv && venv/bin/pip install eflomal
venv/bin/python scripts/biblia/gerar.py --blivre biblia.publica/versoes/blivre/json --step STEPBible-Data
```

## Tela 4 · Modo pregação

`/pregar?m=<id>` (botão **Pregar** no editor, ou a aba Pregar).

- **Tópicos** montados da mensagem na ordem da abordagem (`src/lib/pregacao.ts`):
  introdução, leitura, proposição, cada divisão e subdivisão, conclusão e apelo.
  Frase interrogativa e transições aparecem como nota do tópico anterior; partes vazias são puladas.
- **Cronômetro** com a hora real (não atrasa se a tela apagar): amarelo na metade,
  vermelho nos 10% finais e, depois do fim, conta o tempo excedido (`+01:20`).
  Tópico e tempo ficam guardados no aparelho — dá para ir na Bíblia e voltar.
- **Telão**: o botão *Abrir telão* abre `/telao` em outra janela do mesmo navegador
  (ligadas por `BroadcastChannel`). Arraste para o projetor e toque em *Tela cheia*.
  Há *Tela preta* e o selo verde “Telão conectado”.
- Teclado / passador de slides: → ↓ PageDown espaço avançam; ← ↑ PageUp voltam; **B** tela preta.
- A tela fica acesa enquanto prega (Wake Lock, quando o navegador permite). Letra A−/A+.

## Telas 5 e 6 · EBD

- **`/ebd`** — minhas aulas, com a *próxima aula* em destaque.
- **`/ebd/importar`** — o professor traz a **sua** lição por **PDF** (texto lido no próprio aparelho
  com PDF.js) ou **texto colado**. O app não busca nem distribui lições: o conteúdo das revistas
  tem direitos autorais da editora. Para testar há uma **lição de modelo** escrita para o Kerigma
  (versículos da Bíblia Livre). O reconhecimento (`src/lib/licao.ts`) separa número, data, título,
  Texto Áureo, verdade prática, leituras, hinos, objetivos, palavra-chave, introdução,
  tópicos I–III com subtópicos e sinopse, conclusão e “Revisando o conteúdo”.
  Se algo não for reconhecido, dá para corrigir à mão (“Corrigir dados”).
- **`/ebd/aula?id=`** — abas **Lição** (objetivos, subtópicos, anotações por tópico),
  **PDF** (marca-texto amarelo/verde/azul e notas coladas; o PDF fica só no aparelho, em IndexedDB),
  **Dinâmica** (a sua + sugestões montadas com os dados da lição) e **Levar** (checklist).
- **Dar aula** abre o mesmo púlpito do Modo pregação (`/pregar?l=`), com 45 min,
  tópicos da lição, a dinâmica no momento escolhido e o telão.
- Nuvem: rode também `supabase/migrations/0002_licoes.sql`.

## Próximas etapas

7 · Indicações · 8 · Painel do desenvolvedor.

## Versículo do dia, Agenda, Telão por QR Code e Assinatura

- **Versículo do dia** (`src/lib/versiculos.ts`): 116 textos sobre pregação, oração, Palavra, Espírito Santo e fé; um por dia, com texto da Bíblia Livre.
- **Agenda** (`/agenda`): calendário do mês, convites para pregar, aulas da EBD, ministrações; ligação com mensagem ou lição; atalho para o Google Agenda. Migração `0003_agenda.sql`.
- **Telão em outro aparelho**: o computador do data show abre `/telao`, que mostra um QR Code e um código de 6 letras. O tablet lê o QR (ou digita o código em Pregar → Telão) e os tópicos passam pelo canal em tempo real do Supabase (Realtime Broadcast). Sem Supabase, o telão funciona só no mesmo aparelho (janela extra).
- **Contas e assinatura**: e-mail e senha ou Google (Supabase Auth), 7 dias grátis, plano mensal ou anual pelo Mercado Pago (assinaturas / preapproval). Migração `0004_assinatura.sql`. Para liberar acesso sem pagar, marque `cortesia = true` no perfil.

### Configurar (uma vez)

1. **Supabase**: crie o projeto, rode as migrações `supabase/migrations/0001…0006` no SQL Editor.
   - Authentication → URL Configuration: Site URL `https://kerigma-xi.vercel.app`; Redirect URLs `https://kerigma-xi.vercel.app/**`.
   - Authentication → Providers → Google: ative com o Client ID e Secret criados no Google Cloud (OAuth, redirect `https://<projeto>.supabase.co/auth/v1/callback`).
2. **Mercado Pago**: em Suas integrações, crie uma aplicação; copie o *Access Token* de produção. Em Webhooks, cadastre `https://kerigma-xi.vercel.app/api/mercadopago` com o evento **Planos e assinaturas** (e Pagamentos de assinaturas) e copie a *assinatura secreta*.
3. **Vercel → Settings → Environment Variables**:

| Variável | O que é |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | URL do projeto Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | chave pública (anon / publishable) |
| `SUPABASE_SECRET_KEY` | chave secreta (service_role) — **segredo** |
| `MP_ACCESS_TOKEN` | Access Token do Mercado Pago — **segredo** |
| `MP_WEBHOOK_SECRET` | assinatura secreta do webhook — **segredo** |
| `NEXT_PUBLIC_PRECO_MENSAL` / `NEXT_PUBLIC_PRECO_ANUAL` / `NEXT_PUBLIC_PRECO_ANUAL_PIX` | valores (padrão 19.90, 174.90 no cartão e 149.90 no Pix) |

Depois de salvar as variáveis, faça um novo deploy (Deployments → Redeploy).
