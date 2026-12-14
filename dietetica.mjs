import {cycleKey,readStoredCycle} from './armazenamento.mjs';
import {installSharing,readSharedCycle} from './compartilhar.mjs?v=variedade-1';
import {installEditingLock,saveInitialCycle} from './trava-edicao.mjs?v=desjejum-1';
import {weeklyTablesToOds} from './ods-daher.mjs?v=receitas-1';
import {downloadRecipes,recipeMenu,recipePrint,weeklyRecipes} from './receitas-semana.mjs?v=1';
import {dieteticaRecipe} from './receitas-dietetica.mjs';
import {
  analysisGroups,days,decodeCycle,encodeCycle,fixedRows,makeCycle,menuRows,menuSections,offer,recipeRows,reviewCycle
} from './dietetica-analise.mjs?v=guarnicoes-dieta-1';

const $ = selector => document.querySelector(selector);
const key = 'cardapio-snd:dietetica:1';
const weekdays = days.map((_,index)=>index);
const weeks = [0,1,2,3];
const escape = value => String(value).replace(/[&<>"']/g, char =>
  ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const option = (value,name) => `<option value="${escape(value)}">${escape(name)}</option>`;
const note = 'Para produção, siga as fichas do SND e a consistência prescrita. Use laticínios zero lactose quando indicados na ficha.';
const recipeHeading = 'Receitas da Dietética';
const dayLabel = index => `${days[index%7]} (sem. ${Math.floor(index/7)+1})`;
const shared = await readSharedCycle('dietetica',decodeCycle);
let cycle = shared?.cycle ?? readStoredCycle(key,decodeCycle) ?? makeCycle();
const canEdit = installEditingLock(shared);
let previous = null;
let week = 0;
let mode = 'menu';
let toast;

function notice(message) {
  const status = $('#dietetica-status');
  status.textContent = message;
  status.hidden = false;
  clearTimeout(toast);
  toast = setTimeout(()=>{status.hidden=true;},5000);
}

function save() {
  try {
    localStorage.setItem(cycleKey(key),JSON.stringify(encodeCycle(cycle)));
    return true;
  } catch {
    return false;
  }
}

const sideNotes = () => `<div class="fruit-notes diet-notes"><p>${note}</p></div>`;

function recipesFor(current) {
  const lookup = new Map();
  return weeklyRecipes(current,recipeRows,(row,day)=>{
    const item = offer(cycle,row,day);
    lookup.set(item.title,item);
    return item.title;
  },title=>dieteticaRecipe(lookup.get(title)));
}

function table(current,visible,filter) {
  const sections = [...menuSections,{title:'Acompanhamentos fixos',rows:fixedRows}];
  const selected = sections.filter((_,index)=>filter==='all'||index===Number(filter));
  const columnHeaders = visible.map(day=>`<th scope="col">${escape(days[day])}</th>`).join('');
  return `<table class="fruit-table diet-table" aria-label="Dietética da semana ${current+1}">
    <colgroup><col class="fruit-diet-col"><col span="${visible.length}"></colgroup>
    <thead><tr><th scope="col">Preparação</th>${columnHeaders}</tr></thead>
    ${selected.map(({title,rows})=>`<tbody>
      <tr class="diet-group"><th colspan="${visible.length+1}" scope="rowgroup">${escape(title)}</th></tr>
      ${rows.map(row=>`<tr><th scope="row">${escape(row.label)}</th>
        ${visible.map(day=>`<td>${escape(offer(cycle,row,current*7+day).title)}</td>`).join('')}</tr>`).join('')}
    </tbody>`).join('')}
  </table>`;
}

function renderMenu() {
  $('#week-title').textContent = `Semana ${week+1}`;
  $('#undo').disabled = !previous;
  document.querySelectorAll('[data-week]').forEach(button=>
    button.setAttribute('aria-current',String(Number(button.dataset.week)===week)));
  if (mode==='recipes') {
    $('#dietetica-menu').innerHTML=recipeMenu(recipesFor(week),recipeHeading);
    return;
  }
  const day=$('#menu-day').value;
  const visible=day==='all'?weekdays:[Number(day)];
  $('#dietetica-menu').innerHTML=`<div class="fruit-scroll${visible.length===1?' fruit-day':''}" tabindex="0" role="region" aria-label="Cardápio da Dietética">
    ${table(week,visible,$('#menu-section').value)}</div>${sideNotes()}`;
}

function renderPrint() {
  const selected=$('#print-period').value==='week'?[week]:weeks;
  $('#dietetica-print').innerHTML = mode==='recipes'
    ? recipePrint(selected,recipesFor,recipeHeading)
    : selected.map(index=>`<section class="fruit-print-page"><h2>Cardápio da Dietética · Semana ${index+1}</h2>
        ${table(index,weekdays,'all')}${sideNotes()}</section>`).join('');
}

const sameDayLabels = {
  guarnicoes:'Dias com ingrediente-base em comum nas guarnições constipante e laxante',
  sopas:'Dias com a mesma combinação de legumes entre sopas',
  pures:'Dias com o mesmo ingrediente-base entre purês',
  proteinas:'Dias sem alternância entre bovina e carne branca, ou com o mesmo molho'
};
const groupNotes = {
  guarnicoes:'A análise compara as guarnições constipante e laxante, com as opções registradas para cada dieta.',
  sopas:'A sopa batida com proteína alterna carne bovina e frango a cada dia. Batata inglesa, chuchu e cenoura são bases presentes em grande parte do catálogo.',
  pures:'Os purês usam o catálogo comum dos níveis 4 e 5, com quatro opções de ingredientes diferentes a cada dia.',
  proteinas:'O almoço e o jantar usam uma carne bovina e uma carne branca por dia. A frequência conta a proteína por refeição, considerando a versão do nível 4 como adaptação do mesmo prato.'
};
const metric = (count,label) => `<div class="fruit-metric"><strong>${count}</strong><small>${escape(label)}</small></div>`;
function details(title,items) {
  return items.length ? `<details><summary>${escape(title)} (${items.length})</summary>
    <ul>${items.map(item=>`<li>${escape(item)}</li>`).join('')}</ul></details>` : '';
}

function renderAnalysis() {
  const period = $('#analysis-period').value;
  const group = $('#analysis-group').value;
  const result = reviewCycle(cycle,group,period==='all'?null:Number(period));
  const records = result.repeat.map(item=>`${dayLabel(item.before)} → ${dayLabel(item.day)} · ${item.title}`);
  const overlap = result.consecutive.map(item=>`${dayLabel(item.prior)} → ${dayLabel(item.day)} · ${item.ingredients.join(', ')}`);
  const frequency = result.counts.map(({name,count})=>`<div><span>${escape(name)}</span>
    <meter min="0" max="${result.days}" value="${count}" aria-label="${escape(name)} em ${count} de ${result.days} dias"></meter>
    <span>${count} de ${result.days}</span></div>`).join('');
  $('#dietetica-analysis').innerHTML=`<div class="fruit-analysis-main">
    <div class="fruit-metrics">
      ${metric(result.distinct+' de '+result.offers,'Preparos diferentes entre as ofertas')}
      ${metric(result.repeat.length,'Repetições do mesmo preparo em até 3 dias na mesma linha')}
      ${metric(result.duplicateDay.length,sameDayLabels[group])}
    </div>
    <div class="fruit-analysis-grid">
      <section class="fruit-report">
        <h3>Incidência por ${group==='proteinas'?'proteína':'ingrediente-base'}</h3>
        <p>Cada ingrediente conta uma vez por dia. Arroz e feijão fixos ficam fora da análise.</p>
        <div class="fruit-chart diet-chart">${frequency}</div>
      </section>
      <section class="fruit-report">
        <h3>Rotação de ${escape(analysisGroups[group].toLocaleLowerCase('pt-BR'))}</h3>
        <p>${escape(groupNotes[group])}</p>
        <p>${result.consecutive.length} de ${result.days} dias têm ingrediente-base em comum com o dia anterior na mesma linha. A conferência inclui as viradas de semana e do ciclo.</p>
        ${details('Ver ingredientes em dias seguidos',overlap)}
        ${details('Ver repetições em até três dias',records)}
        ${details('Ver coincidências no mesmo dia',result.duplicateDay.map(dayLabel))}
      </section>
    </div>
  </div>`;
}

function setMode(nextMode) {
  mode=nextMode;
  const analyzing = mode==='analysis';
  for (const id of ['planner','menu-controls']) $(`#${id}`).hidden=analyzing;
  for (const id of ['cycle-actions','replace-week','menu-filters']) $(`#${id}`).hidden=mode!=='menu';
  $('#analysis').hidden=!analyzing;
  document.querySelectorAll('[data-mode]').forEach(button=>
    button.setAttribute('aria-pressed',String(button.dataset.mode===mode)));
  if (analyzing) renderAnalysis();
  else renderMenu();
  window.scrollTo({top:0,behavior:'instant'});
}

function update(next,message) {
  if (!next) {
    notice('Não foi possível encontrar outra combinação que respeite as regras.');
    return;
  }
  previous=cycle;
  cycle=next;
  notice(save()?message:'O ciclo foi exibido. O navegador não conseguiu salvá-lo.');
  renderMenu();
}

function exportMenu() {
  const rows=weeks.map(current=>({week:current+1,sections:[{title:'Dietética',notes:[note],rows:menuRows.map(row=>[
    row.shortLabel,weekdays.map(day=>offer(cycle,row,current*7+day).title)
  ])}]}));
  const url=URL.createObjectURL(weeklyTablesToOds(rows,days,'CARDÁPIO DA DIETÉTICA'));
  const link=document.createElement('a');
  link.href=url;
  link.download='Cardapio_Dietetica_SND.ods';
  link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}

if (!cycle) {
  $('#menu-controls').hidden=true;
  $('#dietetica-menu').textContent='Não foi possível montar o ciclo. Atualize a página para tentar novamente.';
  for (const id of ['print','export','generate','undo']) $(`#${id}`).disabled=true;
} else {
  $('#menu-section').innerHTML=option('all','Todas')+
    [...menuSections.map(section=>section.title),'Acompanhamentos fixos'].map((label,index)=>option(index,label)).join('');
  $('#menu-day').innerHTML=option('all','Todos')+days.map((day,index)=>option(index,day)).join('');
  $('#analysis-group').innerHTML=Object.entries(analysisGroups).map(([id,label])=>option(id,label)).join('');
  $('#weeks').addEventListener('click',event=>{
    const button=event.target.closest('[data-week]');
    if (!button) return;
    week=Number(button.dataset.week);
    renderMenu();
  });
  document.querySelector('.mode-switch').addEventListener('click',event=>{
    const button=event.target.closest('[data-mode]');
    if (button) setMode(button.dataset.mode);
  });
  for (const id of ['menu-section','menu-day']) $(`#${id}`).addEventListener('change',renderMenu);
  for (const id of ['analysis-group','analysis-period']) $(`#${id}`).addEventListener('change',renderAnalysis);
  $('#generate').addEventListener('click',()=>{
    if (canEdit()) update(makeCycle(cycle),'Novo ciclo da Dietética gerado.');
  });
  $('#replace-week').addEventListener('click',()=>{
    if (canEdit()) update(makeCycle(cycle,week),`Semana ${week+1} atualizada.`);
  });
  $('#undo').addEventListener('click',()=>{
    if (!canEdit()||!previous) return;
    cycle=previous;
    previous=null;
    notice(save()?'Alteração desfeita.':'Alteração desfeita nesta tela.');
    renderMenu();
  });
  $('#print').addEventListener('click',()=>{renderPrint();window.print();});
  window.addEventListener('beforeprint',renderPrint);
  $('#export').addEventListener('click',()=>{
    if (mode==='recipes') downloadRecipes(recipesFor,recipeHeading,'Receitas_Dietetica_SND.ods');
    else exportMenu();
  });
  if (!shared) {
    saveInitialCycle(cycleKey(key),encodeCycle(cycle));
    installSharing('dietetica',()=>encodeCycle(cycle));
  }
  renderMenu();
}
