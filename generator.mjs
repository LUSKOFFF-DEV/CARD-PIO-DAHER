import {catalog} from './catalog.mjs?v=molhos-1';
import {reviewEntries} from './catalogo-revisao.mjs';
import {sauceFamily} from './molhos.mjs?v=variedade-1';
import {normalizeMeal} from './preparacoes.mjs?v=variedade-1';

export const days = ['Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado', 'Domingo'];
export const mealNames = {almoco: 'Almoço', jantar: 'Jantar'};
export const familyNames = {bovina: 'Carne bovina', frango: 'Frango', peixe: 'Peixe'};

const fields = {
  almoco: [['Prato principal', 'dish'], ['Carnes a retirar', 'cut'], ['Substituição', 'sub'],
    ['Guarnição', 'side'], ['Acompanhamento', 'rice', 'beans']],
  jantar: [['Prato principal', 'dish'], ['Carnes a retirar', 'cut'], ['Sopa', 'soup'],
    ['Substituição', 'sub'], ['Guarnição', 'side'], ['Acompanhamento', 'rice']]
};
export const mealFields = fields;

const plain = text => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const overlap = (a, b) => a.some(value => b.includes(value));
export const mealCatalog = [...catalog, ...reviewEntries];
const sourceKey = row => row.source + ':' + row.meal + ':' + row.day;

const ingredients = {
  'batata doce': /batata[ -]doce/, batata: /\bbatata(?![ -](?:doce|baroa))/,
  acelga: /acelga/, abóbora: /abobora/, beterraba: /beterraba/, repolho: /repolho/,
  mandioquinha: /mandioquinha|batata[ -]baroa/, palmito: /palmito/, lentilha: /lentilha/,
  'grão-de-bico': /grao[ -]de[ -]bico/, ervilha: /ervilha/, abobrinha: /abobrinha/, cenoura: /cenoura/,
  brócolis: /brocolis/, 'couve-flor': /couve[ -]flor/, couve: /couve(?![ -]flor)/,
  chuchu: /chuchu/, vagem: /vagem/, berinjela: /berinjela/, quiabo: /quiabo/,
  maxixe: /maxixe/, milho: /\b(?:milho|polenta|cuscuz|fuba)\b/, tomate: /tomate|sugo|pomodoro/,
  mandioca: /mandioca|farofa/, inhame: /inhame/, massa: /macarrao|espaguete|panqueca/,
  pimentão: /piment(ao|oes)/, feijão: /feijao/, espinafre: /espinafre/
};

function bases(text) {
  const normalized = plain(text);
  if (/^caldo verde/.test(normalized)) return ['batata', 'couve'];
  if (normalized.startsWith('ratatouille') && !normalized.includes('(')) {
    return ['abobrinha', 'berinjela', 'tomate', 'pimentão'];
  }
  return Object.entries(ingredients).filter(([, pattern]) => pattern.test(normalized)).map(([name]) => name);
}

const saladOnly = /\b(?:beterrabas?|acelgas?|repolhos?[ -]+roxos?)\b/;
const leafyVegetable = /\b(?:couves?(?![ -]flor)|espinafres?|repolhos?|alfaces?|agrioes|agriao|ruculas?|escarolas?|almeiroes|almeirao|chicorias?|folhagens?|folhas? verdes)\b/;

const secondarySideBases = new Set(['palmito', 'pimentão', 'tomate']);
const mushrooms = /\b(?:champignons?|cogumelos?|funghi)\b/;
const excludedSide = /\bmaxixes?\b/;
const standaloneCompanions = /\b(?:ovos?|quinoa|arroz|bananas?|macas?)\b/;

function allowedSide(name) {
  const normalized = plain(name);
  if (saladOnly.test(normalized) || excludedSide.test(normalized)) return false;
  const hasMushrooms = mushrooms.test(normalized);
  const requiresCompanion = hasMushrooms || leafyVegetable.test(normalized) ||
    bases(normalized).some(base => secondarySideBases.has(base));
  if (!requiresCompanion) return true;
  const body = normalized.replace(/\b(?:ao molho|com molho)\b[^,()]*/g, '');
  return bases(body).some(base => !leafyVegetable.test(plain(base)) && !secondarySideBases.has(base)) ||
    standaloneCompanions.test(body) || (leafyVegetable.test(body) && mushrooms.test(body));
}

function style(text) {
  const normalized = plain(text);
  if (/gratin|crem|pure|soufle|sufle|estrogono|fricasse|queijo|molho branco|parisiense/.test(normalized)) return 'cremoso';
  if (/ao molho|ao sugo|ao shoyu|teriyaki|cozidao|pomodoro/.test(normalized)) return 'molho';
  return 'leve';
}

