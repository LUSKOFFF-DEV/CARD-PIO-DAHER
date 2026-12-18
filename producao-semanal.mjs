import {nomesDeProducao} from './nomes-ingredientes.mjs';
import {lactoseFree, sauceRecipe} from './molhos.mjs?v=fichas-1';

export const productionNote = 'Ingredientes sugeridos para a produção. Confira a ficha técnica do SND. A = almoço · J = jantar.';
const fields = {
  dish: 'Pratos principais', sub: 'Substituições', side: 'Guarnições',
  soup: 'Sopas', rice: 'Acompanhamentos', beans: 'Acompanhamentos'
};
const dayNames = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
const plain = text => text.toLocaleLowerCase('pt-BR').normalize('NFD').replace(/\p{Diacritic}/gu, '');
const parse = text => text.split(', ').filter(Boolean);
const seasoning = ['Alho', 'Cebola', 'Óleo', 'Sal'];

const mainRecipes = [
  [/^sobrecoxa a italiana$/, 'Tomate, cebola, alho, manjericão, orégano, azeite, sal'],
  [/^cozidao a brasileira/, 'Abóbora, maxixe, cenoura, chuchu, tomate, cebola, alho, louro, óleo, sal, água'],
  [/^bife de alcatra a role/, 'Cenoura, vagem, tomate, cebola, alho, óleo, sal, água'],
  [/^bife de alcatra na panela/, 'Tomate, cebola, alho, louro, óleo, sal, água'],
  [/^berinjela recheada/, 'Berinjela, tomate, cebola, alho, salsinha, azeite, sal'],
  [/^lagarto recheado/, 'Cenoura, salsão, cebola, alho, óleo, sal'],
  [/^frango xadrez/, 'Cenoura, brócolis, pimentões, cebola, alho, óleo'],
  [/^quibe/, 'Trigo para quibe, cebola, alho, hortelã, azeite, sal, água'],
  [/^panqueca/, 'Farinha de trigo, ovos, leite, tomate, cebola, alho, óleo, sal'],
  [/^rocambole com queijo/, 'Queijo, requeijão, farinha de rosca, ovos, alho, cebola, sal'],
  [/^rocambole de patinho com espinafre/, 'Espinafre, ovos, farinha de rosca, alho, cebola, óleo, sal'],
  [/^rocambole/, 'Ovos, farinha de rosca, cebola, alho, salsinha, óleo, sal'],
  [/^polpetone/, 'Muçarela, ovos, farinha de rosca, cebola, alho, óleo, sal'],
  [/^almondegas?/, 'Ovos, farinha de rosca, alho, cebola, óleo, sal'],
  [/^escondidinho/, 'Mandioca, leite, manteiga, tomate, cebola, alho, óleo, sal'],
  [/a moda caipira/, 'Quiabo, tomate, cebola, alho, cheiro-verde, óleo, sal'],
  [/confit/, 'Tomate-cereja, alho, azeite, orégano, sal'],
  [/empanado no fuba/, 'Fubá, ovos, alho, óleo, sal'],
  [/\ba (?:marguerita|margherita)\b/, 'Tomate, manjericão, alho, azeite, sal'],
  [/gratinado/, 'Muçarela'],
  [/picadinho de carne$/, 'Tomate, cebola, alho, louro, óleo, sal, água'],
  [/mostarda com ervas/, 'Mostarda, orégano, salsinha, alho, azeite, sal'],
  [/especiarias/, 'Páprica doce, cúrcuma, cominho, alho, óleo, sal'],
];

