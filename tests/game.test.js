const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const { createGame } = require('./helpers');

function press(game, key, repeat = false) {
  game.listeners.keydown({ key, repeat, isTrusted: true, preventDefault: () => {} });
}

function enemyAtPlayer(state, type = 'soldier') {
  return { x: state.posX, y: state.posY, hp: 100, cooldown: 0, type, speed: 0, damage: 30 };
}

function prepareOperator(api) {
  const { state } = api;
  state.character = 'pool';
  state.paused = false;
  state.gameOver = false;
  state.abilityCooldown = 0;
  state.ally = null;
  state.angle = 0;
  state.posX = 1.5;
  state.posY = 1.5;
  state.debris = [];
  state.demolitionFlash = 0;
  const arena = api.getArena();
  arena.map[1][2] = '.';
  return arena;
}

test('resetGame restaure un état neuf', () => {
  const { api } = createGame();
  const { state } = api;
  state.skillPoints = 3;
  state.nextSkillAt = 99;
  state.materials = 7;
  state.reputation = 30;
  state.faction = 'iron';
  api.resetGame();
  assert.equal(state.skillPoints, 0);
  assert.equal(state.nextSkillAt, 5);
  assert.equal(state.materials, 0);
  assert.equal(state.reputation, 0);
  assert.equal(state.faction, 'nexus');
  assert.equal(state.health, 100);
});

test('l’IA du coéquipier évolue entre les arènes', () => {
  const { api } = createGame();
  const { state } = api;
  state.allyKills = 4;
  state.health = 20;
  state.campTime = 10;
  state.roundShots = 10;
  state.roundHits = 5;
  const generation = state.allyAI.generation;
  api.nextArena();
  assert.equal(state.allyAI.generation, generation + 1);
  assert.equal(state.allyAI.history.length, 1);
  assert.match(state.message, /IA G/);
});

test('l’IA adapte le rôle du coéquipier pendant le round', () => {
  const { api } = createGame();
  const { state } = api;
  state.allyAI.memory.health = 0.2;
  state.ally.role = 'dps';
  state.allyObservationTimer = 999;
  state.allyRoleTimer = 0;
  api.updateAbility(0.016);
  assert.equal(state.ally.role, 'healer');
});

test('les ennemis utilisent A* et invalident leur chemin après mutation', () => {
  const game = createGame();
  const { state } = game.api;
  const arena = game.api.getArena();
  const enemy = { x: state.posX, y: state.posY, path: [], pathVersion: -1, pathGoal: '', pathTimer: 0 };
  const target = arena.enemySpawns[0];
  game.api.moveEnemyToward(enemy, target.x, target.y, 0.1, 0.016);
  assert.equal(enemy.pathVersion, state.mapVersion);
  const previousVersion = state.mapVersion;
  state.mapVersion += 1;
  game.api.moveEnemyToward(enemy, target.x, target.y, 0.1, 0.016);
  assert.equal(enemy.pathVersion, state.mapVersion);
  assert.notEqual(enemy.pathVersion, previousVersion);
});

test('le boss adapte sa phase pendant le combat', () => {
  const { api } = createGame();
  const { state } = api;
  state.health = 20;
  state.enemies = [{
    x: state.posX + 5,
    y: state.posY,
    hp: 600,
    maxHp: 600,
    cooldown: 99,
    type: 'boss',
    speed: 0.5,
    damage: 30,
    ai: { phase: 1, timer: 0, attack: 'slam' },
    path: [],
    pathVersion: -1,
    pathGoal: '',
    pathTimer: 0
  }];
  api.updateEnemies(0.016);
  assert.equal(state.enemies[0].ai.phase, 3);
  assert.match(state.message, /Boss phase 3/);
});

test('l’historique et les missions IA sont mis à jour', () => {
  const { api } = createGame();
  const { state } = api;
  state.characterSelect = false;
  state.paused = false;
  state.enemies = [];
  state.playerHistory = [];
  state.playerHistoryTimer = 0;
  state.narrativeTimer = 0;
  api.update(0.016);
  assert.equal(state.playerHistory.length, 1);
  assert.match(state.message, /Mission IA/);
});

test('la prime IA applique sa mission et paie sa récompense', () => {
  const { api } = createGame();
  const { state } = api;
  api.applyGeneratedContent({ id: 'bounty' });
  api.nextArena();
  assert.equal(state.bounty.remaining, 3);
  const scoreBeforeKills = state.score;
  for (let kill = 0; kill < 3; kill += 1) api.registerEnemyDeath({ x: 0, y: 0, type: 'soldier' });
  assert.equal(state.bounty, null);
  assert.equal(state.score, scoreBeforeKills + 600);
  assert.match(state.message, /Contenu IA terminé/);
});

