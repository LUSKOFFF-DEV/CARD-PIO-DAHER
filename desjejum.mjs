import {breakfast} from './desjejum-dados.mjs?v=2';
import {readSharedCycle} from './compartilhar.mjs?v=desjejum-padrao-1';
import {installEditingLock} from './trava-edicao.mjs?v=desjejum-padrao-1';
import {recipeWeeksToOds} from './ods-daher.mjs?v=desjejum-vertical-1';

const $ = selector => document.querySelector(selector);
const escape = value => String(value).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const selected = $('#menu-diet');
const printed = $('#periodo-print');
const groups = new Map();
for (const row of breakfast.rows) {
  const name = row[0];
  if (!groups.has(name)) groups.set(name,[]);
  groups.get(name).push(row);
}
const columns = breakfast.columns.slice(0,6);
const shared = await readSharedCycle('desjejum',()=>[]);
if (shared || new URL(location.href).searchParams.get('consulta')==='1') installEditingLock(shared);

function head(labels) {
  return `<thead><tr>${labels.map(label=>`<th scope="col">${escape(label)}</th>`).join('')}</tr></thead>`;
}
function mealTable(names) {
  const body = names.map(name=>{
    const entries = groups.get(name);
    return `<tbody>${entries.map((row,index)=>`<tr>
      ${index===0?`<th scope="rowgroup" rowspan="${entries.length}">${escape(name)}</th>`:''}
      ${row.slice(1,6).map((value,i)=>`<td data-label="${escape(columns[i+1])}">${escape(value)}</td>`).join('')}
    </tr>`).join('')}</tbody>`;
  }).join('');
  return `<table class="fruit-table breakfast-table" aria-label="Montagem do desjejum por dieta">
    <colgroup><col style="width:15%"><col style="width:16%"><col style="width:24%">
      <col style="width:12%"><col style="width:17%"><col style="width:16%"></colgroup>
    ${head(columns)}${body}</table>`;
}
function sides() {
  return `<aside class="breakfast-sides" aria-label="${escape(breakfast.columns[6])}">
    <h2>${escape(breakfast.columns[6])}</h2>
    ${breakfast.panels.map(({headings,rows})=>`<table class="fruit-table breakfast-reference" aria-label="${escape(headings[0])}">
      <colgroup><col><col style="width:28%"></colgroup>${head(headings)}<tbody>
      ${rows.map(([dish,serving])=>`<tr><td>${escape(dish)}</td><td>${escape(serving)}</td></tr>`).join('')}
    </tbody></table>`).join('')}</aside>`;
}
const footer = () => `<footer class="breakfast-footer">${breakfast.footer.map(item=>`<span>${escape(item)}</span>`).join('')}</footer>`;
function layout(names) {
  return `<div class="breakfast-grid">
    <div class="planner breakfast-scroll" tabindex="0" role="region" aria-label="Montagem por dieta">${mealTable(names)}</div>
    ${sides()}
    ${footer()}</div>`;
}
function render() {
  $('#periodo-menu').innerHTML = layout(selected.value ? [selected.value] : [...groups.keys()]);
}
function print() {
  printed.innerHTML = `<section class="breakfast-print"><h2>${escape(breakfast.title)}</h2>${layout([...groups.keys()])}</section>`;
  const sheet = printed.firstElementChild;
  printed.classList.add('breakfast-measuring');
  try {
    const availableHeight = printed.clientHeight - 1;
    const height = sheet.getBoundingClientRect().height;
    if (height <= availableHeight || availableHeight <= 0) return;
    // Keep the largest type that fits while filling the printable width.
    const setScale = scale => sheet.style.setProperty('--breakfast-print-scale', String(scale));
    let min = availableHeight / height;
    let max = 1;
    for (let step = 0; step < 7; step++) {
      const scale = (min + max) / 2;
      setScale(scale);
      if (sheet.getBoundingClientRect().height <= availableHeight) min = scale;
      else max = scale;
    }
    setScale(min);
  } finally {
    printed.classList.remove('breakfast-measuring');
  }
}
function download() {
  const widths = ['2.35cm','2.55cm','3.65cm','2.25cm','2.45cm','2.35cm','2.85cm','1.1cm'];
  const blob = recipeWeeksToOds([breakfast.rows],breakfast.title,breakfast.columns,[breakfast.footer.join(' · ')],['Desjejum'],widths,true,'portrait');
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href=url;
  link.download='Cardapio_Padrao_Desjejum_SND.ods';
  link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}
for (const name of groups.keys()) {
  const option = document.createElement('option');
  option.value = option.textContent = name;
  selected.append(option);
}
selected.addEventListener('change',render);
$('#print').addEventListener('click',()=>{print();window.print();});
window.addEventListener('beforeprint',print);
$('#export').addEventListener('click',download);
render();
