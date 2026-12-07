import {desserts} from './sobremesas-catalogo.mjs?v=1';
import {days, fruitFamilies, menuRows, normal} from './frutas-analise.mjs?v=revisao-nutri-1';
import {rows as juiceRows} from './sucos-analise.mjs?v=simples-1';

export {days};
const cycleDays = 28;
const rotating = 'rotation';
const fixed = 'fixed';
const pending = 'pending';

export const dessertDiets = [
  {id:'normal', label:'7 – Normal', type:rotating, fruit:normal},
  {id:'dm', label:'Diabetes', type:fixed},
  {id:'cg', label:'Controle glicêmico', type:fixed},
  {id:'hps', label:'Hipossódica (HPS)', type:rotating, fruit:'HPS'},
  {id:'irc-nhd', label:'IRC não dialítico', type:fixed},
  {id:'irc', label:'IRC', type:fixed},
  {id:'laxante', label:'Laxante', type:rotating, fruit:'Laxante', juice:'lax'},
  {id:'constipante', label:'Constipante', type:fixed},
  {id:'sem-lactose', label:'Sem lactose', type:fixed},
  {id:'sem-acidos', label:'Sem ácidos', type:fixed},
  {id:'hipograxa', label:'Hipograxa', type:fixed},
  {id:'sem-irritantes', label:'Sem irritantes gástricos', type:fixed},
  {id:'liquida', label:'Líquida', type:fixed},
  {id:'pastosa', label:'Pastosa', type:rotating, fruit:'Pastosa'},
  {id:'aplv', label:'APLV', type:fixed},
  {id:'minima-residuos', label:'Mínima em resíduos', type:fixed},
  {id:'sem-gluten', label:'Sem glúten', type:pending},
  {id:'low-fodmaps', label:'Low FODMAPs', type:fixed},
  {id:'ovolacto', label:'Ovolactovegetariana', type:pending},
  {id:'vegetariana', label:'Vegetariana estrita', type:pending}
];
export const fixedLabel = 'Gelatina diet';
export const pendingLabel = 'Conferir com o SND';

const normalized = name => name.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
const dayAt = (day, diff) => (day + diff + cycleDays) % cycleDays;
const common = (first, second) => first.filter(value => second.includes(value));
const unique = values => [...new Set(values)];

function recipeInfo(name, grams) {
  const text = normalized(name);
  const fruit = [...fruitFamilies(name)];
  if (text.includes('romeu e julieta')) fruit.push('Goiaba');
  if (/\bprestigio\b/.test(text)) fruit.push('Coco');
  if (text.includes('ameixa') && !fruit.includes('Ameixa')) fruit.push('Ameixa');
  if (text.includes('coco') && !fruit.includes('Coco')) fruit.push('Coco');
  const flavors = unique([...fruit,
    ...Object.entries({
      Cacau:/chocolate|brigadeiro|prestigio/, 'Café':/cafe/, 'Leite Ninho':/\bninho\b/,
      Caramelo:/caramelo/, Baunilha:/baunilha/, Milho:/pamonha/, 'Doce de leite':/doce de leite/
    }).flatMap(([label, pattern]) => pattern.test(text) ? [label] : [])
  ]);
  const identity = text.replace(/^cheesecake com calda de morango$/, 'cheesecake de morango');
  return {id:name, label:name, grams, fruit:unique(fruit), flavors, family:text.split(' ')[0], identity};
}

const recipes = desserts.map(([name, portion]) => recipeInfo(name, portion));
const recipeIndex = new Map(recipes.map(item => [item.id,item]));
export const recipeCount = new Set(recipes.map(item => item.identity)).size;
export const formatDay = day => `Semana ${Math.floor(day / 7) + 1}, ${days[day % 7].toLowerCase()}`;

export const encodeDesserts = cycle => cycle.map(item => item.id);

function adjacentConflict(a, b) {
  return a && b && (a.family === b.family || common(a.flavors, b.flavors).length > 0);
}

export function decodeDesserts(snapshot) {
  if (!Array.isArray(snapshot) || snapshot.length !== cycleDays) return null;
  const cycle = snapshot.map(id => recipeIndex.get(id));
  if (cycle.some(item => !item) || new Set(cycle.map(item => item.identity)).size !== cycleDays) return null;
  return cycle.some((item, day) => adjacentConflict(item, cycle[dayAt(day, -1)])) ? null : cycle;
}