function enrich(raw) {
  const row = normalizeMeal(raw);
  return {
    ...row, sourceKey: sourceKey(row),
    mainBases: row.dish ? bases(row.dish) : [],
    mainStyle: row.dish ? style(row.dish) : null,
    mainSauce: row.dish ? sauceFamily(row.dish) : null,
    mainFormat: row.dish ? plain(row.dish).match(/\b(?:rocambole|panqueca|escondidinho|polpetone|estrogonofe|almondegas?|quibe|fricasse)\b/)?.[0].replace(/^almondega$/, 'almondegas') : null,
    sideBases: row.side ? bases(row.side) : [], sideStyle: row.side ? style(row.side) : null,
    soupBases: row.soup ? bases(row.soup) : [],
    soupStyle: row.soup ? style(row.soup) : null
  };
}

export function decodeMeals(saved) {
  if (!Array.isArray(saved) || saved.length !== 56 || saved.some(row =>
    (!row || ['dish', 'cut', 'sub', 'side', 'rice'].some(field => typeof row[field] !== 'string') ||
      (row.meal === 'jantar' && typeof row.soup !== 'string')))) return null;
  return saved.map(enrich);
}

// Migrate the published meals and copies with older versions of the same preparations.
const firstWeekChanges = [
  [3, {side: [['couve flor com tomate confit'], 'Couve-flor assada com alho e salsa 80 g']}],
  [4, {side: [['batata corada'], 'Mandioca com cebolinha 80 g']}],
  [5, {side: [['cenoura, vagem'], 'Cenoura e vagem salteadas']}],
  [6, {side: [['ratatouille', 'pimentoes assados com alho e salsa'], 'Inhame dourado com alecrim 80 g']}],
  [7, {side: [['cenoura com brocolis e azeitonas pretas'], 'Ervilha salteada com cebola 80 g']}],
  [8, {side: [['batata doce assada', 'maxixe salteado com alho'], 'Grão-de-bico ao forno com páprica doce 80 g']}],
  [9, {side: [['legumes coloridos (vagem e cenoura)', 'tomate assado com manjericao'], 'Lentilha salteada com cebola e salsa 80 g']}],
  [10, {side: [['jardineira de legumes (abobrinha, cenoura)', 'beterraba assada com tomilho', 'couve refogada com alho',
    'batata assada com azeite de ervas'], 'Espaguete ao azeite com limão e salsa 80 g']}],
  [11, {
    dish: [['patinho em cubos cozido com abobora'], 'Patinho em cubos cozido com alho-poró 120 g'],
    side: [['brocolis a lemon pepper'], 'Chuchu salteado com champignon 80 g']
  }],
  [12, {side: [['abobrinha com champignon', 'acelga salteada com alho'], 'Berinjela assada com manjericão 80 g']}],
  [13, {
    side: [['chuchu com azeitonas pretas', 'repolho roxo refogado com cebola', 'espinafre refogado com alho',
      'brocolis com lemon pepper', 'brocolis a lemon pepper'], 'Abóbora assada com alecrim 80 g'],
    soup: [['creme de cenoura com laranja'], 'Creme de ervilha 100 g']
  }]
];

function reviseFirstWeek(menu) {
  const updated = [...menu];
  for (const [slot, changes] of firstWeekChanges) {
    const row = updated[slot];
    const replacement = {...row};
    for (const [field, [previous, name]] of Object.entries(changes)) {
      const id = field + 'Id';
      if (!previous.includes(row[id])) continue;
      replacement[field] = name;
      replacement[id] = plain(name).replace(/ \d+ g$/, '');
      if (field !== 'dish') replacement[field + 'Source'] = 'Revisão SND';
    }
    updated[slot] = enrich(replacement);
  }
  return validateStructure(updated) ? updated : menu;
}

const sideGroupNames = {
  batata: 'batatas', 'batata doce': 'batatas',
  'brócolis': 'brócolis e couve-flor', 'couve-flor': 'brócolis e couve-flor'
};

const otherSideBases = {
  azeitona: /\bazeitonas?\b/, banana: /\bbananas?\b/,
  cogumelos: /\b(?:cogumelos?|champignons?)\b/, maçã: /\bmacas?\b/,
  ovos: /\bovos?\b/
};

