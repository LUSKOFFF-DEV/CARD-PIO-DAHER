import {cycleKey, readStoredCycle, revisedCycleKeys} from './armazenamento.mjs?v=variedade-1';
import {installSharing, readSharedCycle} from './compartilhar.mjs?v=variedade-1';
import {installEditingLock, saveInitialCycle} from './trava-edicao.mjs?v=desjejum-1';
import {weeklyTablesToOds} from './ods-daher.mjs?v=frutas-2';
import {dessertRecipe} from './receitas-sobremesas.mjs?v=variedade-1';
import {downloadRecipes,recipeMenu,recipePrint,weeklyRecipes} from './receitas-semana.mjs?v=1';
import {createCycle as defaultFruits} from './frutas-analise.mjs?v=revisao-nutri-1';
import {createJuiceCycle, decodeFruitSources, decodeJuice} from './sucos-analise.mjs?v=rotacao-sucos-1';
import {
  analyzeDesserts, createDesserts, days, decodeDesserts, dessertDiets, encodeDesserts, fixedLabel,
  formatDay, recipeCount, referencesByDay, replaceDessertWeek
} from './sobremesas-analise.mjs?v=variedade-1';

const $ = selector => document.querySelector(selector);
const key = revisedCycleKeys.sobremesas;
const fruitKey = 'cardapio-snd:frutas:1';
const juiceKey = 'cardapio-snd:sucos:1';
const everyDay = days.map((_,i) => i);
const escape = value => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const option = (value,name) => `<option value="${escape(value)}">${escape(name)}</option>`;
const shared = await readSharedCycle('sobremesas', (saved, snapshots) => {
  if (!Array.isArray(saved) || saved.length !== 28) return null;
  const fruits = decodeFruitSources(snapshots.frutas) ?? defaultFruits();
  const juices = decodeJuice(snapshots.sucos) ?? createJuiceCycle(fruits);
  const refs = referencesByDay(fruits, juices);
  const cycle = decodeDesserts(saved);
  return cycle && !analyzeDesserts(cycle, refs).cross.length ? cycle : createDesserts(refs);
});

function references() {
  if (shared) {
    const fruits = decodeFruitSources(shared.snapshots.frutas) ?? defaultFruits();
    const juices = decodeJuice(shared.snapshots.sucos) ?? createJuiceCycle(fruits);
    return referencesByDay(fruits, juices);
  }
  const fruit = readStoredCycle(fruitKey, decodeFruitSources) ?? defaultFruits();
  const juice = readStoredCycle(juiceKey, decodeJuice) ?? createJuiceCycle(fruit);
  return referencesByDay(fruit, juice);
}

let activeReferences = references();
const storedCycle = readStoredCycle(key, decodeDesserts);
let cycle = shared?.cycle ?? (storedCycle && !analyzeDesserts(storedCycle, activeReferences).cross.length
  ? storedCycle : createDesserts(activeReferences));
const canEdit = installEditingLock(shared);
let previous = null;
let week = 0;
let mode = 'menu';
let statusTimeout;

const notes = [
  'Nas dietas com gelatina diet, confira o produto e a consistência na ficha do SND.',
  'Na pastosa, siga a consistência indicada na ficha da dieta.'
];
const menuNotes = () => `<div class="fruit-notes dessert-notes">${notes.map(note => `<p>${escape(note)}</p>`).join('')}</div>`;

function notice(message) {
  const box = $('#dessert-status');
  box.textContent = message;
  box.hidden = false;
  clearTimeout(statusTimeout);
  statusTimeout = setTimeout(() => {box.hidden = true;},5000);
}

function saveCycle() {
  try {
    localStorage.setItem(cycleKey(key), JSON.stringify(encodeDesserts(cycle)));
    return true;
  } catch {
    return false;
  }
}

function offer(diet, day) {
  if (diet.type === 'fixed') return {label:fixedLabel};
  const {label,grams} = cycle[day];
  return {label,grams:diet.id === 'normal' ? grams : null};
}

function menuTable(current, selected, weekdays) {
  const header = weekdays.map(day => `<th scope="col">${days[day]}</th>`).join('');
  const items = dessertDiets.filter(row => selected === 'all' || row.id === selected).map(diet => {
    const cells = weekdays.map(day => {
      const {label,grams} = offer(diet, current * 7 + day);
      return `<td>${escape(label)}${grams ? ` <small class="dessert-serving">${grams}&nbsp;g</small>` : ''}</td>`;
    }).join('');
    return `<tr><th scope="row">${escape(diet.label)}</th>${cells}</tr>`;
  }).join('');
  return `<table class="fruit-table" aria-label="Sobremesas da semana ${current+1}">
    <colgroup><col class="fruit-diet-col"><col span="${weekdays.length}"></colgroup>
    <thead><tr><th scope="col">Dieta</th>${header}</tr></thead><tbody>${items}</tbody>
  </table>`;
}

