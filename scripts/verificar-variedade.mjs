import assert from 'node:assert/strict';
import {auditMenu} from '../analysis.mjs';
import {decodeMeals, nearbyMainConflicts, reviseMeals, validate} from '../generator.mjs';
import {createCycle} from '../frutas-analise.mjs';
import {createJuiceCycle} from '../sucos-analise.mjs';
import {analyze, defaultDiet, dietOptions, publishedSnacks, readCycle, serializeCycle} from '../lanches-analise.mjs';
import {analyzeDesserts, createDesserts, decodeDesserts, encodeDesserts, referencesByDay} from '../sobremesas-analise.mjs';
import {dessertRecipe} from '../receitas-sobremesas.mjs';
import {sauceList} from '../molhos.mjs';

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
  assert.ok(meals.filter(row => row.mainSauce).length <= 7);
  assert.ok(sauceList(meals).every(row => !row.name.includes('confirmar')));
  assert.ok(sauceList(meals).every(row => !/\b(?:creme de leite|leite(?! de coco)|manteiga|muçarela|parmesão)(?! zero lactose)\b/iu.test(row.products)));
}

const snacks = readCycle(serializeCycle(publishedSnacks()));
assert.ok(snacks.every(day => day.entries.size === dietOptions.length));
assert.ok(snacks.every(day => [...day.entries.values()].every(entry => !/arroz[- ]doce|pamonha/i.test(entry.title))));
const snackReport = analyze(snacks, defaultDiet);
assert.equal(snackReport.distinct, 28);
assert.equal(snackReport.adjacent.length, 0);
assert.equal(snackReport.nearby.length, 0);

const fruits = createCycle();
const references = referencesByDay(fruits, createJuiceCycle(fruits));
const desserts = createDesserts(references);
const dessertReport = analyzeDesserts(desserts, references);
assert.equal(dessertReport.distinct, 28);
assert.equal(dessertReport.cross.length, 0);
assert.equal(dessertReport.adjacent.length, 0);
assert.equal(dessertReport.nearby.length, 0);
assert.ok(desserts.every(dessert => !/arroz[- ]doce|pamonha/i.test(dessert.label) && dessertRecipe(dessert.label)));
assert.equal(decodeDesserts(['Pamonha de colher', ...encodeDesserts(desserts).slice(1)]), null);
console.log('As quatro semanas passaram nas verificações de variedade, ingredientes, dietas e receitas.');
