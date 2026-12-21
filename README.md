# Kerigma

App web (PWA) em português para pregadores e professores de EBD da Assembleia de Deus.
Tema **Shekinah**: azul meia-noite, dourado, Cinzel nos títulos e Inter no texto.

**Etapa 1 (pronta):** base em Next.js + Supabase como PWA, o tema e as telas
**1 · Início** e **2 · Editor do sermão**.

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
src/app/{biblia,ebd,agenda,pregar}  Páginas provisórias das próximas etapas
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

## Próximas etapas

3 · Estudo do texto · 4 · Modo pregação · 5 e 6 · EBD (importar e preparar aula) ·
7 · Indicações · 8 · Painel do desenvolvedor.
