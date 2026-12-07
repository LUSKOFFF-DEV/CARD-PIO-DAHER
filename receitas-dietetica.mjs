import {sauceList} from './molhos.mjs';

const pureSource = ['Panelinha · Técnica de purê', 'https://panelinha.com.br/receita/pure-de-mandioquinha'];
const soupSource = ['Panelinha · Técnica de sopa cremosa', 'https://panelinha.com.br/receita/sopa-creme-de-abobora'];
const product = term => term[0].toLocaleUpperCase('pt-BR')+term.slice(1);
const products = items => items.map(product);

function sauceIngredients(title) {
  const sauce = sauceList([{meal:'almoco',dish:title}])[0];
  return sauce ? products(sauce.products.toLowerCase().replace(/ e (?=[^,.]+$)/,', ').split(', ')
    .map(name=>name==='manteiga'?'manteiga zero lactose':name)
    .map(name=>name==='shoyu'?'shoyu homologado pelo SND (conferir o rótulo)':name)) : [];
}

export function dieteticaRecipe(item) {
  const {kind, ingredients, protein, finishing, sauce, title} = item;
  if (kind === 'guarnicao') return {
    ingredients:products([...ingredients,finishing?.startsWith('refog')?'azeite':'água']),
    method:finishing?.startsWith('refog')
      ? 'Higienize, corte e refogue o vegetal até atingir o ponto descrito na ficha do SND.'
      : 'Higienize, corte e cozinhe o vegetal conforme o preparo e o ponto descritos na ficha do SND.'
  };
  if (kind.startsWith('sopa')) {
    const hps = kind === 'sopa-hps';
    const blend = kind !== 'sopa-pedacos';
    return {
      ingredients:products([...ingredients,...(protein?[protein]:[]),'água']),
      method:'Cozinhe os ingredientes até ficarem macios. '+(blend
        ? 'Processe e coe conforme a ficha do Nível 3. Confira a consistência antes de porcionar.'
        : 'Sirva em pedaços com o caldo conforme a ficha da preparação.'),
      note:hps ? 'Use o tempero padronizado para HPS na ficha do SND.' : null,
      source:blend?soupSource:null
    };
  }
  if (kind === 'pure') return {
    ingredients:products([...ingredients,'água de cocção','Leite ou manteiga zero lactose, quando previstos na ficha']),
    method:'Cozinhe os vegetais, processe até homogeneizar e ajuste a consistência com os ingredientes e o método indicados na ficha.',
    source:pureSource
  };
  if (kind === 'proteina' || kind === 'proteina4') return {
    ingredients:[...new Set([...products(ingredients), ...sauceIngredients(title)])],
    method:(protein==='tilápia'?'Confira a retirada de espinhas e cozinhe a tilápia. ':'Cozinhe a proteína conforme a ficha. ')+
      (sauce?'Prepare o molho indicado na ficha e incorpore à proteína. ':'')+
      (kind==='proteina4'
        ? 'Processe até a consistência prevista para o Nível 4. Use a base indicada na ficha.'
        : 'Finalize o corte ou o desfiado previsto para o nível prescrito e confira a consistência.')
  };
  return {
    ingredients:[...ingredients,'Água'],
    method:'Cozinhe o arroz e o feijão separadamente. '+(kind==='arroz-batido'
      ? 'Processe o arroz e o feijão em separado.'
      : 'Prepare o arroz pastoso e bata o feijão em separado.')+' Confira a consistência de cada preparo conforme a ficha.'
  };
}
