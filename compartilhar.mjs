import {cycleKey, revisedCycleKeys} from './armazenamento.mjs?v=variedade-1';

const sections = {
  almoco: {key: revisedCycleKeys.almoco, label: 'Almoço e jantar'},
  frutas: {key: 'cardapio-snd:frutas:1', label: 'Frutas'},
  sucos: {key: 'cardapio-snd:sucos:1', label: 'Sucos'},
  sobremesas: {key: revisedCycleKeys.sobremesas, label: 'Sobremesas'},
  ceia: {key: 'cardapio-snd:ceia:1', label: 'Ceia'},
  saladas: {key: 'cardapio-snd:saladas:1', label: 'Saladas'},
  lanches: {key: revisedCycleKeys.lanches, label: 'Lanche da tarde'},
  dietetica: {key: 'cardapio-snd:dietetica:1', label: 'Dietética'},
  desjejum: {label: 'Desjejum'},
  medicos: {key: 'cardapio-snd:medicos:1', label: 'Médicos'},
};
const maxEncoded = 32000;
const maxDecoded = 240000;

function toBase64(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x2000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x2000));
  }
  return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}

export async function makeToken(cycles) {
  const payload = new TextEncoder().encode(JSON.stringify({version: 1, cycles}));
  if (payload.length > maxDecoded) throw Error('Ciclo acima do tamanho permitido');
  const zipped = new Blob([payload]).stream().pipeThrough(new CompressionStream('deflate'));
  const token = toBase64(new Uint8Array(await new Response(zipped).arrayBuffer()));
  if (token.length > maxEncoded) throw Error('Link acima do tamanho permitido');
  return token;
}

export async function decodeToken(token) {
  if (!token || token.length > maxEncoded || !/^[A-Za-z0-9_-]+$/.test(token)) throw Error('Link inválido');
  const binary = atob(token.replaceAll('-', '+').replaceAll('_', '/'));
  const bytes = Uint8Array.from(binary, char => char.charCodeAt(0));
  const reader = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate')).getReader();
  const decoder = new TextDecoder('utf-8', {fatal: true});
  let text = '';
  let size = 0;
  try {
    for (;;) {
      const {done, value} = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxDecoded) throw Error('Ciclo acima do tamanho permitido');
      text += decoder.decode(value, {stream: true});
    }
    text += decoder.decode();
  } finally {
    await reader.cancel().catch(() => {});
  }
  const document = JSON.parse(text);
  if (document?.version !== 1 || !document.cycles || /[<>]/.test(JSON.stringify(document.cycles))) throw Error('Ciclo inválido');
  return Object.fromEntries(Object.keys(sections)
    .filter(key => Array.isArray(document.cycles[key])).map(key => [key, document.cycles[key]]));
}

function showBadLink() {
  const content = document.createElement('main');
  content.className = 'shell';
  content.innerHTML = `<section class="intro"><div>
    <h1>Link de consulta indisponível</h1>
    <p>Peça à equipe do SND um novo link para consultar este ciclo.</p>
    </div></section>`;
  document.querySelector('header nav')?.remove();
  document.querySelector('main').replaceWith(content);
}

export async function readSharedCycle(key, decode) {
  const params = new URLSearchParams(location.hash.slice(1));
  if (!params.has('ciclo')) return null;
  try {
    const token = params.get('ciclo');
    const cycles = await decodeToken(token);
    const cycle = decode(cycles[key], cycles);
    if (!cycle) throw Error('Aba sem ciclo válido');
    return {token, cycle, keys: Object.keys(cycles), snapshots: cycles};
  } catch {
    showBadLink();
    throw Error('O link de consulta está incompleto ou inválido.');
  }
}