export function sideGroups(row) {
  const name = plain(row.side);
  const groups = (row.sideBases ?? bases(row.side)).map(base => sideGroupNames[base] ?? base);
  for (const [base, pattern] of Object.entries(otherSideBases)) {
    if (pattern.test(name)) groups.push(base);
  }
  if (name.startsWith('cuscuz paulista')) groups.push('ervilha', 'tomate');
  if (name.startsWith('cuscuz colorido')) groups.push('cenoura', 'pimentão');
  if (name.startsWith('caponata')) groups.push('pimentão');
  return [...new Set(groups)];
}

function countSideGroups(meals) {
  const counts = new Map();
  for (const group of meals.flatMap(sideGroups)) counts.set(group, (counts.get(group) ?? 0) + 1);
  return counts;
}

function sideRepetitionCost(menu) {
  let cost = 0;
  for (let slot = 0; slot < menu.length; slot += 14) {
    for (const count of countSideGroups(menu.slice(slot, slot + 14)).values()) {
      cost += count * (count - 1) / 2;
    }
  }
  return cost;
}

function replaceIneligibleSides(menu) {
  const updated = [...menu];
  for (const [slot, row] of menu.entries()) {
    if (allowedSide(row.side)) continue;
    const otherSlots = updated.filter((_, index) => index !== slot);
    const usedSides = new Set(otherSlots.map(item => item.sideId));
    const start = Math.floor(slot / 14) * 14;
    const weekBases = updated.slice(start, start + 14)
      .flatMap(item => [...item.mainBases, ...item.sideBases, ...item.soupBases]);
    const cost = side => side.sideBases.reduce((total, base) =>
      total + weekBases.filter(item => item === base).length, 0);
    const options = sideOptions.filter(side => !usedSides.has(side.sideId))
      .sort((a, b) => cost(a) - cost(b));
    const replacement = options.find(side => {
      updated[slot] = merge(row, side);
      return validateStructure(updated);
    });
    if (!replacement) return null;
  }
  return updated;
}

export function reviseMeals(saved = null) {
  // Reconstruct the published sequence with its original pool before applying revisions.
  let seed = 20261207;
  const rng = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const menu = validateStructure(saved) ? saved : buildMenu(rng, saved, historicalSides);
  const planned = menu && revisePublishedSides(reviseFirstWeek(menu));
  return (planned && replaceIneligibleSides(planned)) ?? buildMenu(rng, saved, sideOptions) ?? generate();
}
const entries = mealCatalog.map(enrich);
const mainOptions = Object.fromEntries(Object.keys(fields).flatMap(meal =>
  Object.keys(familyNames).map(family => [meal + family, entries.filter(r => r.mainEligible !== false && r.meal === meal && r.ing === family && !/ao molho(?: \d+ g)?$|ao toque do chef|a moda do chef|molho cremoso/.test(plain(r.dish)))])));
const originalSides = entries.filter(row => row.side);
// The previous published seed used the older ingredient match for tomilho.
const historicalSides = originalSides.map(row => /\btomilho\b/.test(plain(row.side)) && !row.sideBases.includes('milho')
  ? {...row, sideBases: [...row.sideBases, 'milho']} : row);
