import {juiceCatalog} from './sucos-catalogo.mjs?v=simples-1';
import {days, fruitFamilies, menuRows, optionsByWeek} from './frutas-analise.mjs?v=revisao-nutri-1';

export {days};
const labels = {
  lax: 'Laxante', obstip: 'Constipante', irc: 'IRC', option: 'Opção', vit: 'Vitamina', mingau: 'Mingau'
};
const mealNames = juiceCatalog.map(meal => meal.name);
// Sabores do ciclo de sobremesas publicado em 10/12/2026 que também aparecem em bebidas.
const dessertFlavors = {lax: [
  '','Goiaba','Cacau,Café','Abacaxi','Uva','Laranja','',
  'Morango','','Coco','Maracujá','Cacau','Limão','Banana',
  'Uva','Maracujá','Limão','','Morango','Maracujá','',
  '','Coco,Cacau','Uva','Laranja','Maracujá','Abacaxi',''
].map(line => line ? line.split(',') : [])};
const dayCount = 28;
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

function choicesFor(period, track, documented) {
  const isSimpleJuice = ([name]) => isJuice(name) && basesFor(name).length === 1 && !name.includes(' / ');
  if (period === 0 && track === 'lax') {
    // As mesmas preparações de 200 mL já constam na linha laxante de outras refeições.
    const otherMeals = juiceCatalog.slice(1, 4).flatMap(meal => meal.rows.find(([id]) => id === 'lax')[1]);
    return [...documented, ...otherMeals.filter(isSimpleJuice)];
  }
  if (period === 0 && track === 'option') {
    // A opção da colação usa sabores simples já preparados no serviço de colação.
    const atCollation = juiceCatalog[0].rows.filter(([id]) => ['lax', 'irc', 'obstip'].includes(id))
      .flatMap(([, choices]) => choices.filter(isSimpleJuice));
    return [...documented, ...atCollation];
  }
  return documented;
}

