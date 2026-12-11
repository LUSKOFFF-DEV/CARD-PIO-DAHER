import {nomesDeProducao} from './nomes-ingredientes.mjs';
import {cycleKey,readStoredCycle,revisedCycleKeys} from './armazenamento.mjs?v=variedade-1';
import {installSharing,readSharedCycle} from './compartilhar.mjs?v=variedade-1';
import {installEditingLock,saveInitialCycle} from './trava-edicao.mjs?v=desjejum-1';
import {weeklyTablesToOds} from './ods-daher.mjs?v=frutas-2';
import {ceiaRecipe} from './receitas-ceia.mjs?v=1';
import {downloadRecipes,recipeMenu,recipePrint,weeklyRecipes} from './receitas-semana.mjs?v=1';
import {createCycle as defaultFruits} from './frutas-analise.mjs?v=revisao-nutri-1';
import {createJuiceCycle,decodeFruitSources,decodeJuice} from './sucos-analise.mjs?v=rotacao-sucos-1';
import {createDesserts,decodeDesserts,referencesByDay} from './sobremesas-analise.mjs?v=variedade-1';
import {publishedSnacks,readCycle as decodeSnacks} from './lanches-analise.mjs?v=variedade-1';
import {
  analyzeCeia,ceiaDiets,ceiaReferences,createCeia,days,decodeCeia,encodeCeia,formatDay,poolSizes,replaceCeiaWeek
} from './ceia-analise.mjs?v=1';

const $=selector=>document.querySelector(selector);
const key='cardapio-snd:ceia:1';
const keys={
  frutas:'cardapio-snd:frutas:1', sucos:'cardapio-snd:sucos:1', lanches:revisedCycleKeys.lanches,
  sobremesas:revisedCycleKeys.sobremesas
};
const weekdays=days.map((_,i)=>i);
const escape=text=>String(text).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const option=(value,name)=>`<option value="${escape(value)}">${escape(name)}</option>`;
const shared=await readSharedCycle('ceia',decodeCeia);

function getReferences() {
  if(shared){
    const snapshots=shared.snapshots;
    return ceiaReferences({fruits:decodeFruitSources(snapshots.frutas)??[],juices:decodeJuice(snapshots.sucos),
      snacks:decodeSnacks(snapshots.lanches)??publishedSnacks(),desserts:decodeDesserts(snapshots.sobremesas)});
  }
  const fruits=readStoredCycle(keys.frutas,decodeFruitSources)??defaultFruits();
  const juices=readStoredCycle(keys.sucos,decodeJuice)??createJuiceCycle(fruits);
  const desserts=readStoredCycle(keys.sobremesas,decodeDesserts)??createDesserts(referencesByDay(fruits,juices));
  return ceiaReferences({fruits,juices,desserts,snacks:readStoredCycle(keys.lanches,decodeSnacks)??publishedSnacks()});
}

let references=getReferences();
let cycle=shared?.cycle??readStoredCycle(key,decodeCeia)??createCeia(references);
const canEdit=installEditingLock(shared);
let week=0,previous=null,mode='menu',statusTimeout;
const pending='Conferir com o SND';
const notes=[
  'Nas dietas com restrição e nas dietas de consistência modificada, siga a ficha do SND.',
  'Consulte as bebidas da ceia na aba Sucos.'
];
const menuNotes=()=>`<div class="fruit-notes ceia-notes">${notes.map(note=>`<p>${escape(note)}</p>`).join('')}</div>`;

function notice(message) {
  const box=$('#ceia-status');
  box.textContent=message;
  box.hidden=false;
  clearTimeout(statusTimeout);
  statusTimeout=setTimeout(()=>{box.hidden=true;},5000);
}

function save() {
  try {
    localStorage.setItem(cycleKey(key),JSON.stringify(encodeCeia(cycle)));
    return true;
  } catch {
    return false;
  }
}

function offer(diet,day) {
  if(!diet.group)return {title:pending,amount:null};
  const {title,amount}=cycle[diet.group][day];
  return {title,amount:diet.id===diet.group?amount:null};
}

function table(current,selected,visible) {
  const header=visible.map(day=>`<th scope="col">${days[day]}</th>`).join('');
  const items=ceiaDiets.filter(diet=>selected==='all'||diet.id===selected).map(diet=>{
    const cells=visible.map(day=>{
      const {title,amount}=offer(diet,current*7+day);
      return `<td${diet.group?'':' class="ceia-pending"'}>${escape(nomesDeProducao(title))}${amount?` <small class="ceia-serving">${escape(amount).replace(' ','&nbsp;')}</small>`:''}</td>`;
    }).join('');
    return `<tr><th scope="row">${escape(diet.label)}</th>${cells}</tr>`;
  }).join('');
  return `<table class="fruit-table" aria-label="Ceia da semana ${current+1}">
    <colgroup><col class="fruit-diet-col"><col span="${visible.length}"></colgroup>
    <thead><tr><th scope="col">Dieta</th>${header}</tr></thead><tbody>${items}</tbody>
  </table>`;
}

