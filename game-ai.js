const GameAI = (() => {
  'use strict';

  function clamp(value, min = 0, max = 1) {
    return Math.max(min, Math.min(max, value));
  }

  function createDirector() {
    return { difficulty: 0.5, spawnMultiplier: 1, healthMultiplier: 1, damageMultiplier: 1, eventMultiplier: 1 };
  }

  function updateDirector(director, sample = {}) {
    if (!director) return null;
    const health = clamp(Number.isFinite(sample.health) ? sample.health : 0.5);
    const accuracy = clamp(Number.isFinite(sample.accuracy) ? sample.accuracy : 0.5);
    const camping = clamp(Number.isFinite(sample.camping) ? sample.camping : 0);
    const kills = Math.max(0, Number.isFinite(sample.kills) ? sample.kills : 0);
    const performance = clamp(0.5 + (health - 0.5) * 0.5 + (accuracy - 0.5) * 0.2 + Math.min(kills, 10) * 0.02 - camping * 0.1);
    director.difficulty = clamp(director.difficulty * 0.8 + performance * 0.2);
    director.spawnMultiplier = 0.8 + director.difficulty * 0.4;
    director.healthMultiplier = 0.9 + director.difficulty * 0.2;
    director.damageMultiplier = 0.9 + director.difficulty * 0.2;
    director.eventMultiplier = 0.8 + director.difficulty * 0.4;
    return director;
  }

  function createLearner() {
    return { q: { aggressive: 0, defensive: 0, support: 0 }, lastAction: null, epsilon: 0.15 };
  }

  function chooseAction(learner, context = {}, random = Math.random) {
    if (!learner) return 'aggressive';
    const actions = ['aggressive', 'defensive', 'support'];
    const scores = {
      aggressive: (context.distance < 4 ? 0.25 : 0) + (context.playerHealth < 0.4 ? 0.15 : 0),
      defensive: (context.enemyHealth < 0.4 ? 0.25 : 0) + (context.playerHealth > 0.7 ? 0.1 : 0),
      support: (context.allyHealth < 0.6 ? 0.3 : 0) + (context.enemyCount > 2 ? 0.1 : 0)
    };
    let action;
    if (random() < learner.epsilon) {
      action = actions[Math.floor(random() * actions.length) % actions.length];
    } else {
      action = actions.reduce((best, key) => learner.q[key] + scores[key] > learner.q[best] + scores[best] ? key : best, actions[0]);
    }
    learner.lastAction = action;
    return action;
  }

  function learn(learner, reward) {
    if (!learner || !learner.lastAction) return;
    const value = clamp(Number.isFinite(reward) ? reward : 0, -1, 1);
    learner.q[learner.lastAction] += 0.2 * (value - learner.q[learner.lastAction]);
    learner.lastAction = null;
  }

  function createSquad() {
    const population = [
      { name: 'assaut', aggression: 0.8, accuracy: 0.5, support: 0.2, mobility: 0.8, fitness: 0 },
      { name: 'silence', aggression: 0.3, accuracy: 0.8, support: 0.4, mobility: 0.4, fitness: 0 },
      { name: 'garde', aggression: 0.4, accuracy: 0.5, support: 0.8, mobility: 0.3, fitness: 0 }
    ];
    return { generation: 1, population, active: population[0] };
  }

  function evolveSquad(squad, outcome = {}, random = Math.random) {
    if (!squad) return null;
    const health = clamp(Number.isFinite(outcome.health) ? outcome.health : 0.5);
    const accuracy = clamp(Number.isFinite(outcome.accuracy) ? outcome.accuracy : 0.5);
    const camping = clamp(Number.isFinite(outcome.camping) ? outcome.camping : 0);
    const kills = Math.max(0, Number.isFinite(outcome.kills) ? outcome.kills : 0);
    for (const strategy of squad.population) {
      const roleBonus = strategy.name === 'garde' && health < 0.4 ? 0.25 : strategy.name === 'silence' && accuracy > 0.65 ? 0.2 : strategy.name === 'assaut' && camping > 0.45 ? 0.2 : 0;
      const performance = clamp(0.3 + health * 0.3 + accuracy * 0.2 + Math.min(kills, 10) * 0.02 + roleBonus);
      strategy.fitness = strategy.fitness * 0.5 + performance * 0.5;
    }
    const ranked = [...squad.population].sort((a, b) => b.fitness - a.fitness);
    const parents = ranked.slice(0, 2);
    const next = [{ ...ranked[0] }, { ...ranked[1] || ranked[0] }];
    while (next.length < 3) {
      const a = parents[Math.floor(random() * parents.length) % parents.length];
      const b = parents[Math.floor(random() * parents.length) % parents.length];
      const blend = random();
      const mutate = () => (random() - 0.5) * 0.2;
      next.push({
        name: random() < 0.5 ? a.name : b.name,
        aggression: clamp(a.aggression + (b.aggression - a.aggression) * blend + mutate()),
        accuracy: clamp(a.accuracy + (b.accuracy - a.accuracy) * blend + mutate()),
        support: clamp(a.support + (b.support - a.support) * blend + mutate()),
        mobility: clamp(a.mobility + (b.mobility - a.mobility) * blend + mutate()),
        fitness: 0
      });
    }
    squad.population = next;
    squad.generation += 1;
    squad.active = next[0];
    return { generation: squad.generation, active: squad.active };
  }

  function chooseSpawnType(squad, random = Math.random) {
    const strategy = squad && squad.active ? squad.active : { aggression: 0.5, accuracy: 0.5, support: 0.5 };
    const weights = {
      soldier: 1,
      rusher: 0.2 + strategy.aggression,
      sniper: 0.1 + strategy.accuracy,
      tank: 0.1 + strategy.support
    };
    const entries = Object.entries(weights);
    const total = entries.reduce((sum, entry) => sum + entry[1], 0);
    let roll = random() * total;
    for (const [type, weight] of entries) {
      roll -= weight;
      if (roll <= 0) return type;
    }
    return 'soldier';
  }

  function findPath(map, start, goal) {
    if (!map.length || !map[0].length) return [];
    const key = (x, y) => `${x},${y}`;
    const inside = (x, y) => x >= 0 && y >= 0 && y < map.length && x < map[0].length;
    const walkable = (x, y) => inside(x, y) && map[y][x] === '.';
    if (!walkable(start.x, start.y) || !walkable(goal.x, goal.y)) return [];
    if (start.x === goal.x && start.y === goal.y) return [];
    const heuristic = (x, y) => Math.abs(x - goal.x) + Math.abs(y - goal.y);
    const open = [{ x: start.x, y: start.y, g: 0, f: heuristic(start.x, start.y) }];
    const cameFrom = new Map();
    const gScore = new Map([[key(start.x, start.y), 0]]);
    const closed = new Set();
    while (open.length) {
      let bestIndex = 0;
      for (let index = 1; index < open.length; index += 1) {
        if (open[index].f < open[bestIndex].f) bestIndex = index;
      }
      const current = open.splice(bestIndex, 1)[0];
      const currentKey = key(current.x, current.y);
      if (closed.has(currentKey)) continue;
      closed.add(currentKey);
      if (current.x === goal.x && current.y === goal.y) {
        const path = [];
        let cursor = currentKey;
        while (cursor !== key(start.x, start.y)) {
          const [x, y] = cursor.split(',').map(Number);
          path.unshift({ x, y });
          cursor = cameFrom.get(cursor);
          if (!cursor) return [];
        }
        return path;
      }
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const x = current.x + dx;
        const y = current.y + dy;
        if (!walkable(x, y)) continue;
        const nextKey = key(x, y);
        if (closed.has(nextKey)) continue;
        const tentative = current.g + 1;
        if (tentative >= (gScore.has(nextKey) ? gScore.get(nextKey) : Infinity)) continue;
        cameFrom.set(nextKey, currentKey);
        gScore.set(nextKey, tentative);
        open.push({ x, y, g: tentative, f: tentative + heuristic(x, y) });
      }
    }
    return [];
  }

  function predictPlayer(history, horizon = 0.5) {
    if (!history || !history.length) return null;
    const last = history[history.length - 1];
    if (history.length === 1) return { x: last.x, y: last.y };
    const previous = history[history.length - 2];
    const dt = Math.max(0.001, last.t - previous.t);
    const vx = Math.max(-5, Math.min(5, (last.x - previous.x) / dt));
    const vy = Math.max(-5, Math.min(5, (last.y - previous.y) / dt));
    return { x: last.x + vx * horizon, y: last.y + vy * horizon };
  }

  function updateBoss(boss, context = {}, dt = 0) {
    if (!boss) return null;
    if (!boss.ai) boss.ai = { phase: 1, timer: 0, attack: 'slam' };
    boss.ai.timer -= dt;
    if (boss.ai.timer > 0) return { changed: false, phase: boss.ai.phase, attack: boss.ai.attack };
    const health = clamp(Number.isFinite(context.health) ? context.health : 0.5);
    const phase = health < 0.35 ? 3 : health < 0.7 ? 2 : 1;
    const attack = phase === 3 ? 'rage' : phase === 2 ? 'volley' : 'slam';
    const changed = phase !== boss.ai.phase || attack !== boss.ai.attack;
    boss.ai.phase = phase;
    boss.ai.attack = attack;
    boss.ai.timer = phase === 3 ? 1.2 : 2;
    if (changed) {
      boss.damage = 25 + phase * 5;
      boss.cooldown = phase === 3 ? 0.8 : phase === 2 ? 1.4 : 2;
    }
    return { changed, phase, attack };
  }

  function generateNarrative(context = {}, random = Math.random) {
    const templates = [
      { title: 'Embuscade', text: context.camping >= 0.45 ? 'Ton campement a été repéré. Déplace-toi.' : 'Des mouvements suspects dans l’arène.' },
      { title: 'Souffle', text: context.health < 0.35 ? 'Ton équipe a besoin d’un soigneur.' : 'Les alliés se réorganisent.' },
      { title: 'Précision', text: context.accuracy >= 0.65 ? 'Tes tirs sont analysés. Change de position.' : 'Les ennemis ajustent leur visée.' }
    ];
    const index = context.camping >= 0.45 ? 0 : context.health < 0.35 ? 1 : context.accuracy >= 0.65 ? 2 : Math.floor(random() * templates.length) % templates.length;
    return templates[index];
  }

  function createContentAI() {
    return { lastId: null, serial: 0 };
  }

  function generateContent(context = {}, ai = createContentAI(), random = Math.random) {
    ai = ai || createContentAI();
    const templates = [
      { id: 'reinforcements', title: 'Renforts Director', text: 'L’IA a envoyé une escouade d’appoint.' },
      { id: 'treasure', title: 'Cache légendaire', text: 'Un coffre légendaire apparaît dans l’arène.' },
      { id: 'allyBoost', title: 'Synergie totale', text: 'Ton coéquipier reçoit un boost de dégâts.' },
      { id: 'blackout', title: 'Blackout tactique', text: 'L’arène s’obscurcit pendant 5 secondes.' },
      { id: 'bounty', title: 'Prime des chasseurs', text: 'Élimine 3 ennemis pour 300 points.' },
      { id: 'heal', title: 'Soin d’urgence', text: 'L’IA restaure 25 PV.' }
    ];
    let index;
    if (context.health < 0.35) index = 5;
    else if (context.camping >= 0.45) index = 0;
    else if (context.accuracy >= 0.65) index = 4;
    else index = Math.floor(random() * templates.length) % templates.length;
    if (templates[index].id === ai.lastId) index = (index + 1) % templates.length;
    ai.lastId = templates[index].id;
    ai.serial += 1;
    return { ...templates[index], serial: ai.serial };
  }

  return { clamp, createDirector, updateDirector, createLearner, chooseAction, learn, createSquad, evolveSquad, chooseSpawnType, findPath, predictPlayer, updateBoss, generateNarrative, createContentAI, generateContent };
})();
