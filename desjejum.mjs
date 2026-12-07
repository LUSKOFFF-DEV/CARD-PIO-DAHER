import {cycleKey,readStoredCycle} from './armazenamento.mjs';
import {installSharing,readSharedCycle} from './compartilhar.mjs?v=desjejum-1';
import {installEditingLock,saveInitialCycle} from './trava-edicao.mjs?v=desjejum-1';
import {createCycle as defaultFruits,days,menuRows,normal,sameDayMatches} from './frutas-analise.mjs?v=revisao-nutri-1';
import {decodeFruitSources} from './sucos-analise.mjs?v=simples-1';
import {recipeWeeksToOds,weeklyTablesToOds} from './ods-daher.mjs?v=desjejum-1';
import {downloadRecipes,recipeMenu,recipePrint,weeklyRecipes} from './receitas-semana.mjs?v=1';
import {breakfastRecipe} from './receitas-desjejum.mjs';
import {
  breakfastDiets,breakfastTracks,breadFor,createBreakfast,createMedical,decodeBreakfast,decodeMedical,defaultMedical,medicalDishes
} from './desjejum-dados.mjs';

const $ = selector=>document.querySelector(selector);
const section=document.body.dataset.cardapio;
const breakfast=section==='desjejum';
const key='cardapio-snd:'+section+':1';
const fruitKey='cardapio-snd:frutas:1';
const periods=[0,1,2,3];
const weekdayIndexes=days.map((_,i)=>i);
const friday=4;
const title=breakfast?'Cardápio do Desjejum':'Cardápio dos Médicos';
const recipeTitle=breakfast?'Receitas do Desjejum':'Receitas dos Médicos';
const viewTitle=breakfast?'Rodízio do desjejum':'Almoço de sexta-feira · Médicos';
const escape=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const option=(value,label)=>`<option value="${escape(value)}">${escape(label)}</option>`;
const decode=breakfast?decodeBreakfast:decodeMedical;
const shared=await readSharedCycle(section,decode);
let cycle=shared?.cycle??readStoredCycle(key,decode)??(breakfast?createBreakfast():defaultMedical);
const canEdit=installEditingLock(shared);
let previous=null, week=0, mode='menu', timer;
const breakfastNote='As bebidas, proteínas e complementos seguem a montagem por dieta. Use laticínios zero lactose e confira produtos, porções e consistências nas fichas do SND.';
const medicalNote='Para salada, guarnições, acompanhamentos, sobremesa e substituição, consulte o cardápio do almoço.';
const fruitNotice='Frutas com a mesma dieta registrada são carregadas da aba Frutas.';
const fruitNotes=(...notes)=>`<div class="fruit-notes"><p>${notes.map(escape).join('</p><p>')}</p></div>`;

function currentFruits(){
  if (!breakfast) return null;
  return shared ? decodeFruitSources(shared.snapshots.frutas) :
    readStoredCycle(fruitKey,decodeFruitSources)??defaultFruits();
}

function fruitFor(fruits,week,day,label){
  const plan=fruits?.[week];
  const text=plan&&menuRows(plan,0).find(([diet])=>diet===label)?.[1][day];
  return text && !/^\s*[-–—]+\s*$/.test(text) ? text : '';
}

function grid(label, headings, rows, className=''){
  const header=headings.map(name=>`<th scope="col">${escape(name)}</th>`).join('');
  const body=rows.map(([rowLabel,values])=>`<tr><th scope="row">${escape(rowLabel)}</th>
    ${values.map(text=>`<td>${escape(text||'—').replaceAll('\n','<br>')}</td>`).join('')}</tr>`).join('');
  return `<table class="fruit-table periodo-table ${className}" aria-label="${escape(label)}">
    <colgroup><col class="fruit-diet-col"><col span="${headings.length-1}"></colgroup>
    <thead><tr>${header}</tr></thead><tbody>${body}</tbody></table>`;
}
const scroll=(label,html,day=false)=>`<div class="fruit-scroll${day?' fruit-day':''}" tabindex="0" role="region" aria-label="${escape(label)}">${html}</div>`;
const heading=label=>`<h3 class="fruit-section-title">${escape(label)}</h3>`;

function rotatingRows(current,fruits){
  return [
    ...Object.values(breakfastTracks).map(({label},i)=>[label,cycle[i].slice(7*current,7*current+7)]),
    ['Fruta · Sem restrição',weekdayIndexes.map(day=>fruitFor(fruits,current,day,normal)||'Consultar Frutas')]
  ];
}
function breakfastTable(current,fruits){
  return grid(viewTitle,['Preparação',...days],rotatingRows(current,fruits));
}