// Published revisions in service order, starting with the lunch of week 2.
const publishedSideChanges = [
  [
    null,
    [["farofa de azeitona", "tomate assado com oregano", "champignon salteado com alho e salsa",
      "repolho branco refogado com maca", "feijao-fradinho salteado com cheiro-verde"], "Couve-flor com passas 80 g"],
    ["chuchu refogado com milho", "Espaguete com alho-poró e salsinha 80 g"],
    ["abobrinha ao vinagrete", "Cenoura assada com tomilho 80 g"],
    null,
    ["maxixe com cebolinha", "Vagem com lemon pepper 70 g"],
    [["abobrinha grelhada com salsa", "vagem a lemon pepper"], "Abóbora japonesa assada com cebola roxa 80 g"],
    null,
    null,
    [["maxixe ao vinagrete", "couve-flor com ervilha"], "Ervilha salteada com salsinha 80 g"],
    ["legumes salteados (vagem, cenoura e abobrinha)", "Quibebe de mandioca 80 g"],
    null,
    ["berinjela de forno", "Batata-doce assada com alecrim 80 g"],
    ["abobrinha a lemon pepper", "Abobrinha salteada com hortelã"]
  ],
  [
    ["vagem salteada com cebola", "Espaguete ao alho e óleo"],
    null,
    null,
    null,
    ["brocolis com couve flor e azeitonas pretas", "Banana-da-terra dourada no forno 80 g"],
    null,
    ["abobora assada", "Legumes sauté (batata e chuchu)"],
    ["couve flor com azeitona preta", "Inhame sauté"],
    [["brocolis a portuguesa (c/ pimentoes e azeitona)", "champignon salteado com cebolinha"], "Mandioquinha assada com cheiro-verde 80 g"],
    ["cenoura primavera (uva passas e azeitona)", "Ervilha com hortelã 80 g"],
    [["batata-doce assada com alecrim", "pimentoes assados com manjericao"], "Grão-de-bico salteado com cheiro-verde 80 g"],
    [["chuchu", "maxixe ao vinagrete"], "Lentilha refogada com alho-poró 80 g"],
    ["vagem a lemon pepper", "Mandioca assada com alho 80 g"],
    ["camponata de berinjela com passas", "Couve-flor com cheiro verde 80 g"]
  ],
  [
    null,
    null,
    [["espaguete ao alho e oleo", "pimentoes salteados com salsa"], "Macarrão parafuso ao azeite com orégano 80 g"],
    [["abobrinha c/ passas", "maxixe cozido com cheiro-verde"], "Quiabo assado com alho e limão 80 g"],
    null,
    null,
    null,
    [["couve-flor com ervilha", "palmito assado com tomilho"], "Ervilha-torta salteada 80 g"],
    ["batata e chuchu saute", "Purê de mandioquinha 80 g"],
    ["abobrinha saute", "Abóbora cabotiá assada com alecrim 80 g"],
    ["couve-flor com cheiro verde", "Banana-da-terra assada com alecrim 80 g"],
    ["cuscuz colorido", "Vagem salteada com cebola 80 g"],
    [["batata doce ao chimi churri", "sufle de chuchu"], "Chuchu assado com tomilho 80 g"],
    null
  ]
].flat();
const sidesByName = new Map(originalSides.map(row => [row.side, row]));
const publishedSides = publishedSideChanges.map((change, index) => {
  if (!change) return null;
  const [previous, name] = change;
  const side = sidesByName.get(name) ?? enrich({
    side: name, sideId: plain(name).replace(/ \d+ g$/, ''), source: 'Revisão SND',
    meal: index % 2 ? 'jantar' : 'almoco', day: Math.floor(index / 2) % 7
  });
  return {previousIds: [previous].flat(), side};
});
const newSides = publishedSides.filter(Boolean).map(({side}) => side).filter(side => !sidesByName.has(side.side));
const sideOptions = [...originalSides, ...newSides].filter(row => allowedSide(row.side));

function revisePublishedSides(menu) {
  const updated = menu.map((row, slot) => {
    const change = publishedSides[slot - 14];
    return change?.previousIds.includes(row.sideId) ? merge(row, change.side) : row;
  });
  return validate(updated) && sideRepetitionCost(updated.slice(14)) === 0 ? updated : menu;
}
const soupOptions = entries.filter(row => row.soup && !/\b(?:canja|frango|galinha)\b/.test(plain(row.soup)));
const starches = ['batata', 'batata doce', 'mandioca', 'mandioquinha', 'inhame', 'milho', 'massa'];
const breastFormats = ['Filé de peito', 'Filé de peito em cubos', 'Filé de peito em iscas'];

function randomize(items, rng) {
  return items.map(item => [rng(), item]).sort((a, b) => a[0] - b[0]).map(([, item]) => item);
}

function rank(items, score, rng) {
  return items.map(item => [score(item) + rng() * 2.6, item]).sort((a, b) => b[0] - a[0]).map(([, item]) => item);
}

// Match the most constrained slots first. An occupied option can be reassigned
// if another slot has no free option, so local choices do not create repetitions.
function uniqueMatch(options, key, rng) {
  const chosen = new Array(options.length);
  const owners = new Map();
  const orders = randomize(options.map((options, slot) => ({slot, count: new Set(options.map(key)).size})), rng)
    .sort((a, b) => a.count - b.count);
  function put(slot, visited) {
    for (const item of options[slot]) {
      const id = key(item);
      if (visited.has(id) || owners.has(id)) continue;
      owners.set(id, slot);
      chosen[slot] = item;
      return true;
    }
    for (const item of options[slot]) {
      const id = key(item);
      if (visited.has(id)) continue;
      visited.add(id);
      if (put(owners.get(id), visited)) {
        owners.set(id, slot);
        chosen[slot] = item;
        return true;
      }
    }
    return false;
  }
  return orders.every(({slot}) => put(slot, new Set())) ? chosen : null;
}

function familyPlan(first) {
  const families = ['frango', 'bovina'];
  return Array.from({length: 28}, (_, day) => {
    const lunch = (day + first) % 2;
    return day % 7 === 2 ? ['peixe', 'bovina'] : [families[lunch], families[1 - lunch]];
  }).flat();
}

