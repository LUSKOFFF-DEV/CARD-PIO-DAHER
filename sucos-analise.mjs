import {juiceCatalog} from './sucos-catalogo.mjs?v=simples-1';
import {days, fruitFamilies, menuRows, optionsByWeek} from './frutas-analise.mjs?v=revisao-nutri-1';

export {days};
const labels = {
  lax: 'Laxante', obstip: 'Constipante', irc: 'IRC', option: 'Opção', vit: 'Vitamina', mingau: 'Mingau'
};
const mealNames = juiceCatalog.map(meal => meal.name);
const dayCount = 28;
export const weeklyMixLimit = 2;
const isJuice = name => name.startsWith('Suco de ');
const flat = value => value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
const collator = new Intl.Collator('pt-BR');
const knownBases = [
  'Abacaxi', 'Açaí', 'Acerola', 'Banana', 'Beterraba', 'Cacau', 'Cajá', 'Caju', 'Cenoura', 'Coco', 'Couve',
  'Cupuaçu', 'Gengibre', 'Goiaba', 'Graviola', 'Hortelã', 'Kiwi', 'Laranja', 'Limão', 'Maçã', 'Mamão', 'Manga',
  'Manjericão', 'Maracujá', 'Melancia', 'Melão', 'Morango', 'Pera', 'Pêssego', 'Tamarindo', 'Tangerina', 'Umbu', 'Uva',
  'Alecrim', 'Camomila', 'Erva-cidreira', 'Erva-doce', 'Sálvia', 'Leite', 'Canela', 'Aveia', 'Farinha láctea', 'Fubá'
];
const keys = new Map(knownBases.map(label => [flat(label), label]));
const keyPattern = new RegExp(`\\b(?:${[...keys.keys()].join('|')})\\b`, 'g');
const intersection = (a, b) => a.filter(item => b.includes(item));
const shift = (day, amount) => (day + dayCount + amount) % dayCount;

function basesFor(name) {
  const plain = flat(name);
  const bases = [...plain.matchAll(keyPattern)].map(match => keys.get(match[0]));
  if (plain.includes('amido de milho')) bases.push('Amido de milho');
  if (plain.includes('mucilon de arroz')) bases.push('Mucilon de arroz');
  if (plain.includes('mucilon de milho')) bases.push('Mucilon de milho');
  return [...new Set(bases)];
}

export const rows = juiceCatalog.flatMap(({name: meal, volume, rows: mealRows}, period) =>
  mealRows.map(([track, choices]) => ({
    meal, period, track, label: track === 'vit' ? (period === 0 ? 'Vitamina · líquida-pastosa' : 'Vitamina · líquida / líquida-pastosa') : labels[track],
    options: choices.filter(([name]) => !/frutas vermelhas/i.test(name) &&
      (track !== 'option' || isJuice(name) || name === 'Água de coco')).map(([name, documented]) => {
      const ml = documented ?? volume;
      const juice = isJuice(name);
      const mixed = juice && basesFor(name.split(' / ')[0]).length > 1;
      return {name, ml, key: name, bases: basesFor(name), juice, mixed, id: `${name}|${ml}`};
    })
  })));
export const periods = mealNames;
export const periodVolumes = juiceCatalog.map(meal => meal.volume);
export const diets = Object.entries(labels);
const groups = diets.map(([track]) => rows.map((row, i) => row.track === track ? i : -1).filter(i => i >= 0));
const byId = rows.map(row => new Map(row.options.map(item => [item.id, item])));

export function encodeJuice(cycle) {
  return cycle.map(row => row.map(item => item.id));
}

export function decodeJuice(snapshot) {
  if (!Array.isArray(snapshot) || snapshot.length !== rows.length) return null;
  const cycle = snapshot.map((row, i) => Array.isArray(row) && row.length === dayCount ?
    row.map(id => typeof id === 'string' && byId[i].get(id)) : []);
  if (cycle.some(row => row.length !== dayCount || !row.every(Boolean))) return null;
  if (cycle.some(row => [0, 7, 14, 21].some(start =>
    row.slice(start, start + 7).filter(item => item.mixed).length > weeklyMixLimit))) return null;
  for (const group of groups) {
    for (let day = 0; day < dayCount; day++) {
      const seen = [];
      let mixed = false;
      for (const index of group) {
        const row = cycle[index];
        const item = row[day];
        if ((item.mixed && mixed) || intersection(item.bases, seen).length ||
            intersection(item.bases, row[shift(day, -1)].bases).length) return null;
        mixed ||= item.mixed;
        seen.push(...item.bases);
      }
    }
  }
  return cycle;
}