export function referencesByDay(fruits = [], juices = null) {
  return Array.from({length:cycleDays}, (_, day) => {
    const week = fruits[Math.floor(day / 7)];
    const date = day % 7;
    const refs = [];
    for (const diet of dessertDiets.filter(row => row.type === rotating)) {
      if (week && diet.fruit) {
        for (const [meal, label] of [[0,'Frutas do desjejum'],[1,'Frutas do jantar'],[2,'Frutas da colação/almoço']]) {
          const row = menuRows(week, meal).find(([name]) => name === diet.fruit);
          const bases = fruitFamilies(row?.[1][date] ?? '');
          if (bases.length) refs.push({diet:diet.id, label, bases});
        }
      }
      if (juices && diet.juice) {
        juiceRows.forEach((row, index) => {
          const item = juices[index][day];
          if (row.track === diet.juice) refs.push({diet:diet.id, label:`Sucos e bebidas · ${row.meal.toLowerCase()}`, bases:item.bases});
        });
      }
    }
    return refs;
  });
}

function seeded() {
  let seed = 20261207;
  return () => {
    seed = (Math.imul(seed,1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function findCycle(references, previous, week, rng) {
  const start = week === null ? 0 : week * 7;
  const end = week === null ? cycleDays : start + 7;
  const blocked = references.map(refs => unique(refs.flatMap(ref => ref.bases)));
  let best;
  let bestScore = Infinity;
  for (let attempt = 0; attempt < 14; attempt++) {
    const cycle = Array.from({length:cycleDays}, (_, day) =>
      day >= start && day < end ? null : previous[day]);
    const selected = new Set(cycle.flatMap(item => item ? [item.identity] : []));
    const incidence = new Map();
    const add = (item, delta) => {
      for (const key of [...item.flavors, item.family]) incidence.set(key, (incidence.get(key) ?? 0) + delta);
    };
    cycle.forEach(item => { if (item) add(item, 1); });
    let remaining = 5500;
    const fill = day => {
      if (day === end) return !previous || cycle.some((item, index) => item.id !== previous[index].id);
      if (--remaining < 0) return false;
      const before = cycle[dayAt(day, -1)];
      const after = cycle[dayAt(day, 1)];
      const close = [-3,-2,2,3].flatMap(gap => cycle[dayAt(day,gap)]?.flavors ?? []);
      const options = recipes.filter(item => !selected.has(item.identity) &&
        !adjacentConflict(item, before) && !adjacentConflict(item, after) &&
        (attempt >= 12 || !common(item.flavors, blocked[day]).length)).map(item => {
        const weight = item.flavors.reduce((n, base) => n + (incidence.get(base) ?? 0), 0);
        const cost = common(item.flavors, blocked[day]).length * 100 + common(item.flavors, close).length * 10 +
          (incidence.get(item.family) ?? 0) * 1.2 + weight * 1.4;
        return {item, score:cost + rng() * 7};
      }).sort((a,b) => a.score - b.score);
      for (const {item} of options) {
        cycle[day] = item;
        selected.add(item.identity);
        add(item, 1);
        if (fill(day + 1)) return true;
        add(item,-1);
        selected.delete(item.identity);
        cycle[day] = null;
        if (remaining < 0) return false;
      }
      return false;
    };
    if (!fill(start)) continue;
    const report = analyzeDesserts(cycle, references);
    const score = report.cross.length * 1500 + report.nearby.length * 20 +
      report.families.reduce((n, recipe) => n + recipe.count ** 2,0);
    if (score < bestScore) {
      best = cycle;
      bestScore = score;
    }
  }
  return best ?? null;
}

export function createDesserts(references, previous = null) {
  return findCycle(references, previous, null, previous ? Math.random : seeded());
}
export function replaceDessertWeek(cycle, week, references) {
  return findCycle(references, cycle, week, Math.random);
}

function counts(values) {
  const tally = new Map();
  for (const value of values) tally.set(value,(tally.get(value) ?? 0) + 1);
  return [...tally].map(([label,count]) => ({label,count})).sort((a,b) => b.count-a.count || a.label.localeCompare(b.label,'pt-BR'));
}

export function analyzeDesserts(cycle, refs, week = null, dietId = 'all') {
  const start = week === null ? 0 : week * 7;
  const days = Array.from({length:week === null ? cycleDays : 7}, (_,i) => start+i);
  const diet = dessertDiets.find(row => row.id === dietId);
  const list = days.map(day => cycle[day]);
  const adjacent = [], nearby = [], cross = [];
  const coverage = new Set();
  for (const day of days) {
    const item = cycle[day];
    for (const gap of [1,2,3]) {
      const prior = dayAt(day, -gap);
      if (!days.includes(prior)) continue;
      const shared = common(item.flavors, cycle[prior].flavors);
      if (shared.length) (gap === 1 ? adjacent : nearby).push({day,prior,shared});
    }
    for (const ref of refs[day].filter(ref => !diet || diet.id === ref.diet)) {
      coverage.add(day);
      const shared = common(item.flavors, ref.bases);
      if (shared.length) cross.push({day, ref, shared});
    }
  }
  return {days:days.length, distinct:new Set(list.map(item => item.identity)).size, adjacent, nearby, cross,
    coverage:coverage.size, flavors:counts(list.flatMap(item=>item.flavors)), families:counts(list.map(item=>item.family))};
}
