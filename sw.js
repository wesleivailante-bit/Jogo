// Service worker mínimo do Fuja do Brasão: Corre do Fogo.
// Objetivo único: deixar o jogo abrir mesmo sem internet (ou com conexão
// instável), guardando a última versão carregada da página principal.
// Não mexe em lógica do jogo, não intercepta áudio/fontes externas além
// do necessário, e nunca serve uma versão antiga se a rede responder.

const CACHE_NAME = 'emoji-em-fuga-shell-v1';
const SHELL_URL = './index.html';

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.add(SHELL_URL))
      .catch(() => {}) // se falhar (ex.: offline na instalação), não quebra nada
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((names) =>
      Promise.all(
        names
          .filter((name) => name !== CACHE_NAME)
          .map((name) => caches.delete(name))
      )
    )
  );
  self.clients.claim();
});

// Estratégia "network-first": sempre tenta a rede primeiro (pra nunca
// travar numa versão velha do jogo); só usa o cache se a rede falhar
// de verdade (sem internet). Só se aplica à navegação da página principal.
self.addEventListener('fetch', (event) => {
  if (event.request.mode !== 'navigate') return;
  const url = new URL(event.request.url);
  if (!/\/(index\.html)?$/.test(url.pathname)) return; // outras páginas (privacidade) seguem normais

  event.respondWith(
    fetch(event.request)
      .then((response) => {
        const copy = response.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(SHELL_URL, copy)).catch(() => {});
        return response;
      })
      .catch(() => caches.match(SHELL_URL))
  );
});