export const rows = juiceCatalog.flatMap(({name: meal, volume, rows: mealRows}, period) =>
  mealRows.map(([track, choices]) => {
    const options = new Map();
    for (const [name, documented] of choicesFor(period, track, choices)) {
      const ml = documented ?? volume;
      const juice = isJuice(name);
      const bases = basesFor(name);
      const mixed = juice && bases.length > 1;
      if (!bases.length || /frutas vermelhas|cortad|salada de frutas| \/ /i.test(name)) continue;
      if (period !== 4 && !['vit', 'mingau'].includes(track) &&
          !(juice && !mixed) && name !== 'Água de coco') continue;
      if (track === 'vit' && bases.length !== 1) continue;
      const key = name.replace(/(?: ralo e)? sem grumos$/, '');
      const id = name + '|' + ml;
      options.set(id, {name, ml, key, bases, juice, mixed, id});
    }
    const allowed = [...options.values()];
    return {
      meal, period, track, label: track === 'vit' ? (period === 0 ? 'Vitamina · líquida-pastosa' : 'Vitamina · líquida / líquida-pastosa') : labels[track],
      options: allowed, weeklyTarget: Math.min(7, new Set(allowed.map(item => item.key)).size),
    };
  }));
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
  if (cycle.some((row, i) => [0, 7, 14, 21].some(start =>
    new Set(row.slice(start, start + 7).map(item => item.key)).size !== rows[i].weeklyTarget))) return null;
  for (const group of groups) {
    for (let day = 0; day < dayCount; day++) {
      const seen = [];
      for (const index of group) {
        const row = cycle[index];
        const item = row[day];
        if (intersection(item.bases, seen).length ||
            intersection(item.bases, row[shift(day, -1)].bases).length) return null;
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

function increment(counts, key, delta) {
  const next = (counts.get(key) ?? 0) + delta;
  if (next) counts.set(key, next);
  else counts.delete(key);
}

function fillTrack(cycle, group, first, last, fruit, excluded, minGap, requireFruitRotation, rng) {
  const stats = group.map(index => {
    const total = new Map();
    const byWeek = Array.from({length: 4}, () => new Map());
    cycle[index].forEach((item, day) => {
      if (!item) return;
      increment(total, item.key, 1);
      increment(byWeek[Math.floor(day / 7)], item.key, 1);
    });
    return {total, byWeek};
  });
  let remaining = 10000;
  function place(day) {
    if (day === last) return true;
    if (--remaining < 0) return false;
    const week = Math.floor(day / 7);
    const daysAfter = 6 - day % 7;
    const avoid = [...(fruit?.[day] ?? []), ...(excluded?.[day] ?? [])];
    const menu = group.map((index, local) => {
      const row = cycle[index];
      const near = [-2, -1, 1, 2].filter(gap => Math.abs(gap) <= minGap)
        .flatMap(gap => row[shift(day, gap)]?.bases ?? []);
      const close = [-3, -2, 2, 3].filter(gap => Math.abs(gap) > minGap)
        .flatMap(gap => row[shift(day, gap)]?.bases ?? []);
      const {total, byWeek} = stats[local];
      const weekly = byWeek[week];
      const needed = Math.max(0, rows[index].weeklyTarget - weekly.size);
      const preferVolume = rows[index].track === 'vit';
      return {index, total, weekly, options: rows[index].options
        .filter(item => (daysAfter >= needed || !weekly.has(item.key)) &&
          !intersection(item.bases, near).length &&
          (!requireFruitRotation || !intersection(item.bases, avoid).length))
        .map(item => ({item, score:
          intersection(item.bases, avoid).length * 120 + intersection(item.bases, close).length * 14 +
          (weekly.get(item.key) ?? 0) * 25 + (total.get(item.key) ?? 0) * 3 +
          Number(preferVolume && item.ml !== 200) * 0.3 + rng() * 8,
        })).sort((a, b) => a.score - b.score)};
    }).sort((a, b) => a.options.length - b.options.length);
    function placeInDay(position, seen) {
      if (remaining < 0) return false;
      if (position === menu.length) return place(day + 1);
      const {index, total, weekly, options} = menu[position];
      for (const {item} of options) {
        if (intersection(item.bases, seen).length) continue;
        cycle[index][day] = item;
        increment(total, item.key, 1);
        increment(weekly, item.key, 1);
        if (placeInDay(position + 1, [...seen, ...item.bases])) return true;
        cycle[index][day] = null;
        increment(total, item.key, -1);
        increment(weekly, item.key, -1);
        if (--remaining < 0) return false;
      }
      return false;
    }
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

function generate(reference, previous, week, rng, excluded) {
  const start = week === null ? 0 : week * 7;
  const end = week === null ? dayCount : start + 7;
  const fruit = fruitByDiet(reference);
  let best;
  let bestScore = Infinity;
  for (let attempt = 0; attempt < 14; attempt++) {
    const cycle = rows.map((_, i) => Array.from({length: dayCount}, (_, day) =>
      day >= start && day < end ? null : previous[i][day]));
    if (!groups.every(group => {
      const track = rows[group[0]].track;
      return fillTrack(cycle, group, start, end, fruit[track], excluded[track],
        attempt < 10 ? 2 : 1, attempt < 13, rng);
    })) continue;
    if (previous && cycle.every((row, i) => row.every((item, day) => item.id === previous[i][day].id))) continue;
    const audit = auditJuices(cycle, 'all', 'all', null, reference);
    const otherConflicts = rows.reduce((sum, row, index) => sum + (excluded[row.track]?.reduce((count, bases, day) =>
      count + intersection(cycle[index][day].bases, bases).length, 0) ?? 0), 0);
    const crowded = audit.short.reduce((sum, {day, before}) =>
      sum + (shift(day, -2) === before ? 24 : 12), 0);
    const score = (audit.crossFruit.length + otherConflicts) * 1000 + crowded +
      audit.rows.reduce((sum, row) => sum + row.counts.reduce((n, item) => n + item.count ** 2, 0), 0);
    if (score < bestScore) {
      best = cycle;
      bestScore = score;
    }
  }
  return best ?? null;
}

export const createJuiceCycle = (reference = [], previous = null, rng = previous ? Math.random : seeded(), excluded = dessertFlavors) =>
  generate(reference, previous, null, rng, excluded);
export const replaceJuiceWeek = (cycle, week, reference = [], excluded = dessertFlavors) =>
  generate(reference, cycle, week, Math.random, excluded);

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
  const weeklyRows = selected.flatMap(row => (week === null ? [0, 1, 2, 3] : [week]).map(current => ({
    meal: row.meal, label: row.label, week: current, target: row.weeklyTarget,
    distinct: new Set(cycle[row.index].slice(current * 7, (current + 1) * 7).map(item => item.key)).size,
  })));
  return {rows: byRow, weeklyRows, servings: selected.length * window.length, counts: sortedCounts(recipeCounts), bases: sortedCounts(baseCounts),
    juices, mixes, adjacent, short, sameDay, crossFruit, checkedCross: checkedCross.size, sameDayCompared, adjacentCompared, shortCompared};
}