const specialCut = row => /^(?:lagarto|coxao duro)$/.test(plain(row.cut));
const mainKey = row => plain(row.dish).replace(/ \d+ g$/, '');
const usesSauce = row => Boolean(row.mainSauce);

export function nearbyMainConflicts(first, second, dayGap) {
  const sameCut = first.cut === second.cut;
  const sauce = first.mainSauce;
  return [
    ...(sameCut && dayGap <= (specialCut(first) ? 6 : 2) ? [first.cut] : []),
    ...(sauce && dayGap <= 2 && sauce === second.mainSauce ? [sauce] : []),
    ...(first.mainFormat && dayGap <= 6 && first.mainFormat === second.mainFormat ? [first.mainFormat] : []),
  ];
}

function chooseMains(options) {
  const mains = [];
  const usedIds = new Set();
  const usedNames = new Set();
  const cutCounts = new Map();
  const special = new Set();
  let branches = 1600;
  function fill(slot) {
    if (slot === options.length) return true;
    if (--branches < 0) return false;
    const day = Math.floor(slot / 2);
    const close = mains.slice(Math.max(0, (day - 6) * 2));
    const week = mains.slice(Math.floor(day / 7) * 14);
    const candidates = options[slot].filter(({row, key, sauce}) => {
      if (usedIds.has(row.dishId) || usedNames.has(key) || (specialCut(row) && special.has(row.cut))) return false;
      if (sauce && week.filter(usesSauce).length >= 7) return false;
      if (slot % 2 && creamy(row.mainStyle, mains.at(-1).mainStyle) > 1) return false;
      return close.every((earlier, index) => {
        const gap = day - Math.floor((Math.max(0, (day - 6) * 2) + index) / 2);
        return !nearbyMainConflicts(earlier, row, gap).length;
      }) && (day < 22 || mains.slice(0, 14).every((earlier, index) =>
        !nearbyMainConflicts(earlier, row, 28 - day + Math.floor(index / 2)).length));
    }).map(candidate => ({
      ...candidate,
      weighted: candidate.score - (cutCounts.get(candidate.row.cut) ?? 0) * 0.8,
    })).sort((a, b) => b.weighted - a.weighted);
    for (const {row, key} of candidates) {
      mains.push(row);
      usedIds.add(row.dishId);
      usedNames.add(key);
      if (specialCut(row)) special.add(row.cut);
      cutCounts.set(row.cut, (cutCounts.get(row.cut) ?? 0) + 1);
      if (fill(slot + 1)) return true;
      mains.pop();
      usedIds.delete(row.dishId);
      usedNames.delete(key);
      special.delete(row.cut);
      cutCounts.set(row.cut, cutCounts.get(row.cut) - 1);
      if (branches < 0) break;
    }
    return false;
  }
  return fill(0) ? mains : null;
}

export function twoWhiteMeats(lunch, dinner) {
  return [lunch, dinner].every(row => ['frango', 'peixe'].includes(row.ing));
}

const creamy = (...parts) => parts.filter(part => part === 'cremoso').length;

function unpopularSidesConflict(first, second) {
  return [first, second].every(side => overlap(side.sideBases, ['maxixe', 'quiabo']));
}

export function dailyIssues(lunch, dinner) {
  const parts = [lunch, dinner].flatMap(row => [row.mainStyle, row.sideStyle, row.meal === 'jantar' ? row.soupStyle : null]);
  const bases = [...lunch.sideBases, ...dinner.sideBases];
  return [
    ...(twoWhiteMeats(lunch, dinner) ? ['Frango ou peixe no almoço e no jantar'] : []),
    ...(creamy(...parts) > 1 ? ['Mais de uma preparação cremosa no dia'] : []),
    ...(bases.includes('maxixe') && bases.includes('quiabo') ? ['Maxixe e quiabo no mesmo dia'] : [])
  ];
}

const sideFits = (main, side) => !overlap(main.mainBases, side.sideBases) &&
  !(main.mainStyle === 'cremoso' && side.sideStyle === 'cremoso');

function soupFits(main, side, soup) {
  if (overlap(main.mainBases, soup.soupBases) || overlap(side.sideBases, soup.soupBases)) return false;
  if (soup.soupStyle === 'cremoso' && (main.mainStyle === 'cremoso' || side.sideStyle === 'cremoso')) return false;
  if (/\b(?:canja|frango|galinha)\b/.test(plain(soup.soup))) return false;
  if (overlap(side.sideBases, starches) && overlap(soup.soupBases, starches)) return false;
  return true;
}