const sideRecipes = [
  [/^ratatouille/, 'Abobrinha, berinjela, tomate, pimentão, cebola, alho, tomilho, azeite, sal'],
  [/^caponata/, 'Berinjela, pimentão, cebola, alho, uvas-passas, vinagre, azeite, sal'],
  [/^polenta/, 'Fubá, água, alho, sal'],
  [/^creme de milho$/, 'Milho, leite, manteiga, cebola, farinha de trigo, sal'],
  [/^pure de banana$/, 'Banana-da-terra, manteiga, água, sal'],
  [/^quibebe/, 'Mandioca, cebola, alho, cheiro-verde, óleo, água, sal'],
  [/^cuscuz paulista/, 'Flocão de milho, tomate, ervilha, milho verde, ovos, cebola, alho, cheiro-verde, óleo, água, sal'],
  [/^cuscuz colorido/, 'Flocão de milho, cenoura, pimentão, cebola, cheiro-verde, óleo, água, sal'],
  [/^sufle/, 'Ovos, leite, manteiga, farinha de trigo, noz-moscada'],
  [/^farofa de cuscuz/, 'Flocão de milho, cebola, alho, óleo, sal'],
  [/^farofa/, 'Farinha de mandioca, alho, óleo, sal'],
  [/^guarnicao a francesa/, 'Batata palha, ervilha, presunto, cebola, azeite, sal'],
  [/^vagem salteada a francesa/, 'Vagem, cebola, manteiga, salsinha, sal'],
  [/^abobrinha com cebola caramelizada/, 'Abobrinha, cebola, azeite, sal'],
  [/^cenoura glaceada/, 'Cenoura, manteiga, açúcar, água, sal'],
  [/^batata rustica/, 'Batata, alecrim, páprica doce, azeite, sal'],
  [/^batata assada com azeite de ervas/, 'Batata, azeite, alecrim, salsinha, sal'],
  [/^macarrao parafuso ao azeite com oregano/, 'Macarrão parafuso, azeite, orégano, alho, sal'],
  [/^espaguete ao azeite com limao e salsa/, 'Espaguete, azeite, limão, salsinha, alho, sal'],
  [/^abobora japonesa assada com cebola roxa/, 'Abóbora japonesa, cebola roxa, azeite, alho, sal'],
  [/^abobora cabotia assada com alecrim/, 'Abóbora cabotiá, azeite, alecrim, sal'],
  [/^batata corada/, 'Batata, páprica doce, alho, óleo, sal'],
  [/confit/, 'Tomate-cereja, alho, azeite, orégano, sal'],
  [/a mineira/, 'Cebola, alho, cheiro-verde, óleo, sal'],
  [/a portuguesa/, 'Tomate, cebola, pimentão, azeitonas, alho, azeite, sal'],
  [/gratinada/, 'Muçarela, leite, manteiga, farinha de trigo, sal'],
];