test('le contenu IA est journalisé et visible', () => {
  const { api } = createGame();
  const { state } = api;
  api.spawnGeneratedContent();
  assert.equal(state.contentLog.length, 1);
  assert.match(state.message, /Contenu IA/);
  api.render();
  for (let content = 0; content < 10; content += 1) api.spawnGeneratedContent();
  assert.ok(state.contentLog.length <= 8);
});

test('les arènes contiennent des blocs destructibles', () => {
  const { api } = createGame();
  assert.ok(api.getArena().map.some(row => row.includes('D')));
});

test('POOL détruit les blocs D et crée des effets', () => {
  const { api } = createGame();
  const arena = prepareOperator(api);
  arena.map[1][3] = 'D';
  const mapVersion = api.state.mapVersion;
  api.useAbility();
  assert.equal(arena.map[1][3], '.');
  assert.ok(api.state.mapVersion > mapVersion);
  assert.ok(api.state.debris.length >= 14);
  assert.ok(api.state.demolitionFlash > 0);
  assert.match(api.state.message, /Opérateur POOL/);
  const particle = api.state.debris[0];
  const life = particle.life;
  api.updateDebris(0.1);
  assert.ok(particle.life < life);
  api.render();
});

test('le mode économique plafonne la résolution interne', () => {
  const game = createGame();
  game.context.innerWidth = 1920;
  game.context.innerHeight = 1080;
  game.api.setQuality('low');
  const canvas = game.context.document.getElementById('game');
  assert.ok(canvas.width <= 960);
  assert.ok(canvas.height <= 540);
  game.api.setQuality('high');
  assert.equal(canvas.width, 1920);
  assert.equal(canvas.height, 1080);
});

test('le mode automatique active l’économie après des frames lentes', () => {
  const game = createGame();
  game.context.innerWidth = 1920;
  game.context.innerHeight = 1080;
  game.api.setQuality('auto');
  for (let frame = 0; frame < 60; frame += 1) game.api.updateQuality(0.04);
  assert.equal(game.api.state.lowQuality, true);
  const canvas = game.context.document.getElementById('game');
  assert.ok(canvas.width <= 960);
  assert.ok(canvas.height <= 540);
  const fastGame = createGame();
  fastGame.api.setQuality('auto');
  for (let frame = 0; frame < 60; frame += 1) fastGame.api.updateQuality(1 / 60);
  assert.equal(fastGame.api.state.lowQuality, false);
});

test('K change la qualité même en pause', () => {
  const game = createGame();
  const { state } = game.api;
  state.characterSelect = false;
  state.paused = true;
  state.quality = 'auto';
  press(game, 'k');
  assert.equal(state.quality, 'high');
  press(game, 'k');
  assert.equal(state.quality, 'low');
  press(game, 'k');
  assert.equal(state.quality, 'auto');
});

test('le rendu haute résolution remplit tout le z-buffer', () => {
  const game = createGame();
  const canvas = game.context.document.getElementById('game');
  canvas.width = 1920;
  canvas.height = 1080;
  game.api.render();
  const buffer = game.api.getZBuffer();
  assert.equal(buffer.length, 1920);
  assert.ok(buffer.every(distance => Number.isFinite(distance)));
});

test('les murs solides ne sont pas détruits', () => {
  const { api } = createGame();
  const arena = prepareOperator(api);
  arena.map[1][3] = '#';
  api.useAbility();
  assert.equal(arena.map[1][3], '#');
});

test('les actions clavier sont ignorées en pause', () => {
  const game = createGame();
  const { state } = game.api;
  state.characterSelect = false;
  state.paused = true;
  state.mode = 'classique';
  press(game, 'm');
  assert.equal(state.mode, 'classique');
});

test('les actions manette sont ignorées en pause', () => {
  const game = createGame();
  const { state } = game.api;
  state.characterSelect = false;
  state.paused = true;
  state.gameOver = false;
  state.mode = 'classique';
  const pad = {
    mapping: 'standard',
    axes: [0, 0, 0, 0],
    buttons: Array.from({ length: 16 }, () => ({ pressed: false, value: 0 }))
  };
  pad.buttons[3] = { pressed: true, value: 1 };
  game.context.navigator.getGamepads = () => [pad];
  game.api.updateGamepad(0.016);
  assert.equal(state.mode, 'classique');
});