function sideScore(main, side) {
  const matched = Number(side.sourceKey === main.sourceKey) * 5;
  const sharedRecipe = Number(side.dishId === main.dishId) * 2;
  const sameMeal = Number(side.meal === main.meal) * 0.45;
  const lighter = Number(side.sideBases.some(base => !starches.includes(base))) * 0.45;
  const lessStarch = Number(!overlap(side.sideBases, starches)) * 0.35;
  return matched + sharedRecipe + sameMeal + lighter + lessStarch;
}

function merge(main, side, soup) {
  return {...main, side: side.side, sideId: side.sideId, sideBases: side.sideBases, sideStyle: side.sideStyle,
    sideSource: side.source, sideMeal: side.meal, sideDay: side.day,
    ...(soup ? {soup: soup.soup, soupId: soup.soupId, soupBases: soup.soupBases, soupStyle: soup.soupStyle,
      soupSource: soup.source, soupDay: soup.day} : {})};
}

function menuScore(menu) {
  let score = 0;
  for (let day = 0; day < 28; day++) {
    for (let meal = 0; meal < 2; meal++) {
      const row = menu[day * 2 + meal];
      const sourcesMatch = row.source === row.sideSource && row.meal === row.sideMeal && row.day === row.sideDay;
      if (sourcesMatch) score += 1.5;
      if (row.day === day % 7) score += 0.75;
      if (row.soupSource === row.source && row.soupDay === row.day) score += 0.25;
      if (row.soup) {
        const previousSoup = menu[((day + 27) % 28) * 2 + 1];
        score -= row.soupBases.filter(base => previousSoup.soupBases.includes(base)).length * 9;
        score -= row.soupBases.filter(base => menu[day * 2].sideBases.includes(base)).length * 3;
      }
      const prev = menu.slice(((day + 27) % 28) * 2, ((day + 27) % 28) * 2 + 2);
      if (prev.some(p => p.ing === row.ing && p.cutId === row.cutId)) score -= 2;
    }
  }
  return score;
}

function propose(rng, preferred, phase, sides) {
  const plan = familyPlan(phase);
  const options = plan.map((family, slot) => {
    const day = Math.floor(slot / 2) % 7;
    const meal = slot % 2 ? 'jantar' : 'almoco';
    return mainOptions[meal + family].map(row => ({
      row, key: mainKey(row), sauce: usesSauce(row),
      score: Number(row.day === day) + Number(!usesSauce(row)) * 1.2
        + Number(row.dishId === preferred?.[slot]?.dishId) * 10 + rng() * 6,
    }));
  });
  const mains = chooseMains(options);
  if (!mains) return null;

  const lunches = mains.filter((_, slot) => slot % 2 === 0);
  const dinners = mains.filter((_, slot) => slot % 2 === 1);
  const mainCreams = lunches.map((main, day) => creamy(main.mainStyle, dinners[day].mainStyle));
  if (mainCreams.some(count => count > 1)) return null;
  const standaloneSides = sides.filter(side => !(side.sideBases.includes('maxixe') && side.sideBases.includes('quiabo')));
  const lunchSides = uniqueMatch(lunches.map((main, day) => rank(standaloneSides.filter(side =>
    sideFits(main, side) && !overlap(dinners[day].mainBases, side.sideBases) && mainCreams[day] + creamy(side.sideStyle) <= 1),
    side => sideScore(main, side) + Number(side.sideId === preferred?.[day * 2]?.sideId) * 30, rng)), side => side.sideId, rng);
  if (!lunchSides) return null;
  const used = new Set(lunchSides.map(side => side.sideId));
  const dinnerSides = uniqueMatch(dinners.map((main, index) => {
    const nearby = [...lunchSides[index].sideBases, ...lunchSides[(index + 1) % 28].sideBases];
    return rank(standaloneSides.filter(side => !used.has(side.sideId) && !overlap(side.sideBases, nearby) &&
      sideFits(main, side) && !overlap(lunches[index].mainBases, side.sideBases) && !unpopularSidesConflict(lunchSides[index], side) &&
      mainCreams[index] + creamy(lunchSides[index].sideStyle, side.sideStyle) <= 1),
      side => sideScore(main, side) + Number(side.sideId === preferred?.[index * 2 + 1]?.sideId) * 30, rng);
  }), side => side.sideId, rng);
  if (!dinnerSides) return null;
  const soups = uniqueMatch(dinners.map((main, index) => rank(soupOptions.filter(soup => soupFits(main, dinnerSides[index], soup) &&
    !overlap([...lunches[index].mainBases, ...lunchSides[index].sideBases], soup.soupBases) && mainCreams[index] + creamy(lunchSides[index].sideStyle, dinnerSides[index].sideStyle, soup.soupStyle) <= 1),
    soup => Number(soup.sourceKey === main.sourceKey) * 4 + Number(soup.soupId === preferred?.[index * 2 + 1]?.soupId) * 30,
    rng)), soup => soup.soupId, rng);
  if (soups) improveSoupSequence(soups, dinners, lunches, lunchSides, dinnerSides, mainCreams);
  if (!soups) return null;
  return lunches.flatMap((main, day) => [merge(main, lunchSides[day]), merge(dinners[day], dinnerSides[day], soups[day])]);
}

