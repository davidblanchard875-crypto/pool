const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function loadSpells() {
  const context = {};
  vm.createContext(context);
  const source = fs.readFileSync(path.join(__dirname, '..', 'spells.js'), 'utf8');
  vm.runInContext(source, context, { filename: 'spells.js' });
  return vm.runInContext('SpellSystem', context);
}

test('le grimoire contient exactement 10 000 000 000 000 combinaisons', () => {
  const spells = loadSpells();
  assert.equal(spells.count, 10000000000000);
  assert.equal(spells.generate(spells.count - 1).id, spells.count - 1);
  assert.throws(() => spells.generate(-1), /Index de sort invalide/);
  assert.throws(() => spells.generate(spells.count), /Index de sort invalide/);
});

test('la génération est déterministe et classe type, puissance et rareté', () => {
  const spells = loadSpells();
  const first = spells.generate(0);
  const again = spells.generate(0);
  assert.equal(first.id, again.id);
  assert.equal(first.name, again.name);
  assert.equal(first.type, 'fire');
  assert.equal(first.category, 'offense');
  assert.equal(first.categoryLabel, 'Offensive');
  assert.equal(first.powerRating, 1);
  assert.equal(first.rarity.rank, 0);
  const last = spells.generate(spells.count - 1);
  assert.equal(last.rarity.rank, 9);
  assert.equal(last.powerRating, 30);
  assert.equal(last.category, 'utility');
});

test('les identifiants générés sont uniques et le tirage est reproductible', () => {
  const spells = loadSpells();
  const ids = new Set();
  for (let index = 0; index < 100; index += 1) ids.add(spells.generate(index * 1000000000).id);
  assert.equal(ids.size, 100);
  const first = spells.randomSpell(() => 0.5);
  const second = spells.randomSpell(() => 0.5);
  assert.equal(first.id, second.id);
});

test('les sorts se trient par puissance, rareté et type', () => {
  const spells = loadSpells();
  const sample = [spells.generate(0), spells.generate(1), spells.generate(spells.count - 1)];
  const byPower = spells.sort(sample, 'power');
  assert.equal(byPower[0].id, spells.count - 1);
  const byRarity = spells.sort(sample, 'rarity');
  assert.equal(byRarity[0].rarity.rank, 9);
  const byType = spells.sort(sample, 'type');
  assert.ok(byType.every((spell, index) => index === 0 || byType[index - 1].categoryLabel.localeCompare(spell.categoryLabel) <= 0));
  const offense = spells.filter(sample, { category: 'offense' });
  assert.ok(offense.every(spell => spell.category === 'offense'));
  const diverse = spells.sample(25, 'rarity');
  assert.ok(new Set(diverse.map(spell => spell.rarity.rank)).size > 1);
  const powerful = spells.sample(25, 'power');
  assert.ok(powerful.every((spell, index) => index === 0 || powerful[index - 1].powerRating >= spell.powerRating));
});