test('un boss au contact attaque le joueur', () => {
  const { api } = createGame();
  const { state } = api;
  state.paused = false;
  state.gameOver = false;
  state.health = 100;
  state.ally = null;
  state.enemies = [enemyAtPlayer(state, 'boss')];
  api.updateEnemies(0.016);
  assert.ok(state.health < 100);
});

test('un tir à bout portant touche un ennemi', () => {
  const { api } = createGame();
  const { state } = api;
  const enemy = enemyAtPlayer(state);
  state.enemies = [enemy];
  const result = api.fireSingle({ damage: 10, range: 5, pellets: 1 }, 0);
  assert.equal(result.hit, true);
  assert.ok(enemy.hp < 100);
});

test('une zone de feu retire immédiatement les ennemis morts', () => {
  const { api } = createGame();
  const { state } = api;
  state.activeGrenades = [];
  state.activeC4 = [];
  state.fireZones = [{ x: state.posX, y: state.posY, time: 5, radius: 2 }];
  state.enemies = [enemyAtPlayer(state)];
  state.enemies[0].hp = 1;
  state.kills = 0;
  state.loot = [];
  api.updateGrenades(0.1);
  assert.equal(state.enemies.length, 0);
  assert.equal(state.kills, 1);
  assert.equal(state.loot.length, 1);
});

test('les explosions attribuent le bonus des traîtres', () => {
  const { api } = createGame();
  const { state } = api;
  state.enemies = [enemyAtPlayer(state, 'traitor')];
  state.enemies[0].hp = 1;
  state.score = 0;
  state.kills = 0;
  state.loot = [];
  api.explodeAt(state.posX, state.posY, { explosion: 2, damage: 100 });
  assert.equal(state.score, 200);
  assert.equal(state.kills, 1);
});

test('la défaite arrête la mise à jour', () => {
  const { api } = createGame();
  const { state } = api;
  state.paused = false;
  state.gameOver = false;
  state.health = 10;
  state.enemies = [enemyAtPlayer(state)];
  state.enemies[0].damage = 1000;
  api.update(0.016);
  assert.equal(state.gameOver, true);
  assert.equal(state.paused, true);
});

test('l’escalade franchit les obstacles intérieurs et monte en altitude', () => {
  const { api } = createGame();
  const { state } = api;
  const arena = api.getArena();
  state.characterSelect = false;
  state.paused = false;
  state.gameOver = false;
  state.posX = 1.5;
  state.posY = 1.5;
  state.angle = 0;
  state.climbMode = true;
  state.keys = { w: true };
  arena.map[1][2] = '#';
  api.updateClimb(0.25);
  api.updatePlayer(0.2);
  assert.ok(state.posX >= 2);
  assert.equal(state.posZ, 1);
});

test('l’escalade ne permet pas de sortir de l’arène', () => {
  const { api } = createGame();
  const { state } = api;
  state.posX = 1.5;
  state.posY = 1.5;
  state.posZ = 1;
  state.climbMode = true;
  api.tryMove(-10, 0);
  assert.equal(state.posX, 1.5);
});

test('on peut tirer une arme pendant l’escalade au-dessus d’un mur', () => {
  const { api } = createGame();
  const { state } = api;
  const arena = api.getArena();
  state.characterSelect = false;
  state.paused = false;
  state.gameOver = false;
  state.posX = 1.5;
  state.posY = 1.5;
  state.posZ = 1;
  state.climbMode = true;
  state.angle = 0;
  state.loadout = ['swift9', 'pulse9'];
  state.currentSlot = 0;
  state.dualWield = false;
  state.reloading = 0;
  state.slotCooldown = [0, 0];
  arena.map[1][2] = '#';
  const enemy = { x: 3.5, y: 1.5, hp: 100, cooldown: 99, type: 'soldier', speed: 0, damage: 0 };
  state.enemies = [enemy];
  const ammo = state.ammoByWeapon.swift9;
  api.shoot();
  assert.ok(enemy.hp < 100);
  assert.equal(state.ammoByWeapon.swift9, ammo - 1);
});

