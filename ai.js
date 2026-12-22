const EvolutionaryAI = (() => {
  'use strict';

  function clamp(value, min = 0, max = 1) {
    return Math.max(min, Math.min(max, value));
  }

  function createProfile(id = 'ally', role = 'dps') {
    return {
      id,
      generation: 1,
      experience: 0,
      fitness: 0,
      role,
      aggression: 0.5,
      accuracy: 0.5,
      support: 0.5,
      mobility: 0.5,
      memory: { range: 3, accuracy: 0.5, camping: 0, health: 1 },
      history: []
    };
  }

  function observe(profile, sample = {}) {
    if (!profile) return;
    const blend = (key, value, max = 1) => {
      if (!Number.isFinite(value)) return;
      profile.memory[key] += (clamp(value, 0, max) - profile.memory[key]) * 0.25;
    };
    blend('range', sample.range, 20);
    blend('accuracy', sample.accuracy);
    blend('camping', sample.camping);
    blend('health', sample.health);
  }

  function chooseRole(profile, sample) {
    if (!profile) return 'dps';
    sample = sample || profile.memory;
    const health = Number.isFinite(sample.health) ? sample.health : profile.memory.health;
    const accuracy = Number.isFinite(sample.accuracy) ? sample.accuracy : profile.memory.accuracy;
    const camping = Number.isFinite(sample.camping) ? sample.camping : profile.memory.camping;
    if (health < 0.35 || profile.support >= 0.72) return 'healer';
    if (camping >= 0.45 || profile.aggression >= 0.72) return 'dps';
    if (accuracy >= 0.65 || profile.accuracy >= 0.72) return 'tank';
    return profile.role || 'dps';
  }

  function evolve(profile, outcome = {}, random = Math.random) {
    if (!profile) return null;
    const kills = Math.max(0, Number.isFinite(outcome.kills) ? outcome.kills : 0);
    const health = clamp(Number.isFinite(outcome.health) ? outcome.health : profile.memory.health);
    const accuracy = clamp(Number.isFinite(outcome.accuracy) ? outcome.accuracy : profile.memory.accuracy);
    const camping = clamp(Number.isFinite(outcome.camping) ? outcome.camping : profile.memory.camping);
    const performance = clamp(0.5 + (health - 0.5) * 0.5 + Math.min(kills, 10) * 0.03 + (accuracy - 0.5) * 0.2 - camping * 0.1);
    const previous = {
      role: profile.role,
      aggression: profile.aggression,
      accuracy: profile.accuracy,
      support: profile.support,
      mobility: profile.mobility
    };
    profile.fitness = profile.fitness * 0.6 + performance * 0.4;
    profile.experience += 1 + kills * 0.1;
    const mutate = () => (random() - 0.5) * 0.16;
    profile.aggression = clamp(profile.aggression + mutate() + (performance - 0.5) * 0.12 - (health < 0.35 ? 0.15 : 0));
    profile.accuracy = clamp(profile.accuracy + mutate() + (performance - 0.5) * 0.1);
    profile.support = clamp(profile.support + mutate() + (health < 0.5 ? 0.15 : (performance - 0.5) * 0.05));
    profile.mobility = clamp(profile.mobility + mutate() + (camping >= 0.45 ? 0.12 : (performance - 0.5) * 0.05));
    profile.role = chooseRole(profile, { health, accuracy, camping });
    profile.generation += 1;
    profile.history.push({
      generation: profile.generation,
      role: profile.role,
      fitness: profile.fitness,
      aggression: profile.aggression,
      accuracy: profile.accuracy,
      support: profile.support,
      mobility: profile.mobility
    });
    if (profile.history.length > 8) profile.history.shift();
    return { generation: profile.generation, role: profile.role, previous, fitness: profile.fitness };
  }

  return { clamp, createProfile, observe, chooseRole, evolve };
})();
