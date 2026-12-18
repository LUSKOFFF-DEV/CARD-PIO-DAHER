const CACHE = 'gerador-cardapio-segunda-semana-guarnicoes-2';
const FILES = ["analysis.mjs", "app-daher.mjs", "armazenamento.mjs", "catalog.mjs", "catalogo-revisao.mjs", "ceia-analise.mjs", "ceia-catalogo.mjs", "ceia.css", "ceia.html", "ceia.mjs", "compartilhar.mjs", "desjejum-dados.mjs", "desjejum.css", "desjejum.html", "desjejum-impressao.pdf", "desjejum.mjs", "dietetica-analise.mjs", "dietetica-catalogo.mjs", "dietetica.css", "dietetica.html", "dietetica.mjs", "frutas-analise.mjs", "frutas-catalogo.mjs", "frutas.css", "frutas.html", "frutas.mjs", "generator.mjs", "index.html", "lanches-analise.mjs", "lanches-catalogo.mjs", "lanches.css", "lanches.html", "lanches.mjs", "medicos.html", "medicos.mjs", "medicos-dados.mjs", "molhos.mjs", "nomes-ingredientes.mjs", "ods-daher.mjs", "offline.mjs", "preparacoes.mjs", "producao-semanal.mjs", "receitas-ceia.mjs", "receitas-dietetica.mjs", "receitas-sobremesas.mjs", "receitas-semana.css", "receitas-semana.mjs", "saladas-analise.mjs", "saladas-catalogo.mjs", "saladas.css", "saladas.html", "saladas.mjs", "sobremesas-analise.mjs", "sobremesas-catalogo.mjs", "sobremesas.css", "sobremesas.html", "sobremesas.mjs", "styles-daher.css", "sucos-analise.mjs", "sucos-catalogo.mjs", "sucos.css", "sucos.html", "sucos.mjs", "trava-edicao.css", "trava-edicao.mjs"];

const BASE = new URL('./', self.registration.scope);
const assets = new Set(FILES.map(path => new URL(path, BASE).href));

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE)
    .then(cache => cache.addAll([...assets].map(url => new Request(url, {cache: 'reload'}))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(key => key.startsWith('gerador-cardapio-') && key !== CACHE)
      .map(key => caches.delete(key))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== BASE.origin || !url.pathname.startsWith(BASE.pathname)) return;
  if (url.pathname.endsWith('.pdf') && event.request.headers.has('range')) return;
  const clean = url.pathname === BASE.pathname ? new URL('index.html', BASE).href : new URL(url.pathname, BASE).href;
  if (!assets.has(clean)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const request = event.request.mode === 'navigate'
        ? new Request(event.request, {cache: 'no-cache'})
        : event.request;
      const response = await fetch(request);
      if (response.ok) await cache.put(clean, response.clone());
      return response;
    } catch {
      return await cache.match(clean) ?? Response.error();
    }
  })());
});