test('L3 bascule l’escalade sur manette Windows', () => {
  const game = createGame();
  const { state } = game.api;
  state.characterSelect = false;
  state.paused = false;
  state.gameOver = false;
  const pad = {
    mapping: 'standard',
    axes: [0, 0, 0, 0],
    buttons: Array.from({ length: 16 }, () => ({ pressed: false, value: 0 }))
  };
  game.context.navigator.getGamepads = () => [pad];
  pad.buttons[10] = { pressed: true, value: 1 };
  game.api.updateGamepad(0.016);
  assert.equal(state.climbMode, true);
  pad.buttons[10] = { pressed: false, value: 0 };
  game.api.updateGamepad(0.016);
  pad.buttons[10] = { pressed: true, value: 1 };
  game.api.updateGamepad(0.016);
  assert.equal(state.climbMode, false);
});

test('les armes spéciales appliquent chaîne, gaz et piratage', () => {
  const { api } = createGame();
  const { state } = api;
  const source = { x: state.posX, y: state.posY, hp: 100 };
  const near = { x: source.x + 1, y: source.y, hp: 100 };
  state.enemies = [source, near];
  api.applyWeaponEffect({ effect: 'chain', damage: 20 }, { target: source, x: source.x, y: source.y });
  assert.ok(near.hp < 100);
  assert.ok(near.slowTimer > 0);
  state.gasZones = [];
  api.applyWeaponEffect({ effect: 'gas' }, { x: near.x, y: near.y });
  assert.equal(state.gasZones[0].type, 'toxic');
  const hacked = { x: near.x, y: near.y, hp: 100 };
  state.enemies = [hacked];
  api.applyWeaponEffect({ effect: 'hack' }, { x: hacked.x, y: hacked.y });
  assert.ok(hacked.hacked > 0);
});

test('les grenades toxiques et EMP créent leurs effets', () => {
  const { api } = createGame();
  const { state } = api;
  state.paused = false;
  state.gameOver = false;
  state.angle = 0;
  state.utility = 'toxic';
  state.utilityAmmo.toxic = 1;
  state.gasZones = [];
  api.throwGrenade();
  assert.equal(state.gasZones.length, 1);
  assert.equal(state.utilityAmmo.toxic, 0);
  const enemy = { x: state.posX + 1, y: state.posY, hp: 100 };
  state.enemies = [enemy];
  state.utility = 'emp';
  state.utilityAmmo.emp = 1;
  api.throwGrenade();
  assert.ok(enemy.hacked > 0);
  assert.ok(state.blackoutTimer > 0);
});

test('la grenade cluster explose en essaim', () => {
  const { api } = createGame();
  const { state } = api;
  state.paused = false;
  state.gameOver = false;
  state.utility = 'cluster';
  state.utilityAmmo.cluster = 1;
  state.activeGrenades = [];
  state.enemies = [];
  api.throwGrenade();
  assert.equal(state.activeGrenades.length, 1);
  state.activeGrenades[0].timer = 0;
  api.updateGrenades(0.1);
  assert.equal(state.activeGrenades.length, 0);
  assert.match(state.message, /Cluster/);
});

test('le Fantôme se téléporte à travers un mur', () => {
  const { api } = createGame();
  const { state } = api;
  const arena = api.getArena();
  state.character = 'ghost';
  state.abilityIndex = 0;
  state.paused = false;
  state.gameOver = false;
  state.abilityCooldown = 0;
  state.ally = null;
  state.posX = 1.5;
  state.posY = 1.5;
  state.angle = 0;
  arena.map[1][2] = '#';
  arena.map[1][3] = '.';
  arena.map[1][4] = '.';
  api.useAbility();
  assert.ok(state.posX > 2);
  assert.match(state.message, /Fantôme/);
});

test('le Magicien invoque des créatures qui attaquent', () => {
  const { api } = createGame();
  const { state } = api;
  state.character = 'magician';
  state.abilityIndex = 0;
  state.paused = false;
  state.gameOver = false;
  state.abilityCooldown = 0;
  state.ally = null;
  state.summons = [];
  state.enemies = [];
  api.useAbility();
  assert.equal(state.summons.length, 3);
  const summon = state.summons[0];
  const enemy = { x: summon.x, y: summon.y, hp: 100 };
  state.enemies = [enemy];
  api.updateSummons(0.1);
  assert.ok(enemy.hp < 100);
});

test('la rareté débloque les compétences puissantes selon le score', () => {
  const { api } = createGame();
  const { state } = api;
  state.score = 0;
  assert.ok(!api.abilityIds().includes('meteor'));
  state.score = 1500;
  assert.ok(api.abilityIds().includes('meteor'));
  assert.equal(api.abilityRarity('meteor'), 3);
  assert.equal(api.abilityPower('meteor'), 3);
});

