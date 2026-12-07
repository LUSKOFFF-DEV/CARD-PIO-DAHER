import {fruitPlans} from './frutas-catalogo.mjs?v=3';

export const days = ['Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado', 'Domingo'];
export const mealNames = ['Fruta do café da manhã', 'Sobremesa do jantar', 'Opções de fruta · almoço/colação'];
export const normal = '7 - Normal';
export const menuRows = (plan, meal) => meal === 2 ? plan.extra ?? [] : plan.meals[meal];

const fruitNames = {
  abacate: 'Abacate', abacaxi: 'Abacaxi', acerola: 'Acerola', ameixa: 'Ameixa', banana: 'Banana',
  goiaba: 'Goiaba', kiwi: 'Kiwi', laranja: 'Laranja', maca: 'Maçã', mamao: 'Mamão', manga: 'Manga',
  maracuja: 'Maracujá', melancia: 'Melancia', melao: 'Melão', morango: 'Morango', pera: 'Pera', uva: 'Uva'
};
const fruitPattern = new RegExp(`\\b(?:banana[- ]maca|${Object.keys(fruitNames).join('|')})\\b`, 'g');
const key = text => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
const familyCache = new Map();

export function fruitFamilies(text) {
  if (!familyCache.has(text)) {
    const names = [...key(text).matchAll(fruitPattern)].map(match => fruitNames[match[0].split(/[- ]/)[0]]);
    familyCache.set(text, [...new Set(names)]);
  }
  return familyCache.get(text);
}

const optionText = (value, option) => option ? value.split('\n').find(line => line.startsWith(option + ':')) ?? '' : value;

export function analyze(weeks, diet, meal, option = '') {
  const occurrences = new Map();
  const repeats = [];
  const missing = [];
  const prep = [];
  const recent = new Map();
  const weekly = [];
  const comparisons = {adjacent: 0, nearby: 0};

  for (const plan of weeks) {
    const row = menuRows(plan, meal).find(entry => entry[0] === diet);
    const weekFamilies = new Set();
    let offered = 0;
    for (let day = 0; day < days.length; day += 1) {
      const value = optionText(row?.[1][day] ?? '', option);
      const families = fruitFamilies(value);
      const dayId = (plan.week - 1) * days.length + day;
      const where = `Semana ${plan.week}, ${days[day].toLowerCase()}`;
      if (!families.length) {
        missing.push({where, reason: row?.[2] ?? (row ? 'Sem oferta de fruta confirmada.' : 'Dieta ou opção sem oferta nesta refeição.')});
        continue;
      }
      if (/^[67](?:c)?$/i.test(diet) && !/cortad|picad|amassad|sem casca|em pedaç|cozid/i.test(value)) prep.push(where);
      if (diet === 'Líquida completa' && value.split('\n').some(line => !/coad|peneir|filtrad/i.test(line))) prep.push(where);
      offered += 1;
      for (const family of families) {
        weekFamilies.add(family);
        if (!occurrences.has(family)) occurrences.set(family, []);
        occurrences.get(family).push(where);
      }
      for (let gap = 1; gap <= 3; gap += 1) {
        const earlier = recent.get(dayId - gap);
        if (!earlier) continue;
        comparisons[gap === 1 ? 'adjacent' : 'nearby'] += 1;
        const shared = families.filter(family => earlier.families.includes(family));
        if (shared.length) repeats.push({where, before: earlier.where, gap, shared});
      }
      recent.set(dayId, {where, families});
    }
    weekly.push({week: plan.week, offered, kinds: weekFamilies.size});
  }
  const counts = [...occurrences].map(([name, dates]) => [name, dates.length])
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'pt-BR'));
  return {offered: recent.size, counts, occurrences, weekly, repeats, comparisons, missing, prep};
}

