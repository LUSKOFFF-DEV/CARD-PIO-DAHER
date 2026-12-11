const baroa = /\b(?:batata[ -]+baroa|baroa)\b(?:\s*\(\s*mandioquinha(?:[ -]+salsa)?\s*\))?|\bmandioquinha(?:[ -]+salsa)?\b(?:\s*\(\s*(?:batata[ -]+)?baroa\s*\))?/gi;

export function nomesDeProducao(texto) {
  return texto.replace(baroa, nome => nome[0] === nome[0].toUpperCase()
    ? 'Batata-baroa (mandioquinha)'
    : 'batata-baroa (mandioquinha)');
}