test('les arbres exclusifs respectent les prérequis et le personnage', () => {
  const { api } = createGame();
  const { state } = api;
  state.character = 'pool';
  state.paused = false;
  state.gameOver = false;
  state.skillPoints = 6;
  state.exclusiveSkills = [];
  api.unlockExclusiveSkill(1);
  assert.ok(!state.exclusiveSkills.includes('pool_meteor'));
  api.unlockExclusiveSkill(0);
  assert.ok(state.exclusiveSkills.includes('pool_shock'));
  assert.equal(state.skillPoints, 5);
  api.unlockExclusiveSkill(1);
  assert.ok(state.exclusiveSkills.includes('pool_meteor'));
  assert.equal(state.skillPoints, 3);
  assert.ok(api.abilityIds().includes('pool_shock'));
  state.character = 'ghost';
  assert.ok(!api.abilityIds().includes('pool_shock'));
});

test('Aegis réduit les dégâts reçus', () => {
  const { api } = createGame();
  const { state } = api;
  state.health = 100;
  state.shieldTimer = 5;
  api.damagePlayer(10);
  assert.equal(state.health, 96.5);
});

test('les nœuds légendaires finaux se débloquent et ont un cooldown long', () => {
  const { api } = createGame();
  const { state } = api;
  state.character = 'ghost';
  state.paused = false;
  state.gameOver = false;
  state.skillPoints = 99;
  state.exclusiveSkills = [];
  state.ally = null;
  for (let index = 0; index < 5; index += 1) api.unlockExclusiveSkill(index);
  assert.ok(state.exclusiveSkills.includes('ghost_time'));
  assert.ok(state.exclusiveSkills.includes('ghost_swarm'));
  state.abilityIndex = api.abilityIds().indexOf('ghost_time');
  state.abilityCooldown = 0;
  const enemy = { x: state.posX + 1, y: state.posY, hp: 100 };
  state.enemies = [enemy];
  api.useAbility();
  assert.ok(enemy.hacked > 0);
  assert.ok(state.abilityCooldown > 10);
});

test('les sorts légendaires créent vide, essaim et bouclier', () => {
  const { api } = createGame();
  const { state } = api;
  state.gasZones = [];
  api.useSpecialAbility('voidSingularity', 3);
  assert.ok(state.gasZones.some(zone => zone.type === 'void'));
  state.summons = [];
  api.useSpecialAbility('spectralSwarm', 3);
  assert.equal(state.summons.length, 3);
  api.useSpecialAbility('solarAegis', 3);
  assert.ok(state.shieldTimer > 0);
});

test('Haste ne déclenche pas de faux positif anti-triche à basse FPS', () => {
  const game = createGame();
  const { api } = game;
  const { state } = api;
  state.characterSelect = false;
  state.character = 'gwaenosaure';
  state.paused = false;
  state.gameOver = false;
  state.enemies = [];
  state.keys = { w: true, shift: true };
  state.hasteTimer = 5;
  state.posX = 1.5;
  state.posY = 1.5;
  state.angle = 0;
  api.update(0.05);
  assert.ok(state.posX > 1.5);
  assert.equal(vm.runInContext('AntiCheat.getSuspicion()', game.context), 0);
});

test('les combinaisons manette ne déclenchent pas d’action à la relâche', () => {
  const game = createGame();
  const { api } = game;
  const { state } = api;
  state.characterSelect = false;
  state.paused = false;
  state.gameOver = false;
  state.skillPoints = 99;
  const pad = {
    mapping: 'standard',
    axes: [0, 0, 0, 0],
    buttons: Array.from({ length: 16 }, () => ({ pressed: false, value: 0 }))
  };
  game.context.navigator.getGamepads = () => [pad];
  pad.buttons[10] = { pressed: true, value: 1 };
  pad.buttons[11] = { pressed: true, value: 1 };
  api.updateGamepad(0.016);
  assert.equal(state.abilityIndex, 1);
  pad.buttons[11] = { pressed: false, value: 0 };
  api.updateGamepad(0.016);
  assert.equal(state.climbMode, false);
  assert.equal(state.dualWield, false);
  pad.buttons[10] = { pressed: false, value: 0 };
  api.updateGamepad(0.016);
  const slot = state.currentSlot;
  pad.buttons[14] = { pressed: true, value: 1 };
  pad.buttons[15] = { pressed: true, value: 1 };
  api.updateGamepad(0.016);
  pad.buttons[15] = { pressed: false, value: 0 };
  api.updateGamepad(0.016);
  assert.equal(state.currentSlot, slot);
});

