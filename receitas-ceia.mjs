const milk = 'Leite zero lactose';
const soy = 'Bebida de soja homologada para a dieta';
const butter = 'Manteiga zero lactose';
const sweetener = 'Adoçante culinário conforme a ficha do SND';

const bolo = ['Receitas Nestlé · Bolos sem lactose', 'https://www.receitasnestle.com.br/nossas-receitas/receitas-sem-lactose'];
const marmore = ['Receitas Nestlé · Bolo mármore', 'https://www.receitasnestle.com.br/receitas/bolo-marmore'];
const pao = ['Panelinha · Pão caseiro', 'https://panelinha.com.br/receita/pao-de-forma-caseiro'];
const curau = ['Panelinha · Curau', 'https://panelinha.com.br/receita/curau'];
const amido = ['Receitas Nestlé · Mingau de amido', 'https://www.receitasnestle.com.br/receitas/receita-mingau-amido-tradicional'];
const aveia = ['Receitas Nestlé · Mingau de aveia', 'https://www.receitasnestle.com.br/receitas/mingau-de-aveia'];
const fuba = ['Receitas Nestlé · Mingau de fubá', 'https://www.receitasnestle.com.br/receitas/receita-mingau-fuba-cremoso'];
const torta = ['Panelinha · Torta de liquidificador', 'https://panelinha.com.br/receita/torta-de-liquidificador-com-abobrinha'];
const esfiha = ['Receitas Nestlé · Esfiha de carne', 'https://www.receitasnestle.com.br/aulas-on-line/modulo-1-salgadinhos/aula-7-esfihas'];

const cakeFlavors = {
  banana: ['Banana madura'],
  baunilha: ['Essência de baunilha'],
  cenoura: ['Cenoura'],
  fubá: ['Fubá de milho'],
  laranja: ['Suco e raspas de laranja'],
  limão: ['Suco e raspas de limão'],
  maçã: ['Maçã', 'Canela'],
  queijo: ['Queijo minas zero lactose'],
  mármore: ['Cacau em pó 100%', 'Essência de baunilha']
};

function cake(title) {
  const diet = title.endsWith(' diet');
  const lemonGlaze = title.includes('calda de laranja');
  const flavor = Object.keys(cakeFlavors).find(name => title.startsWith('Bolo de '+name) || title === 'Bolo '+name);
  const liquid = flavor === 'limão' || flavor === 'laranja' ? 'Água' : milk;
  const sprinkles = diet ? 'Granulado sem adição de açúcar e zero lactose (conferir rótulo)' : 'Granulado de chocolate zero lactose (conferir rótulo)';
  const ingredients = ['Ovos', 'Óleo vegetal', diet ? sweetener : 'Açúcar', liquid,
    'Farinha de trigo', 'Fermento químico', ...(cakeFlavors[flavor] ?? [])];
  let method = 'Misture os líquidos e incorpore a farinha. Adicione o fermento por último e asse em forma untada com óleo.';
  if (flavor === 'banana') {
    method = title.includes('batida na massa')
      ? 'Bata a banana com os ingredientes líquidos. Incorpore farinha e fermento e asse em forma untada com óleo.'
      : 'Amasse a banana e incorpore à massa. Adicione o fermento por último e asse em forma untada com óleo.';
  }
  if (flavor === 'maçã') method = 'Junte maçã picada e canela à massa. Acrescente o fermento e asse em forma untada com óleo.';
  if (flavor === 'cenoura') method = 'Bata a cenoura com os ovos, o óleo, o leite e o ingrediente usado para adoçar. Incorpore a farinha e o fermento. Asse em forma untada com óleo.';
  if (lemonGlaze) {
    ingredients.push('Suco de laranja (calda)');
    method += ' Reduza o suco de laranja com parte do açúcar e regue o bolo assado.';
  }
  if (title.includes('formigueiro')) {
    ingredients.push(sprinkles);
    method = 'Incorpore o granulado à massa com o fermento e asse em forma untada com óleo.';
  }
  if (flavor === 'mármore') method = 'Divida a massa. Misture o cacau em uma parte. Alterne as massas na forma, passe um garfo e asse.';
  return {ingredients, method, source:flavor === 'mármore' ? marmore : bolo};
}

const porridges = [
  [/farinha láctea/, 'Farinha láctea com indicação zero lactose, após homologação pelo SND', null],
  [/Mucilon de arroz/, 'Cereal infantil de arroz com indicação zero lactose, após homologação pelo SND', null],
  [/Mucilon de milho/, 'Cereal infantil de milho com indicação zero lactose, após homologação pelo SND', null],
  [/banana/, 'Banana madura e flocos finos de aveia', aveia],
  [/aveia/, 'Flocos finos de aveia', aveia],
  [/fubá/, 'Fubá de milho', fuba],
  [/amido/, 'Amido de milho', amido],
  [/de milho/, 'Milho verde', curau]
];

function porridge(title) {
  const entry = porridges.find(([pattern]) => pattern.test(title));
  if (!entry) return;
  const [pattern, base, source] = entry;
  const liquid = title.includes('bebida de soja') ? soy : milk;
  const ingredients = [liquid, base];
  let method = 'Dissolva a base no líquido frio. Leve ao fogo e mexa até cozinhar e engrossar.';
  let note;
  if (!source) {
    method = 'Use o produto homologado e siga a sequência de hidratação e preparo do fabricante e da ficha do SND.';
    note = 'Confirme se há uma versão zero lactose homologada. Se estiver indisponível, confirme a substituição com o SND.';
  } else if (pattern.source === 'banana') {
    method = 'Cozinhe a aveia no leite, mexendo até engrossar. Junte a banana amassada e homogeneíze.';
  } else if (pattern.source === 'aveia') {
    method = 'Aqueça a aveia com o líquido e mexa até cozinhar e adquirir a consistência da ficha.';
  } else if (pattern.source === 'de milho') {
    method = 'Bata o milho com o leite, coe e cozinhe mexendo até engrossar.';
  }
  if (title.endsWith('sem grumos')) method += ' Homogeneíze e confira a ausência de grumos e a consistência prevista na ficha.';
  return {ingredients, method, source, note};
}

