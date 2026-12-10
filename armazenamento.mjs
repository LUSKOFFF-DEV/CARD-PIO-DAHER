export const revisedCycleKeys = {
  almoco: 'cardapio-snd:ciclo:2',
  lanches: 'cardapio-snd:lanche-da-tarde:2',
  sobremesas: 'cardapio-snd:sobremesas:2',
};

export const cycleKey = legacyKey => legacyKey.replace('cardapio-snd:', 'gerador-cardapio:');

export function readStoredCycle(legacyKey, decode) {
  try {
    const key = cycleKey(legacyKey);
    const current = localStorage.getItem(key);
    if (current !== null) return decode(JSON.parse(current));
    const old = localStorage.getItem(legacyKey);
    if (old === null) return null;
    const cycle = decode(JSON.parse(old));
    if (!cycle) return null;
    try {
      localStorage.setItem(key, old);
    } catch {
      // A cópia local depende da disponibilidade de armazenamento no navegador.
    }
    return cycle;
  } catch {
    return null;
  }
}