function improveSoupSequence(soups, dinners, lunches, lunchSides, dinnerSides, mainCreams) {
  // Keep different soups throughout the cycle and reduce consecutive potato or leafy bases.
  const fits = (soup, day) => soupFits(dinners[day], dinnerSides[day], soup) &&
    !overlap([...lunches[day].mainBases, ...lunchSides[day].sideBases], soup.soupBases) && mainCreams[day] + creamy(lunchSides[day].sideStyle, dinnerSides[day].sideStyle, soup.soupStyle) <= 1;
  const penalty = () => soups.reduce((sum, soup, day) =>
    sum + soup.soupBases.filter(base => soups[(day + 27) % 28].soupBases.includes(base)).length * 6
        + soup.soupBases.filter(base => soups[(day + 26) % 28].soupBases.includes(base)).length, 0);
  let score = penalty();
  let improved = true;
  while (improved && score) {
    improved = false;
    for (let a = 0; a < soups.length && score; a++) {
      if (!overlap(soups[a].soupBases, soups[(a + 27) % 28].soupBases) &&
          !overlap(soups[a].soupBases, soups[(a + 1) % 28].soupBases)) continue;
      for (let b = 0; b < soups.length; b++) {
        const first = soups[a];
        const second = soups[b];
        if (a === b || !fits(first, b) || !fits(second, a)) continue;
        [soups[a], soups[b]] = [second, first];
        const next = penalty();
        if (next < score) {
          score = next;
          improved = true;
          break;
        }
        [soups[a], soups[b]] = [first, second];
      }
    }
  }
}

function validateStructure(menu) {
  if (!Array.isArray(menu) || menu.length !== 56 || menu.some((row, index) =>
    !row?.dishId || !row.sideId || (index % 2 ? !row.soupId || typeof row.soup !== 'string' : row.soup))) return false;
  if (new Set(menu.map(row => row.dishId)).size !== 56 || new Set(menu.map(mainKey)).size !== 56 ||
      ['Lagarto', 'Coxão duro'].some(cut => menu.filter(row => row.cut === cut).length > 1) ||
      new Set(menu.map(row => row.sideId)).size !== 56 ||
      new Set(menu.filter(row => row.soup).map(row => row.soupId)).size !== 28) return false;
  return menu.every((row, index) => {
    const previous = menu[(index + 55) % 56];
    const fieldList = fields[row.meal];
    const day = Math.floor(index / 2);
    const nearby = Array.from({length: 7}, (_, gap) => {
      const earlier = ((day + 28 - gap) % 28) * 2;
      return [menu[earlier], menu[earlier + 1]].filter(other => other !== row)
        .some(other => nearbyMainConflicts(other, row, gap).length);
    });
    const week = menu.slice(Math.floor(day / 7) * 14, (Math.floor(day / 7) + 1) * 14);
    const otherMeal = menu[index ^ 1];
    const lunch = menu[day * 2];
    const lastDaySameMeal = menu[(index + 54) % 56];
    const expectedMeal = index % 2 ? 'jantar' : 'almoco';
    const sameDayDinner = menu[index + 1];
    const fishDay = index % 14 === 4;
    const nearbyFish = expectedMeal === 'jantar' && (menu[index - 1].ing === 'peixe' || menu[index - 3]?.ing === 'peixe');
    const alternates = row.ing !== lastDaySameMeal.ing || (nearbyFish && row.ing === 'bovina');
    const todaySlots = expectedMeal === 'almoco' ? [row, sameDayDinner] : [];
    const previousDay = [menu[(index + 54) % 56], menu[(index + 55) % 56]];
    const consecutiveOkra = todaySlots.some(item => item.sideBases.includes('quiabo')) &&
      previousDay.some(item => item.sideBases.includes('quiabo'));
    return row.meal === expectedMeal && Boolean(familyNames[row.ing]) && (row.ing === 'peixe') === fishDay &&
      alternates && !consecutiveOkra && (expectedMeal === 'jantar' || (row.ing !== sameDayDinner.ing && !dailyIssues(row, sameDayDinner).length)) &&
      !nearby.some(Boolean) && week.filter(usesSauce).length <= 7 && !overlap(row.sideBases, previous.sideBases) &&
      sideFits(row, row) && !overlap(otherMeal.mainBases, row.sideBases) &&
      (row.meal !== 'jantar' || (soupFits(row, row, row) &&
        !overlap([...lunch.mainBases, ...lunch.sideBases], row.soupBases) &&
        !overlap(row.soupBases, lastDaySameMeal.soupBases))) &&
      fieldList.every(([, ...keys]) => keys.every(key => typeof row[key] === 'string' && row[key].trim()));
  });
}