const recipeTitle = 'Receitas das sobremesas';
const recipesFor = current => weeklyRecipes(current,dessertDiets,(diet,day)=>offer(diet,day).label,dessertRecipe);

function renderMenu() {
  $('#week-title').textContent = `Semana ${week+1}`;
  $('#undo').disabled = !previous;
  document.querySelectorAll('[data-week]').forEach(button =>
    button.setAttribute('aria-current',String(Number(button.dataset.week) === week)));
  if (mode === 'recipes') {
    $('#dessert-menu').innerHTML = recipeMenu(recipesFor(week),recipeTitle);
    return;
  }
  const filter = $('#menu-day').value;
  const visible = filter === 'all' ? everyDay : [Number(filter)];
  $('#dessert-menu').innerHTML = `<h3 class="fruit-section-title">Sobremesa do almoço</h3>
    <div class="fruit-scroll${visible.length === 1 ? ' fruit-day' : ''}" tabindex="0" role="region" aria-label="Sobremesa do almoço">
      ${menuTable(week,$('#menu-diet').value,visible)}</div>${menuNotes()}`;
}

function renderPrint() {
  const weeks = $('#print-period').value === 'week' ? [week] : [0,1,2,3];
  if (mode === 'recipes') {
    $('#dessert-print').innerHTML = recipePrint(weeks,recipesFor,recipeTitle);
    return;
  }
  $('#dessert-print').innerHTML = weeks.map(w => `<section class="fruit-print-page">
    <h2>Sobremesas do almoço · Semana ${w+1}</h2>
    ${menuTable(w,'all',everyDay)}${menuNotes()}
  </section>`).join('');
}

function detail(title,items) {
  return items.length ? `<details><summary>${title} (${items.length})</summary>
    <ul>${items.map(line => `<li>${escape(line)}</li>`).join('')}</ul></details>` : '';
}
function chart(counts,total) {
  return `<div class="fruit-chart dessert-chart">${counts.map(({label,count}) =>
    `<div><span>${escape(label.slice(0,1).toUpperCase()+label.slice(1))}</span>
      <meter min="0" max="${total}" value="${count}" aria-label="${escape(label)} em ${count} de ${total} dias"></meter>
      <span>${count} de ${total}</span></div>`).join('')}</div>`;
}
const metric = (value, text) => `<div class="fruit-metric"><strong>${escape(value)}</strong><small>${text}</small></div>`;

function renderAnalysis() {
  const filter = $('#analysis-period').value;
  const id = $('#analysis-diet').value;
  const diet = dessertDiets.find(item => item.id === id);
  const total = filter === 'all' ? 28 : 7;
  if (diet?.type === 'fixed') {
    $('#dessert-analysis').innerHTML = `<div class="fruit-analysis-main"><section class="fruit-report">
      <h3>${escape(diet.label)}</h3>
      <p>Gelatina diet registrada como oferta fixa em ${total} de ${total} dias. As planilhas não identificam os sabores.</p>
    </section></div>`;
    return;
  }
  const audit = analyzeDesserts(cycle, activeReferences, filter === 'all' ? null : Number(filter), id);
  const intervals = item => `${formatDay(item.prior)} → ${formatDay(item.day)} · ${item.shared.join(', ')}`;
  const coincidences = item => {
    const row = dessertDiets.find(entry => entry.id === item.ref.diet);
    return `${formatDay(item.day)} · ${row.label} · ${item.ref.label} · ${item.shared.join(', ')}`;
  };
  $('#dessert-analysis').innerHTML = `<div class="fruit-analysis-main">
    <div class="fruit-metrics">
      ${metric(`${audit.distinct} de ${audit.days}`, 'Preparos diferentes na rotação')}
      ${metric(audit.adjacent.length,'Repetições de sabor em dias seguidos')}
      ${metric(audit.nearby.length,'Repetições de sabor após dois a três dias')}
    </div>
    <div class="fruit-analysis-grid">
      <div>
        <section class="fruit-report"><h3>Incidência por sabor identificado</h3>
          <p>Uma sobremesa pode contar para mais de um sabor. A rotação usa ${recipeCount} preparos elegíveis.</p>
          ${chart(audit.flavors.slice(0,8),audit.days)}
          ${audit.flavors.length > 8 ? `<details><summary>Outros sabores</summary>${chart(audit.flavors.slice(8),audit.days)}</details>` : ''}
        </section>
        <section class="fruit-report fruit-week-chart"><h3>Incidência por tipo de sobremesa</h3>${chart(audit.families,audit.days)}</section>
      </div>
      <section class="fruit-report"><h3>Frutas e sucos no mesmo dia</h3>
        <p>${audit.coverage ? `${audit.cross.length} coincidências em ${audit.coverage} dias com ofertas comparáveis na mesma dieta.` :
          'Nenhum dia com oferta comparável para esta dieta no período.'}</p>
        ${detail('Ver coincidências com frutas e sucos',audit.cross.map(coincidences))}
        ${detail('Ver repetições em dias seguidos',audit.adjacent.map(intervals))}
        ${detail('Ver repetições em dois a três dias',audit.nearby.map(intervals))}
        ${diet ? '' : `<p>Normal, HPS, laxante e pastosa compartilham a rotação. A gelatina diet das demais dietas tem frequência própria.</p>
          ${detail('Dietas com gelatina diet fixa',dessertDiets.filter(row => row.type === 'fixed').map(row => `${row.label} · ${total} de ${total} dias`))}`}
      </section>
    </div>
  </div>`;
}