// DM relates to the DM/CG row at breakfast. Other diet labels stay distinct.
const dietKey = diet => diet === 'DM/CG' ? 'DM' : diet;
const rowFor = (plan, meal, diet) => menuRows(plan, meal).find(row => row[0] === diet) ??
  menuRows(plan, meal).find(row => dietKey(row[0]) === dietKey(diet));
const formats = ['Laxante', 'Constipante'];

function sharedFruit(breakfast, dinner, option = '') {
  if (!option && formats.every(label => optionText(breakfast, label) && optionText(dinner, label))) {
    return [...new Set(formats.flatMap(label => sharedFruit(breakfast, dinner, label)))];
  }
  const morning = fruitFamilies(optionText(breakfast, option));
  return fruitFamilies(optionText(dinner, option)).filter(name => morning.includes(name));
}

export function sameDayMatches(weeks, diet, option = '') {
  return weeks.flatMap(plan => {
    const morning = rowFor(plan, 0, diet)?.[1] ?? [];
    const dinner = rowFor(plan, 1, diet)?.[1] ?? [];
    return days.flatMap((day, index) => {
      const shared = sharedFruit(morning[index] ?? '', dinner[index] ?? '', option);
      return shared.length ? [{where: `Semana ${plan.week}, ${day.toLowerCase()}`, shared}] : [];
    });
  });
}

export function sameDayCoverage(weeks, diet, option = '') {
  return weeks.reduce((total, plan) => {
    const morning = rowFor(plan, 0, diet)?.[1] ?? [];
    const dinner = rowFor(plan, 1, diet)?.[1] ?? [];
    return total + days.filter((_, i) => fruitFamilies(optionText(morning[i] ?? '', option)).length &&
      fruitFamilies(optionText(dinner[i] ?? '', option)).length).length;
  }, 0);
}

const readWeekOne = [
  {meal: 0, diet: 'IRC não dialítico', values: ['Abacaxi', 'Melancia', 'Pera', 'Banana-maçã', 'Maçã', 'Melancia', 'Uva Rubi']},
  {meal: 1, diet: 'Constipante', values: ['Banana', 'Goiaba', 'Maçã', 'Pera', 'Banana', 'Pera', 'Maçã']}
];

function annotatedPlan(plan) {
  if (plan.week !== 1 || plan.source !== 'Primeira semana') return plan;
  return {...plan, meals: plan.meals.map((rows, meal) => rows.map(row => {
    const correction = readWeekOne.find(item => item.meal === meal && item.diet === row[0]);
    return correction ? [row[0], correction.values, null] : row;
  }))};
}

const rawPlans = fruitPlans.map(annotatedPlan);

function assignDinner(morning, dinner, pool) {
  const valid = (value, day) => !sharedFruit(morning[day] ?? '', value).length;
  if (dinner.every(valid)) return dinner;
  let best;
  let lowest = Infinity;
  const visit = (day, remaining, chosen, cost) => {
    if (cost >= lowest) return;
    if (day === days.length) {
      lowest = cost;
      best = chosen;
      return;
    }
    if (!dinner[day]) {
      visit(day + 1, remaining, [...chosen, ''], cost);
      return;
    }
    for (const value of new Set(remaining)) {
      if (!valid(value, day)) continue;
      const index = remaining.indexOf(value);
      visit(day + 1, remaining.toSpliced(index, 1), [...chosen, value],
        cost + Number(value !== dinner[day]) * 4 + Number(Boolean(sharedFruit(chosen.at(-1) ?? '', value).length)));
    }
  };
  visit(0, dinner.filter(Boolean), [], 0);
  if (best) return best;

  // A troca usa somente preparos de jantar registrados para a mesma dieta.
  return dinner.reduce((assigned, value, day) => {
    if (!value || valid(value, day)) return [...assigned, value];
    const choices = pool.filter(offer => valid(offer, day) &&
      formats.every(label => Boolean(optionText(offer, label)) === Boolean(optionText(value, label))));
    const score = offer => (sharedFruit(assigned.at(-1) ?? '', offer).length + sharedFruit(offer, dinner[day + 1] ?? '').length) * 3 +
      assigned.filter(previous => previous === offer).length + Number(!dinner.includes(offer));
    choices.sort((a, b) => score(a) - score(b));
    return [...assigned, choices[0] ?? ''];
  }, []);
}

