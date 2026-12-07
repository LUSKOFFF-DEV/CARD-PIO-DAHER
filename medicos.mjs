import {cycleKey,readStoredCycle} from './armazenamento.mjs';
import {installSharing,readSharedCycle} from './compartilhar.mjs?v=desjejum-padrao-1';
import {installEditingLock,saveInitialCycle} from './trava-edicao.mjs?v=desjejum-padrao-1';
import {recipeWeeksToOds} from './ods-daher.mjs?v=desjejum-padrao-1';
import {downloadRecipes,recipeMenu,recipePrint,weeklyRecipes} from './receitas-semana.mjs?v=1';
import {createMedical,decodeMedical,defaultMedical,medicalDishes} from './medicos-dados.mjs';

const $ = selector=>document.querySelector(selector);
const key='cardapio-snd:medicos:1';
const periods=[0,1,2,3];
const friday=4;
const title='Cardápio dos Médicos';
const recipeTitle='Receitas dos Médicos';
const viewTitle='Almoço de sexta-feira · Médicos';
const note='Para salada, acompanhamentos, sobremesa e substituição, consulte o cardápio do almoço.';
const columns=['Semana','Dia','Proteína especial','Carne a retirar','Guarnição 1','Guarnição 2'];
const escape=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const shared=await readSharedCycle('medicos',decodeMedical);
let cycle=shared?.cycle??readStoredCycle(key,decodeMedical)??defaultMedical;
const canEdit=installEditingLock(shared);
let previous=null, week=0, mode='menu', timer;

function menuRows(list){
  return list.map(w=>{
    const {title,cut,sides}=medicalDishes[cycle[w]];
    return [`Semana ${w+1}`,'Sexta-feira',title,cut,...sides];
  });
}
function table(list){
  return `<table class="fruit-table periodo-table medicos-table" aria-label="${viewTitle}">
    <colgroup><col style="width:9%"><col style="width:10%"><col style="width:18%"><col style="width:23%"><col style="width:20%"><col style="width:20%"></colgroup>
    <thead><tr>${columns.map(name=>`<th scope="col">${name}</th>`).join('')}</tr></thead>
    <tbody>${menuRows(list).map(([label,...cells])=>`<tr><th scope="row">${label}</th>
      ${cells.map((value,i)=>`<td data-label="${escape(columns[i+1])}">${escape(value||'—')}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
}
const scroll=list=>`<div class="fruit-scroll" tabindex="0" role="region" aria-label="${viewTitle}">${table(list)}</div>`;
const heading=label=>`<h3 class="fruit-section-title">${label}</h3>`;
const notes=()=>`<div class="fruit-notes"><p>${note}</p></div>`;
function recipesFor(current){
  return weeklyRecipes(current,[{id:'sexta',label:'Almoço dos médicos'}],
    (_,day)=>day%7===friday?medicalDishes[cycle[current]].title:null,
    ()=>medicalDishes[cycle[current]]);
}
function render(){
  $('#week-title').textContent=`Semana ${week+1}`;
  $('#undo').disabled=!previous;
  document.querySelectorAll('[data-week]').forEach(button=>
    button.setAttribute('aria-current',String(Number(button.dataset.week)===week)));
  $('#periodo-menu').innerHTML=mode==='recipes'?recipeMenu(recipesFor(week),recipeTitle):
    heading(viewTitle)+scroll([week])+notes();
}
const metric=(value,text)=>`<div class="fruit-metric"><strong>${value}</strong><small>${text}</small></div>`;
function renderAnalysis(){
  const same=cycle.filter((id,i)=>i>0&&medicalDishes[id].family===medicalDishes[cycle[i-1]].family).length;
  $('#periodo-analysis').innerHTML=`<div class="fruit-analysis-main">
    <div class="fruit-metrics">${metric(new Set(cycle).size+' de 4','Proteínas especiais diferentes')}
    ${metric(same,'Sextas seguidas com a mesma família de carne')}</div>
    ${scroll(periods)}</div>`;
}
function print(){
  const selected=$('#print-period').value==='week'?[week]:periods;
  $('#periodo-print').innerHTML=mode==='recipes'?recipePrint(selected,recipesFor,recipeTitle):
    `<section class="fruit-print-page"><h2>${viewTitle}</h2>${table(selected)}${notes()}</section>`;
}
function download(){
  if(mode==='recipes') {
    downloadRecipes(recipesFor,recipeTitle,'Receitas_Medicos_SND.ods');
    return;
  }
  const blob=recipeWeeksToOds([menuRows(periods)],title,columns,[note],['Sextas-feiras'],
    ['2.4cm','2.6cm','5.2cm','6.6cm','5.6cm','5.5cm']);
  const url=URL.createObjectURL(blob);
  const link=document.createElement('a');
  link.href=url;
  link.download='Cardapio_Medicos_SND.ods';
  link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function show(message){
  const target=$('#periodo-status');
  target.textContent=message;
  target.hidden=false;
  clearTimeout(timer);
  timer=setTimeout(()=>{target.hidden=true;},5000);
}
function save(message){
  try {
    localStorage.setItem(cycleKey(key),JSON.stringify(cycle));
    show(message);
  } catch {
    show('O ciclo foi exibido. O navegador não conseguiu salvá-lo.');
  }
  render();
}
function change(replace=false){
  if(!canEdit()) return;
  previous=cycle;
  cycle=createMedical(cycle,replace?week:null);
  save(replace?`Semana ${week+1} atualizada.`:'Novo ciclo gerado.');
}
function selectMode(next){
  mode=next;
  const analysis=next==='analysis';
  for(const id of ['planner','menu-controls']) $(`#${id}`).hidden=analysis;
  for(const id of ['cycle-actions','replace-week']) $(`#${id}`).hidden=next!=='menu';
  $('#analysis').hidden=!analysis;
  document.querySelectorAll('[data-mode]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.mode===next)));
  if(analysis) renderAnalysis();
  else render();
  window.scrollTo({top:0,behavior:'instant'});
}
$('#weeks').addEventListener('click',event=>{
  const button=event.target.closest('[data-week]');
  if(!button) return;
  week=Number(button.dataset.week);
  render();
});
document.querySelector('.mode-switch').addEventListener('click',event=>{
  const button=event.target.closest('[data-mode]');
  if(button) selectMode(button.dataset.mode);
});
$('#generate').addEventListener('click',()=>change());
$('#replace-week').addEventListener('click',()=>change(true));
$('#undo').addEventListener('click',()=>{
  if(!canEdit()||!previous) return;
  cycle=previous;
  previous=null;
  save('Alteração desfeita.');
});
$('#print').addEventListener('click',()=>{print();window.print();});
window.addEventListener('beforeprint',print);
$('#export').addEventListener('click',download);
if(!shared){
  saveInitialCycle(cycleKey(key),cycle);
  installSharing('medicos',()=>cycle);
}
selectMode('menu');
