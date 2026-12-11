import {nomesDeProducao} from '../nomes-ingredientes.mjs';
import assert from 'node:assert/strict';
import {auditMenu} from '../analysis.mjs';
import {decodeMeals, nearbyMainConflicts, reviseMeals, validate} from '../generator.mjs';
import {createCycle} from '../frutas-analise.mjs';
import {auditJuices, createJuiceCycle, decodeJuice, encodeJuice, rows as juiceRows} from '../sucos-analise.mjs';
import {analyze, defaultDiet, dietOptions, publishedSnacks, readCycle, serializeCycle} from '../lanches-analise.mjs';
import {analyzeDesserts, createDesserts, decodeDesserts, encodeDesserts, referencesByDay} from '../sobremesas-analise.mjs';
import {dessertRecipe} from '../receitas-sobremesas.mjs';
import {sauceList} from '../molhos.mjs';
import {productionPanels} from '../producao-semanal.mjs';

const menu = reviseMeals();
assert.ok(validate(decodeMeals(menu)));
assert.deepEqual(reviseMeals(), menu);
const report = auditMenu(menu);
assert.equal(report.dailyChecks.filter(day => day.issues.length).length, 0);
assert.equal(report.nearbyMains.length, 0);
for (const [field, count] of [['dish', 56], ['side', 56], ['soup', 28]]) {
  assert.equal(report[field].distinct, count);
  assert.equal(new Set(menu.map(row => row[field]?.replace(/ \d+ g$/, '')).filter(Boolean)).size, count);
}
for (const cut of ['Lagarto', 'Coxão duro']) {
  assert.ok(menu.filter(row => row.cut === cut).length <= 1);
  assert.deepEqual(nearbyMainConflicts({cut}, {cut}, 6), [cut]);
}
assert.deepEqual(nearbyMainConflicts({cut:'Patinho em iscas'}, {cut:'Patinho em iscas'}, 2), ['Patinho em iscas']);
assert.deepEqual(nearbyMainConflicts(
  {cut:'Lagarto', mainSauce:'Molhos escuros'},
  {cut:'Coxão duro', mainSauce:'Molhos escuros'},
  2
), ['Molhos escuros']);
for (let week = 0; week < 4; week++) {
  const meals = menu.slice(week * 14, week * 14 + 14);
  const groups = new Map(productionPanels(meals).flat().map(({title, entries}) => [title, entries]));
  const labels = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
  for (const [slot, meal] of meals.entries()) {
    const call = labels[Math.floor(slot / 2)] + (meal.meal === 'almoco' ? ' A' : ' J');
    for (const [field, title] of [
      ['dish', 'Pratos principais'], ['sub', 'Substituições'], ['side', 'Guarnições'],
      ['soup', 'Sopas'], ['rice', 'Acompanhamentos'], ['beans', 'Acompanhamentos']
    ]) {
      for (const option of meal[field]?.split(' / ') ?? []) {
        const name = nomesDeProducao(option.replace(/\s+\d+\s*g\b/gi, '').trim());
        const entry = groups.get(title).find(recipe => recipe.dish === name && recipe.uses.includes(call));
        assert.ok(entry?.products, name + ' · ' + call);
        assert.doesNotMatch(entry.products, /confirmar|couve-manteiga zero lactose|\d+\s*g\b/i);
        assert.equal(new Set(entry.products.toLowerCase().split(', ')).size, entry.products.split(', ').length);
      }
    }
  }
  assert.ok(meals.filter(row => row.mainSauce).length <= 7);
  assert.ok(sauceList(meals).every(row => !row.name.includes('confirmar')));
  assert.ok(sauceList(meals).every(row => !/\b(?:creme de leite|leite(?! de coco)|manteiga|muçarela|parmesão)(?! zero lactose)\b/iu.test(row.products)));
}

const italian = productionPanels(menu.slice(0, 14)).flat()
  .find(group => group.title === 'Pratos principais').entries.find(entry => entry.dish === 'Sobrecoxa à italiana');
assert.deepEqual(italian.uses, ['Seg J']);
assert.equal(italian.products, 'Sobrecoxa, tomate, cebola, alho, manjericão, orégano, azeite, sal');

const aliases = 'Batata-baroa (mandioquinha)';
assert.equal(nomesDeProducao('Mandioquinha'), aliases);
assert.equal(nomesDeProducao(aliases), aliases);
assert.equal(nomesDeProducao('Batata baroa (mandioquinha)'), aliases);
assert.equal(nomesDeProducao('Purê de batata inglesa e baroa'), 'Purê de batata inglesa e batata-baroa (mandioquinha)');
assert.equal(nomesDeProducao('Mandioca e batata inglesa'), 'Mandioca e batata inglesa');
const patinho = productionPanels(menu.slice(0, 14)).flat().flatMap(group => group.entries)
  .find(entry => /patinho em cubos ensopado/i.test(entry.dish));
assert.match(patinho.dish, /batata-baroa \(mandioquinha\)/);
assert.match(patinho.products, /batata-baroa \(mandioquinha\)/);

const snacks = readCycle(serializeCycle(publishedSnacks()));
assert.ok(snacks.every(day => day.entries.size === dietOptions.length));
assert.ok(snacks.every(day => [...day.entries.values()].every(entry => !/arroz[- ]doce|pamonha/i.test(entry.title))));
const snackReport = analyze(snacks, defaultDiet);
assert.equal(snackReport.distinct, 28);
assert.equal(snackReport.adjacent.length, 0);
assert.equal(snackReport.nearby.length, 0);

const fruits = createCycle();
const juices = createJuiceCycle(fruits);
const juiceAudit = auditJuices(juices, 'all', 'all', null, fruits);
assert.ok(decodeJuice(encodeJuice(juices)));
assert.equal(juiceAudit.mixes, 0);
assert.equal(juiceAudit.sameDay.length, 0);
assert.equal(juiceAudit.adjacent.length, 0);
assert.equal(juiceAudit.crossFruit.length, 0);
assert.equal(juiceAudit.short.filter(({day,before}) => (day - before + 28) % 28 === 2).length, 0);
for (const row of juiceAudit.weeklyRows) assert.equal(row.distinct, row.target);
for (const track of ['lax', 'option', 'irc', 'vit']) {
  const row = juiceRows.findIndex(offer => offer.period === 0 && offer.track === track);
  for (let week = 0; week < 4; week++) assert.equal(new Set(juices[row].slice(week*7, week*7+7).map(item => item.key)).size, 7);
}
const outdated = encodeJuice(juices);
outdated[0][3] = outdated[0][0];
assert.equal(decodeJuice(outdated), null);
const references = referencesByDay(fruits, juices);
const desserts = createDesserts(references);
const dessertReport = analyzeDesserts(desserts, references);
assert.equal(dessertReport.distinct, 28);
assert.equal(dessertReport.cross.length, 0);
assert.equal(dessertReport.adjacent.length, 0);
assert.equal(dessertReport.nearby.length, 0);
assert.ok(desserts.every(dessert => !/arroz[- ]doce|pamonha/i.test(dessert.label) && dessertRecipe(dessert.label)));
assert.equal(decodeDesserts(['Pamonha de colher', ...encodeDesserts(desserts).slice(1)]), null);
console.log('As quatro semanas passaram nas verificações de variedade, ingredientes, dietas e receitas.');