async function collectCycles(current, getCycle) {
  const cycles = {};
  for (const [id, section] of Object.entries(sections)) {
    if (id === 'desjejum') {
      cycles[id] = [];
      continue;
    }
    if (id === current) {
      const active = getCycle();
      if (Array.isArray(active)) cycles[id] = active;
      continue;
    }
    try {
      const raw = localStorage.getItem(cycleKey(section.key)) ?? localStorage.getItem(section.key);
      const stored = JSON.parse(raw);
      if (id === 'almoco') {
        const {decodeMeals, reviseMeals} = await import('./generator.mjs?v=variedade-1');
        const cycle = reviseMeals(decodeMeals(stored));
        if (cycle) cycles[id] = cycle;
      } else if (id === 'lanches') {
        const {publishedSnacks, readCycle, serializeCycle} = await import('./lanches-analise.mjs?v=variedade-1');
        const cycle = readCycle(stored) ?? publishedSnacks();
        if (cycle) cycles[id] = serializeCycle(cycle);
      } else if (id === 'sobremesas') {
        const {createDesserts, decodeDesserts, encodeDesserts, referencesByDay} = await import('./sobremesas-analise.mjs?v=variedade-1');
        const {decodeJuice, decodeFruitSources, createJuiceCycle} = await import('./sucos-analise.mjs?v=rotacao-sucos-1');
        const fruits = decodeFruitSources(cycles.frutas) ?? (await import('./frutas-analise.mjs?v=revisao-nutri-1')).createCycle();
        const juices = decodeJuice(cycles.sucos) ?? createJuiceCycle(fruits);
        const cycle = decodeDesserts(stored) ?? createDesserts(referencesByDay(fruits, juices));
        if (cycle) cycles[id] = encodeDesserts(cycle);
      } else if (id === 'sucos') {
        const {decodeJuice, decodeFruitSources, createJuiceCycle, encodeJuice} = await import('./sucos-analise.mjs?v=rotacao-sucos-1');
        let cycle = decodeJuice(stored);
        if (!cycle) {
          const fruit = decodeFruitSources(cycles.frutas) ??
            (await import('./frutas-analise.mjs?v=revisao-nutri-1')).createCycle();
          const {decodeDesserts} = await import('./sobremesas-analise.mjs?v=variedade-1');
          const dessert = sections.sobremesas.key;
          const past = decodeDesserts(JSON.parse(localStorage.getItem(cycleKey(dessert)) ?? localStorage.getItem(dessert)));
          cycle = createJuiceCycle(fruit, null, undefined, past ? {lax: past.map(item => item.flavors)} : undefined);
        }
        if (cycle) cycles[id] = encodeJuice(cycle);
      } else if (Array.isArray(stored)) {
        cycles[id] = stored;
      }
    } catch {
      // Abas sem ciclo legível ficam fora do link.
    }
  }
  return cycles;
}

export function installSharing(section, getCycle) {
  const controls = document.querySelector('.cardapio-lock .cardapio-lock-actions');
  const button = document.createElement('button');
  button.className = 'secondary';
  button.type = 'button';
  button.textContent = 'Compartilhar cardápio';
  controls.prepend(button);

  const dialog = document.createElement('dialog');
  dialog.className = 'cardapio-lock-dialog';
  dialog.setAttribute('aria-labelledby', 'share-title');
  dialog.innerHTML = `<form method="dialog">
    <h2 id="share-title">Compartilhar cardápio</h2>
    <p>O link abre em modo de consulta e guarda o ciclo atual de cada aba incluída.</p>
    <p id="share-sections"></p>
    <label for="share-address">Link de consulta</label>
    <input id="share-address" type="url" readonly>
    <p id="share-feedback" role="status"></p>
    <div class="cardapio-lock-actions">
      <button class="secondary" value="close" autofocus>Fechar</button>
      <button class="primary" type="button" data-share-copy disabled>Copiar link</button>
    </div></form>`;
  document.body.append(dialog);
  const field = dialog.querySelector('input');
  const feedback = dialog.querySelector('#share-feedback');
  const copy = dialog.querySelector('[data-share-copy]');
  button.addEventListener('click', async () => {
    copy.disabled = true;
    field.value = '';
    dialog.querySelector('#share-sections').textContent = '';
    feedback.textContent = 'Preparando o link…';
    dialog.showModal();
    try {
      const cycles = await collectCycles(section, getCycle);
      dialog.querySelector('#share-sections').textContent = 'Inclui ' +
        Object.keys(cycles).map(id => sections[id].label).join(', ') + '.';
      if (!cycles[section]) throw Error('Ciclo indisponível');
      const url = new URL(location.href);
      url.search = '?consulta=1&compartilhado=6';
      url.hash = new URLSearchParams({ciclo: await makeToken(cycles)}).toString();
      field.value = url.href;
      feedback.textContent = 'Se o cardápio mudar, gere um novo link.';
      copy.disabled = false;
    } catch {
      feedback.textContent = 'Não foi possível criar o link neste navegador. Use a opção de imprimir para salvar o PDF.';
    }
  });
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(field.value);
      feedback.textContent = 'Link copiado.';
    } catch {
      field.select();
      feedback.textContent = 'O link está selecionado. Use o comando de copiar do seu aparelho.';
    }
  });
}
