const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

function loadGameAI() {
  const context = {};
  vm.createContext(context);
  const source = fs.readFileSync(path.join(__dirname, '..', 'game-ai.js'), 'utf8');
  vm.runInContext(`${source}\nglobalThis.GameAI = GameAI;`, context);
  return context.GameAI;
}

test('director adapte la difficulté et les multiplicateurs', () => {
  const ai = loadGameAI();
  const director = ai.createDirector();
  const difficulty = director.difficulty;
  ai.updateDirector(director, { health: 1, accuracy: 0.9, camping: 0, kills: 10 });
  assert.ok(director.difficulty > difficulty);
  assert.ok(director.spawnMultiplier >= 0.8 && director.spawnMultiplier <= 1.2);
  assert.ok(director.healthMultiplier >= 0.9 && director.healthMultiplier <= 1.1);
});

test('learner choisit une action et apprend depuis une récompense', () => {
  const ai = loadGameAI();
  const learner = ai.createLearner();
  const action = ai.chooseAction(learner, { distance: 2, playerHealth: 0.2, enemyHealth: 1, allyHealth: 1, enemyCount: 1 }, () => 0.5);
  assert.equal(action, 'aggressive');
  ai.learn(learner, 1);
  assert.ok(learner.q.aggressive > 0);
  assert.equal(learner.lastAction, null);
});

test('escouade génétique produit une nouvelle population bornée', () => {
  const ai = loadGameAI();
  const squad = ai.createSquad();
  const result = ai.evolveSquad(squad, { health: 0.2, accuracy: 0.5, camping: 0.8, kills: 0 }, () => 0.5);
  assert.equal(result.generation, 2);
  assert.equal(squad.population.length, 3);
  for (const strategy of squad.population) {
    for (const trait of ['aggression', 'accuracy', 'support', 'mobility']) {
      assert.ok(strategy[trait] >= 0 && strategy[trait] <= 1);
    }
  }
  assert.ok(['soldier', 'rusher', 'sniper', 'tank'].includes(ai.chooseSpawnType(squad, () => 0.5)));
});

test('A* trouve un chemin et réagit aux blocs destructibles', () => {
  const ai = loadGameAI();
  const map = [
    ['.', '.', '#', '.'],
    ['.', '#', '.', '.'],
    ['.', '.', '.', '.']
  ];
  const path = ai.findPath(map, { x: 0, y: 0 }, { x: 3, y: 0 });
  assert.ok(path.length > 0);
  assert.equal(path[path.length - 1].x, 3);
  assert.equal(path[path.length - 1].y, 0);
  const blocked = [['.', 'D', '.']];
  assert.equal(ai.findPath(blocked, { x: 0, y: 0 }, { x: 2, y: 0 }).length, 0);
  blocked[0][1] = '.';
  assert.equal(ai.findPath(blocked, { x: 0, y: 0 }, { x: 2, y: 0 }).length, 2);
});

test('prédiction prolonge la trajectoire du joueur', () => {
  const ai = loadGameAI();
  const prediction = ai.predictPlayer([{ x: 0, y: 0, t: 0 }, { x: 1, y: 0, t: 1 }], 0.5);
  assert.equal(prediction.x, 1.5);
  assert.equal(prediction.y, 0);
});

test('boss change de phase et d’attaque selon les PV du joueur', () => {
  const ai = loadGameAI();
  const boss = { ai: { phase: 1, timer: 0, attack: 'slam' }, damage: 30, cooldown: 0 };
  ai.updateBoss(boss, { health: 0.8 }, 0);
  const result = ai.updateBoss(boss, { health: 0.2 }, 3);
  assert.equal(result.phase, 3);
  assert.equal(result.attack, 'rage');
  assert.equal(result.changed, true);
  assert.equal(boss.damage, 40);
});

test('narrative génère des messages adaptés au style de jeu', () => {
  const ai = loadGameAI();
  assert.equal(ai.generateNarrative({ camping: 0.8 }, () => 0.5).title, 'Embuscade');
  assert.equal(ai.generateNarrative({ health: 0.2 }, () => 0.5).title, 'Souffle');
  assert.equal(ai.generateNarrative({ accuracy: 0.9 }, () => 0.5).title, 'Précision');
});

test('content AI génère du contenu varié sans répétition immédiate', () => {
  const ai = loadGameAI();
  const contentAI = ai.createContentAI();
  const first = ai.generateContent({}, contentAI, () => 0.5);
  const second = ai.generateContent({}, contentAI, () => 0.5);
  assert.equal(first.serial, 1);
  assert.equal(second.serial, 2);
  assert.notEqual(first.id, second.id);
});

test('content AI réagit aux besoins du joueur', () => {
  const ai = loadGameAI();
  const contentAI = ai.createContentAI();
  assert.equal(ai.generateContent({ health: 0.2 }, contentAI, () => 0.5).id, 'heal');
  assert.equal(ai.generateContent({ camping: 0.8 }, contentAI, () => 0.5).id, 'reinforcements');
  assert.equal(ai.generateContent({ accuracy: 0.9 }, contentAI, () => 0.5).id, 'bounty');
});