const soupRecipes = [
  [/^caldo verde$/, 'Batata, couve-manteiga, cebola, alho, azeite, água, sal'],
  [/^sopa (?:de legumes|minestrone)(?:$| \(com couve| com macarrao)/, 'Batata, cenoura, chuchu'],
  [/^creme de espinafre\b/, 'Espinafre, batata'],
  [/^canja/, 'Filé de peito, arroz, cenoura, cebola, alho, cheiro-verde, óleo, água, sal'],
  [/^sopa de palmito$/, 'Palmito, batata'],
  [/^sopa de fuba/, 'Fubá, couve-manteiga'],
];

const namedIngredients = [
  ['Batata-doce', /\bbatata[ -]doce/], ['Mandioquinha', /mandioquinha|\bbaroa/],
  ['Batata inglesa', /\bbatata inglesa\b|^pure de batatas? \(inglesa\b/],
  ['Batata', /\bbatatas?(?![ -](?:doce|baroa|palha))\b/], ['Abóbora', /\babobora\b/], ['Abobrinha', /\babobrinha/],
  ['Acelga', /acelga/], ['Beterraba', /beterraba/], ['Berinjela', /berinjela/], ['Brócolis', /brocolis/], ['Cenoura', /cenoura/],
  ['Chuchu', /chuchu/], ['Couve-flor', /couve[ -]flor/], ['Couve-manteiga', /couve(?![ -]flor)\b/],
  ['Ervilha-torta', /ervilha[ -]torta/], ['Ervilha', /ervilha(?![ -]torta)/], ['Espinafre', /espinafre/], ['Inhame', /inhame/], ['Mandioca', /\bmandioca\b/],
  ['Maxixe', /maxixe/], ['Milho', /\bmilho\b/], ['Palmito', /palmito/], ['Pimentão', /piment(ao|oes)/],
  ['Quiabo', /quiabo/], ['Repolho roxo', /repolho roxo/], ['Repolho branco', /repolho branco/], ['Repolho', /repolho(?! (?:roxo|branco))/], ['Salsão', /salsao/], ['Vagem', /\bvagem\b/], ['Agrião', /agriao/],
  ['Alho-poró', /alho[ -]poro/], ['Azeitonas pretas', /azeitonas? pretas?/], ['Azeitonas', /azeitonas?(?! pretas?)\b/],
  ['Champignon', /champignon/], ['Cebola', /cebola|acebolad/], ['Uvas-passas', /\bpassas\b/], ['Banana', /\bbanana\b/], ['Maçã', /\bmaca\b/],
  ['Tomate-cereja', /tomate[ -]cereja/], ['Tomate', /tomate(?![ -]cereja)\b/], ['Feijão preto', /feijao preto/],
  ['Feijão branco', /feijao branco/], ['Feijão-fradinho', /feijao[ -]fradinho/], ['Feijão carioca', /feijao(?![ -](?:preto|branco|fradinho))\b/],
  ['Lentilha', /lentilha/], ['Grão-de-bico', /grao[ -]de[ -]bico/], ['Ovos', /\bovos?\b/],
  ['Macarrão padre-nosso', /padre[ -]nosso/], ['Macarrão', /macarrao(?! (?:padre[ -]nosso|parafuso))\b/], ['Espaguete', /espaguete/],
  ['Alecrim', /alecrim/], ['Cúrcuma', /acafrao|curcuma/], ['Gengibre', /gengibre/], ['Hortelã', /hortela/],
  ['Manjericão', /manjericao/], ['Orégano', /oregano/], ['Salsinha', /\bsalsa\b|salsinha/], ['Tomilho', /tomilho/],
  ['Cheiro-verde', /cheiro[ -]verde/], ['Cebolinha', /cebolinha/], ['Lemon pepper', /lemon pepper/],
  ['Limão', /\blimao\b/], ['Laranja', /\blaranja\b/], ['Páprica doce', /paprica doce/], ['Fubá', /\bfuba\b/],
  ['Manteiga', /(?<!-)\bmanteiga\b|\bsaute\b/], ['Parmesão', /parmesao/], ['Muçarela', /caprese|mucarela/],
];

const named = text => namedIngredients.flatMap(([ingredient, pattern]) => pattern.test(text) ? [ingredient] : []);
const match = (rules, name) => parse(rules.find(([pattern]) => pattern.test(name))?.[1] ?? '');


function recipeFor(field, dish, cut) {
  const text = plain(dish);
  const sauce = sauceRecipe(dish);
  const sauceItems = parse((sauce?.products ?? '').replace(/ e (?=[^,]+$)/, ', '));
  const confirmedSauce = sauce && !sauce.name.includes('confirmar');
  const identified = named(text);
  if (field === 'rice') return ['Arroz branco', 'Alho', 'Óleo', 'Água', 'Sal'];
  if (field === 'beans') return [...identified, 'Cebola', 'Alho', 'Louro', 'Óleo', 'Água', 'Sal'];
  if (field === 'soup') return [...match(soupRecipes, text), ...identified, ...seasoning, 'Água'];
  if (field === 'side') {
    const explicit = match(sideRecipes, text);
    if (text === 'creme de milho') return explicit;
    if (/^banana-da-terra/.test(text)) return ['Banana-da-terra', 'Óleo', ...identified.filter(item => item === 'Alecrim')];
    if (/^pure/.test(text)) return explicit.length ? explicit : [...identified, 'Leite', 'Manteiga', 'Sal'];
    return [...explicit, ...identified, ...(confirmedSauce ? sauceItems : []), ...seasoning];
  }
  const protein = cut ?? dish.match(/^(?:bife de alcatra|filé de peito(?: em (?:iscas|cubos))?|patinho(?: moído| em (?:iscas|cubos))?|sobrecoxa|frango)/i)?.[0];
  const explicit = match(mainRecipes, text);
  const components = [...explicit, ...identified, ...(confirmedSauce ? sauceItems : [])];
  if (protein && (/ao toque do chef|a moda do chef|ao molho$|molho cremoso/.test(text))) {
    return [protein, ...components, 'Confirmar tempero ou molho na ficha do SND'];
  }
  const liquid = /ensopad|cozid/.test(text) ? ['Água'] : [];
  const simpleSeasoning = /ao forno|grelhad|assad|ao vinagrete/.test(text) ? ['Alho', 'Óleo', 'Sal'] : seasoning;
  return [...(protein ? [protein] : []), ...components, ...simpleSeasoning, ...liquid];
}

const sameIngredient = new Map([
  ['açafrão-da-terra (cúrcuma)', 'cúrcuma'], ['pimentões', 'pimentão']
]);
const specific = new Map([
  ['óleo', ['azeite', 'manteiga']], ['abóbora', ['abóbora cabotiá', 'abóbora japonesa']], ['cebola', ['cebola roxa']], ['azeitonas', ['azeitonas pretas']],
  ['tomate', ['tomate-cereja']], ['macarrão', ['macarrão padre-nosso']], ['batata', ['batata inglesa']],
]);
function ingredients(parts) {
  const items = new Set(parts.map(item => item.toLocaleLowerCase('pt-BR'))
    .map(item => sameIngredient.get(item) ?? item));
  const kept = [...items].filter(item => !specific.get(item)?.some(variant => items.has(variant)));
  const list = kept.map(item => item === 'vinho madeira' ? 'vinho Madeira' : item).join(', ');
  return lactoseFree(list.charAt(0).toLocaleUpperCase('pt-BR') + list.slice(1));
}

function locations(uses) {
  if (uses.length === 14) return 'Todos os turnos';
  if (uses.length === 7 && uses.every(label => label.endsWith(' A'))) return 'Todos os almoços';
  if (uses.length === 7 && uses.every(label => label.endsWith(' J'))) return 'Todos os jantares';
  return uses.join(' · ');
}

export function productionPanels(weekRows) {
  const groups = new Map(Object.values(fields).map(title => [title, new Map()]));
  for (const [slot, row] of weekRows.entries()) {
    const use = dayNames[Math.floor(slot / 2)] + (row.meal === 'almoco' ? ' A' : ' J');
    for (const [field, title] of Object.entries(fields)) {
      const preparations = groups.get(title);
      for (const option of row[field]?.split(' / ') ?? []) {
        const dish = option.replace(/\s+\d+\s*g\b/gi, '').trim();
        if (!dish) continue;
        const products = ingredients(recipeFor(field, dish, field === 'dish' ? row.cut : null));
        const key = JSON.stringify([dish, products]);
        if (!preparations.has(key)) preparations.set(key, {dish, products, uses: []});
        const record = preparations.get(key);
        if (!record.uses.includes(use)) record.uses.push(use);
      }
    }
  }
  return [
    ['Pratos principais', 'Substituições'],
    ['Guarnições', 'Sopas', 'Acompanhamentos']
  ].map(titles => titles.map(title => ({
    title,
    entries: [...groups.get(title).values()].map(entry => ({
      ...entry, dish: nomesDeProducao(entry.dish), products: nomesDeProducao(entry.products),
      when: locations(entry.uses)
    }))
  })).filter(group => group.entries.length));
}
