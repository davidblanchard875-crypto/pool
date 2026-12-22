const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.resolve(__dirname, '..');

function createBrowser(id) {
  const listeners = {};
  const elements = new Map();
  const canvas = {
    width: 0,
    height: 0,
    getContext: () => new Proxy({}, {
      get: (target, property) => target[property] || (() => {}),
      set: (target, property, value) => {
        target[property] = value;
        return true;
      }
    }),
    addEventListener: (name, handler) => { listeners[`canvas:${name}`] = handler; },
    requestPointerLock: () => {}
  };
  const document = {
    pointerLockElement: null,
    getElementById: elementId => {
      if (elementId === id) return canvas;
      if (!elements.has(elementId)) {
        elements.set(elementId, {
          style: {},
          classList: { toggle: () => {} },
          addEventListener: () => {}
        });
      }
      return elements.get(elementId);
    },
    querySelectorAll: () => [],
    addEventListener: () => {},
    exitPointerLock: () => {}
  };
  const context = {
    console,
    document,
    performance: { now: () => 0 },
    requestAnimationFrame: () => {},
    innerWidth: 800,
    innerHeight: 600,
    navigator: { getGamepads: () => [] },
    addEventListener: (name, handler) => { listeners[name] = handler; }
  };
  context.window = context;
  vm.createContext(context);
  return { context, listeners };
}

function runScript(context, file) {
  vm.runInContext(fs.readFileSync(path.join(root, file), 'utf8'), context, { filename: file });
}

function expose(source, names) {
  const marker = '  requestAnimationFrame(frame);\n})();';
  if (!source.includes(marker)) throw new Error('Point d’insertion du test introuvable');
  return source.replace(marker, `  globalThis.__test = { ${names} };\n${marker}`);
}

function createGame() {
  const { context, listeners } = createBrowser('game');
  for (const file of ['anticheat.js', 'arenas.js', 'weapons.js', 'ai.js', 'game-ai.js', 'spells.js', 'abilities.js']) runScript(context, file);
  const source = expose(
    fs.readFileSync(path.join(root, 'game.js'), 'utf8'),
    'state, resetGame, maxHealth, spawnBoss, useAbility, useSpecialAbility, unlockExclusiveSkill, unlockNextExclusiveSkill, abilityIds, cycleAbility, cycleSpell, cycleSpellSort, currentSpell, castSpell, applySpell, spellTargets, currentAbilityId, currentAbilityName, abilityRarity, abilityPower, teleportGhost, summonCreatures, updateSummons, throwGrenade, applyWeaponEffect, hackEnemies, damagePlayer, explodeAt, updateTraps, updateLoot, update, updateGrenades, updateEnemies, fireSingle, shoot, updateGamepad, updateDebris, render, setQuality, cycleQuality, updateQuality, resize, isLowQuality, nextArena, updateAbility, moveEnemyToward, spawnEnemy, applyGeneratedContent, spawnGeneratedContent, registerEnemyDeath, toggleClimb, updateClimb, updatePlayer, tryMove, getPlayerObservation, getAllyOutcome, getZBuffer: () => zBuffer, getArena: () => arena'
  );
  vm.runInContext(source, context, { filename: 'game.js' });
  return { api: context.__test, listeners, context };
}

function createPvp() {
  const { context, listeners } = createBrowser('pvp');
  const source = expose(
    fs.readFileSync(path.join(root, 'pvp.js'), 'utf8'),
    'state, reset, update, shoot, movePlayer'
  );
  vm.runInContext(source, context, { filename: 'pvp.js' });
  return { api: context.__test, listeners };
}

module.exports = { createGame, createPvp };
