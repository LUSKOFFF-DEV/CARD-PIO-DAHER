// Preparações das planilhas revisadas e adaptações das referências do README.
const additions = [
  ['bovina', 'bife', 'Bife de alcatra', 'Bife de alcatra acebolado 120 g'],
  ['bovina', 'bife', 'Bife de alcatra', 'Bife de alcatra a rolê com cenoura e vagem 120 g'],
  ['bovina', 'bife', 'Bife de alcatra', 'Bife de alcatra grelhado com alho e salsa 120 g'],
  ['bovina', 'cubos', 'Patinho em cubos', 'Patinho em cubos ensopado com cenoura e mandioquinha 120 g'],
  ['bovina', 'cubos', 'Patinho em cubos', 'Patinho em cubos assado com páprica doce 120 g'],
  ['bovina', 'cubos', 'Patinho em cubos', 'Patinho em cubos cozido com abóbora 120 g'],
  ['bovina', 'isca', 'Patinho em iscas', 'Patinho em iscas salteado com abobrinha 120 g'],
  ['bovina', 'isca', 'Patinho em iscas', 'Patinho em iscas grelhado com orégano 120 g'],
  ['bovina', 'moido', 'Patinho moído', 'Patinho moído refogado com abóbora 120 g'],
  ['bovina', 'moido', 'Patinho moído', 'Berinjela recheada com patinho moído 120 g'],
  ['bovina', 'moido', 'Patinho moído', 'Rocambole de patinho com espinafre 120 g'],
  ['bovina', 'moido', 'Patinho moído', 'Escondidinho de patinho moído com mandioca'],
  ['bovina', 'lagarto', 'Lagarto', 'Lagarto recheado com cenoura e salsão 120 g'],
  ['frango', 'peito', 'Filé de peito', 'Filé de peito grelhado com limão e salsinha 120 g'],
  ['frango', 'peito', 'Filé de peito', 'Filé de peito assado empanado no fubá 120 g'],
  ['frango', 'peito', 'Filé de peito', 'Filé de peito à pizzaiolo 120 g'],
  ['frango', 'peito', 'Filé de peito em iscas', 'Filé de peito em iscas salteado com cenoura e vagem 120 g'],
  ['frango', 'peito', 'Filé de peito em iscas', 'Filé de peito em iscas grelhado com cúrcuma 120 g'],
  ['frango', 'peito', 'Filé de peito em cubos', 'Filé de peito em cubos assado com alecrim 120 g'],
  ['frango', 'peito', 'Filé de peito em cubos', 'Filé de peito em cubos salteado com abobrinha e pimentão 120 g'],
  ['frango', 'peito', 'Filé de peito em cubos', 'Filé de peito em cubos cozido com ervilhas 120 g'],
  ['frango', 'sobrecoxa', 'Sobrecoxa', 'Sobrecoxa assada com alho e alecrim 150 g'],
  ['frango', 'sobrecoxa', 'Sobrecoxa', 'Sobrecoxa ensopada à caçadora 150 g'],
  ['frango', 'sobrecoxa', 'Sobrecoxa', 'Sobrecoxa assada com páprica doce 150 g'],
  ['peixe', 'tilapia', 'Filé de tilápia', 'Filé de tilápia assado com alho-poró 120 g'],
  ['peixe', 'tilapia', 'Filé de tilápia', 'Filé de tilápia grelhado com salsa 120 g'],
  ['peixe', 'tilapia', 'Filé de tilápia', 'Filé de tilápia assado empanado no fubá 120 g'],
  ['peixe', 'tilapia', 'Filé de tilápia', 'Moqueca de tilápia com pimentões 120 g'],
];

const extraSides = ['Repolho refogado com cenoura', 'Chuchu refogado com milho', 'Batata-doce assada com alecrim',
  'Berinjela assada com orégano', 'Couve refogada com alho', 'Purê de mandioquinha', 'Suflê de espinafre',
  'Vagem salteada com cebola', 'Beterraba assada com tomilho', 'Abobrinha grelhada com salsa',
  'Abobrinha com cebola caramelizada', 'Couve-flor com ervilha', 'Brócolis com champignon'];
const extraSoups = ['Creme de ervilha', 'Sopa de fubá com couve', 'Sopa de repolho e abobrinha',
  'Sopa de legumes com macarrão', 'Creme de mandioquinha com alho-poró', 'Sopa de chuchu com cenoura',
  'Sopa de couve-flor com alho-poró', 'Caldo de feijão preto', 'Sopa de inhame com manjericão',
  'Sopa de batata com couve', 'Creme de cenoura e inhame', 'Sopa de palmito com mandioca'];

const id = text => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().replace(/ \d+ g$/, '');
const source = 'Revisão do SND · planilhas e referências';
const reviewEntry = (meal, index) => ({meal, source, day: index % 7});

export const reviewEntries = [
  ...additions.flatMap(([ing, cutId, cut, dish], index) => (ing === 'peixe' ? ['almoco'] : ['almoco', 'jantar'])
    .map(meal => ({
      ...reviewEntry(meal, index), ing, cutId, cut, dish, dishId: id(dish),
      sub: ing === 'frango' ? 'Patinho em iscas 120 g' : 'Filé de peito em iscas 120 g',
      rice: 'Arroz branco 150 g', ...(meal === 'almoco' ? {beans: 'Feijão carioca 100 g'} : {}),
    }))),
  ...extraSides.map((side, index) => ({...reviewEntry('almoco', index), side: side + ' 80 g', sideId: id(side)})),
  ...extraSoups.map((soup, index) => ({...reviewEntry('jantar', index), soup: soup + ' 100 g', soupId: id(soup)})),
];