test('les points de compétence suivent les kills totaux entre arènes', () => {
  const { api } = createGame();
  const { state } = api;
  state.paused = false;
  state.gameOver = false;
  state.enemies = [];
  state.totalKills = 0;
  state.nextSkillAt = 5;
  state.skillPoints = 0;
  for (let kill = 0; kill < 5; kill += 1) api.registerEnemyDeath({ x: 0, y: 0, type: 'soldier' });
  api.update(0.016);
  assert.equal(state.skillPoints, 1);
  api.nextArena();
  state.enemies = [];
  for (let kill = 0; kill < 5; kill += 1) api.registerEnemyDeath({ x: 0, y: 0, type: 'soldier' });
  api.update(0.016);
  assert.equal(state.skillPoints, 2);
  assert.equal(state.nextSkillAt, 15);
});

test('les PNG attaquent un joueur en hauteur sans le rendre invulnérable', () => {
  const { api } = createGame();
  const { state } = api;
  const arena = api.getArena();
  state.paused = false;
  state.gameOver = false;
  state.ally = null;
  state.posX = 2.5;
  state.posY = 1.5;
  state.posZ = 1;
  state.climbMode = true;
  state.health = 100;
  arena.map[1][2] = '#';
  state.enemies = [{
    x: 1.5, y: 1.5, hp: 100, maxHp: 100, cooldown: 0, type: 'soldier', speed: 0,
    damage: 30, path: [], pathVersion: -1, pathGoal: '', pathTimer: 0, flankSide: 1
  }];
  api.updateEnemies(0.016);
  assert.ok(state.health < 100);
});

test('les snipers peuvent contrer un joueur en hauteur', () => {
  const { api } = createGame();
  const { state } = api;
  const arena = api.getArena();
  state.paused = false;
  state.gameOver = false;
  state.ally = null;
  state.posX = 2.5;
  state.posY = 1.5;
  state.posZ = 1;
  state.climbMode = true;
  state.health = 100;
  state.angle = 0;
  arena.map[1][2] = '#';
  arena.map[1][3] = '#';
  state.enemies = [{
    x: 6.5, y: 1.5, hp: 100, maxHp: 100, cooldown: 0, type: 'sniper', speed: 0,
    damage: 30, path: [], pathVersion: -1, pathGoal: '', pathTimer: 0, flankSide: 1
  }];
  api.updateEnemies(0.016);
  assert.ok(state.health < 100);
});

test('le tir à travers un mur exige une altitude réelle', () => {
  const { api } = createGame();
  const { state } = api;
  const arena = api.getArena();
  state.posX = 1.5;
  state.posY = 1.5;
  state.posZ = 0;
  state.climbMode = true;
  state.angle = 0;
  arena.map[1][2] = '#';
  const enemy = { x: 3.5, y: 1.5, hp: 100 };
  state.enemies = [enemy];
  const weapon = { damage: 10, range: 5, pellets: 1 };
  assert.equal(api.fireSingle(weapon, 0).hit, false);
  state.posZ = 1;
  assert.equal(api.fireSingle(weapon, 0).hit, true);
});

test('le Magicien lance un sort classé avec son cooldown', () => {
  const { api } = createGame();
  const { state } = api;
  state.character = 'magician';
  state.characterSelect = false;
  state.paused = false;
  state.gameOver = false;
  state.spellIndex = 0;
  state.spellCooldown = 0;
  state.currentSpell = null;
  state.angle = 0;
  state.enemies = [{ x: state.posX + 2, y: state.posY, hp: 100 }];
  const spell = api.currentSpell();
  assert.equal(spell.categoryLabel, 'Offensive');
  assert.equal(spell.rarity.name, 'Commun');
  api.castSpell();
  assert.ok(state.spellCooldown > 0);
  assert.match(state.message, /Puissance/);
  assert.ok(state.enemies[0].hp < 100);
  api.updateAbility(1);
  assert.equal(state.spellCooldown, 0);
});

test('T et Y contrôlent le grimoire du Magicien', () => {
  const game = createGame();
  const { state } = game.api;
  state.character = 'magician';
  state.characterSelect = false;
  state.paused = false;
  state.gameOver = false;
  state.spellIndex = 0;
  state.spellCooldown = 0;
  press(game, 't');
  assert.notEqual(state.spellIndex, 0);
  press(game, 'u');
  assert.equal(state.spellSort, 'power');
  press(game, 'y');
  assert.ok(state.spellCooldown > 0);
});
