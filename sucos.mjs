import {cycleKey, readStoredCycle, revisedCycleKeys} from './armazenamento.mjs';
import {installSharing, readSharedCycle} from './compartilhar.mjs?v=variedade-1';
import {installEditingLock} from './trava-edicao.mjs?v=desjejum-1';
import {createCycle as defaultFruitCycle} from './frutas-analise.mjs?v=revisao-nutri-1';
import {decodeDesserts} from './sobremesas-analise.mjs?v=variedade-1';
import {weeklyTablesToOds} from './ods-daher.mjs?v=frutas-2';
import {
  auditJuices, createJuiceCycle, days, decodeFruitSources, decodeJuice, diets, encodeJuice, formatDay, periods, periodVolumes,
  replaceJuiceWeek, rows
} from './sucos-analise.mjs?v=rotacao-sucos-1';

const $ = selector => document.querySelector(selector);
const key = 'cardapio-snd:sucos:1';
const fruitKey = 'cardapio-snd:frutas:1';
const allDays = days.map((_, index) => index);
const escape = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const option = (value, name) => `<option value="${escape(value)}">${escape(name)}</option>`;
const percent = new Intl.NumberFormat('pt-BR', {style: 'percent', maximumFractionDigits: 1});
const pct = (count, total) => percent.format(count / total);
const shared = await readSharedCycle('sucos', (saved, snapshots) => {
  if (!Array.isArray(saved)) return null;
  return decodeJuice(saved) ?? createJuiceCycle(
    decodeFruitSources(snapshots.frutas) ?? defaultFruitCycle(), null, undefined,
    dessertExclusions(decodeDesserts(snapshots.sobremesas))
  );
});
const canEdit = installEditingLock(shared);
const fruitBaseline = shared ? decodeFruitSources(shared.snapshots.frutas) ?? defaultFruitCycle() : defaultFruitCycle();

function fruitReference() {
  return shared ? fruitBaseline : readStoredCycle(fruitKey, decodeFruitSources) ?? fruitBaseline;
}

function dessertExclusions(cycle) {
  return cycle ? {lax: cycle.map(item => item.flavors)} : undefined;
}

function beveragesExclusions() {
  return dessertExclusions(readStoredCycle(revisedCycleKeys.sobremesas, decodeDesserts));
}

const savedCycle = shared ? null : readStoredCycle(key, decodeJuice);
let cycle = shared?.cycle ?? savedCycle ?? createJuiceCycle(fruitReference(), null, undefined, beveragesExclusions());
let week = 0;
let previous = null;
let analyzing = false;
let statusTimeout;

function notice(text) {
  const status = $('#juice-status');
  status.textContent = text;
  status.hidden = false;
  clearTimeout(statusTimeout);
  statusTimeout = setTimeout(() => { status.hidden = true; }, 5000);
}

function saveCycle() {
  try {
    localStorage.setItem(cycleKey(key), JSON.stringify(encodeJuice(cycle)));
    return true;
  } catch {
    return false;
  }
}

const serving = item => `${item.ml} mL`;
const itemLabel = item => `${item.name}\n${serving(item)}`;

function offerRows(period, track, week, visibleDays) {
  return rows.map((row, index) => ({...row, index}))
    .filter(row => row.period === period && (track === 'all' || row.track === track))
    .map(row => ({label: row.label, offers: visibleDays.map(day => cycle[row.index][week * 7 + day])}));
}

const columnHeader = indices => `<thead><tr><th scope="col">Dieta ou opção</th>${indices.map(day =>
  `<th scope="col">${days[day]}</th>`).join('')}</tr></thead>`;
const tableColumns = count => `<colgroup><col class="fruit-diet-col"><col span="${count}"></colgroup>`;
function markupRows(data, printVolume = null) {
  return data.map(row => `<tr><th scope="row">${escape(row.label)}</th>
    ${row.offers.map(item => {
      const volume = printVolume === null ? `<span class="juice-serving">${serving(item)}</span>` :
        item.ml === printVolume ? '' : ` <span class="juice-print-volume">(${serving(item)})</span>`;
      return `<td>${escape(item.name)}${volume}</td>`;
    }).join('')}</tr>`).join('');
}

