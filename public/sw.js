/* Kerigma · service worker
 * - Páginas: rede primeiro; sem internet, usa a cópia guardada ou a página offline.
 * - Arquivos do Next (/_next/static) e ícones: cache primeiro (têm nome com hash).
 * - Dados do Supabase (outro domínio) nunca passam por aqui.
 */
const VERSAO = "kerigma-v4";
const ESSENCIAIS = ["/", "/mensagem", "/biblia", "/pregar", "/telao", "/ebd", "/ebd/importar", "/ebd/aula", "/entrar", "/offline.html", "/manifest.webmanifest", "/icons/icon-192.png", "/icons/icon-512.png"];

self.addEventListener("install", (evento) => {
  evento.waitUntil(
    caches
      .open(VERSAO)
      .then((cache) => cache.addAll(ESSENCIAIS))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (evento) => {
  evento.waitUntil(
    caches
      .keys()
      .then((chaves) => Promise.all(chaves.filter((c) => c !== VERSAO).map((c) => caches.delete(c))))
      .then(() => self.clients.claim()),
  );
});

async function redePrimeiro(pedido, reserva) {
  const cache = await caches.open(VERSAO);
  try {
    const resposta = await fetch(pedido);
    if (resposta.ok) cache.put(pedido, resposta.clone());
    return resposta;
  } catch {
    // O editor (/mensagem?id=...) é a mesma página para todas as mensagens: ignora a "?id=".
    const guardada = (await cache.match(pedido)) || (await cache.match(pedido, { ignoreSearch: true }));
    return guardada || (reserva ? cache.match(reserva) : Response.error());
  }
}

async function cachePrimeiro(pedido) {
  const cache = await caches.open(VERSAO);
  const guardada = await cache.match(pedido);
  if (guardada) return guardada;
  const resposta = await fetch(pedido);
  if (resposta.ok) cache.put(pedido, resposta.clone());
  return resposta;
}

self.addEventListener("fetch", (evento) => {
  const pedido = evento.request;
  if (pedido.method !== "GET") return;
  const url = new URL(pedido.url);
  if (url.origin !== self.location.origin) return;
  // Buscas de lições no servidor nunca vão para o cache.
  if (url.pathname.startsWith("/api/")) return;

  if (pedido.mode === "navigate") {
    evento.respondWith(redePrimeiro(pedido, "/offline.html"));
    return;
  }
  // Arquivos do Next, ícones e os dados da Bíblia (capítulos e léxico) não mudam: cache primeiro.
  // Assim, todo capítulo já aberto fica disponível sem internet.
  if (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/icons/") ||
    url.pathname.startsWith("/pdfjs/") ||
    (url.pathname.startsWith("/biblia/") && url.pathname.endsWith(".json"))
  ) {
    evento.respondWith(cachePrimeiro(pedido));
    return;
  }
  evento.respondWith(redePrimeiro(pedido));
});
