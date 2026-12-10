const milk = 'Leite zero lactose';
const cream = 'Creme de leite zero lactose';
const condensed = 'Leite condensado zero lactose';
const powder = 'Leite em pó zero lactose';
const butter = 'Manteiga zero lactose';
const creamCheese = 'Cream cheese zero lactose';
const cocoa = 'Cacau em pó 100%';
const chocolate = 'Chocolate zero lactose (conferir rótulo)';
const gelatin = 'Gelatina incolor sem sabor (conferir rótulo)';
const cookies = 'Biscoito maisena zero lactose (conferir rótulo)';
const whip = 'Creme para chantilly zero lactose (conferir rótulo)';
const vanilla = 'Essência de baunilha';
const coconut = 'Coco ralado';
const coffee = 'Café solúvel';
const starch = 'Amido de milho';
const sugar = 'Açúcar';

const lactoseFree = ['Receitas Nestlé · Sobremesas com leite condensado zero lactose',
  'https://www.receitasnestle.com.br/listas-de-receitas/receitas-com-moca-zero-lactose'];
const custard = ['Panelinha · Creme de confeiteiro', 'https://panelinha.com.br/receita/creme-de-confeiteiro'];
const bakedPudding = ['Receitas Nestlé · Pudim zero lactose',
  'https://www.receitasnestle.com.br/receitas/pudim-de-leite-moca-zero-lactose'];
const cheesecakeSource = ['Receitas Globo · Cheesecake com calda',
  'https://receitas.globo.com/tipos-de-prato/doces-e-sobremesas/cheesecake-com-calda-de-morango-505793c84d38852eda000041.ghtml'];
const flan = ['Receitas Nestlé · Flan', 'https://www.receitasnestle.com.br/receitas/flan-moca'];
const bavaroise = ['Senac · Bavaroise de maracujá', 'https://www.polofasulriodosul.com.br/cursos/apostilas/29a3115c5bc33561448e94a409b9cf925fd27abf604b0.pdf#page=274'];
const semifredo = ['Cristal Alimentos · Semifredo', 'https://cristalalimentos.com.br/receita/semifredo-de-doce-de-leite/'];
const pannaSource = ['Embrapa · Panna cotta de maracujá',
  'https://www.embrapa.br/documents/1355008/0/Receitas%2Bmaracuj%C3%A1%2Bdoce/2b56264b-8a88-07b9-86b0-c554c5dde218#page=6'];
const manjar = ['Panelinha · Manjar branco', 'https://panelinha.com.br/receita/manjar-branco-cremoso'];
const gelatinSource = ['Anvisa · Rotulagem de alimentos', 'https://www.gov.br/anvisa/pt-br/assuntos/alimentos/rotulagem'];

const recipe = (ingredients, method, source) => ({ingredients,method,source});
const orange = ['Suco de laranja (calda)', 'Açúcar (calda)'];
const caramel = ['Açúcar (caramelo)', 'Água (caramelo)'];
const passion = 'Polpa de maracujá';
const whiteCream = [milk, condensed, starch];
const milkPowderCream = [...whiteCream, powder];

function cheesecake(topping, finish, zest = []) {
  return recipe([cookies,butter,creamCheese,whip,sugar,gelatin,'Água',...zest,...topping],
    'Triture o biscoito, misture com a manteiga e pressione na forma. Asse a base e deixe esfriar. Misture o cream cheese, o chantilly batido, o açúcar, a gelatina dissolvida e as raspas, se indicadas. Refrigere até firmar. '+finish,
    cheesecakeSource);
}

function creamDessert(toppings, finish, powdered = false) {
  return recipe([...(powdered ? milkPowderCream : whiteCream),...toppings],
    (powdered ? 'Dissolva o amido e o leite em pó no leite frio. ' : 'Dissolva o amido no leite frio. ')+
    'Junte o leite condensado e cozinhe até engrossar. '+finish, lactoseFree);
}

function coldCream(flavor, flavorStep, topping = [], finish = '') {
  return recipe([milk,cream,condensed,gelatin,'Água',...flavor,...topping],
    'Hidrate e dissolva a gelatina. Misture o leite, o creme de leite e o leite condensado. '+
    flavorStep+' Distribua em porções e refrigere até firmar.'+(finish ? ' '+finish : ''), flan);
}

function citrusMousse(flavor) {
  return recipe([condensed,cream,flavor],
    'Bata o leite condensado com o creme de leite. Acrescente o suco ou a polpa coada, porcione e refrigere até firmar.', lactoseFree);
}

function chocolateMousse(extra = []) {
  return recipe([chocolate, cream, whip, ...extra],
    'Derreta o chocolate no creme aquecido.'+(extra.length ? ' Dissolva o café no creme.' : '')+
    ' Deixe amornar, incorpore o chantilly batido, porcione e refrigere.', lactoseFree);
}