function renderMenu() {
  $('#week-title').textContent = `Semana ${week + 1}`;
  $('#undo').disabled = !previous;
  document.querySelectorAll('[data-week]').forEach(button =>
    button.setAttribute('aria-current', String(Number(button.dataset.week) === week)));
  const track = $('#menu-diet').value;
  const meal = $('#menu-meal').value;
  const day = $('#menu-day').value;
  const shown = day === 'all' ? allDays : [Number(day)];
  const html = periods.map((title, index) => {
    if (meal !== 'all' && Number(meal) !== index) return '';
    const offers = offerRows(index, track, week, shown);
    if (!offers.length) return '';
    return `<section class="fruit-meal"><h3 class="fruit-section-title">${title}</h3>
      <div class="fruit-scroll${shown.length === 1 ? ' fruit-day' : ''}" tabindex="0" role="region" aria-label="${title}">
      <table class="fruit-table" aria-label="${title}">${tableColumns(shown.length)}${columnHeader(shown)}
        <tbody>${markupRows(offers)}</tbody></table></div></section>`;
  }).join('');
  $('#juice-menu').innerHTML = html || '<p class="empty">Esta refeição não tem preparo registrado para a opção selecionada.</p>';
}

function renderPrint() {
  const selected = $('#print-period').value === 'week' ? [week] : [0, 1, 2, 3];
  $('#juice-print').innerHTML = selected.map(current => {
    const sections = periods.map((name, index) => {
      const volume = periodVolumes[index];
      return `<tbody><tr class="juice-print-turn"><th colspan="8" scope="rowgroup">${name} · ${volume} mL</th></tr>
        ${markupRows(offerRows(index, 'all', current, allDays), volume)}</tbody>`;
    }).join('');
    return `<section class="fruit-print-page"><h2>Cardápio de sucos e bebidas · Semana ${current + 1}</h2>
      <p class="juice-print-note">O volume no cabeçalho vale para toda a refeição. As exceções aparecem na célula.</p>
      <table class="fruit-table" aria-label="Sucos e bebidas da semana ${current + 1}">
        ${tableColumns(7)}${columnHeader(allDays)}${sections}
      </table></section>`;
  }).join('');
}

function tableSummary(audit) {
  const label = audit.sameDayCompared ? `${audit.sameDay.length} de ${audit.sameDayCompared}` : '—';
  const intervals = audit.adjacentCompared ? `${audit.adjacent.length} de ${audit.adjacentCompared}` : '—';
  const metric = (value, text) => `<div class="fruit-metric"><strong>${escape(value)}</strong><small>${text}</small></div>`;
  return `<div class="fruit-metrics">
    ${metric(audit.weeklyRows.filter(row => row.distinct === 7).length + ' de ' + audit.weeklyRows.length, 'Linhas semanais com 7 preparos diferentes')}
    ${metric(label, 'Pares com ingrediente em comum no mesmo dia')}
    ${metric(intervals, 'Pares com ingrediente em comum em dias seguidos')}
  </div>`;
}

function detail(title, list) {
  return list.length ? `<details><summary>${title} (${list.length})</summary>
    <ul>${list.map(item => `<li>${escape(item)}</li>`).join('')}</ul></details>` : '';
}

function barChart(title, counts, total, description) {
  const chart = items => `<div class="fruit-chart juice-frequency">${items.map(({label, count}) =>
    `<div><span>${escape(label)}</span><meter min="0" max="${total}" value="${count}" aria-label="${escape(label)} em ${count} de ${total} ofertas"></meter>
      <span>${count} · ${pct(count, total)}</span></div>`).join('')}</div>`;
  return `<section class="fruit-report fruit-week-chart"><h3>${title}</h3><p>${description}</p>
    ${chart(counts.slice(0, 8))}${counts.length > 8 ? `<details><summary>Ver as demais incidências (${counts.length - 8})</summary>
      ${chart(counts.slice(8))}</details>` : ''}</section>`;
}