export function decodeFruitSources(sources) {
  if (!Array.isArray(sources) || sources.length !== 4) return null;
  const cycle = sources.map((source, i) => optionsByWeek[i].find(plan => plan.source === source));
  return cycle.every(Boolean) ? cycle : null;
}

export function fruitByDiet(plans = []) {
  return Object.fromEntries(['lax', 'obstip'].map(track => {
    const days = Array.from({length: dayCount}, () => []);
    for (const plan of plans) {
      for (const meal of [0, 1]) {
        const values = menuRows(plan, meal).find(([diet]) => diet === labels[track])?.[1];
        values?.forEach((value, day) => days[(plan.week - 1) * 7 + day].push(...fruitFamilies(value)));
      }
    }
    return [track, days.map(values => [...new Set(values)])];
  }));
}

function addCounts(target, item, day, delta) {
  if (item.mixed) target.mixes[Math.floor(day / 7)] += delta;
  target.recipes.set(item.key, (target.recipes.get(item.key) ?? 0) + delta);
  for (const base of item.bases) target.bases.set(base, (target.bases.get(base) ?? 0) + delta);
}

function fillTrack(cycle, group, first, last, fruit, requireFruitRotation, rng) {
  const length = last - first;
  const stats = group.map(index => {
    const counts = {recipes: new Map(), bases: new Map(), mixes: [0, 0, 0, 0]};
    cycle[index].forEach((item, day) => { if (item) addCounts(counts, item, day, 1); });
    return counts;
  });
  let remaining = 6500;
  function place(day) {
    if (day === last) return true;
    if (--remaining < 0) return false;
    const menu = group.map((index, local) => {
      const row = cycle[index];
      const before = row[shift(day, -1)]?.bases ?? [];
      const after = row[shift(day, 1)]?.bases ?? [];
      const recently = [-2, -3, 2, 3].flatMap(gap => row[shift(day, gap)]?.bases ?? []);
      const {recipes, bases, mixes} = stats[local];
      return {index, local, options: rows[index].options
        .filter(item => (!item.mixed || mixes[Math.floor(day / 7)] < weeklyMixLimit) && !intersection(item.bases, before).length && !intersection(item.bases, after).length &&
          (!requireFruitRotation || !intersection(item.bases, fruit?.[day] ?? []).length))
        .map(item => {
          const repeated = intersection(item.bases, recently).length;
          const fruitOverlap = intersection(item.bases, fruit?.[day] ?? []).length;
          const frequency = item.bases.reduce((sum, base) => sum + (bases.get(base) ?? 0), 0);
          const score = fruitOverlap * 60 + repeated * 12 + (recipes.get(item.key) ?? 0) * 6 +
            frequency / item.bases.length * 2 + Number(item.mixed) * 34 + rng() * (length === 7 ? 7 : 5);
          return {item, score};
        }).sort((a, b) => a.score - b.score)};
    }).sort((a, b) => a.options.length - b.options.length);
    const placeInDay = (position, seen, mixed = false) => {
      if (remaining < 0) return false;
      if (position === menu.length) return place(day + 1);
      const {index, local, options} = menu[position];
      for (const {item} of options) {
        if ((mixed && item.mixed) || intersection(item.bases, seen).length) continue;
        cycle[index][day] = item;
        addCounts(stats[local], item, day, 1);
        if (placeInDay(position + 1, [...seen, ...item.bases], mixed || item.mixed)) return true;
        cycle[index][day] = null;
        addCounts(stats[local], item, day, -1);
        if (--remaining < 0) return false;
      }
      return false;
    };
    return placeInDay(0, []);
  }
  return place(first);
}