const recipeTitle = 'Receitas da ceia';
const recipesFor = current => weeklyRecipes(current,ceiaDiets,(diet,day)=>diet.group ? offer(diet,day).title : null,ceiaRecipe)
  .map(recipe => ({
    ...recipe, title: nomesDeProducao(recipe.title), ingredients: recipe.ingredients?.map(nomesDeProducao)
  }));

function renderMenu() {
  $('#week-title').textContent=`Semana ${week+1}`;
  $('#undo').disabled=!previous;
  document.querySelectorAll('[data-week]').forEach(button=>
    button.setAttribute('aria-current',String(Number(button.dataset.week)===week)));
  if (mode === 'recipes') {
    $('#ceia-menu').innerHTML = recipeMenu(recipesFor(week),recipeTitle);
    return;
  }
  const filter=$('#menu-day').value;
  const visible=filter==='all'?weekdays:[Number(filter)];
  $('#ceia-menu').innerHTML=`<h3 class="fruit-section-title">Ceia</h3>
    <div class="fruit-scroll${visible.length===1?' fruit-day':''}" tabindex="0" role="region" aria-label="Ceia">
      ${table(week,$('#menu-diet').value,visible)}</div>${menuNotes()}`;
}

function renderPrint() {
  const weeks=$('#print-period').value==='week'?[week]:[0,1,2,3];
  if (mode === 'recipes') {
    $('#ceia-print').innerHTML = recipePrint(weeks,recipesFor,recipeTitle);
    return;
  }
  $('#ceia-print').innerHTML=weeks.map(w=>`<section class="fruit-print-page"><h2>Cardápio da ceia · Semana ${w+1}</h2>
    ${table(w,'all',weekdays)}${menuNotes()}</section>`).join('');
}

function detail(title,items) {
  return items.length?`<details><summary>${title} (${items.length})</summary>
    <ul>${items.map(line=>`<li>${escape(nomesDeProducao(line))}</li>`).join('')}</ul></details>`:'';
}

function bars(items,total) {
  return `<div class="fruit-chart ceia-chart">${items.map(({label,count})=>`<div><span>${escape(nomesDeProducao(label))}</span>
    <meter min="0" max="${total}" value="${count}" aria-label="${escape(nomesDeProducao(label))} em ${count} de ${total} dias"></meter>
    <span>${count} de ${total}</span></div>`).join('')}</div>`;
}
function chart(title,items,total) {
  if(!items.length)return '';
  return `<section class="fruit-report fruit-week-chart"><h3>${title}</h3>${bars(items.slice(0,8),total)}
    ${items.length>8?`<details><summary>Ver os demais</summary>${bars(items.slice(8),total)}</details>`:''}</section>`;
}
const metric=(value,label)=>`<div class="fruit-metric"><strong>${escape(value)}</strong><small>${label}</small></div>`;