const assemblyColumns=['Dieta','Bebida','Base do desjejum','Proteína','Complemento','Fruta','Conferência'];
function assemblyRows(current,day,fruits,selected='all'){
  return breakfastDiets.filter(row=>selected==='all'||row.id===selected).map(row=>{
    const paired=items=>items.map((item,i)=>row.variants.length>1?`${i+1}. ${item||'—'}`:item).join('\n');
    const fruitsLabel = row.fruit ? fruitFor(fruits,current,day,row.fruit)||'Consulte a aba Frutas e a ficha do SND.' : row.fruitHint;
    const base=breadFor(cycle,row.base,current*7+day);
    return [row.label,[paired(row.variants.map(([drink])=>drink)),
      row.id==='aplv'?base+' · homologado para APLV':base,row.protein,
      paired(row.variants.map(([,extra])=>extra)),fruitsLabel,row.note]];
  });
}

function assemblyTable(current,day,fruits,selected='all'){
  return grid('Montagem por dieta',assemblyColumns,assemblyRows(current,day,fruits,selected),'montagem-table');
}

function medicalRows(list){
  return list.map(w=>{
    const {title,cut}=medicalDishes[cycle[w]];
    return [`Semana ${w+1}`,['Sexta-feira',title,cut]];
  });
}
const medicalColumns=['Semana','Dia','Proteína especial','Carne a retirar'];
function medicalTable(list){
  return grid(viewTitle,medicalColumns,medicalRows(list),'medicos-table');
}

function recipesFor(current){
  if (!breakfast) return weeklyRecipes(current,[{id:'sexta',label:'Almoço dos médicos'}],
    (_,day)=>day%7===friday?medicalDishes[cycle[current]].title:null,
    ()=>medicalDishes[cycle[current]]);
  const rows=breakfastDiets.flatMap(row=>[
    {...row,get:day=>row.base&&!row.base.startsWith('Mingau conforme')?breadFor(cycle,row.base,day):null},
    ...(row.protein==='Ovo mexido'?[{...row,get:()=>row.protein}]:[])
  ]);
  return weeklyRecipes(current,rows,(row,day)=>row.get(day),breakfastRecipe);
}

function render(){
  $('#week-title').textContent=`Semana ${week+1}`;
  $('#undo').disabled=!previous;
  document.querySelectorAll('[data-week]').forEach(button=>
    button.setAttribute('aria-current',String(Number(button.dataset.week)===week)));
  const output=$('#periodo-menu');
  if(mode==='recipes'){
    output.innerHTML=recipeMenu(recipesFor(week),recipeTitle);
  } else if(mode==='assembly'){
    const day=Number($('#menu-day').value);
    output.innerHTML=heading(days[day])+fruitNotes('Combine a bebida e o complemento de mesmo número.','Use as opções autorizadas pela ficha do SND para a dieta prescrita.')+
      scroll('Montagem por dieta',assemblyTable(week,day,currentFruits(),$('#menu-diet').value));
  } else if(breakfast){
    output.innerHTML=heading(viewTitle)+scroll(viewTitle,breakfastTable(week,currentFruits()))+fruitNotes(breakfastNote,fruitNotice);
  } else {
    output.innerHTML=heading(viewTitle)+scroll(viewTitle,medicalTable([week]))+fruitNotes(medicalNote);
  }
}

const metric=(value,text)=>`<div class="fruit-metric"><strong>${value}</strong><small>${escape(text)}</small></div>`;
function renderAnalysis(){
  if(!breakfast){
    const same=cycle.filter((id,i)=>i>0&&medicalDishes[id].family===medicalDishes[cycle[i-1]].family).length;
    $('#periodo-analysis').innerHTML=`<div class="fruit-analysis-main">
      <div class="fruit-metrics">${metric(new Set(cycle).size+' de 4','Proteínas especiais diferentes')}
      ${metric(same,'Sextas seguidas com a mesma família de carne')}</div>
      ${scroll(viewTitle,medicalTable(periods))}</div>`;
    return;
  }
  const onDays=cycle.reduce((sum,row)=>sum+row.filter((name,i)=>name===row[(i+27)%28]).length,0);
  const fruits=currentFruits();
  const overlap=fruits?sameDayMatches(fruits,normal):null;
  const items=Object.values(breakfastTracks).map(({label},i)=>{
    const counts=[...new Set(cycle[i])].map(value=>{
      const count=cycle[i].filter(name=>name===value).length;
      return `<div><span>${escape(value)}</span><meter min="0" max="28" value="${count}" aria-label="${escape(value)} em ${count} dias"></meter><span>${count} de 28</span></div>`;
    }).join('');
    return `<section class="fruit-report"><h3>${escape(label)}</h3><div class="fruit-chart periodo-chart">${counts}</div></section>`;
  }).join('');
  $('#periodo-analysis').innerHTML=`<div class="fruit-analysis-main">
    <div class="fruit-metrics">${metric(onDays,'Preparos repetidos em dias seguidos na mesma linha')}
    ${metric(overlap?.length??'—','Dias com a mesma fruta no desjejum e no jantar · dieta normal')}</div>
    <p class="fruit-notes">Algumas linhas têm apenas duas opções documentadas. Nelas, as bases se alternam. Bebidas, proteínas e complementos da montagem seguem a ficha da dieta.</p>
    <div class="fruit-analysis-grid">${items}</div></div>`;
}