const breadFlavors = {
  abóbora: 'Abóbora cozida e amassada',
  batata: 'Batata cozida e amassada',
  cenoura: 'Cenoura cozida e amassada',
  mandioca: 'Mandioca cozida e amassada',
  mandioquinha: 'Mandioquinha cozida e amassada',
  milho: 'Fubá de milho',
  integral: 'Farinha de trigo integral'
};

function accompaniment(title) {
  if (title.endsWith('geleia diet')) return 'Geleia diet (conferir rótulo e ficha)';
  if (title.endsWith('geleia')) return 'Geleia de frutas';
  if (title.endsWith('manteiga')) return butter;
}

function bread(title) {
  const side = accompaniment(title);
  if (title === 'Pão com geleia' || title.startsWith('Torrada')) {
    const toast = title.startsWith('Torrada');
    return {
      ingredients:[toast ? 'Pão de forma zero lactose (conferir rótulo)' : 'Pão zero lactose (conferir rótulo)', ...(side ? [side] : [])],
      method:(toast ? 'Fatie o pão e leve ao forno até ficar crocante.' : 'Separe e porcione o pão.') +
        (side ? ' Sirva com o acompanhamento indicado.' : '')
    };
  }
  const flavor = Object.keys(breadFlavors).find(name => title.includes(' '+name));
  const sweet = /doce|Minirrosca/.test(title);
  return {
    ingredients:['Farinha de trigo','Fermento biológico',sweet ? milk : 'Água','Óleo vegetal',
      'Sal',...(title.endsWith('geleia diet') ? [] : ['Açúcar']),...(sweet ? ['Ovos'] : []),...(flavor ? [breadFlavors[flavor]] : []),...(side ? [side] : [])],
    method:'Misture os ingredientes da massa, sove e deixe crescer. ' +
      (title.startsWith('Minirrosca') ? 'Modele pequenas roscas' : 'Modele os pães no tamanho previsto na ficha') +
      ', deixe crescer novamente e asse.'+(side ? ' Sirva com o acompanhamento indicado.' : ''),
    source:pao
  };
}

function savoryPie(title) {
  const beef = title.includes('carne bovina');
  const vegetables = title.includes('legumes');
  return {
    ingredients:['Farinha de trigo', 'Ovos', milk, 'Óleo vegetal', 'Fermento químico', 'Sal',
      ...(beef ? ['Patinho moído'] : []),
      ...(vegetables ? ['Cenoura e abobrinha raladas'] : !beef ? ['Abobrinha'] : []),
      'Cebola', 'Alho', 'Cheiro-verde'],
    method:(beef ? 'Refogue o patinho com os temperos.' : 'Refogue a abobrinha com os temperos.') +
      (vegetables ? ' Junte os legumes ralados ao recheio.' : '') +
      ' Bata a massa, acrescente o fermento, distribua o recheio e asse até firmar.',
    source:torta
  };
}

export function ceiaRecipe(title) {
  if (title.startsWith('Bolo ')) return cake(title);
  if (title.startsWith('Mingau ')) return porridge(title);
  if (/^(Pão |Mini pão |Minirrosca |Torrada)/.test(title)) return bread(title);
  if (title.startsWith('Torta ')) return savoryPie(title);
  if (title.startsWith('Curau de milho')) return {
    ingredients:['Milho verde', title.includes('bebida de soja') ? soy : milk, title.endsWith('diet') ? sweetener : 'Açúcar', 'Canela'],
    method:'Bata o milho com o líquido indicado e coe. Cozinhe com o ingrediente usado para adoçar, mexendo até engrossar. Porcione e finalize com canela.',
    source:curau
  };
  if (title === 'Iogurte diet') return {
    ingredients:['Iogurte diet zero lactose (conferir rótulo e ficha)'],
    method:'Confira a versão indicada e porcione conforme a ficha.'
  };
  if (title === 'Iogurte com granola') return {
    ingredients:['Iogurte natural zero lactose', 'Granola zero lactose (conferir rótulo)'],
    method:'Porcione o iogurte e acrescente a granola na montagem.'
  };
  if (title === 'Esfiha de carne') return {
    ingredients:['Farinha de trigo','Fermento biológico','Água','Óleo vegetal','Açúcar','Sal',
      'Patinho moído','Cebola','Tomate','Limão','Cheiro-verde'],
    method:'Misture e sove a massa. Enquanto cresce, refogue o patinho com cebola, tomate e temperos. Deixe o recheio esfriar, modele as esfihas, recheie e asse.',
    source:esfiha
  };
  if (title === 'Pastel de queijo' || title === 'Pastel de patê de queijo') {
    const pate = title.includes('patê');
    return {
      ingredients:['Massa para pastel zero lactose (conferir rótulo)','Queijo minas zero lactose','Óleo vegetal',
        ...(pate ? ['Creme de ricota zero lactose','Cheiro-verde'] : [])],
      method:(pate ? 'Triture o queijo com o creme de ricota e o cheiro-verde. ' : 'Corte o queijo para o recheio. ') +
        'Recheie a massa, feche as bordas e siga o método de cocção da massa homologada.'
    };
  }
}