function revisePlan(plan) {
  const dinner = plan.meals[1].map(row => {
    const [diet, original] = row;
    const breakfast = rowFor(plan, 0, diet);
    if (!breakfast) return row;
    const pool = [...new Set(rawPlans.flatMap(ref => ref.meals[1].filter(entry => entry[0] === diet && !entry[2])
      .flatMap(entry => entry[1])).filter(Boolean))];
    const revised = assignDinner(breakfast[1], original, pool);
    if (revised === original) return row;
    const pending = revised.some((value, day) => !value && original[day]);
    return [diet, revised, pending ? 'Oferta a confirmar com o SND. A opção anterior repetia a fruta do desjejum.' : row[2]];
  });
  return {...plan, meals: [plan.meals[0], dinner]};
}

const coverage = plan => plan.meals.flat().filter(row => row[1].every(Boolean)).length;
const signature = plan => JSON.stringify([plan.meals, plan.extra, plan.notes]);

export const optionsByWeek = Array.from({length: 4}, (_, index) => rawPlans.filter(plan => plan.week === index + 1).map(revisePlan)
  .sort((a, b) => coverage(b) - coverage(a)));

function distinctPlans(plans) {
  const used = new Set();
  return plans.filter(plan => {
    const id = signature(plan);
    if (used.has(id)) return false;
    used.add(id);
    return true;
  });
}

const candidatesByWeek = optionsByWeek.map(options => distinctPlans(options));

function cycleScore(cycle) {
  const metrics = [0, 1].map(meal => analyze(cycle, normal, meal));
  const adjacent = metrics.reduce((sum, item) => sum + item.repeats.filter(pair => pair.gap === 1).length, 0);
  const short = metrics.reduce((sum, item) => sum + item.repeats.filter(pair => pair.gap > 1).length, 0);
  const variety = metrics.reduce((sum, item) => sum + item.counts.length, 0);
  const concentration = metrics.reduce((sum, item) =>
    sum + item.counts.reduce((total, [, count]) => total + count ** 2, 0), 0);
  return [adjacent, short, -variety, concentration,
    -cycle.reduce((sum, plan) => sum + coverage(plan), 0)];
}

function compare(a, b) {
  for (let index = 0; index < a.length; index += 1) {
    if (a[index] !== b[index]) return a[index] - b[index];
  }
  return 0;
}

export function createCycle(previous = []) {
  const choices = candidatesByWeek.map(options => options.filter(plan => coverage(plan) >= coverage(options[0]) - 2));
  const previousSignatures = previous.map(signature);
  let best;
  let bestScore;
  for (const first of choices[0]) for (const second of choices[1]) {
    for (const third of choices[2]) for (const fourth of choices[3]) {
      const cycle = [first, second, third, fourth];
      if (cycle.every((plan, index) => signature(plan) === previousSignatures[index])) continue;
      const score = cycleScore(cycle);
      if (!best || compare(score, bestScore) < 0) {
        best = cycle;
        bestScore = score;
      }
    }
  }
  return best ?? previous;
}

export function replaceWeek(cycle, index) {
  const current = cycle[index];
  const alternatives = candidatesByWeek[index].filter(plan => signature(plan) !== signature(current));
  if (!alternatives.length) return null;
  const floor = coverage(alternatives[0]) - 2;
  let best;
  let bestScore;
  for (const plan of alternatives.filter(candidate => coverage(candidate) >= floor)) {
    const proposed = cycle.with(index, plan);
    const score = cycleScore(proposed);
    if (!best || compare(score, bestScore) < 0) {
      best = proposed;
      bestScore = score;
    }
  }
  return best;
}