function print(){
  const selected=$('#print-period').value==='week'?[week]:periods;
  let html;
  if(mode==='recipes') html=recipePrint(selected,recipesFor,recipeTitle);
  else if(mode==='assembly'){
    const day=Number($('#menu-day').value);
    html=`<section class="fruit-print-page"><h2>Montagem do desjejum · ${days[day]} · Semana ${week+1}</h2>
      ${assemblyTable(week,day,currentFruits(),$('#menu-diet').value)}
      ${fruitNotes('Combine a bebida e o complemento de mesmo número.',breakfastNote)}</section>`;
  } else if(breakfast){
    const fruits=currentFruits();
    html=selected.map(w=>`<section class="fruit-print-page"><h2>${title} · Semana ${w+1}</h2>
      ${breakfastTable(w,fruits)}${fruitNotes(breakfastNote,fruitNotice)}</section>`).join('');
  } else {
    html=`<section class="fruit-print-page"><h2>${viewTitle}</h2>${medicalTable(selected)}${fruitNotes(medicalNote)}</section>`;
  }
  $('#periodo-print').innerHTML=html;
}

function download(){
  if(mode==='recipes') {
    downloadRecipes(recipesFor,recipeTitle,breakfast?'Receitas_Desjejum_SND.ods':'Receitas_Medicos_SND.ods');
    return;
  }
  let blob;
  if (breakfast && mode==='assembly'){
    const day=Number($('#menu-day').value);
    const rows=assemblyRows(week,day,currentFruits(),$('#menu-diet').value)
      .map(([diet,[drink,base,protein,extra,fruit,notes]])=>[
        diet,[drink,extra].filter(Boolean).join(' / ').replaceAll('\n',' | '),
        [base,protein].filter(Boolean).join(' · '),[fruit,notes].filter(Boolean).join('. ')
      ]);
    blob=recipeWeeksToOds([rows],'Montagem do Desjejum',['Dieta','Bebida e complemento','Base e proteína','Fruta e conferência'],[breakfastNote],[`${days[day]} · Semana ${week+1}`]);
  } else if(breakfast){
    const fruits=currentFruits();
    const rows=periods.map(w=>({week:w+1,sections:[{title:viewTitle,columnLabel:'PREPARAÇÃO',notes:[breakfastNote,fruitNotice],rows:rotatingRows(w,fruits)}]}));
    blob=weeklyTablesToOds(rows,days,title);
  } else {
    const data=medicalRows(periods).map(([name,values])=>[name,...values]);
    blob=recipeWeeksToOds([data],title,medicalColumns,[medicalNote],['Sextas-feiras']);
  }
  const url=URL.createObjectURL(blob);
  const link=document.createElement('a');
  link.href=url;
  link.download=breakfast?(mode==='assembly'?'Montagem_Desjejum_SND.ods':'Cardapio_Desjejum_SND.ods'):'Cardapio_Medicos_SND.ods';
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
  cycle=(breakfast?createBreakfast:createMedical)(cycle,replace?week:null);
  save(replace?`Semana ${week+1} atualizada.`:'Novo ciclo gerado.');
}

function selectMode(next){
  mode=next;
  const analysis=next==='analysis';
  for(const id of ['planner','menu-controls']) $(`#${id}`).hidden=analysis;
  for(const id of ['cycle-actions','replace-week']) $(`#${id}`).hidden=next!=='menu';
  $('#analysis').hidden=!analysis;
  $('#print-period').hidden=next==='assembly';
  if(breakfast) $('#menu-filters').hidden=next!=='assembly';
  document.querySelectorAll('[data-mode]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.mode===next)));
  if(analysis) renderAnalysis();
  else render();
  window.scrollTo({top:0,behavior:'instant'});
}

if(breakfast){
  $('#menu-day').innerHTML=days.map((day,i)=>option(i,day)).join('');
  $('#menu-diet').innerHTML=option('all','Todas')+breakfastDiets.map(row=>option(row.id,row.label)).join('');
  for(const id of ['menu-day','menu-diet']) $(`#${id}`).addEventListener('change',render);
  window.addEventListener('storage',event=>{
    if(shared||event.key!==cycleKey(fruitKey)) return;
    if(mode==='analysis') renderAnalysis();
    else render();
  });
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
  installSharing(section,()=>cycle);
}
selectMode('menu');