function renderAnalysis() {
  const selected=Number($('#analysis-period').value);
  const diet=ceiaDiets.find(row=>row.id===$('#analysis-diet').value)??ceiaDiets[0];
  if(!diet.group) {
    $('#ceia-analysis').innerHTML=`<div class="fruit-analysis-main"><section class="fruit-report"><h3>${escape(diet.label)}</h3>
      <p>As planilhas não detalham os preparos o suficiente para montar a rotação desta dieta. Confira a ficha com o SND.</p>
      </section></div>`;
    return;
  }
  const audit=analyzeCeia(cycle,references,diet.id,Number.isNaN(selected)?null:selected);
  const gap=item=>`${formatDay(item.before)} → ${formatDay(item.day)} · ${(item.shared.length?item.shared:[item.title]).join(', ')}`;
  const overlap=item=>`${formatDay(item.day)} · ${item.label} · ${item.shared.join(', ')}`;
  $('#ceia-analysis').innerHTML=`<div class="fruit-analysis-main">
    <div class="fruit-metrics">
      ${metric(`${audit.distinct} de ${audit.days}`,'Preparos diferentes')}
      ${metric(audit.consecutive,'Preparos repetidos em dias seguidos')}
      ${metric(audit.nearby.length,'Pares com repetição após dois a três dias')}
    </div>
    <div class="fruit-analysis-grid">
      <div>
        ${chart('Incidência por preparo',audit.preparations,audit.days)}
        ${chart('Incidência por ingrediente identificado',audit.ingredients,audit.days)}
        ${chart('Tipos de preparo',audit.types,audit.days)}
      </div>
      <section class="fruit-report"><h3>Conferência da rotação</h3>
        <p>${poolSizes[diet.group]} preparos disponíveis para esta dieta. Os ingredientes são identificados pelo nome da preparação.</p>
        <p>${audit.adjacent.length} pares em dias seguidos repetem o preparo ou têm ingrediente em comum.</p>
        ${detail('Ver coincidências em dias seguidos',audit.adjacent.map(gap))}
        ${detail('Ver repetições após dois a três dias',audit.nearby.map(gap))}
        <h3>Coincidências no mesmo dia</h3>
        <p>${audit.covered?`${audit.sameDay.length} coincidências em ${audit.covered} dias com registros comparáveis na mesma dieta.`:
          'Sem registros comparáveis para esta dieta no período.'}</p>
        ${detail('Ver coincidências com outros cardápios',audit.sameDay.map(overlap))}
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
    references = getReferences();
    renderAnalysis();
  } else {
    renderMenu();
  }
  window.scrollTo({top:0,behavior:'instant'});
}

function update(next,message) {
  if(!next) {notice('Sem outra combinação válida para este período.');return;}
  previous=cycle;
  cycle=next;
  notice(save()?message:'O ciclo foi exibido. Seu navegador não conseguiu salvá-lo.');
  renderMenu();
}

function exportCeia() {
  const content=[0,1,2,3].map(w=>({week:w+1,sections:[{title:'Ceia',notes,rows:ceiaDiets.map(diet=>[
    diet.label,weekdays.map(day=>{
      const {title,amount}=offer(diet,w*7+day);
      return [nomesDeProducao(title),amount].filter(Boolean).join('\n');
    })
  ])}]}));
  const url=URL.createObjectURL(weeklyTablesToOds(content,days,'CARDÁPIO DA CEIA'));
  const link=document.createElement('a');
  link.href=url;
  link.download='Cardapio_Ceia_SND.ods';
  link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}

if(!cycle) {
  $('#menu-controls').hidden=true;
  $('#ceia-menu').textContent='Não foi possível montar o ciclo. Atualize a página para tentar novamente.';
  for(const id of ['print','export','generate','undo']) $(`#${id}`).disabled=true;
} else {
  const diets=ceiaDiets.map(diet=>option(diet.id,diet.label)).join('');
  $('#menu-diet').innerHTML=option('all','Todas')+diets;
  $('#analysis-diet').innerHTML=diets;
  $('#menu-day').innerHTML=option('all','Todos')+days.map((day,index)=>option(index,day)).join('');
  $('#weeks').addEventListener('click',event=>{
    const button=event.target.closest('[data-week]');
    if(!button)return;
    week=Number(button.dataset.week);
    renderMenu();
  });
  document.querySelector('.mode-switch').addEventListener('click',event=>{
    const button=event.target.closest('[data-mode]');
    if(!button)return;
    const open=button.dataset.mode==='analysis';
    if(open&&mode!=='analysis') $('#analysis-diet').value=$('#menu-diet').value==='all'?'normal':$('#menu-diet').value;
    setMode(button.dataset.mode);
  });
  for(const id of ['#menu-diet','#menu-day']) $(id).addEventListener('change',renderMenu);
  for(const id of ['#analysis-diet','#analysis-period']) $(id).addEventListener('change',renderAnalysis);
  $('#generate').addEventListener('click',()=>{
    if(canEdit())update(createCeia(getReferences(),cycle),'Novo ciclo de ceia gerado.');
  });
  $('#replace-week').addEventListener('click',()=>{
    if(canEdit())update(replaceCeiaWeek(cycle,week,getReferences()),`Semana ${week+1} atualizada.`);
  });
  $('#undo').addEventListener('click',()=>{
    if(!canEdit()||!previous)return;
    cycle=previous;
    previous=null;
    notice(save()?'Alteração desfeita.':'Alteração desfeita nesta tela.');
    renderMenu();
  });
  $('#print').addEventListener('click',()=>{renderPrint();window.print();});
  window.addEventListener('beforeprint',renderPrint);
  $('#export').addEventListener('click',() => {
    if (mode === 'recipes') downloadRecipes(recipesFor,recipeTitle,'Receitas_Ceia_SND.ods');
    else exportCeia();
  });
  window.addEventListener('storage',event=>{
    if(!shared&&mode==='analysis'&&Object.values(keys).map(cycleKey).includes(event.key)){
      references=getReferences();
      renderAnalysis();
    }
  });
  if(!shared){
    saveInitialCycle(cycleKey(key),encodeCeia(cycle));
    installSharing('ceia',()=>encodeCeia(cycle));
  }
  renderMenu();
}
