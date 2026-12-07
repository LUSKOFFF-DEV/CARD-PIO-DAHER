import {recipeWeeksToOds} from './ods-daher.mjs?v=receitas-1';

const shortDays = ['Seg.', 'Ter.', 'Qua.', 'Qui.', 'Sex.', 'Sáb.', 'Dom.'];
const escape = value => String(value).replace(/[&<>"']/g, char =>
  ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const aplv = 'APLV: use a ficha e os produtos homologados para a dieta. Confira os avisos de alergênicos e evite contato com leite e derivados durante o preparo.';
export const recipeNotes = [
  'Use as fichas técnicas do SND para validar os ingredientes, as quantidades, o rendimento e a consistência.',
  'Confira a indicação zero lactose dos produtos industrializados e dos laticínios.'
];
export const recipeColumns = ['Preparação', 'Ingredientes', 'Modo de preparo', 'Dias e dietas'];

function groupUses(diets) {
  const groups = new Map();
  for (const [label, days] of diets) {
    const key = days.join(',');
    if (!groups.has(key)) groups.set(key, {days, labels:[]});
    groups.get(key).labels.push(label);
  }
  return [...groups.values()].map(({days,labels}) => ({
    when:days.length === 7 ? 'Todos os dias' : days.map(day => shortDays[day]).join(', '),
    diets:labels.join(', ')
  }));
}

export function weeklyRecipes(week, diets, titleFor, recipeFor) {
  const recipes = new Map();
  for (let day = 0; day < 7; day++) {
    for (const diet of diets) {
      const title = titleFor(diet, week*7+day);
      if (!title) continue;
      if (!recipes.has(title)) {
        const recipe = recipeFor(title);
        recipes.set(title, {title, ...recipe, byDiet:new Map(), forAplv:false});
      }
      const entry = recipes.get(title);
      if (!entry.byDiet.has(diet.label)) entry.byDiet.set(diet.label, []);
      entry.byDiet.get(diet.label).push(day);
      if (diet.id === 'aplv') entry.forAplv = true;
    }
  }
  return [...recipes.values()].map(({byDiet,forAplv,note,...item}) => ({
    ...item,
    uses:groupUses(byDiet),
    notes:[note, forAplv ? aplv : null].filter(Boolean)
  }));
}

function recipeTable(items) {
  const rows = items.map(({title,ingredients,method,source,uses,notes}) => `<tr>
    <th scope="row">${escape(title)}</th>
    <td>${ingredients ? escape(ingredients.join(' · ')) : 'Consulte a ficha do SND.'}</td>
    <td>
      ${method ? escape(method) : 'Ficha de preparo pendente.'}
      ${notes.map(note => `<p class="recipe-note">${escape(note)}</p>`).join('')}
      ${source ? `<a class="recipe-source" href="${escape(source[1])}" target="_blank" rel="noopener noreferrer">${escape(source[0])}</a>` : ''}
    </td>
    <td>${uses.map(use => `<div class="recipe-use"><strong>${escape(use.when)}</strong> ${escape(use.diets)}</div>`).join('')}</td>
  </tr>`).join('');
  return `<table class="recipe-table"><colgroup><col class="recipe-name-col"><col class="recipe-ingredients-col">
    <col class="recipe-method-col"><col class="recipe-uses-col"></colgroup>
    <thead><tr>${recipeColumns.map(label => `<th scope="col">${label}</th>`).join('')}</tr></thead>
    <tbody>${rows}</tbody>
  </table>`;
}

const notesHtml = () => `<div class="recipe-intro">${recipeNotes.map(note => `<p>${escape(note)}</p>`).join('')}</div>`;

export function recipeMenu(items,title) {
  return `<h3 class="fruit-section-title">${escape(title)}</h3>
    ${notesHtml()}
    <div class="recipe-scroll" tabindex="0" role="region" aria-label="${escape(title)}">${recipeTable(items)}</div>`;
}

export function recipePrint(weeks, itemsFor, title) {
  return weeks.map(week => `<section class="recipe-print-week">
    <h2>${escape(title)} · Semana ${week+1}</h2>
    ${notesHtml()}${recipeTable(itemsFor(week))}
  </section>`).join('');
}

export function downloadRecipes(itemsFor, title, fileName) {
  const weeks = [0,1,2,3].map(week => itemsFor(week).map(({title, ingredients, method, notes, uses, source}) => [
    title,
    (ingredients ?? ['Consulte a ficha do SND.']).join(' · '),
    [method ?? 'Ficha de preparo pendente.', ...notes, ...(source ? ['Referência: '+source[1]] : [])].join(' '),
    uses.map(({when,diets}) => when+' · '+diets).join(' / ')
  ]));
  const url = URL.createObjectURL(recipeWeeksToOds(weeks,title,recipeColumns,recipeNotes));
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url),1000);
}