export function validate(menu) {
  return validateStructure(menu) && menu.every(row => allowedSide(row.side));
}

function buildMenu(rng, preferred, sides) {
  let best = null;
  let score = -Infinity;
  const firstPhase = preferred?.[0]?.ing === 'frango' ? 0 :
    preferred?.[0]?.ing === 'bovina' ? 1 : Number(rng() >= 0.5);
  for (let attempt = 0; attempt < (preferred ? 70 : 14) || (!best && attempt < 120); attempt++) {
    const phase = preferred ? (firstPhase + Number(attempt % 5 === 4)) % 2 : (firstPhase + attempt) % 2;
    const menu = propose(rng, preferred, phase, sides);
    if (!menu || !validateStructure(menu) || !breastFormats.every(cut => menu.some(row => row.cut === cut))) continue;
    const preserved = preferred ? menu.reduce((total, row, i) => total +
      Number(row.dishId === preferred[i]?.dishId) * 4 + Number(row.sideId === preferred[i]?.sideId), 0) : 0;
    const varietyCost = sides === historicalSides ? 0 : sideRepetitionCost(menu) * 4;
    const value = menuScore(menu) + preserved * 3 - varietyCost;
    if (value > score) {
      best = menu;
      score = value;
    }
  }
  return best;
}

export function generate(rng = Math.random, preferred) {
  return buildMenu(rng, preferred, sideOptions);
}

export function replaceMeal(menu, slot, rng = Math.random) {
  const current = menu[slot];
  const usedDishes = new Set(menu.map(row => row.dishId));
  const usedSides = new Set(menu.filter((_, i) => i !== slot).map(row => row.sideId));
  const usedSoups = new Set(menu.filter((_, i) => i !== slot).map(row => row.soupId));
  const neighbors = [menu[(slot + 55) % 56], menu[(slot + 1) % 56]];
  const nearby = neighbors.flatMap(row => row.sideBases);
  const lastOfFormat = breastFormats.includes(current.cut) && !menu.some((row, i) => i !== slot && row.cut === current.cut);
  const day = Math.floor(slot / 2);
  const options = rank(mainOptions[current.meal + current.ing].filter(row =>
    !usedDishes.has(row.dishId) && (!lastOfFormat || row.cut === current.cut) &&
    menu.every((other, index) => {
      if (index === slot) return true;
      const gap = Math.abs(Math.floor(index / 2) - day);
      return !(specialCut(row) && other.cut === row.cut) &&
        !nearbyMainConflicts(other, row, Math.min(gap, 28 - gap)).length;
    })),
    row => Number(row.day === Math.floor(slot / 2) % 7) + Number(row.cutId !== current.cutId), rng);
  const otherMeal = menu[slot ^ 1];
  const weekStart = Math.floor(slot / 14) * 14;
  const weekSides = countSideGroups(menu.slice(weekStart, weekStart + 14).filter(row => row !== current));
  const neighboringSoups = [menu[((day + 27) % 28) * 2 + 1], menu[((day + 1) % 28) * 2 + 1]];
  for (const main of options) {
    const sides = rank(sideOptions.filter(side => !usedSides.has(side.sideId) && !overlap(side.sideBases, nearby) &&
      sideFits(main, side) && !overlap(otherMeal.mainBases, side.sideBases) &&
      sideGroups(side).every(group => !weekSides.has(group))), side => sideScore(main, side), rng);
    for (const side of sides) {
      const soup = current.soup
        ? rank(soupOptions.filter(soup => !usedSoups.has(soup.soupId) && soupFits(main, side, soup) &&
          !overlap([...otherMeal.mainBases, ...otherMeal.sideBases], soup.soupBases) &&
          neighboringSoups.every(other => !overlap(other.soupBases, soup.soupBases))),
          soup => Number(soup.sourceKey === main.sourceKey) * 4, rng)[0]
        : null;
      if (current.soup && !soup) continue;
      const updated = [...menu];
      updated[slot] = merge(main, side, soup);
      if (validate(updated)) return updated;
    }
  }
  return null;
}

