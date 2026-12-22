const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

function loadAI() {
  const context = {};
  vm.createContext(context);
  const source = fs.readFileSync(path.join(__dirname, '..', 'ai.js'), 'utf8');
  vm.runInContext(`${source}\nglobalThis.EvolutionaryAI = EvolutionaryAI;`, context);
  return context.EvolutionaryAI;
}

test('observe adapte la mémoire du style de jeu', () => {
  const ai = loadAI();
  const profile = ai.createProfile('pool', 'dps');
  ai.observe(profile, { range: 10, accuracy: 0.9, camping: 0.8, health: 0.2 });
  assert.ok(profile.memory.range > 3);
  assert.ok(profile.memory.accuracy > 0.5);
  assert.ok(profile.memory.camping > 0);
  assert.ok(profile.memory.health < 1);
});

test('chooseRole réagit aux PV, au camping et à la précision', () => {
  const ai = loadAI();
  const profile = ai.createProfile('pool', 'dps');
  assert.equal(ai.chooseRole(null), 'dps');
  assert.equal(ai.chooseRole(profile, { health: 0.2, accuracy: 0.5, camping: 0 }), 'healer');
  assert.equal(ai.chooseRole(profile, { health: 1, accuracy: 0.5, camping: 0.8 }), 'dps');
  assert.equal(ai.chooseRole(profile, { health: 1, accuracy: 0.9, camping: 0 }), 'tank');
});

test('evolve corrige un profil lorsque le joueur est en difficulté', () => {
  const ai = loadAI();
  const profile = ai.createProfile('pool', 'dps');
  profile.aggression = 0.8;
  const result = ai.evolve(profile, { kills: 0, health: 0.2, accuracy: 0.4, camping: 0.8 }, () => 0.5);
  assert.equal(result.generation, 2);
  assert.equal(profile.role, 'healer');
  assert.ok(profile.support > 0.5);
  assert.ok(profile.aggression < 0.8);
  assert.equal(profile.history.length, 1);
});

test('evolve renforce un profil lors de bonnes performances', () => {
  const ai = loadAI();
  const profile = ai.createProfile('pool', 'dps');
  const aggression = profile.aggression;
  ai.evolve(profile, { kills: 10, health: 1, accuracy: 0.9, camping: 0 }, () => 0.5);
  assert.ok(profile.aggression > aggression);
  assert.equal(profile.generation, 2);
});

test('l’historique evolution reste borné', () => {
  const ai = loadAI();
  const profile = ai.createProfile('pool', 'dps');
  for (let generation = 0; generation < 10; generation += 1) {
    ai.evolve(profile, { kills: 1, health: 1, accuracy: 0.5, camping: 0 }, () => 0.5);
  }
  assert.equal(profile.generation, 11);
  assert.equal(profile.history.length, 8);
});