function renderAnalysis() {
  const filter = $('#analysis-period').value;
  const track = $('#analysis-diet').value;
  const meal = $('#analysis-meal').value;
  const audit = auditJuices(cycle, track, meal === 'all' ? 'all' : Number(meal), filter === 'all' ? null : Number(filter), fruitReference());
  if (!audit.servings) {
    $('#juice-analysis').innerHTML = '<p class="empty">Sem ofertas para esta combinação de filtros.</p>';
    return;
  }
  const describe = ({day, row, shared, before, other}) =>
    `${before === undefined ? '' : formatDay(before) + ' → '}${formatDay(day)} · ${row.label} · ${row.meal}${other ? ' e ' + other.meal : ''} · ${shared.join(', ')}`;
  const daysInPeriod = filter === 'all' ? 28 : 7;
  const highFrequency = audit.rows.flatMap(({label, meal, counts}) => counts
    .filter(item => item.count >= 3 && item.count * 3 >= daysInPeriod)
    .map(item => `${meal} · ${label} · ${item.label} em ${item.count} de ${daysInPeriod} ofertas`));
  const variation = audit.weeklyRows.map(({meal, label, week, distinct, target}) =>
    `<tr><th scope="row">${escape(meal)} · ${escape(label)}</th>
      <td>${week + 1}</td><td>${distinct} de 7${target < 7 ? ' · ' + target + ' opções registradas' : ''}</td></tr>`).join('');
  $('#juice-analysis').innerHTML = `<div class="fruit-analysis-main">
    ${tableSummary(audit)}
    <div class="fruit-analysis-grid">
      <div>
        ${barChart('Incidência por preparo', audit.counts, audit.servings, 'Frequência de cada preparo entre as ofertas do recorte.')}
        ${barChart('Incidência por ingrediente', audit.bases, audit.servings, 'Frequência dos ingredientes nas bebidas do recorte.')}
      </div>
      <section class="fruit-report"><h3>Pontos para revisar</h3>
        <p>O mesmo ingrediente conta mesmo quando aparece em dois preparos diferentes. No mesmo dia, a comparação é entre refeições da mesma dieta ou opção. Em dias seguidos, compara-se também a mesma refeição.</p>
        <p><strong>${audit.short.length} de ${audit.shortCompared}</strong> pares com repetição após 2 a 3 dias.</p>
        ${audit.juices ? `<p><strong>${audit.juices} ofertas de suco de sabor simples.</strong></p>` : ''}
        <details><summary>Ver variedade por semana, refeição e dieta</summary>
          <div class="fruit-scroll"><table class="fruit-table">
            <thead><tr><th scope="col">Refeição e dieta</th><th scope="col">Semana</th><th scope="col">Preparos diferentes</th></tr></thead>
            <tbody>${variation}</tbody>
          </table></div>
        </details>
        ${detail('Ver repetições no mesmo dia', audit.sameDay.map(describe))}
        ${detail('Ver repetições em dias seguidos', audit.adjacent.map(describe))}
        ${detail('Ver repetições após 2 a 3 dias', audit.short.map(describe))}
        ${detail('Preparos que ocupam um terço ou mais das ofertas de uma refeição e dieta', highFrequency)}
        <h3>Frutas em outras refeições</h3>
        <p>${audit.checkedCross
          ? `${audit.crossFruit.length} coincidências com as frutas do desjejum ou do jantar, em ${audit.checkedCross} dias de dieta comparados. A checagem cobre as dietas laxante e constipante com fruta registrada.`
          : 'Sem dias comparáveis com as frutas do desjejum ou do jantar neste recorte.'}</p>
        ${detail('Ver coincidências com o cardápio de frutas', audit.crossFruit.map(describe))}
        <p>Em linhas com menos de sete opções registradas, o ciclo usa todas elas e espaça as repetições.</p>
      </section>
    </div>
  </div>`;
}