function setMode(nextMode) {
  mode = nextMode;
  const analyzing = mode === 'analysis';
  for (const id of ['planner','menu-controls']) $(`#${id}`).hidden = analyzing;
  $('#analysis').hidden = !analyzing;
  for (const id of ['menu-filters','cycle-actions','replace-week']) $(`#${id}`).hidden = mode === 'recipes';
  document.querySelectorAll('[data-mode]').forEach(button =>
    button.setAttribute('aria-pressed',String(button.dataset.mode === mode)));
  if (analyzing) {
    activeReferences = references();
    renderAnalysis();
  } else {
    renderMenu();
  }
  window.scrollTo({top:0,behavior:'instant'});
}

function update(next,message) {
  if (!next) {
    notice('Sem outra combinação que respeite as regras neste período.');
    return;
  }
  previous = cycle;
  cycle = next;
  notice(saveCycle() ? message : 'O ciclo foi exibido. Seu navegador não conseguiu salvá-lo.');
  renderMenu();
}

function exportCycle() {
  const content = [0,1,2,3].map(current => ({
    week:current+1, sections:[{title:'Sobremesas do almoço',notes,rows:dessertDiets.map(diet => [
      diet.label, everyDay.map(day => {
        const {label,grams} = offer(diet,current*7+day);
        return grams ? `${label}\n${grams} g` : label;
      })
    ])}]
  }));
  const url = URL.createObjectURL(weeklyTablesToOds(content,days,'CARDÁPIO DE SOBREMESAS'));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'Cardapio_Sobremesas_SND.ods';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url),1000);
}

if (!cycle) {
  $('#menu-controls').hidden = true;
  $('#dessert-menu').textContent = 'Não foi possível montar o ciclo. Atualize a página para tentar novamente.';
  for (const id of ['print','export','generate','undo']) $(`#${id}`).disabled = true;
} else {
  const dietOptions = option('all','Todas') + dessertDiets.map(row => option(row.id,row.label)).join('');
  for (const id of ['#menu-diet','#analysis-diet']) $(id).innerHTML = dietOptions;
  $('#menu-day').innerHTML = option('all','Todos') + days.map((day,i) => option(i,day)).join('');
  $('#weeks').addEventListener('click',event => {
    const button = event.target.closest('[data-week]');
    if (!button) return;
    week = Number(button.dataset.week);
    renderMenu();
  });
  document.querySelector('.mode-switch').addEventListener('click',event => {
    const button = event.target.closest('[data-mode]');
    if (!button) return;
    const open = button.dataset.mode === 'analysis';
    if (open && mode !== 'analysis') $('#analysis-diet').value = $('#menu-diet').value;
    setMode(button.dataset.mode);
  });
  for (const id of ['#menu-diet','#menu-day']) $(id).addEventListener('change',renderMenu);
  for (const id of ['#analysis-diet','#analysis-period']) $(id).addEventListener('change',renderAnalysis);
  $('#generate').addEventListener('click',() => {
    if (canEdit()) update(createDesserts(references(),cycle),'Novo ciclo de sobremesas gerado.');
  });
  $('#replace-week').addEventListener('click',() => {
    if (canEdit()) update(replaceDessertWeek(cycle,week,references()),`Semana ${week+1} atualizada.`);
  });
  $('#undo').addEventListener('click',() => {
    if (!canEdit() || !previous) return;
    cycle = previous;
    previous = null;
    notice(saveCycle() ? 'Alteração desfeita.' : 'Alteração desfeita nesta tela.');
    renderMenu();
  });
  $('#print').addEventListener('click',() => {
    renderPrint();
    window.print();
  });
  window.addEventListener('beforeprint',renderPrint);
  $('#export').addEventListener('click',() => {
    if (mode === 'recipes') downloadRecipes(recipesFor,recipeTitle,'Receitas_Sobremesas_SND.ods');
    else exportCycle();
  });
  window.addEventListener('storage',event => {
    if (!shared && mode === 'analysis' && [cycleKey(fruitKey),cycleKey(juiceKey)].includes(event.key)) {
      activeReferences = references();
      renderAnalysis();
    }
  });
  if (!shared) {
    saveInitialCycle(cycleKey(key),encodeDesserts(cycle));
    installSharing('sobremesas',() => encodeDesserts(cycle));
  }
  renderMenu();
}