function seeded() {
  let seed = 20261207;
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function generate(reference, previous, week, rng) {
  const start = week === null ? 0 : week * 7;
  const end = week === null ? dayCount : start + 7;
  const fruit = fruitByDiet(reference);
  let best;
  let bestScore = Infinity;
  for (let attempt = 0; attempt < 10; attempt++) {
    const cycle = rows.map((_, i) => Array.from({length: dayCount}, (_, day) =>
      day >= start && day < end ? null : previous[i][day]));
    if (!groups.every(group => fillTrack(cycle, group, start, end, fruit[rows[group[0]].track], attempt < 7, rng))) continue;
    if (previous && cycle.every((row, i) => row.every((item, day) => item.id === previous[i][day].id))) continue;
    const audit = auditJuices(cycle, 'all', 'all', null, reference);
    const score = audit.crossFruit.length * 1000 + audit.mixes * 30 + audit.short.length * 12 +
      audit.rows.reduce((sum, row) => sum + row.counts.reduce((n, item) => n + item.count ** 2, 0), 0);
    if (score < bestScore) {
      best = cycle;
      bestScore = score;
    }
  }
  return best ?? null;
}

export const createJuiceCycle = (reference = [], previous = null, rng = previous ? Math.random : seeded()) => generate(reference, previous, null, rng);
export const replaceJuiceWeek = (cycle, week, reference = []) => generate(reference, cycle, week, Math.random);

function sortedCounts(counts) {
  return [...counts].map(([label, count]) => ({label, count}))
    .sort((a, b) => b.count - a.count || collator.compare(a.label, b.label));
}

export const formatDay = day => `Semana ${Math.floor(day / 7) + 1}, ${days[day % 7].toLowerCase()}`;

export function auditJuices(cycle, track = 'all', period = 'all', week = null, reference = []) {
  const window = week === null ? Array.from({length: dayCount}, (_, i) => i) :
    Array.from({length: 7}, (_, i) => week * 7 + i);
  const selected = rows.map((row, index) => ({...row, index})).filter(row =>
    (track === 'all' || row.track === track) && (period === 'all' || row.period === period));
  const baseCounts = new Map();
  const recipeCounts = new Map();
  const sameDay = [];
  const adjacent = [];
  const short = [];
  const crossFruit = [];
  const checkedCross = new Set();
  const fruit = fruitByDiet(reference);
  let juices = 0;
  let mixes = 0;
  let sameDayCompared = 0;
  let adjacentCompared = 0;
  let shortCompared = 0;
  const byRow = selected.map(row => {
    const items = cycle[row.index];
    const counts = new Map();
    for (const day of window) {
      const item = items[day];
      if (item.juice) juices++;
      if (item.mixed) mixes++;
      counts.set(item.key, (counts.get(item.key) ?? 0) + 1);
      recipeCounts.set(item.key, (recipeCounts.get(item.key) ?? 0) + 1);
      for (const base of item.bases) baseCounts.set(base, (baseCounts.get(base) ?? 0) + 1);
      for (const gap of [1, 2, 3]) {
        const before = shift(day, -gap);
        if (!window.includes(before)) continue;
        if (gap === 1) adjacentCompared++;
        else shortCompared++;
        const shared = intersection(item.bases, items[before].bases);
        if (shared.length) (gap === 1 ? adjacent : short).push({day, before, row, shared});
      }
      const pool = fruit[row.track]?.[day];
      if (pool?.length) {
        checkedCross.add(`${row.track}|${day}`);
        const shared = intersection(item.bases, pool);
        if (shared.length) crossFruit.push({day, row, shared});
      }
      for (const other of selected) {
        if (other.index >= row.index || row.track !== other.track) continue;
        sameDayCompared++;
        const shared = intersection(item.bases, cycle[other.index][day].bases);
        if (shared.length) sameDay.push({day, row, other, shared});
      }
    }
    return {...row, counts: sortedCounts(counts)};
  });
  return {rows: byRow, servings: selected.length * window.length, counts: sortedCounts(recipeCounts), bases: sortedCounts(baseCounts),
    juices, mixes, adjacent, short, sameDay, crossFruit, checkedCross: checkedCross.size, sameDayCompared, adjacentCompared, shortCompared};
}