function setMode(next, move = true) {
  analyzing = next;
  for (const id of ['planner', 'menu-controls']) $(`#${id}`).hidden = analyzing;
  $('#analysis').hidden = !analyzing;
  document.querySelectorAll('[data-mode]').forEach(button =>
    button.setAttribute('aria-pressed', String((button.dataset.mode === 'analysis') === analyzing)));
  if (analyzing) renderAnalysis();
  if (move) window.scrollTo({top: 0, behavior: 'instant'});
}

function update(next, message) {
  if (!next) {
    notice('Sem outra combinação que respeite as regras para este período.');
    return;
  }
  previous = cycle;
  cycle = next;
  notice(saveCycle() ? message : 'Alteração exibida. O navegador não conseguiu salvar este ciclo.');
  renderMenu();
}

function exportCycle() {
  const content = [0, 1, 2, 3].map(current => ({
    week: current + 1,
    sections: periods.map((title, period) => ({
      title, notes: [], rows: offerRows(period, 'all', current, allDays).map(row => [row.label, row.offers.map(itemLabel)])
    }))
  }));
  const url = URL.createObjectURL(weeklyTablesToOds(content, days, 'CARDÁPIO DE SUCOS E BEBIDAS'));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'Cardapio_Sucos_SND.ods';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

if (!cycle) {
  $('#menu-controls').hidden = true;
  $('#juice-menu').textContent = 'Não foi possível montar o ciclo. Atualize a página para tentar novamente.';
  for (const id of ['print','export','generate','undo']) $(`#${id}`).disabled = true;
} else {
  const dietOptions = option('all', 'Todas') + diets.map(([track, label]) => option(track, label)).join('');
  const mealOptions = option('all', 'Todas') + periods.map((meal, index) => option(index, meal)).join('');
  for (const id of ['#menu-diet', '#analysis-diet']) $(id).innerHTML = dietOptions;
  for (const id of ['#menu-meal', '#analysis-meal']) $(id).innerHTML = mealOptions;
  $('#menu-day').innerHTML = option('all', 'Todos') + days.map((day, index) => option(index, day)).join('');
  $('#weeks').addEventListener('click', event => {
    const selected = event.target.closest('[data-week]');
    if (!selected) return;
    week = Number(selected.dataset.week);
    renderMenu();
  });
  document.querySelector('.mode-switch').addEventListener('click', event => {
    const button = event.target.closest('[data-mode]');
    if (!button) return;
    const openAnalysis = button.dataset.mode === 'analysis';
    if (openAnalysis && !analyzing) {
      $('#analysis-diet').value = $('#menu-diet').value;
      $('#analysis-meal').value = $('#menu-meal').value;
    }
    setMode(openAnalysis);
  });
  for (const id of ['#menu-diet', '#menu-meal', '#menu-day']) $(id).addEventListener('change', renderMenu);
  for (const id of ['#analysis-diet', '#analysis-meal', '#analysis-period']) $(id).addEventListener('change', renderAnalysis);
  $('#generate').addEventListener('click', () => {
    if (canEdit()) update(createJuiceCycle(fruitReference(), cycle, undefined, beveragesExclusions()), 'Novo ciclo de sucos gerado.');
  });
  $('#replace-week').addEventListener('click', () => {
    if (canEdit()) update(replaceJuiceWeek(cycle, week, fruitReference(), beveragesExclusions()), `Semana ${week + 1} atualizada.`);
  });
  $('#undo').addEventListener('click', () => {
    if (!canEdit() || !previous) return;
    cycle = previous;
    previous = null;
    notice(saveCycle() ? 'Alteração desfeita.' : 'Alteração desfeita nesta tela. O navegador não conseguiu salvar o ciclo.');
    renderMenu();
  });
  $('#print').addEventListener('click', () => {
    renderPrint();
    window.print();
  });
  window.addEventListener('beforeprint', renderPrint);
  $('#export').addEventListener('click', exportCycle);
  window.addEventListener('storage', event => {
    if (analyzing && event.key === cycleKey(fruitKey)) renderAnalysis();
  });
  if (!shared) {
    if (!savedCycle) saveCycle();
    installSharing('sucos', () => encodeJuice(cycle));
  }
  renderMenu();
}