function panna(topping, finish) {
  return recipe([cream, milk, sugar, vanilla, gelatin, 'Água', ...topping],
    'Aqueça o creme, o leite, a baunilha e o açúcar. Incorpore a gelatina hidratada e dissolvida, porcione e leve à geladeira. '+finish,
    pannaSource);
}

function pudding(extras, finish = '') {
  return recipe([condensed,milk,'Ovos',...caramel,...extras],
    'Faça o caramelo e espalhe na forma. Bata os ingredientes do pudim e asse em banho-maria até firmar. Resfrie antes de desenformar.'+
    (finish ? ' '+finish : ''), bakedPudding);
}

const recipes = {
  'Bavaroise de maracujá':recipe([milk,'Gemas',sugar,gelatin,'Água',passion,whip],
    'Prepare um creme inglês com leite, gemas e açúcar. Adicione a gelatina dissolvida e a polpa coada. Quando o creme esfriar, incorpore o chantilly batido e refrigere até firmar.', bavaroise),
  'Bombom aberto de uva':creamDessert(['Uva sem sementes',chocolate,cream],
    'Deixe o creme esfriar. Monte com uvas e cubra com ganache de chocolate e creme de leite. Refrigere.'),
  'Brigadeiro de colher':recipe([condensed,cocoa,butter,cream],
    'Cozinhe o leite condensado com o cacau e a manteiga, mexendo até engrossar levemente. Incorpore o creme de leite e porcione.', lactoseFree),
  'Cheesecake com calda de goiaba':cheesecake(['Goiabada','Água (calda)'],
    'Dissolva a goiabada em água aquecida e espalhe a calda fria sobre o creme.'),
  'Cheesecake com calda de morango':cheesecake(['Morango','Açúcar (calda)','Suco de limão (calda)'],
    'Cozinhe os morangos com açúcar e limão. Deixe a calda esfriar e cubra o cheesecake.'),
  'Cheesecake de limão':cheesecake([], 'Finalize com raspas de limão.', ['Raspas de limão']),
  'Cheesecake de morango':cheesecake(['Morango'], 'Finalize com morangos cortados na montagem.'),
  'Creme pâtissière com calda de laranja':recipe([milk,'Gemas',sugar,starch,vanilla,...orange],
    'Aqueça o leite. Tempere as gemas misturadas com açúcar e amido com parte do leite quente. Volte à panela e cozinhe mexendo até engrossar. Resfrie e cubra com suco de laranja reduzido com açúcar.', custard),
  'Delícia de abacaxi':creamDessert(['Abacaxi','Água','Açúcar (compota)'],
    'Cozinhe o abacaxi picado com água e açúcar. Deixe a compota esfriar e monte sobre o creme frio.'),
  'Delícia de banana':creamDessert(['Banana','Açúcar (calda)','Canela'],
    'Cozinhe a banana em rodelas com açúcar e canela. Deixe esfriar e monte em camadas com o creme.'),
  'Delícia de chocolate e café':creamDessert([cocoa,coffee,cream],
    'Dissolva o cacau e o café em parte do creme quente, misture de volta e finalize com creme de leite. Porcione e refrigere.'),
  'Delícia de morango':creamDessert(['Morango','Açúcar (calda)'],
    'Cozinhe parte do morango com açúcar para a calda. Quando esfriar, monte com o creme e os morangos restantes.'),
  'Delícia prestígio':creamDessert([coconut,chocolate,cream],
    'Misture o coco ao creme branco. Espere esfriar e cubra com ganache de chocolate e creme de leite. Refrigere.'),
  'Duo de leite Ninho com chocolate':creamDessert([chocolate],
    'Divida o creme. Derreta o chocolate em uma das partes ainda quente. Resfrie e alterne camadas de creme de leite em pó e de chocolate.',true),
  'Escondidinho de morango com creme de Ninho':creamDessert(['Morango'],
    'Distribua os morangos em porções e cubra com o creme de leite em pó resfriado.',true),
  'Flan com calda de caramelo':coldCream([], 'Incorpore a gelatina dissolvida.', caramel,
    'Faça a calda de caramelo e deixe esfriar antes de cobrir o flan.'),
  'Flan com calda de laranja':coldCream([], 'Incorpore a gelatina dissolvida.', orange,
    'Reduza o suco com açúcar e espalhe a calda fria sobre o flan.'),
  'Flan de baunilha com calda de caramelo':coldCream([vanilla], 'Incorpore a baunilha e a gelatina dissolvida.', caramel,
    'Faça a calda de caramelo e deixe esfriar antes de cobrir o flan.'),
  'Flan de morango':coldCream(['Morango'], 'Bata a base com o morango e misture a gelatina dissolvida.'),
  'Gelado de Ninho':coldCream([powder], 'Dissolva o leite em pó na base e incorpore a gelatina dissolvida.'),
  'Gelado de abacaxi':coldCream(['Abacaxi','Açúcar (compota)'],
    'Cozinhe o abacaxi picado com açúcar e deixe esfriar. Adicione a compota cozida e a gelatina dissolvida à base.'),
  'Gelado de banana':coldCream(['Banana','Suco de limão'],
    'Bata a banana com suco de limão e a base láctea. Acrescente a gelatina dissolvida.'),
  'Gelado de chocolate com café':coldCream([cocoa,coffee],
    'Dissolva o cacau e o café em parte do leite morno. Junte à base e adicione a gelatina dissolvida.'),
  'Manjar com calda de ameixa':recipe([milk,'Leite de coco',sugar,starch,'Ameixa seca sem caroço','Água (calda)'],
    'Dissolva o amido no leite frio, junte o leite de coco e o açúcar e cozinhe até engrossar. Porcione e refrigere. Cozinhe as ameixas com água e açúcar e cubra com a calda fria.',manjar),
  'Mousse de Ninho':recipe([powder,condensed,cream,whip,gelatin,'Água'],
    'Dissolva o leite em pó no creme e no leite condensado. Adicione a gelatina dissolvida e incorpore o chantilly batido. Porcione e refrigere.',lactoseFree),
  'Mousse de chocolate':chocolateMousse(),
  'Mousse de chocolate com café':chocolateMousse([coffee]),
  'Mousse de limão':citrusMousse('Suco de limão'),
  'Mousse de maracujá':citrusMousse(passion),
  'Verrine de uva':creamDessert(['Uva sem sementes'],
    'Monte em porções com as uvas sem sementes e refrigere. Para a consistência pastosa, prepare a fruta conforme a ficha da dieta.'),
  'Creme de baunilha':creamDessert([vanilla], 'Aromatize com baunilha, porcione e refrigere.'),
  'Creme de coco':recipe([milk, 'Leite de coco', starch, sugar],
    'Dissolva o amido no leite frio. Adicione o leite de coco e o açúcar, cozinhe mexendo até engrossar, porcione e refrigere.', manjar),
  'Pudim de coco':pudding(['Leite de coco']),
  'Panna cotta com calda de maracujá':panna([passion,'Açúcar (calda)'],
    'Reduza a polpa com açúcar e coloque a calda fria sobre a panna cotta.'),
  'Panna cotta com calda de uva':panna(['Uva','Açúcar (calda)'],
    'Cozinhe a uva com açúcar, coe e cubra com a calda fria.'),
  'Prestígio de colher':recipe([condensed,coconut,butter,cream,chocolate],
    'Cozinhe o leite condensado com coco e manteiga até engrossar levemente. Porcione e cubra com ganache de chocolate e creme de leite.',lactoseFree),
  'Pudim com calda de laranja':pudding(orange,'Reduza o suco com açúcar e sirva a calda fria com o pudim.'),
  'Pudim de chocolate':pudding([cocoa]),
  'Pudim de leite':pudding([]),
  'Pudim de maria mole com chocolate':recipe([milk,condensed,cream,'Mistura para maria-mole zero lactose (conferir rótulo)',cocoa,'Água'],
    'Dissolva a mistura para maria-mole conforme o rótulo. Bata com os demais ingredientes, porcione e leve à geladeira até firmar.',lactoseFree),
  'Romeu e Julieta':recipe(['Queijo minas zero lactose','Goiabada'],
    'Fatie ou porcione o queijo e a goiabada. Monte as duas camadas na apresentação prevista na ficha.'),
  'Semifredo de doce de leite':recipe(['Doce de leite zero lactose',whip],
    'Bata o creme para chantilly e incorpore delicadamente o doce de leite. Coloque na forma, congele e porcione conforme a ficha.',semifredo),
  'Verrine de maracujá':creamDessert([passion,'Açúcar (calda)',cookies],
    'Reduza a polpa com açúcar. Monte no copo camadas de biscoito triturado, creme branco frio e calda de maracujá.'),
  'Verrine de maracujá com manga':creamDessert([passion,'Açúcar (calda)','Manga madura'],
    'Reduza a polpa de maracujá com açúcar, esfrie e monte no copo com o creme branco frio e a manga em cubos.'),
  'Verrine de morango':creamDessert(['Morango','Açúcar (calda)',cookies],
    'Cozinhe parte dos morangos com açúcar. Monte no copo o biscoito triturado, o creme frio e a calda fria com os morangos restantes.'),
  'Gelatina diet':recipe(['Gelatina diet homologada para a dieta (conferir rótulo)','Água'],
    'Dissolva e prepare conforme as instruções do produto homologado. Porcione e refrigere até firmar. Confira a consistência prevista na ficha.',gelatinSource)
};

export function dessertRecipe(title) {
  return recipes[title];
}
