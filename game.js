(() => {
  'use strict';

  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const FOV = Math.PI / 3;
  const FOV_PLANE = Math.tan(FOV / 2);
  const GAME_MODES = ['elimination', 'survival', 'capture', 'extraction'];
  const CHARACTERS = {
    gwaenosaure: { name: 'Gwaenosaure', health: 80, speed: 1.2, damage: 1.1, utility: 3, portrait: 'characters/gwaenosaure.png' },
    'the-ironic-mask': { name: 'The Ironic Mask', health: 120, speed: 0.9, damage: 1.25, utility: 1, portrait: 'characters/the-ironic-mask.jpg' },
    pool: { name: 'POOL', health: 100, speed: 1, damage: 1, utility: 2, portrait: 'characters/pool.png' },
    ghost: { name: 'Fantôme', health: 90, speed: 1.15, damage: 1, utility: 2, portrait: 'characters/ghost.svg' },
    magician: { name: 'Magicien', health: 100, speed: 1, damage: 1.05, utility: 2, portrait: 'characters/magician.svg' }
  };
  const CHARACTER_ORDER = ['gwaenosaure', 'the-ironic-mask', 'pool', 'ghost', 'magician'];
  const CHARACTER_ABILITIES = { gwaenosaure: 'dash', 'the-ironic-mask': 'shield', pool: 'demolition', ghost: 'teleport', magician: 'summon' };
  const PRIMARY_ABILITY_NAMES = { dash: 'Dash Néon', shield: 'Bouclier', demolition: 'Démolition', teleport: 'Téléportation', summon: 'Invocation' };
  const PRIMARY_ABILITY_RARITY = { dash: 0, shield: 1, demolition: 2, teleport: 2, summon: 3 };
  const RARITIES = [
    { id: 'common', name: 'Commun', color: '#9aa0a6', multiplier: 1 },
    { id: 'rare', name: 'Rare', color: '#2b7ad9', multiplier: 1.5 },
    { id: 'epic', name: 'Épique', color: '#7a2bd4', multiplier: 2 },
    { id: 'legendary', name: 'Légendaire', color: '#ffd34d', multiplier: 3 }
  ];

  function rollRarity() {
    const roll = Math.random();
    if (roll < 0.05) return RARITIES[3];
    if (roll < 0.15) return RARITIES[2];
    if (roll < 0.4) return RARITIES[1];
    return RARITIES[0];
  }
  let map = [];
  let arena = null;
  const state = {
    posX: 2.5,
    posY: 2.5,
    posZ: 0,
    climbMode: false,
    angle: Math.PI / 2,
    health: 100,
    score: 0,
    wave: 1,
    enemies: [],
    keys: {},
    paused: true,
    gameOver: false,
    reloading: 0,
    slotCooldown: [0, 0],
    muzzle: 0,
    recoil: 0,
    message: '',
    messageTime: 0,
    spawnTimer: 0,
    lastTime: 0,
    arenaIndex: 0,
    mode: 'classique',
    mutationTimer: 6,
    monsterTimer: 10,
    matchTime: 120,
    eventTimer: 20,
    eventActive: null,
    eventTime: 0,
    trapBoost: 0,
    campCenterX: 2.5,
    campCenterY: 2.5,
    campTime: 0,
    campWarned: false,
    antiCheatLock: false,
    character: 'pool',
    characterSelect: true,
    characterIndex: 2,
    abilityCooldown: 0,
    abilityActive: 0,
    abilityIndex: 0,
    spellIndex: 0,
    spellSort: 'rarity',
    spellCooldown: 0,
    currentSpell: null,
    shieldTimer: 0,
    hasteTimer: 0,
    naniteTimer: 0,
    synergyActive: 0,
    damageBoost: 0,
    slowTimer: 0,
    malus: '',
    malusTimer: 0,
    skillPoints: 0,
    nextSkillAt: 5,
    skills: { vitality: 0, damage: 0, cooldown: 0 },
    exclusiveSkills: [],
    bonusHealth: 0,
    bonusDamage: 0,
    bonusCooldownReduction: 0,
    materials: 0,
    reputation: 0,
    reputationTier: 0,
    faction: 'nexus',
    blackoutTimer: 0,
    weaponStats: {},
    ally: null,
    allyAI: null,
    allyKills: 0,
    allyObservationTimer: 0,
    allyRoleTimer: 0,
    allyTraitorTimer: 30,
    summons: [],
    loot: [],
    matchLootTimer: 25,
    gameMode: 'elimination',
    loadout: ['pulse9', 'swift9'],
    currentSlot: 0,
    ammoByWeapon: {},
    utilityAmmo: makeUtilityAmmo(2),
    activeGrenades: [],
    gasZones: [],
    meleeCooldown: 0,
    kills: 0,
    totalKills: 0,
    roundShots: 0,
    roundHits: 0,
    objective: null,
    hotZone: null,
    hotZoneTimer: 30,
    unlocked: ['pulse9', 'swift9'],
    dualWield: false,
    utility: 'pulse',
    fireZones: [],
    activeC4: [],
    debris: [],
    demolitionFlash: 0,
    quality: 'auto',
    lowQuality: false,
    frameAverage: 0,
    qualityTimer: 0,
    director: null,
    enemySquad: null,
    enemyLearner: null,
    playerHistory: [],
    playerHistoryTimer: 0,
    aiTime: 0,
    utilityTimer: 0,
    directorTimer: 10,
    narrativeTimer: 25,
    mapVersion: 0,
    contentAI: null,
    contentLog: [],
    contentTimer: 30,
    activeContent: null,
    bounty: null
  };
  let zBuffer = [];
  let audioContext = null;
  const gamepadState = {
    moveX: 0,
    moveY: 0,
    run: false,
    climbHeld: false,
    abilityCycleHeld: false,
    treeHeld: false,
    shootHeld: false,
    reloadHeld: false,
    startHeld: false,
    modeHeld: false,
    grenadeHeld: false,
    meleeHeld: false,
    gameModeHeld: false,
    dpadHeld: false,
    dualHeld: false,
    utilityHeld: false,
    c4Held: false,
    characterDpadHeld: false,
    characterConfirmHeld: false,
    abilityHeld: false
  };
  const rainDrops = Array.from({ length: 80 }, () => ({ x: Math.random(), y: Math.random(), speed: 0.0005 + Math.random() * 0.001 }));

  function isWallCell(x, y) {
    if (!map.length || y < 0 || y >= map.length || x < 0 || x >= map[0].length) return true;
    return map[y][x] !== '.';
  }

  function canMove(x, y, radius = 0.2) {
    return !isWallCell(Math.floor(x - radius), Math.floor(y - radius)) &&
      !isWallCell(Math.floor(x + radius), Math.floor(y - radius)) &&
      !isWallCell(Math.floor(x - radius), Math.floor(y + radius)) &&
      !isWallCell(Math.floor(x + radius), Math.floor(y + radius));
  }

  function isBoundaryCell(x, y) {
    return !map.length || y <= 0 || y >= map.length - 1 || x <= 0 || x >= map[0].length - 1;
  }

  function isObstacleAt(x, y) {
    return !isBoundaryCell(x, y) && map[y][x] !== '.';
  }

  function canClimbMove(x, y, radius = 0.2) {
    return !isBoundaryCell(Math.floor(x - radius), Math.floor(y - radius)) &&
      !isBoundaryCell(Math.floor(x + radius), Math.floor(y - radius)) &&
      !isBoundaryCell(Math.floor(x - radius), Math.floor(y + radius)) &&
      !isBoundaryCell(Math.floor(x + radius), Math.floor(y + radius));
  }

  function nearestWalkableCell(x, y) {
    const centerX = Math.floor(x);
    const centerY = Math.floor(y);
    if (!isBoundaryCell(centerX, centerY) && map[centerY][centerX] === '.') return { x: centerX, y: centerY };
    for (let radius = 1; radius <= 3; radius += 1) {
      for (let dy = -radius; dy <= radius; dy += 1) {
        for (let dx = -radius; dx <= radius; dx += 1) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== radius) continue;
          const nextX = centerX + dx;
          const nextY = centerY + dy;
          if (!isBoundaryCell(nextX, nextY) && map[nextY][nextX] === '.') return { x: nextX, y: nextY };
        }
      }
    }
    return { x: centerX, y: centerY };
  }

  function moveEnemyToward(enemy, targetX, targetY, speed, dt) {
    const start = { x: Math.floor(enemy.x), y: Math.floor(enemy.y) };
    const elevatedTarget = state.posZ > 0.05;
    const goal = elevatedTarget ? nearestWalkableCell(targetX, targetY) : { x: Math.floor(targetX), y: Math.floor(targetY) };
    const fallbackX = elevatedTarget ? goal.x + 0.5 : targetX;
    const fallbackY = elevatedTarget ? goal.y + 0.5 : targetY;
    const goalKey = `${goal.x},${goal.y}`;
    enemy.pathTimer -= dt;
    if (!enemy.path || enemy.pathVersion !== state.mapVersion || enemy.pathGoal !== goalKey || enemy.pathTimer <= 0) {
      enemy.path = GameAI.findPath(map, start, goal);
      enemy.pathVersion = state.mapVersion;
      enemy.pathGoal = goalKey;
      enemy.pathTimer = (isLowQuality() ? 1.5 : 0.75) + Math.random() * 0.5;
    }
    let next = enemy.path[0];
    if (next && Math.hypot(next.x + 0.5 - enemy.x, next.y + 0.5 - enemy.y) < 0.15) {
      enemy.path.shift();
      next = enemy.path[0];
    }
    if (next) {
      const dx = next.x + 0.5 - enemy.x;
      const dy = next.y + 0.5 - enemy.y;
      const distance = Math.hypot(dx, dy) || 1;
      const step = Math.min(speed, distance);
      const moveX = dx / distance * step;
      const moveY = dy / distance * step;
      if (canMove(enemy.x + moveX, enemy.y)) enemy.x += moveX;
      if (canMove(enemy.x, enemy.y + moveY)) enemy.y += moveY;
      return;
    }
    const dx = fallbackX - enemy.x;
    const dy = fallbackY - enemy.y;
    const distance = Math.hypot(dx, dy);
    if (distance <= 0.001) return;
    const step = Math.min(speed, distance);
    const moveX = dx / distance * step;
    const moveY = dy / distance * step;
    if (canMove(enemy.x + moveX, enemy.y)) enemy.x += moveX;
    if (canMove(enemy.x, enemy.y + moveY)) enemy.y += moveY;
  }

  function spawnDebris(x, y, count = isLowQuality() ? 6 : 14) {
    for (let i = 0; i < count; i += 1) {
      const life = 0.45 + Math.random() * 0.45;
      state.debris.push({
        x,
        y,
        z: 0.15 + Math.random() * 0.65,
        vx: (Math.random() - 0.5) * 2.5,
        vy: (Math.random() - 0.5) * 2.5,
        vz: 1 + Math.random() * 2,
        life,
        maxLife: life,
        color: i % 3 === 0 ? '#ffd34d' : i % 3 === 1 ? '#ff2bd6' : '#00f0ff',
        size: 0.025 + Math.random() * 0.035
      });
    }
  }

  function updateDebris(dt) {
    state.demolitionFlash = Math.max(0, state.demolitionFlash - dt);
    const remaining = [];
    for (const particle of state.debris) {
      particle.life -= dt;
      if (particle.life <= 0) continue;
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.z += particle.vz * dt;
      particle.vz -= 5 * dt;
      if (particle.z < 0) {
        particle.z = 0;
        particle.vz = Math.abs(particle.vz) * 0.35;
      }
      remaining.push(particle);
    }
    state.debris = remaining;
  }

  function destroyDecor() {
    if (!map.length) return 0;
    const dirX = Math.cos(state.angle);
    const dirY = Math.sin(state.angle);
    let destroyed = 0;
    for (let distance = 0.5; distance <= 4; distance += 0.25) {
      const x = Math.floor(state.posX + dirX * distance);
      const y = Math.floor(state.posY + dirY * distance);
      if (x <= 0 || y <= 0 || x >= map[0].length - 1 || y >= map.length - 1) break;
      const cell = map[y][x];
      if (cell === '#') break;
      if (cell !== 'D') continue;
      map[y][x] = '.';
      state.mapVersion += 1;
      spawnDebris(x + 0.5, y + 0.5);
      destroyed += 1;
    }
    if (!destroyed) spawnDebris(state.posX + dirX * 1.5, state.posY + dirY * 1.5, isLowQuality() ? 3 : 5);
    return destroyed;
  }

  function castRay(rayX, rayY) {
    let mapX = Math.floor(state.posX);
    let mapY = Math.floor(state.posY);
    const deltaX = rayX === 0 ? Infinity : Math.abs(1 / rayX);
    const deltaY = rayY === 0 ? Infinity : Math.abs(1 / rayY);
    const stepX = rayX < 0 ? -1 : 1;
    const stepY = rayY < 0 ? -1 : 1;
    let sideDistX = rayX < 0 ? (state.posX - mapX) * deltaX : (mapX + 1 - state.posX) * deltaX;
    let sideDistY = rayY < 0 ? (state.posY - mapY) * deltaY : (mapY + 1 - state.posY) * deltaY;
    let side = 0;
    while (true) {
      if (sideDistX < sideDistY) {
        sideDistX += deltaX;
        mapX += stepX;
        side = 0;
      } else {
        sideDistY += deltaY;
        mapY += stepY;
        side = 1;
      }
      if (isWallCell(mapX, mapY)) {
        const distance = side === 0
          ? (mapX - state.posX + (1 - stepX) / 2) / rayX
          : (mapY - state.posY + (1 - stepY) / 2) / rayY;
        return { distance: Math.max(distance, 0.0001), side, cell: map[mapY][mapX] };
      }
    }
  }

  function normalizeAngle(angle) {
    while (angle > Math.PI) angle -= Math.PI * 2;
    while (angle < -Math.PI) angle += Math.PI * 2;
    return angle;
  }

  function playTone(frequency, duration, type = 'square') {
    try {
      audioContext = audioContext || new (window.AudioContext || window.webkitAudioContext)();
      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();
      oscillator.type = type;
      oscillator.frequency.value = frequency;
      gain.gain.value = 0.04;
      oscillator.connect(gain);
      gain.connect(audioContext.destination);
      oscillator.start();
      gain.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + duration);
      oscillator.stop(audioContext.currentTime + duration);
    } catch (error) {
      return;
    }
  }

  function makeUtilityAmmo(count) {
    const ammo = { c4: count };
    for (const type of UTILITY_TYPES) ammo[type] = count;
    return ammo;
  }

  function currentWeaponId() {
    return state.loadout[state.currentSlot];
  }

  function currentWeapon() {
    return WEAPONS[currentWeaponId()];
  }

  function currentUtilityName() {
    const spec = GRENADE_SPECS[state.utility];
    return spec ? spec.name : state.utility;
  }

  function maxHealth() {
    return CHARACTERS[state.character].health + state.bonusHealth + (state.faction === 'iron' ? 20 : 0);
  }

  function damagePlayer(amount) {
    state.health -= amount * (state.shieldTimer > 0 ? 0.35 : 1);
    if (state.health <= 0) endGame();
  }

  function checkUnlocks() {
    for (const [id, score] of Object.entries(WEAPON_UNLOCKS)) {
      if (state.score >= score && !state.unlocked.includes(id)) {
        state.unlocked.push(id);
        state.message = `Arme débloquée : ${WEAPONS[id].name}`;
        state.messageTime = 2;
      }
    }
  }

  function addScore(points) {
    state.score += points;
    checkUnlocks();
  }

  function getPlayerObservation() {
    const distances = state.enemies.map(enemy => Math.hypot(enemy.x - state.posX, enemy.y - state.posY));
    const range = distances.length ? distances.reduce((total, value) => total + value, 0) / distances.length : 3;
    return {
      range,
      accuracy: state.roundShots ? state.roundHits / state.roundShots : 0.5,
      camping: Math.min(1, state.campTime / 12),
      health: state.health / Math.max(1, maxHealth())
    };
  }

  function getAllyOutcome() {
    return { ...getPlayerObservation(), kills: state.allyKills };
  }

  function loadArena(index) {
    state.arenaIndex = ((index % ArenaSystem.count) + ArenaSystem.count) % ArenaSystem.count;
    arena = ArenaSystem.generate(state.arenaIndex);
    map = arena.map;
    if (!state.director) state.director = GameAI.createDirector();
    if (!state.enemySquad) state.enemySquad = GameAI.createSquad();
    if (!state.enemyLearner) state.enemyLearner = GameAI.createLearner();
    if (!state.contentAI) state.contentAI = GameAI.createContentAI();
    state.contentTimer = 30;
    state.activeContent = null;
    state.mapVersion += 1;
    state.playerHistory = [];
    state.playerHistoryTimer = 0;
    state.aiTime = 0;
    state.utilityTimer = 0;
    state.directorTimer = 10;
    state.narrativeTimer = 25;
    state.posX = arena.playerSpawn.x;
    state.posY = arena.playerSpawn.y;
    state.posZ = 0;
    state.climbMode = false;
    state.angle = 0;
    state.health = maxHealth();
    state.wave = 1;
    state.enemies = [];
    state.matchTime = 120;
    state.mutationTimer = 6;
    state.monsterTimer = 10;
    state.eventTimer = 20;
    state.eventActive = null;
    state.eventTime = 0;
    state.trapBoost = 0;
    state.campCenterX = state.posX;
    state.campCenterY = state.posY;
    state.campTime = 0;
    state.campWarned = false;
    state.reloading = 0;
    state.slotCooldown = [0, 0];
    state.spawnTimer = 0;
    state.currentSlot = 0;
    state.ammoByWeapon = {};
    state.weaponStats = {};
    for (const [id, weapon] of Object.entries(WEAPONS)) {
      state.ammoByWeapon[id] = weapon.ammo;
      state.weaponStats[id] = {
        damage: 0.8 + Math.random() * 0.5,
        rate: 0.8 + Math.random() * 0.4,
        range: 0.8 + Math.random() * 0.4
      };
    }
    const utilityCount = CHARACTERS[state.character].utility + (state.faction === 'void' ? 1 : 0);
    state.utilityAmmo = makeUtilityAmmo(utilityCount);
    state.activeGrenades = [];
    state.fireZones = [];
    state.gasZones = [];
    state.activeC4 = [];
    state.debris = [];
    state.demolitionFlash = 0;
    state.abilityCooldown = 0;
    state.abilityActive = 0;
    state.spellCooldown = 0;
    state.currentSpell = null;
    state.shieldTimer = 0;
    state.hasteTimer = 0;
    state.naniteTimer = 0;
    state.synergyActive = 0;
    state.damageBoost = 0;
    state.slowTimer = 0;
    state.malus = '';
    state.malusTimer = 0;
    const characterIndex = CHARACTER_ORDER.indexOf(state.character);
    const allyId = CHARACTER_ORDER[(characterIndex + 1) % CHARACTER_ORDER.length];
    const allyRoles = { gwaenosaure: 'dps', 'the-ironic-mask': 'tank', pool: 'healer', ghost: 'dps', magician: 'healer' };
    if (!state.allyAI || state.allyAI.id !== allyId) {
      state.allyAI = EvolutionaryAI.createProfile(allyId, allyRoles[allyId]);
    }
    state.ally = { id: allyId, role: EvolutionaryAI.chooseRole(state.allyAI), x: state.posX + 1, y: state.posY, cooldown: 0 };
    state.allyTraitorTimer = 30;
    state.summons = [];
    state.loot = [];
    state.matchLootTimer = 25;
    spawnMatchLoot();
    state.meleeCooldown = 0;
    state.kills = 0;
    state.allyKills = 0;
    state.allyObservationTimer = 0;
    state.allyRoleTimer = 0;
    state.roundShots = 0;
    state.roundHits = 0;
    state.objective = null;
    if (state.gameMode === 'capture' || state.gameMode === 'extraction') {
      const spawn = arena.enemySpawns[0] || arena.playerSpawn;
      state.objective = { x: spawn.x, y: spawn.y, progress: 0 };
    }
    state.hotZone = null;
    state.hotZoneTimer = 30;
    spawnWave();
    state.message = `Arène #${state.arenaIndex + 1}/${ArenaSystem.count}`;
    state.messageTime = 2;
  }

  function nextArena() {
    const accuracy = state.roundShots ? state.roundHits / state.roundShots : 0;
    const bonus = 200 + Math.floor(state.matchTime) * 2 + Math.floor(accuracy * 200) + state.kills * 50;
    let evolutionLabel = '';
    if (state.allyAI && state.ally) {
      const evolution = EvolutionaryAI.evolve(state.allyAI, getAllyOutcome());
      if (evolution) evolutionLabel = ` · IA G${evolution.generation} ${evolution.role}`;
    }
    const aiObservation = { ...getPlayerObservation(), kills: state.kills };
    if (state.director) GameAI.updateDirector(state.director, aiObservation);
    if (state.enemyLearner) {
      const reward = GameAI.clamp((aiObservation.health - 0.5) * 2 + Math.min(state.kills, 10) * 0.05 - aiObservation.camping * 0.2, -1, 1);
      GameAI.learn(state.enemyLearner, reward);
    }
    let squadLabel = '';
    if (state.enemySquad) {
      const squadEvolution = GameAI.evolveSquad(state.enemySquad, aiObservation);
      if (squadEvolution) squadLabel = ` · Escouade G${squadEvolution.generation}`;
    }
    addScore(bonus);
    loadArena(state.arenaIndex + 1);
    if (evolutionLabel && state.allyAI && state.ally) {
      evolutionLabel = ` · IA G${state.allyAI.generation} ${state.ally.role}`;
    }
    state.message = `Round terminé : +${bonus} points${evolutionLabel}${squadLabel}`;
    state.messageTime = 3;
  }

  function updateCharacterCards() {
    if (!document.querySelectorAll) return;
    document.querySelectorAll('.character-card').forEach((button, index) => {
      button.classList.toggle('selected', index === state.characterIndex);
    });
  }

  function selectCharacter(id) {
    if (!CHARACTERS[id]) return;
    state.character = id;
    state.characterIndex = CHARACTER_ORDER.indexOf(id);
    state.characterSelect = false;
    const overlay = document.getElementById('character-select');
    if (overlay) overlay.style.display = 'none';
    const hud = document.getElementById('hud-character');
    if (hud) hud.style.display = 'flex';
    const portrait = document.getElementById('hud-portrait');
    if (portrait) portrait.src = CHARACTERS[id].portrait;
    const name = document.getElementById('hud-character-name');
    if (name) name.textContent = CHARACTERS[id].name;
    resetGame();
    state.paused = false;
  }

  function openCharacterSelect() {
    state.characterSelect = true;
    state.paused = true;
    const overlay = document.getElementById('character-select');
    if (overlay) overlay.style.display = 'flex';
    updateCharacterCards();
    document.exitPointerLock();
  }

  function defaultUnlocked() {
    return Object.keys(WEAPON_UNLOCKS).filter(id => WEAPON_UNLOCKS[id] === 0);
  }

  function resetGame() {
    state.score = 0;
    state.gameOver = false;
    state.paused = false;
    state.antiCheatLock = false;
    state.frameAverage = 0;
    state.qualityTimer = 0;
    state.gameMode = 'elimination';
    state.mode = 'classique';
    state.faction = 'nexus';
    state.loadout = ['pulse9', 'swift9'];
    state.currentSlot = 0;
    state.unlocked = defaultUnlocked();
    state.dualWield = false;
    state.utility = 'pulse';
    state.skillPoints = 0;
    state.nextSkillAt = 5;
    state.totalKills = 0;
    state.skills = { vitality: 0, damage: 0, cooldown: 0 };
    state.exclusiveSkills = [];
    state.bonusHealth = 0;
    state.bonusDamage = 0;
    state.bonusCooldownReduction = 0;
    state.materials = 0;
    state.reputation = 0;
    state.reputationTier = 0;
    state.blackoutTimer = 0;
    state.allyAI = null;
    state.abilityIndex = 0;
    state.spellIndex = 0;
    state.spellSort = 'rarity';
    state.spellCooldown = 0;
    state.currentSpell = null;
    state.summons = [];
    state.allyKills = 0;
    state.allyObservationTimer = 0;
    state.allyRoleTimer = 0;
    state.director = GameAI.createDirector();
    state.enemySquad = GameAI.createSquad();
    state.enemyLearner = GameAI.createLearner();
    state.playerHistory = [];
    state.playerHistoryTimer = 0;
    state.aiTime = 0;
    state.utilityTimer = 0;
    state.directorTimer = 10;
    state.narrativeTimer = 25;
    state.mapVersion = 0;
    state.contentAI = GameAI.createContentAI();
    state.contentLog = [];
    state.contentTimer = 30;
    state.activeContent = null;
    state.bounty = null;
    AntiCheat.reset();
    loadArena(0);
  }

  function spawnEnemy() {
    if (!arena || !arena.enemySpawns.length) return;
    const director = state.director || GameAI.createDirector();
    let spawn = arena.enemySpawns[Math.floor(Math.random() * arena.enemySpawns.length)];
    const prediction = GameAI.predictPlayer(state.playerHistory, 0.5);
    if (director.difficulty > 0.65 && prediction && Math.random() < 0.25) {
      const candidates = arena.enemySpawns.filter(point => Math.hypot(point.x - prediction.x, point.y - prediction.y) < 5);
      if (candidates.length) spawn = candidates[Math.floor(Math.random() * candidates.length)];
    }
    let type = 'soldier';
    if (state.mode === 'mutation') type = 'monster';
    else if (state.enemySquad) type = GameAI.chooseSpawnType(state.enemySquad);
    else {
      const roll = Math.random();
      if (roll < 0.2) type = 'rusher';
      else if (roll < 0.35) type = 'tank';
      else if (roll < 0.5) type = 'sniper';
    }
    const stats = {
      soldier: { hp: 100, speed: null, damage: 10 },
      monster: { hp: 150, speed: 1.2, damage: 15 },
      rusher: { hp: 60, speed: 1.5, damage: 8 },
      tank: { hp: 200, speed: 0.5, damage: 20 },
      sniper: { hp: 80, speed: 0.4, damage: 25 }
    }[type];
    const strategy = state.enemySquad ? state.enemySquad.active : { aggression: 0.5, support: 0.5 };
    const maxHp = Math.round(stats.hp * director.healthMultiplier * (0.9 + strategy.support * 0.2));
    state.enemies.push({
      x: spawn.x,
      y: spawn.y,
      hp: maxHp,
      maxHp,
      cooldown: 0,
      type,
      speed: stats.speed,
      damage: stats.damage * director.damageMultiplier * (0.9 + strategy.aggression * 0.2),
      intent: 'aggressive',
      aiTimer: Math.random() * 0.5,
      path: [],
      pathVersion: -1,
      pathGoal: '',
      pathTimer: 0,
      flankSide: Math.random() < 0.5 ? -1 : 1
    });
  }

  function spawnBoss() {
    if (!arena || !arena.enemySpawns.length) return;
    const director = state.director || GameAI.createDirector();
    const spawn = arena.enemySpawns[Math.floor(Math.random() * arena.enemySpawns.length)];
    const maxHp = Math.round(600 * director.healthMultiplier);
    state.enemies.push({
      x: spawn.x,
      y: spawn.y,
      hp: maxHp,
      maxHp,
      cooldown: 0,
      type: 'boss',
      speed: 0.5,
      damage: 30 * director.damageMultiplier,
      ai: { phase: 1, timer: 0, attack: 'slam' },
      intent: 'aggressive',
      path: [],
      pathVersion: -1,
      pathGoal: '',
      pathTimer: 0,
      flankSide: 1
    });
    state.message = 'Boss arrivé !';
    state.messageTime = 3;
  }

  function spawnWave() {
    if (!arena) return;
    if (arena.enemySpawns.length && ((state.gameMode === 'elimination' && state.wave === 3) || (state.arenaIndex % 3 === 2 && state.wave === 1))) {
      spawnBoss();
      state.spawnTimer = 0;
      return;
    }
    const baseCount = state.mode === 'mutation' ? 1 + state.wave : 2 + state.wave;
    const count = Math.max(1, Math.min(arena.enemySpawns.length, Math.round(baseCount * (state.director ? state.director.spawnMultiplier : 1))));
    for (let i = 0; i < count; i += 1) spawnEnemy();
    state.spawnTimer = 0;
  }

  function endGame() {
    state.health = 0;
    state.gameOver = true;
    state.paused = true;
    document.exitPointerLock();
  }

  function tryMove(dx, dy) {
    const climbing = state.climbMode || state.posZ > 0.05;
    const canTraverse = climbing ? canClimbMove : canMove;
    if (canTraverse(state.posX + dx, state.posY)) state.posX += dx;
    if (canTraverse(state.posX, state.posY + dy)) state.posY += dy;
  }

  function toggleMode() {
    if (state.paused || state.gameOver) return;
    state.mode = state.mode === 'mutation' ? 'classique' : 'mutation';
    loadArena(state.arenaIndex);
    state.message = state.mode === 'mutation' ? 'Mode Mutation activé !' : 'Mode Classique activé !';
    state.messageTime = 2;
  }

  function mutateArena() {
    const size = map.length;
    const changes = 4 + Math.floor(Math.random() * 4);
    for (let i = 0; i < changes; i += 1) {
      const x = 1 + Math.floor(Math.random() * (size - 2));
      const y = 1 + Math.floor(Math.random() * (size - 2));
      if (Math.hypot(x + 0.5 - state.posX, y + 0.5 - state.posY) < 2) continue;
      if (state.enemies.some(enemy => Math.hypot(enemy.x - (x + 0.5), enemy.y - (y + 0.5)) < 1)) continue;
      const current = map[y][x];
      if (current === '.') map[y][x] = Math.random() < 0.5 ? '#' : 'S';
      else map[y][x] = '.';
    }
    arena.traps = [];
    for (let y = 1; y < size - 1; y += 1) {
      for (let x = 1; x < size - 1; x += 1) {
        if (map[y][x] === 'S' || map[y][x] === 'F') arena.traps.push({ x, y, type: map[y][x] });
      }
    }
    state.mapVersion += 1;
    state.message = 'Arène en mutation !';
    state.messageTime = 2;
  }

  function cycleFaction() {
    const factions = ['nexus', 'iron', 'void'];
    const index = factions.indexOf(state.faction);
    state.faction = factions[(index + 1) % factions.length];
    loadArena(state.arenaIndex);
    state.message = `Faction : ${state.faction}`;
    state.messageTime = 2;
  }

  function cycleGameMode() {
    if (state.paused || state.gameOver) return;
    const index = GAME_MODES.indexOf(state.gameMode);
    state.gameMode = GAME_MODES[(index + 1) % GAME_MODES.length];
    loadArena(state.arenaIndex);
    state.message = `Mode de jeu : ${state.gameMode}`;
    state.messageTime = 2;
  }

  function cycleLoadout(slot) {
    const available = LOADOUT_ORDER.filter(id => state.unlocked.includes(id));
    const current = state.loadout[slot];
    const index = available.indexOf(current);
    state.loadout[slot] = available[(index + 1) % available.length];
    state.currentSlot = slot;
    state.message = `Slot ${slot + 1} : ${WEAPONS[state.loadout[slot]].name}`;
    state.messageTime = 2;
  }

  function switchSlot() {
    if (state.paused || state.gameOver) return;
    state.currentSlot = state.currentSlot === 0 ? 1 : 0;
    state.message = `Arme active : ${currentWeapon().name}`;
    state.messageTime = 1.5;
  }

  function updateGamepad(dt) {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const pad = pads && pads[0];
    if (!pad) {
      gamepadState.moveX = 0;
      gamepadState.moveY = 0;
      gamepadState.run = false;
      gamepadState.climbHeld = false;
      gamepadState.abilityCycleHeld = false;
      gamepadState.treeHeld = false;
      gamepadState.shootHeld = false;
      gamepadState.reloadHeld = false;
      gamepadState.startHeld = false;
      gamepadState.modeHeld = false;
      gamepadState.grenadeHeld = false;
      gamepadState.meleeHeld = false;
      gamepadState.gameModeHeld = false;
      gamepadState.dpadHeld = false;
      gamepadState.dualHeld = false;
      gamepadState.utilityHeld = false;
      gamepadState.c4Held = false;
      gamepadState.characterDpadHeld = false;
      gamepadState.characterConfirmHeld = false;
      gamepadState.abilityHeld = false;
      return;
    }
    if (!AntiCheat.validateGamepad(pad)) {
      gamepadState.moveX = 0;
      gamepadState.moveY = 0;
      gamepadState.climbHeld = false;
      gamepadState.abilityCycleHeld = false;
      gamepadState.treeHeld = false;
      return;
    }
    if (state.characterSelect) {
      const left = Boolean(pad.buttons[14] && pad.buttons[14].pressed);
      const right = Boolean(pad.buttons[15] && pad.buttons[15].pressed);
      if ((left || right) && !gamepadState.characterDpadHeld) {
        state.characterIndex = (state.characterIndex + (right ? 1 : -1) + CHARACTER_ORDER.length) % CHARACTER_ORDER.length;
        updateCharacterCards();
      }
      gamepadState.characterDpadHeld = left || right;
      const confirm = Boolean(pad.buttons[0] && pad.buttons[0].pressed);
      if (confirm && !gamepadState.characterConfirmHeld) selectCharacter(CHARACTER_ORDER[state.characterIndex]);
      gamepadState.characterConfirmHeld = confirm;
      return;
    }
    const deadzone = 0.18;
    const leftX = Math.abs(pad.axes[0]) > deadzone ? pad.axes[0] : 0;
    const leftY = Math.abs(pad.axes[1]) > deadzone ? pad.axes[1] : 0;
    const rightX = Math.abs(pad.axes[2]) > deadzone ? pad.axes[2] : 0;
    gamepadState.moveX = leftX;
    gamepadState.moveY = leftY;
    gamepadState.run = Boolean(pad.buttons[10] && pad.buttons[10].pressed);
    const climbButton = Boolean(pad.buttons[10] && pad.buttons[10].pressed);
    const dualButton = Boolean(pad.buttons[11] && pad.buttons[11].pressed);
    const abilityCyclePressed = climbButton && dualButton;
    const abilityCycleActive = abilityCyclePressed || (gamepadState.abilityCycleHeld && (climbButton || dualButton));
    if (abilityCyclePressed && !gamepadState.abilityCycleHeld) {
      if (state.character === 'magician') cycleSpell();
      else cycleAbility();
    }
    gamepadState.abilityCycleHeld = abilityCycleActive;
    const climbPressed = climbButton && !dualButton && !abilityCycleActive;
    if (climbPressed && !gamepadState.climbHeld) toggleClimb();
    gamepadState.climbHeld = climbPressed;
    state.angle += rightX * dt * 2.8;
    const shootPressed = Boolean(
      (pad.buttons[0] && pad.buttons[0].pressed) ||
      (pad.buttons[5] && pad.buttons[5].pressed) ||
      (pad.buttons[7] && (pad.buttons[7].pressed || pad.buttons[7].value > 0.5))
    );
    if (shootPressed && !gamepadState.shootHeld) {
      if (state.gameOver) resetGame();
      else if (state.paused) state.paused = false;
    }
    if (shootPressed) shoot();
    gamepadState.shootHeld = shootPressed;
    const reloadPressed = Boolean(pad.buttons[1] && pad.buttons[1].pressed);
    if (reloadPressed && !gamepadState.reloadHeld) startReload();
    gamepadState.reloadHeld = reloadPressed;
    const startPressed = Boolean(pad.buttons[9] && pad.buttons[9].pressed);
    if (startPressed && !gamepadState.startHeld) {
      if (state.gameOver) resetGame();
      else {
        state.paused = !state.paused;
        if (state.paused) document.exitPointerLock();
      }
    }
    gamepadState.startHeld = startPressed;
    const modePressed = Boolean(pad.buttons[3] && pad.buttons[3].pressed);
    if (modePressed && !gamepadState.modeHeld) {
      if (state.character === 'magician') castSpell();
      else toggleMode();
    }
    gamepadState.modeHeld = modePressed;
    const grenadePressed = Boolean(pad.buttons[2] && pad.buttons[2].pressed);
    if (grenadePressed && !gamepadState.grenadeHeld) throwGrenade();
    gamepadState.grenadeHeld = grenadePressed;
    const meleePressed = Boolean(pad.buttons[4] && pad.buttons[4].pressed);
    if (meleePressed && !gamepadState.meleeHeld) melee();
    gamepadState.meleeHeld = meleePressed;
    const gameModePressed = Boolean(pad.buttons[8] && pad.buttons[8].pressed);
    if (gameModePressed && !gamepadState.gameModeHeld) cycleGameMode();
    gamepadState.gameModeHeld = gameModePressed;
    const treeLeft = Boolean(pad.buttons[14] && pad.buttons[14].pressed);
    const treeRight = Boolean(pad.buttons[15] && pad.buttons[15].pressed);
    const treePressed = treeLeft && treeRight;
    const treeActive = treePressed || (gamepadState.treeHeld && (treeLeft || treeRight));
    if (treePressed && !gamepadState.treeHeld) unlockNextExclusiveSkill();
    gamepadState.treeHeld = treeActive;
    const dpadPressed = (treeLeft || treeRight) && !treeActive;
    if (dpadPressed && !gamepadState.dpadHeld) switchSlot();
    gamepadState.dpadHeld = dpadPressed;
    const dualPressed = dualButton && !climbButton && !abilityCycleActive;
    if (dualPressed && !gamepadState.dualHeld) toggleDualWield();
    gamepadState.dualHeld = dualPressed;
    const utilityPressed = Boolean(pad.buttons[12] && pad.buttons[12].pressed);
    if (utilityPressed && !gamepadState.utilityHeld) cycleUtility();
    gamepadState.utilityHeld = utilityPressed;
    const c4Pressed = Boolean(pad.buttons[6] && pad.buttons[6].pressed);
    if (c4Pressed && !gamepadState.c4Held) placeC4();
    gamepadState.c4Held = c4Pressed;
    const abilityPressed = Boolean(pad.buttons[13] && pad.buttons[13].pressed);
    if (abilityPressed && !gamepadState.abilityHeld) useAbility();
    gamepadState.abilityHeld = abilityPressed;
  }

  function toggleClimb() {
    if (state.paused || state.gameOver) return;
    state.climbMode = !state.climbMode;
    state.message = state.climbMode
      ? 'Escalade activée : tu peux tirer pendant ta progression'
      : 'Escalade désactivée : descends sur une case libre';
    state.messageTime = 2;
  }

  function updateClimb(dt) {
    const overObstacle = isObstacleAt(Math.floor(state.posX), Math.floor(state.posY));
    const target = state.climbMode || overObstacle ? 1 : 0;
    const step = dt * 4;
    if (state.posZ < target) state.posZ = Math.min(target, state.posZ + step);
    else state.posZ = Math.max(target, state.posZ - step);
    if (state.posZ < 0.001) state.posZ = 0;
  }

  function updatePlayer(dt) {
    const keyboardForward = (state.keys.w || state.keys.arrowup ? 1 : 0) - (state.keys.s || state.keys.arrowdown ? 1 : 0);
    const keyboardStrafe = (state.keys.d || state.keys.arrowright ? 1 : 0) - (state.keys.a || state.keys.arrowleft ? 1 : 0);
    const forward = Math.max(-1, Math.min(1, keyboardForward - gamepadState.moveY));
    const strafe = Math.max(-1, Math.min(1, keyboardStrafe + gamepadState.moveX));
    if (!forward && !strafe) return;
    const length = Math.hypot(forward, strafe);
    const speed = (state.keys.shift || gamepadState.run ? 4 : 2.5) * CHARACTERS[state.character].speed * (state.slowTimer > 0 ? 0.6 : 1) * (state.hasteTimer > 0 ? 1.5 : 1) * dt / length;
    const dx = (Math.cos(state.angle) * forward + Math.cos(state.angle + Math.PI / 2) * strafe) * speed;
    const dy = (Math.sin(state.angle) * forward + Math.sin(state.angle + Math.PI / 2) * strafe) * speed;
    tryMove(dx, dy);
  }

  function startReload() {
    if (state.paused || state.reloading > 0 || state.gameOver) return;
    let needsReload = false;
    for (const slot of [0, 1]) {
      const id = state.loadout[slot];
      if (state.ammoByWeapon[id] < WEAPONS[id].ammo) needsReload = true;
    }
    if (needsReload) {
      state.reloading = 1.5;
      playTone(300, 0.08, 'triangle');
    }
  }

  function registerEnemyDeath(enemy) {
    dropLoot(enemy);
    state.kills += 1;
    state.totalKills += 1;
    if (enemy.type === 'traitor') {
      addScore(200);
      state.message = 'Traître éliminé !';
      state.messageTime = 2;
    } else addScore(100);
    if (state.bounty) {
      state.bounty.remaining -= 1;
      if (state.bounty.remaining <= 0) {
        const reward = state.bounty.reward;
        state.bounty = null;
        addScore(reward);
        state.message = `Contenu IA terminé : +${reward} points`;
        state.messageTime = 3;
      } else {
        state.message = `Prime IA : ${state.bounty.remaining} cible(s) restante(s)`;
        state.messageTime = 2;
      }
    }
  }

  function removeEnemy(enemy) {
    registerEnemyDeath(enemy);
    state.enemies = state.enemies.filter(item => item !== enemy);
  }

  function removeDeadEnemies() {
    const remaining = [];
    for (const enemy of state.enemies) {
      if (enemy.hp <= 0) registerEnemyDeath(enemy);
      else remaining.push(enemy);
    }
    state.enemies = remaining;
  }

  function fireSingle(weapon, offset) {
    const angle = state.angle + offset;
    const dirX = Math.cos(angle);
    const dirY = Math.sin(angle);
    let target = null;
    let targetDistance = Infinity;
    let perfect = false;
    for (const enemy of state.enemies) {
      const dx = enemy.x - state.posX;
      const dy = enemy.y - state.posY;
      const distance = Math.hypot(dx, dy);
      if (distance > weapon.range) continue;
      const pointBlank = distance < 0.001;
      const difference = pointBlank ? 0 : Math.abs(normalizeAngle(Math.atan2(dy, dx) - angle));
      if ((pointBlank || difference < Math.atan2(0.45, distance) + 0.02) && distance < targetDistance) {
        const wall = pointBlank || weapon.pierce || state.posZ > 0.65
          ? { distance: Infinity }
          : castRay(dx / distance, dy / distance);
        if (wall.distance > distance) {
          target = enemy;
          targetDistance = distance;
          perfect = pointBlank || difference < 0.005;
        }
      }
    }
    if (target && !weapon.explosion) {
      let damage = weapon.damage * CHARACTERS[state.character].damage * (state.damageBoost > 0 ? 1.5 : 1) * (1 + state.bonusDamage);
      if (weapon.critical && perfect) damage = weapon.critical * CHARACTERS[state.character].damage * (state.damageBoost > 0 ? 1.5 : 1) * (1 + state.bonusDamage);
      target.hp -= damage;
      if (weapon.knockback) {
        const dx = target.x - state.posX;
        const dy = target.y - state.posY;
        const distance = Math.hypot(dx, dy) || 1;
        const nextX = target.x + dx / distance * weapon.knockback;
        const nextY = target.y + dy / distance * weapon.knockback;
        if (canMove(nextX, target.y)) target.x = nextX;
        if (canMove(target.x, nextY)) target.y = nextY;
      }
      if (target.hp <= 0) removeEnemy(target);
    }
    if (target) return { hit: true, perfect, x: target.x, y: target.y, target };
    return { hit: false, perfect: false, x: state.posX + dirX * 5, y: state.posY + dirY * 5 };
  }

  function explodeAt(x, y, weapon, hurtPlayer = true) {
    const remaining = [];
    for (const enemy of state.enemies) {
      const distance = Math.hypot(enemy.x - x, enemy.y - y);
      if (distance <= weapon.explosion) enemy.hp -= weapon.damage * CHARACTERS[state.character].damage * (state.damageBoost > 0 ? 1.5 : 1) * (1 + state.bonusDamage) * (1 - distance / weapon.explosion * 0.5);
      if (enemy.hp > 0) remaining.push(enemy);
      else registerEnemyDeath(enemy);
    }
    state.enemies = remaining;
    const playerDistance = Math.hypot(state.posX - x, state.posY - y);
    if (hurtPlayer && playerDistance < weapon.explosion) damagePlayer(30 * (1 - playerDistance / weapon.explosion));
    playTone(80, 0.2, 'sawtooth');
    if (state.health <= 0) endGame();
  }

  function hackEnemies(x, y, radius, duration) {
    let count = 0;
    for (const enemy of state.enemies) {
      if (Math.hypot(enemy.x - x, enemy.y - y) <= radius) {
        enemy.hacked = Math.max(enemy.hacked || 0, duration);
        count += 1;
      }
    }
    state.message = count ? `Piratage : ${count} ennemi(s) neutralisé(s)` : 'Piratage : aucune cible';
    state.messageTime = 2;
    return count;
  }

  function applyWeaponEffect(weapon, result) {
    if (!weapon.effect || !result) return;
    const x = result.x;
    const y = result.y;
    if (weapon.effect === 'chain') {
      const source = result.target;
      if (!source) return;
      const targets = state.enemies
        .filter(enemy => enemy !== source && Math.hypot(enemy.x - source.x, enemy.y - source.y) < 4)
        .slice(0, 3);
      for (const enemy of targets) {
        enemy.hp -= weapon.damage * 0.45;
        enemy.slowTimer = Math.max(enemy.slowTimer || 0, 2);
      }
      if (targets.length) state.message = `Tesla : ${targets.length} chaîne(s) !`;
    } else if (weapon.effect === 'slow') {
      for (const enemy of state.enemies) {
        if (Math.hypot(enemy.x - x, enemy.y - y) < 2) enemy.slowTimer = Math.max(enemy.slowTimer || 0, 3);
      }
    } else if (weapon.effect === 'gas') {
      state.gasZones = state.gasZones || [];
      state.gasZones.push({ x, y, time: 4, radius: 1.8, type: 'toxic' });
    } else if (weapon.effect === 'sleep' || weapon.effect === 'blind' || weapon.effect === 'confetti') {
      const duration = weapon.effect === 'sleep' ? 4 : weapon.effect === 'confetti' ? 2 : 3;
      for (const enemy of state.enemies) {
        if (Math.hypot(enemy.x - x, enemy.y - y) < 2) enemy.blind = Math.max(enemy.blind || 0, duration);
      }
      if (weapon.effect === 'confetti') state.message = 'Poulet Rubber : confettis !';
    } else if (weapon.effect === 'hack' || weapon.effect === 'emp') {
      hackEnemies(x, y, weapon.effect === 'emp' ? 5 : 3, weapon.effect === 'emp' ? 5 : 4);
      if (weapon.effect === 'emp') state.blackoutTimer = Math.max(state.blackoutTimer, 2);
    } else if (weapon.effect === 'burn') {
      state.fireZones.push({ x, y, time: 3, radius: 1.2 });
    } else if (weapon.effect === 'cluster') {
      for (let i = 0; i < 5; i += 1) {
        const angle = Math.PI * 2 * i / 5;
        explodeAt(x + Math.cos(angle) * 1.2, y + Math.sin(angle) * 1.2, { explosion: 1.2, damage: weapon.damage * 0.35 });
      }
      state.message = 'Cluster Cupid : essaim explosif !';
    }
  }

  function fireSlot(slot) {
    if (state.paused || state.gameOver || state.reloading > 0 || state.slotCooldown[slot] > 0) return;
    const id = state.loadout[slot];
    const baseWeapon = WEAPONS[id];
    if (state.ammoByWeapon[id] <= 0) {
      startReload();
      return;
    }
    const stats = state.weaponStats[id] || { damage: 1, rate: 1, range: 1 };
    const weapon = {
      ...baseWeapon,
      damage: baseWeapon.damage * stats.damage,
      rate: baseWeapon.rate * stats.rate,
      range: baseWeapon.range * stats.range
    };
    state.slotCooldown[slot] = weapon.rate;
    state.muzzle = 0.06;
    state.recoil = 0.08;
    playTone(140, 0.06, 'square');
    let anyHit = false;
    let perfect = false;
    const pellets = weapon.pellets || 1;
    for (let i = 0; i < pellets; i += 1) {
      if (state.ammoByWeapon[id] <= 0) break;
      state.ammoByWeapon[id] -= 1;
      const result = fireSingle(weapon, (Math.random() - 0.5) * weapon.spread);
      if (result.hit) anyHit = true;
      if (result.perfect) perfect = true;
      if (weapon.explosion) explodeAt(result.x, result.y, weapon);
      applyWeaponEffect(weapon, result);
    }
    state.roundShots += 1;
    if (anyHit) state.roundHits += 1;
    AntiCheat.registerShot(anyHit, perfect);
    removeDeadEnemies();
  }

  function shoot() {
    if (state.dualWield) {
      fireSlot(0);
      fireSlot(1);
    } else fireSlot(state.currentSlot);
  }

  function toggleDualWield() {
    if (state.paused || state.gameOver) return;
    state.dualWield = !state.dualWield;
    state.message = state.dualWield ? 'Dual wield activé : deux armes !' : 'Dual wield désactivé';
    state.messageTime = 2;
  }

  function melee() {
    if (state.paused || state.gameOver || state.meleeCooldown > 0) return;
    state.meleeCooldown = 0.5;
    playTone(200, 0.05, 'triangle');
    let target = null;
    let bestDistance = Infinity;
    for (const enemy of state.enemies) {
      const dx = enemy.x - state.posX;
      const dy = enemy.y - state.posY;
      const distance = Math.hypot(dx, dy);
      const difference = Math.abs(normalizeAngle(Math.atan2(dy, dx) - state.angle));
      if (distance < 1.2 && difference < 0.6 && distance < bestDistance) {
        target = enemy;
        bestDistance = distance;
      }
    }
    if (target) {
      target.hp -= 50 * CHARACTERS[state.character].damage * (state.damageBoost > 0 ? 1.5 : 1) * (1 + state.bonusDamage);
      if (target.hp <= 0) {
        removeEnemy(target);
        const id = currentWeaponId();
        state.ammoByWeapon[id] = Math.min(WEAPONS[id].ammo, state.ammoByWeapon[id] + 5);
        state.message = 'Couteau : +5 munitions';
        state.messageTime = 1.5;
      }
    }
  }

  function cycleUtility() {
    if (state.paused || state.gameOver) return;
    const index = UTILITY_TYPES.indexOf(state.utility);
    state.utility = UTILITY_TYPES[(index + 1) % UTILITY_TYPES.length];
    state.message = `Utilitaire : ${currentUtilityName()}`;
    state.messageTime = 1.5;
  }

  function throwGrenade() {
    if (state.paused || state.gameOver) return;
    const type = state.utility;
    const spec = GRENADE_SPECS[type];
    if (!spec || state.utilityAmmo[type] <= 0) return;
    state.utilityAmmo[type] -= 1;
    let x = state.posX + Math.cos(state.angle) * 3;
    let y = state.posY + Math.sin(state.angle) * 3;
    if (!canMove(x, y)) {
      x = state.posX + Math.cos(state.angle);
      y = state.posY + Math.sin(state.angle);
    }
    if (type === 'flashbang') {
      for (const enemy of state.enemies) {
        if (Math.hypot(enemy.x - state.posX, enemy.y - state.posY) < spec.radius) enemy.blind = Math.max(enemy.blind || 0, spec.blind);
      }
      state.message = `${spec.name} : ennemis aveugles !`;
      state.messageTime = 2;
      return;
    }
    if (spec.zone === 'fire') {
      state.fireZones.push({ x, y, time: spec.time, radius: spec.radius });
      state.message = `${spec.name} : zone de feu !`;
      state.messageTime = 2;
      return;
    }
    if (spec.zone === 'toxic' || spec.zone === 'smoke') {
      state.gasZones = state.gasZones || [];
      state.gasZones.push({ x, y, time: spec.time, radius: spec.radius, type: spec.zone });
      state.message = `${spec.name} : zone ${spec.zone === 'toxic' ? 'toxique' : 'fumée'} !`;
      state.messageTime = 2;
      return;
    }
    if (type === 'emp') {
      const count = hackEnemies(state.posX, state.posY, spec.radius, spec.hack);
      state.blackoutTimer = Math.max(state.blackoutTimer, 2);
      state.message = `Grenade EMP : ${count} ennemi(s) piraté(s) !`;
      state.messageTime = 2;
      return;
    }
    const grenade = { x, y, timer: spec.timer, type, target: null };
    if (spec.target) {
      let best = null;
      let bestDifference = 0.2;
      for (const enemy of state.enemies) {
        const dx = enemy.x - state.posX;
        const dy = enemy.y - state.posY;
        const distance = Math.hypot(dx, dy);
        const difference = Math.abs(normalizeAngle(Math.atan2(dy, dx) - state.angle));
        if (distance < 8 && difference < bestDifference) {
          best = enemy;
          bestDifference = difference;
        }
      }
      if (best) {
        grenade.target = best;
        grenade.x = best.x;
        grenade.y = best.y;
      }
    }
    state.activeGrenades.push(grenade);
    state.message = `Grenade ${spec.name} lancée !`;
    state.messageTime = 1.5;
  }

  function placeC4() {
    if (state.paused || state.gameOver || state.utilityAmmo.c4 <= 0) return;
    state.utilityAmmo.c4 -= 1;
    state.activeC4.push({ x: state.posX, y: state.posY, timer: 3 });
    state.message = 'C4 posé : 3 secondes !';
    state.messageTime = 2;
  }

  function updateGrenades(dt) {
    const remaining = [];
    for (const grenade of state.activeGrenades) {
      grenade.timer -= dt;
      if (grenade.target && state.enemies.includes(grenade.target)) {
        grenade.x = grenade.target.x;
        grenade.y = grenade.target.y;
      }
      if (grenade.timer <= 0) {
        const spec = GRENADE_SPECS[grenade.type] || { name: grenade.type, damage: 80, radius: 2.5 };
        explodeAt(grenade.x, grenade.y, { explosion: spec.radius, damage: spec.damage });
        if (spec.cluster) {
          for (let i = 0; i < 5; i += 1) {
            const angle = Math.PI * 2 * i / 5;
            explodeAt(grenade.x + Math.cos(angle) * 1.2, grenade.y + Math.sin(angle) * 1.2, { explosion: 1.2, damage: 35 });
          }
        }
        if (spec.blind) {
          for (const enemy of state.enemies) {
            if (Math.hypot(enemy.x - grenade.x, enemy.y - grenade.y) < spec.radius) enemy.blind = Math.max(enemy.blind || 0, spec.blind);
          }
        }
        state.trapBoost = 5;
        state.message = `Grenade ${spec.name} explosée !`;
        state.messageTime = 2;
      } else remaining.push(grenade);
    }
    state.activeGrenades = remaining;
    const zones = [];
    for (const zone of state.fireZones) {
      zone.time -= dt;
      for (const enemy of state.enemies) {
        if (Math.hypot(enemy.x - zone.x, enemy.y - zone.y) < zone.radius) enemy.hp -= 20 * dt;
      }
      if (Math.hypot(state.posX - zone.x, state.posY - zone.y) < zone.radius) {
        damagePlayer(10 * dt);
      }
      if (zone.time > 0) zones.push(zone);
    }
    state.fireZones = zones;
    const gasZones = [];
    for (const zone of state.gasZones || []) {
      zone.time -= dt;
      for (const enemy of state.enemies) {
        if (Math.hypot(enemy.x - zone.x, enemy.y - zone.y) >= zone.radius) continue;
        if (zone.type === 'toxic') enemy.hp -= 14 * dt;
        else if (zone.type === 'void') {
          const dx = zone.x - enemy.x;
          const dy = zone.y - enemy.y;
          const distance = Math.hypot(dx, dy) || 1;
          const step = Math.min(2 * dt, distance);
          const nextX = enemy.x + dx / distance * step;
          const nextY = enemy.y + dy / distance * step;
          if (canMove(nextX, enemy.y)) enemy.x = nextX;
          if (canMove(enemy.x, nextY)) enemy.y = nextY;
          enemy.hp -= 10 * dt;
          enemy.slowTimer = Math.max(enemy.slowTimer || 0, 0.5);
        } else enemy.blind = Math.max(enemy.blind || 0, 0.6);
      }
      if (zone.time > 0) gasZones.push(zone);
    }
    state.gasZones = gasZones;
    if (state.gameOver) return;
    removeDeadEnemies();
    const c4Remaining = [];
    for (const c4 of state.activeC4) {
      c4.timer -= dt;
      if (c4.timer <= 0) {
        explodeAt(c4.x, c4.y, { explosion: 3, damage: 120 });
        state.message = 'C4 explosé !';
        state.messageTime = 2;
      } else c4Remaining.push(c4);
    }
    state.activeC4 = c4Remaining;
  }

  function craft() {
    if (state.materials < 3) {
      state.message = 'Crafting : il faut 3 matériaux';
      state.messageTime = 2;
      return;
    }
    state.materials -= 3;
    const roll = Math.random();
    if (roll < 0.25) {
      const id = LOADOUT_ORDER[Math.floor(Math.random() * LOADOUT_ORDER.length)];
      state.ammoByWeapon[id] = WEAPONS[id].ammo;
      if (!state.unlocked.includes(id)) state.unlocked.push(id);
      state.message = `Crafting : ${WEAPONS[id].name} !`;
    } else if (roll < 0.5) {
      for (const type of Object.keys(state.utilityAmmo)) state.utilityAmmo[type] += 1;
      state.message = 'Crafting : +1 utilitaire';
    } else if (roll < 0.75) {
      state.health = Math.min(maxHealth(), state.health + 30);
      state.message = 'Crafting : +30 PV';
    } else {
      addScore(150);
      state.message = 'Crafting : +150 points';
    }
    state.messageTime = 2;
  }

  function spendSkill(type) {
    if (state.skillPoints <= 0) return;
    state.skillPoints -= 1;
    state.skills[type] += 1;
    if (type === 'vitality') {
      state.bonusHealth += 10;
      state.health += 10;
    } else if (type === 'damage') state.bonusDamage += 0.05;
    else state.bonusCooldownReduction = Math.min(0.5, state.bonusCooldownReduction + 0.05);
    state.message = `Compétence ${type} niveau ${state.skills[type]}`;
    state.messageTime = 2;
  }

  function unlockExclusiveSkill(index) {
    if (state.paused || state.gameOver) return;
    const tree = CHARACTER_SKILL_TREE[state.character] || [];
    const node = tree[index];
    if (!node) return;
    state.exclusiveSkills = state.exclusiveSkills || [];
    if (state.exclusiveSkills.includes(node.id)) {
      state.message = `${node.name} est déjà débloqué`;
      state.messageTime = 2;
      return;
    }
    const previous = tree[index - 1];
    if (previous && !state.exclusiveSkills.includes(previous.id)) {
      state.message = `Arbre ${CHARACTERS[state.character].name} : débloquez d’abord ${previous.name}`;
      state.messageTime = 2;
      return;
    }
    if (state.skillPoints < node.cost) {
      state.message = `Arbre ${CHARACTERS[state.character].name} : ${node.cost} point(s) requis`;
      state.messageTime = 2;
      return;
    }
    state.skillPoints -= node.cost;
    state.exclusiveSkills.push(node.id);
    state.message = `Arbre ${CHARACTERS[state.character].name} : ${node.name} débloqué !`;
    state.messageTime = 3;
  }

  function unlockNextExclusiveSkill() {
    const tree = CHARACTER_SKILL_TREE[state.character] || [];
    const next = tree.findIndex(node => !(state.exclusiveSkills || []).includes(node.id));
    if (next >= 0) unlockExclusiveSkill(next);
  }

  function triggerEvent() {
    let event = arena.event;
    const roll = Math.random();
    if (roll < 0.15) event = 'blackout';
    else if (roll < 0.3) event = 'meteor';
    else if (roll < 0.45) event = 'tempete';
    state.eventActive = event;
    state.eventTime = 10;
    if (event === 'pieges') {
      state.trapBoost = 10;
      state.message = 'Pièges activés !';
    } else if (event === 'ennemis') {
      spawnEnemy();
      spawnEnemy();
      state.message = 'Ennemis bonus !';
    } else if (event === 'bonus') {
      state.health = Math.min(maxHealth(), state.health + 25);
      for (const id of Object.keys(WEAPONS)) state.ammoByWeapon[id] = WEAPONS[id].ammo;
      const utilityCount = CHARACTERS[state.character].utility + (state.faction === 'void' ? 1 : 0);
      state.utilityAmmo = makeUtilityAmmo(utilityCount);
      state.message = 'Bonus : vie, munitions et grenades !';
    } else if (event === 'blackout') {
      state.blackoutTimer = 5;
      state.message = 'Blackout !';
    } else if (event === 'meteor') {
      const spawn = arena.enemySpawns[Math.floor(Math.random() * arena.enemySpawns.length)];
      explodeAt(spawn.x, spawn.y, { explosion: 3, damage: 100 });
      state.message = 'Météore !';
    } else if (event === 'tempete') {
      state.trapBoost = 10;
      state.message = 'Tempête de pièges !';
    } else {
      state.message = 'Zone hostile : anti-campeur renforcé !';
    }
    state.messageTime = 2;
  }

  function updateTraps(dt) {
    for (const trap of arena.traps) {
      const distance = Math.hypot(state.posX - (trap.x + 0.5), state.posY - (trap.y + 0.5));
      if (distance < 1.3) {
        damagePlayer((state.trapBoost > 0 ? 18 : 8) * dt);
      }
    }
    if (state.gameOver) return;
    for (const enemy of state.enemies) {
      for (const trap of arena.traps) {
        if (Math.hypot(enemy.x - (trap.x + 0.5), enemy.y - (trap.y + 0.5)) < 1.1) enemy.hp -= 12 * dt;
      }
    }
    removeDeadEnemies();
  }

  function updateAntiCamp(dt) {
    const distance = Math.hypot(state.posX - state.campCenterX, state.posY - state.campCenterY);
    if (distance > 2) {
      state.campCenterX = state.posX;
      state.campCenterY = state.posY;
      state.campTime = 0;
      state.campWarned = false;
      return;
    }
    state.campTime += dt;
    if (state.campTime > 8) {
      if (!state.campWarned) {
        state.message = 'Anti-campeur : bouge !';
        state.messageTime = 2;
        state.campWarned = true;
      }
      damagePlayer((state.eventActive === 'zone' ? 10 : 5) * dt);
      if (state.campTime > 12) {
        spawnEnemy();
        state.message = 'Ennemi anti-campeur envoyé !';
        state.messageTime = 2;
        state.campTime = 0;
        state.campWarned = false;
        state.campCenterX = state.posX;
        state.campCenterY = state.posY;
      }
      if (state.health <= 0) endGame();
    }
  }

  function activateTraitor() {
    if (!state.ally) return;
    const traitorName = CHARACTERS[state.ally.id].name;
    state.enemies.push({
      x: state.ally.x,
      y: state.ally.y,
      hp: 150,
      cooldown: 0,
      type: 'traitor',
      speed: 1.2,
      damage: 20
    });
    state.ally = null;
    state.synergyActive = 0;
    const malusTypes = ['vie', 'score', 'munitions', 'ralentir', 'capacite'];
    const malus = malusTypes[Math.floor(Math.random() * malusTypes.length)];
    let malusMessage = '';
    if (malus === 'vie') {
      state.health = Math.max(1, state.health - 20);
      malusMessage = 'Malus : -20 PV';
    } else if (malus === 'score') {
      state.score = Math.max(0, state.score - 100);
      malusMessage = 'Malus : -100 points';
    } else if (malus === 'munitions') {
      const id = currentWeaponId();
      state.ammoByWeapon[id] = Math.max(0, state.ammoByWeapon[id] - 10);
      malusMessage = 'Malus : -10 munitions';
    } else if (malus === 'ralentir') {
      state.slowTimer = 10;
      malusMessage = 'Malus : ralentissement 10s';
    } else {
      state.abilityCooldown = Math.max(state.abilityCooldown, 15);
      malusMessage = 'Malus : capacité bloquée 15s';
    }
    state.malus = malusMessage;
    state.malusTimer = 5;
    state.message = `Trahison ! ${traitorName} trahit. ${malusMessage}`;
    state.messageTime = 3;
  }

  function abilityDefinition(id) {
    return ABILITY_TYPES.find(ability => ability.id === id) || (CHARACTER_SKILL_TREE[state.character] || []).find(ability => ability.id === id);
  }

  function abilityRarity(id) {
    const definition = abilityDefinition(id);
    return definition ? definition.rarity : PRIMARY_ABILITY_RARITY[id] || 0;
  }

  function abilityPower(id) {
    return RARITIES[abilityRarity(id)].multiplier;
  }

  function abilityIds() {
    const primary = CHARACTER_ABILITIES[state.character] || 'dash';
    const exclusive = (CHARACTER_SKILL_TREE[state.character] || [])
      .filter(ability => (state.exclusiveSkills || []).includes(ability.id))
      .map(ability => ability.id);
    const unlocked = ABILITY_TYPES.filter(ability => state.score >= ability.unlock).map(ability => ability.id);
    return [primary, ...exclusive, ...unlocked];
  }

  function currentAbilityId() {
    const ids = abilityIds();
    return ids[(state.abilityIndex || 0) % ids.length];
  }

  function currentAbilityName() {
    const id = currentAbilityId();
    const definition = abilityDefinition(id);
    return definition ? definition.name : PRIMARY_ABILITY_NAMES[id] || id;
  }

  function cycleAbility() {
    if (state.paused || state.gameOver) return;
    const ids = abilityIds();
    state.abilityIndex = ((state.abilityIndex || 0) + 1) % ids.length;
    const rarity = RARITIES[abilityRarity(currentAbilityId())];
    state.message = `Compétence : ${currentAbilityName()} [${rarity.name}]`;
    state.messageTime = 2;
  }

  function currentSpell() {
    if (!state.currentSpell || state.currentSpell.id !== state.spellIndex) state.currentSpell = SpellSystem.generate(state.spellIndex || 0);
    return state.currentSpell;
  }

  function cycleSpell() {
    if (state.character !== 'magician' || state.paused || state.gameOver) return;
    const sample = SpellSystem.sample(100, state.spellSort || 'rarity');
    if (!sample.length) return;
    const currentIndex = sample.findIndex(spell => spell.id === state.spellIndex);
    const next = sample[(currentIndex + 1) % sample.length];
    state.spellIndex = next.id;
    state.currentSpell = null;
    const spell = currentSpell();
    state.message = `Sort : ${spell.name} · ${spell.categoryLabel} · ${spell.rarity.name}`;
    state.messageTime = 2;
  }

  function cycleSpellSort() {
    if (state.character !== 'magician' || state.paused || state.gameOver) return;
    const sorts = ['rarity', 'power', 'type'];
    state.spellSort = sorts[(sorts.indexOf(state.spellSort || 'rarity') + 1) % sorts.length];
    state.message = `Tri du grimoire : ${state.spellSort}`;
    state.messageTime = 2;
  }

  function spellAimPoint(spell) {
    const distance = Math.min(6, 2 + spell.radius);
    return { x: state.posX + Math.cos(state.angle) * distance, y: state.posY + Math.sin(state.angle) * distance };
  }

  function spellTargets(spell) {
    const enemies = state.enemies;
    if (!enemies.length) return [];
    const point = spellAimPoint(spell);
    if (spell.target.id === 'all') return [...enemies];
    if (spell.target.id === 'area' || (spell.target.id === 'self' && !['heal', 'shield'].includes(spell.effect.id))) {
      return enemies.filter(enemy => Math.hypot(enemy.x - point.x, enemy.y - point.y) <= spell.radius);
    }
    if (spell.target.id === 'forward') {
      return enemies.filter(enemy => {
        const distance = Math.hypot(enemy.x - state.posX, enemy.y - state.posY);
        const difference = Math.abs(normalizeAngle(Math.atan2(enemy.y - state.posY, enemy.x - state.posX) - state.angle));
        return distance <= spell.radius + 4 && difference < 0.7;
      });
    }
    if (spell.target.id === 'random') return [enemies[Math.floor(Math.random() * enemies.length)]];
    if (spell.target.id === 'boss') {
      const boss = enemies.find(enemy => enemy.type === 'boss');
      return boss ? [boss] : [];
    }
    if (spell.target.id === 'ally') return [];
    let best = null;
    let bestDistance = Infinity;
    for (const enemy of enemies) {
      const distance = Math.hypot(enemy.x - state.posX, enemy.y - state.posY);
      if (distance < bestDistance) {
        best = enemy;
        bestDistance = distance;
      }
    }
    return best ? [best] : [];
  }

  function applySpell(spell) {
    const power = spell.powerRating;
    const targets = spellTargets(spell);
    const point = spellAimPoint(spell);
    if (spell.target.id === 'ally' && state.ally) {
      if (spell.effect.id === 'heal') state.health = Math.min(maxHealth(), state.health + power * 5);
      else if (spell.effect.id === 'shield') state.shieldTimer = Math.max(state.shieldTimer, spell.duration);
      else if (spell.effect.id === 'damage') state.ally.cooldown = 0;
      return;
    }
    if (spell.effect.id === 'damage') {
      if (['area', 'forward', 'all', 'self'].includes(spell.target.id)) {
        explodeAt(point.x, point.y, { explosion: spell.radius, damage: power * 8 }, false);
      } else {
        for (const enemy of targets) {
          enemy.hp -= power * 8;
          spawnDebris(enemy.x, enemy.y, 3);
        }
      }
      if (spell.target.id === 'chain' && targets[0]) {
        applyWeaponEffect({ effect: 'chain', damage: power * 4 }, { target: targets[0], x: targets[0].x, y: targets[0].y });
      }
    } else if (spell.effect.id === 'slow') {
      for (const enemy of targets) enemy.slowTimer = Math.max(enemy.slowTimer || 0, spell.duration);
    } else if (spell.effect.id === 'burn') {
      state.fireZones.push({ x: point.x, y: point.y, time: spell.duration, radius: spell.radius });
      for (const enemy of targets) enemy.hp -= power * 2;
    } else if (spell.effect.id === 'freeze') {
      for (const enemy of targets) enemy.hacked = Math.max(enemy.hacked || 0, spell.duration);
    } else if (spell.effect.id === 'pull') {
      for (const enemy of targets) {
        const dx = point.x - enemy.x;
        const dy = point.y - enemy.y;
        const distance = Math.hypot(dx, dy) || 1;
        const step = Math.min(1.5 * power, distance);
        const nextX = enemy.x + dx / distance * step;
        const nextY = enemy.y + dy / distance * step;
        if (canMove(nextX, enemy.y)) enemy.x = nextX;
        if (canMove(enemy.x, nextY)) enemy.y = nextY;
        enemy.hp -= power * 2;
        enemy.slowTimer = Math.max(enemy.slowTimer || 0, spell.duration);
      }
    } else if (spell.effect.id === 'blind') {
      for (const enemy of targets) enemy.blind = Math.max(enemy.blind || 0, spell.duration);
    } else if (spell.effect.id === 'heal') {
      state.health = Math.min(maxHealth(), state.health + power * 5);
    } else if (spell.effect.id === 'shield') {
      state.shieldTimer = Math.max(state.shieldTimer, spell.duration);
    } else if (spell.effect.id === 'summon') {
      const creature = spell.summon;
      summonCreatures([{ type: creature.id, name: creature.name, color: spell.visual.color, speed: creature.speed, damage: creature.damage * power, range: creature.range, rate: creature.rate }]);
      const summoned = state.summons[state.summons.length - 1];
      if (summoned) summoned.time = spell.duration;
    } else if (spell.effect.id === 'score') {
      addScore(Math.round(power * 10));
    }
    removeDeadEnemies();
  }

  function castSpell() {
    if (state.character !== 'magician' || state.paused || state.gameOver || state.spellCooldown > 0) return;
    const spell = currentSpell();
    state.spellCooldown = spell.cooldown;
    state.demolitionFlash = Math.max(state.demolitionFlash, 0.12);
    applySpell(spell);
    state.message = `${spell.name} · ${spell.categoryLabel} · Puissance ${spell.powerRating} · ${spell.rarity.name}`;
    state.messageTime = 2;
  }

  function teleportPlayer(distance, label) {
    const originX = state.posX;
    const originY = state.posY;
    let destination = null;
    for (let step = distance; step >= 1; step -= 0.5) {
      const x = originX + Math.cos(state.angle) * step;
      const y = originY + Math.sin(state.angle) * step;
      if (canClimbMove(x, y) && canMove(x, y)) {
        destination = { x, y };
        break;
      }
    }
    if (!destination) {
      state.message = `${label} : aucun portail libre`;
      state.messageTime = 2;
      return false;
    }
    state.posX = destination.x;
    state.posY = destination.y;
    state.posZ = 0;
    state.climbMode = false;
    spawnDebris(originX, originY, 8);
    spawnDebris(destination.x, destination.y, 8);
    state.demolitionFlash = 0.25;
    state.message = `${label} : téléportation à travers les murs !`;
    state.messageTime = 2;
    return true;
  }

  function teleportGhost() {
    return teleportPlayer(6, 'Fantôme');
  }

  function summonCreatures(creatures = [
    { type: 'pixie', name: 'Pixie', color: '#ff2bd6', speed: 2.2, damage: 12, range: 8, rate: 0.7 },
    { type: 'dragon', name: 'Dragon', color: '#ff8a2b', speed: 1.4, damage: 24, range: 7, rate: 1.1 },
    { type: 'golem', name: 'Golem', color: '#4dff88', speed: 0.9, damage: 34, range: 5, rate: 1.5 }
  ]) {
    for (let i = 0; i < creatures.length; i += 1) {
      const creature = creatures[i];
      const angle = state.angle + (i - 1) * 0.55;
      let x = state.posX + Math.cos(angle) * 1.2;
      let y = state.posY + Math.sin(angle) * 1.2;
      if (!canMove(x, y)) {
        x = state.posX;
        y = state.posY;
      }
      state.summons.push({ ...creature, x, y, time: 12, cooldown: 0 });
      spawnDebris(x, y, 5);
    }
    state.message = `Magicien : ${creatures.length} créatures magiques invoquées !`;
    state.messageTime = 2;
  }

  function updateSummons(dt) {
    const remaining = [];
    for (const summon of state.summons) {
      summon.time -= dt;
      if (summon.time <= 0) {
        spawnDebris(summon.x, summon.y, 4);
        continue;
      }
      let target = null;
      let bestDistance = Infinity;
      for (const enemy of state.enemies) {
        const distance = Math.hypot(enemy.x - summon.x, enemy.y - summon.y);
        if (distance < bestDistance) {
          target = enemy;
          bestDistance = distance;
        }
      }
      if (target) {
        const dx = target.x - summon.x;
        const dy = target.y - summon.y;
        const distance = Math.hypot(dx, dy) || 1;
        if (distance > 1.2) {
          const step = Math.min(summon.speed * dt, distance - 1);
          const moveX = dx / distance * step;
          const moveY = dy / distance * step;
          if (canMove(summon.x + moveX, summon.y)) summon.x += moveX;
          if (canMove(summon.x, summon.y + moveY)) summon.y += moveY;
        }
        summon.cooldown -= dt;
        if (distance < summon.range && summon.cooldown <= 0) {
          target.hp -= summon.damage * (state.damageBoost > 0 ? 1.5 : 1);
          summon.cooldown = summon.rate;
          if (summon.type === 'cosmicDragon') state.fireZones.push({ x: target.x, y: target.y, time: 2, radius: 1.2 });
          spawnDebris(target.x, target.y, 3);
          if (target.hp <= 0) removeEnemy(target);
        }
      }
      remaining.push(summon);
    }
    state.summons = remaining;
    removeDeadEnemies();
  }

  function useSpecialAbility(id, power = abilityPower(id)) {
    if (id === 'blink') {
      teleportPlayer(3 + power, 'Blink');
    } else if (id === 'aegis') {
      state.shieldTimer = 5 * power;
      state.message = `Aegis : bouclier rareté ×${power} !`;
    } else if (id === 'haste') {
      state.hasteTimer = 5 * power;
      state.message = `Haste : vitesse ×${power} !`;
    } else if (id === 'freeze') {
      for (const enemy of state.enemies) enemy.hacked = Math.max(enemy.hacked || 0, 3 * power);
      state.message = `Freeze : ${state.enemies.length} ennemi(s) gelé(s) !`;
    } else if (id === 'gravity') {
      const targetX = state.posX + Math.cos(state.angle) * 4;
      const targetY = state.posY + Math.sin(state.angle) * 4;
      for (const enemy of state.enemies) {
        const dx = targetX - enemy.x;
        const dy = targetY - enemy.y;
        const distance = Math.hypot(dx, dy) || 1;
        const step = Math.min(1.5 * power, distance);
        const nextX = enemy.x + dx / distance * step;
        const nextY = enemy.y + dy / distance * step;
        if (canMove(nextX, enemy.y)) enemy.x = nextX;
        if (canMove(enemy.x, nextY)) enemy.y = nextY;
        enemy.hp -= 8 * power;
        enemy.slowTimer = Math.max(enemy.slowTimer || 0, 4 * power);
      }
      state.message = 'Gravity Well : ennemis aspirés et ralentis !';
    } else if (id === 'meteor') {
      const x = state.posX + Math.cos(state.angle) * 5;
      const y = state.posY + Math.sin(state.angle) * 5;
      explodeAt(x, y, { explosion: 2.5 * power, damage: 100 * power });
      spawnDebris(x, y, 18);
      state.message = `Meteor légendaire : ×${power} !`;
    } else if (id === 'chain') {
      let first = null;
      let bestDistance = 10;
      for (const enemy of state.enemies) {
        const distance = Math.hypot(enemy.x - state.posX, enemy.y - state.posY);
        if (distance < bestDistance) {
          first = enemy;
          bestDistance = distance;
        }
      }
      if (!first) state.message = 'Chain Lightning : aucune cible';
      else {
        applyWeaponEffect({ effect: 'chain', damage: 30 * power }, { target: first, x: first.x, y: first.y });
        state.message = `Chain Lightning : décharge ×${power} !`;
      }
    } else if (id === 'clone' || id === 'wolf') {
      const creature = id === 'wolf'
        ? { type: 'wolf', name: 'Loup Spectral', color: '#00f0ff', speed: 2.8, damage: 28 * power, range: 7, rate: 0.6 }
        : { type: 'clone', name: 'Clone Magique', color: '#b26bff', speed: 2, damage: 18 * power, range: 8, rate: 0.8 };
      summonCreatures([creature]);
      const summoned = state.summons[state.summons.length - 1];
      if (summoned) summoned.time = 8 * power;
      state.message = `${creature.name} invoqué avec rareté ×${power} !`;
    } else if (id === 'shockwave') {
      for (const enemy of state.enemies) {
        const dx = enemy.x - state.posX;
        const dy = enemy.y - state.posY;
        const distance = Math.hypot(dx, dy) || 1;
        if (distance > 4 * power) continue;
        enemy.hp -= 25 * power;
        const nextX = enemy.x + dx / distance * 1.5 * power;
        const nextY = enemy.y + dy / distance * 1.5 * power;
        if (canMove(nextX, enemy.y)) enemy.x = nextX;
        if (canMove(enemy.x, nextY)) enemy.y = nextY;
        enemy.slowTimer = Math.max(enemy.slowTimer || 0, 2 * power);
      }
      state.message = `Shockwave : onde ×${power} !`;
    } else if (id === 'nanites') {
      state.naniteTimer = 6 * power;
      state.message = 'Nanites : réparation progressive activée !';
    } else if (id === 'rainbow') {
      for (const enemy of state.enemies) {
        if (Math.hypot(enemy.x - state.posX, enemy.y - state.posY) < 5 * power) enemy.blind = Math.max(enemy.blind || 0, 4 * power);
      }
      addScore(100 * power);
      spawnDebris(state.posX, state.posY, 20);
      state.message = `Rainbow Bomb : ×${power} points et aveuglement !`;
    } else if (id === 'voidSingularity') {
      const x = state.posX + Math.cos(state.angle) * 4;
      const y = state.posY + Math.sin(state.angle) * 4;
      state.gasZones = state.gasZones || [];
      state.gasZones.push({ x, y, time: 5 * power, radius: 3 * power, type: 'void' });
      state.message = `Néant Gravitaire : singularité ×${power} !`;
    } else if (id === 'timeStop') {
      for (const enemy of state.enemies) enemy.hacked = Math.max(enemy.hacked || 0, 4 * power);
      state.hasteTimer = Math.max(state.hasteTimer, 4 * power);
      state.message = `Arrêt du Temps : ×${power} !`;
    } else if (id === 'cosmicDragon') {
      summonCreatures([{ type: 'cosmicDragon', name: 'Dragon Cosmique', color: '#ffd34d', speed: 2, damage: 45 * power, range: 9, rate: 0.8 }]);
      const summoned = state.summons[state.summons.length - 1];
      if (summoned) summoned.time = 10 * power;
      state.fireZones.push({ x: state.posX + Math.cos(state.angle) * 3, y: state.posY + Math.sin(state.angle) * 3, time: 4 * power, radius: 1.5 * power });
      state.message = 'Dragon Cosmique invoqué !';
    } else if (id === 'voidPortal') {
      const originX = state.posX;
      const originY = state.posY;
      if (teleportPlayer(6 * power, 'Portail du Vide')) {
        explodeAt(originX, originY, { explosion: 2.5 * power, damage: 70 * power }, false);
        explodeAt(state.posX, state.posY, { explosion: 2.5 * power, damage: 70 * power }, false);
        state.message = 'Portail du Vide : double explosion !';
      }
    } else if (id === 'spectralSwarm') {
      const creatures = Array.from({ length: 3 }, (_, index) => ({
        type: 'spectralWolf', name: `Loup Spectral ${index + 1}`, color: '#00f0ff', speed: 3, damage: 22 * power, range: 8, rate: 0.55
      }));
      summonCreatures(creatures);
      for (const summon of state.summons.slice(-3)) summon.time = 10 * power;
      state.message = 'Essaim Spectral : trois loups invoqués !';
    } else if (id === 'meteorShower') {
      const x = state.posX + Math.cos(state.angle) * 6;
      const y = state.posY + Math.sin(state.angle) * 6;
      for (let i = 0; i < 5; i += 1) {
        const angle = Math.PI * 2 * i / 5;
        explodeAt(x + Math.cos(angle) * 1.5, y + Math.sin(angle) * 1.5, { explosion: 2 * power, damage: 45 * power }, false);
      }
      spawnDebris(x, y, 24);
      state.message = 'Pluie de Météores : cinq impacts !';
    } else if (id === 'solarAegis') {
      state.shieldTimer = Math.max(state.shieldTimer, 8 * power);
      state.health = Math.min(maxHealth(), state.health + 30 * power);
      for (const enemy of state.enemies) {
        if (Math.hypot(enemy.x - state.posX, enemy.y - state.posY) < 4 * power) enemy.hp -= 20 * power;
      }
      state.message = 'Aegis Solaire : bouclier et soin légendaires !';
    } else if (id === 'cloneKing') {
      summonCreatures([{ type: 'cloneKing', name: 'Roi des Clones', color: '#ffd34d', speed: 2.8, damage: 40 * power, range: 9, rate: 0.55 }]);
      const summoned = state.summons[state.summons.length - 1];
      if (summoned) summoned.time = 12 * power;
      state.damageBoost = Math.max(state.damageBoost, 5 * power);
      state.message = 'Roi des Clones invoqué avec boost ×3 !';
    } else if (id === 'rainbowSingularity') {
      for (const enemy of state.enemies) {
        if (Math.hypot(enemy.x - state.posX, enemy.y - state.posY) < 7 * power) enemy.blind = Math.max(enemy.blind || 0, 6 * power);
      }
      addScore(250 * power);
      state.damageBoost = Math.max(state.damageBoost, 5 * power);
      state.hasteTimer = Math.max(state.hasteTimer, 5 * power);
      state.shieldTimer = Math.max(state.shieldTimer, 3 * power);
      spawnDebris(state.posX, state.posY, 30);
      state.message = 'Singularité Arc-en-Ciel : bonus et score ×3 !';
    }
    removeDeadEnemies();
  }

  function useAbility() {
    if (state.paused || state.gameOver || state.abilityCooldown > 0) return;
    const ability = currentAbilityId();
    const definition = abilityDefinition(ability);
    const legendaryNode = definition && definition.base && definition.rarity === 3;
    state.abilityCooldown = Math.max(2, 10 * (1 - state.bonusCooldownReduction) * (legendaryNode ? 1.8 : 1));
    state.abilityActive = 5;
    if (ability === 'dash') {
      const dx = Math.cos(state.angle) * 2;
      const dy = Math.sin(state.angle) * 2;
      if (canMove(state.posX + dx, state.posY + dy)) {
        state.posX += dx;
        state.posY += dy;
      }
      state.damageBoost = 5;
      state.message = 'Dash Néon activé !';
    } else if (ability === 'shield') {
      state.health = Math.min(maxHealth(), state.health + 30);
      for (const enemy of state.enemies) {
        if (Math.hypot(enemy.x - state.posX, enemy.y - state.posY) < 3) enemy.blind = 2;
      }
      state.message = 'Masque Ironique : bouclier !';
    } else if (ability === 'teleport') {
      teleportGhost();
    } else if (ability === 'summon') {
      summonCreatures();
    } else if (ability === 'demolition') {
      const destroyed = destroyDecor();
      state.health = Math.min(maxHealth(), state.health + 25);
      state.demolitionFlash = 0.3;
      state.message = destroyed
        ? `Opérateur POOL : ${destroyed} bloc${destroyed > 1 ? 's' : ''} détruit${destroyed > 1 ? 's' : ''} !`
        : 'Opérateur POOL : onde de démolition !';
    } else {
      useSpecialAbility(definition && definition.base ? definition.base : ability, abilityPower(ability));
    }
    state.messageTime = 2;
    if (state.ally && Math.hypot(state.ally.x - state.posX, state.ally.y - state.posY) < 5) {
      state.synergyActive = 5;
      state.damageBoost = 5;
      state.health = Math.min(maxHealth(), state.health + 20);
      state.message = `Synergie avec ${CHARACTERS[state.ally.id].name} activée !`;
      state.messageTime = 2;
    }
  }

  function updateAbility(dt) {
    state.abilityCooldown = Math.max(0, state.abilityCooldown - dt);
    state.abilityActive = Math.max(0, state.abilityActive - dt);
    state.spellCooldown = Math.max(0, state.spellCooldown - dt);
    state.shieldTimer = Math.max(0, state.shieldTimer - dt);
    state.hasteTimer = Math.max(0, state.hasteTimer - dt);
    if (state.naniteTimer > 0) {
      state.naniteTimer = Math.max(0, state.naniteTimer - dt);
      state.health = Math.min(maxHealth(), state.health + 8 * dt * abilityPower('nanites'));
    }
    state.synergyActive = Math.max(0, state.synergyActive - dt);
    state.damageBoost = Math.max(0, state.damageBoost - dt);
    state.slowTimer = Math.max(0, state.slowTimer - dt);
    state.malusTimer = Math.max(0, state.malusTimer - dt);
    if (state.allyTraitorTimer > 0) {
      state.allyTraitorTimer -= dt;
      if (state.allyTraitorTimer <= 0) {
        if (state.ally && Math.random() < 0.5) activateTraitor();
        state.allyTraitorTimer = 30;
      }
    }
    if (!state.ally) return;
    const ai = state.allyAI || { aggression: 0.5, accuracy: 0.5, support: 0.5, mobility: 0.5 };
    if (state.allyAI) {
      state.allyObservationTimer -= dt;
      if (state.allyObservationTimer <= 0) {
        EvolutionaryAI.observe(state.allyAI, getPlayerObservation());
        state.allyObservationTimer = 1;
      }
      state.allyRoleTimer -= dt;
      if (state.allyRoleTimer <= 0) {
        const role = EvolutionaryAI.chooseRole(state.allyAI);
        if (role !== state.ally.role) {
          state.ally.role = role;
          state.message = `IA évolutive : rôle ${role} (G${state.allyAI.generation})`;
          state.messageTime = 2;
        }
        state.allyRoleTimer = 2;
      }
    }
    const dx = state.posX - state.ally.x;
    const dy = state.posY - state.ally.y;
    const distance = Math.hypot(dx, dy);
    if (distance > 2) {
      const speed = (1.2 + ai.mobility * 0.6) * dt;
      if (canMove(state.ally.x + dx / distance * speed, state.ally.y)) state.ally.x += dx / distance * speed;
      if (canMove(state.ally.x, state.ally.y + dy / distance * speed)) state.ally.y += dy / distance * speed;
    }
    state.ally.cooldown -= dt;
    if (state.ally.role === 'healer') {
      if (state.ally.cooldown <= 0) {
        const amount = 8 + ai.support * 12;
        state.health = Math.min(maxHealth(), state.health + amount);
        state.ally.cooldown = Math.max(2.5, 5 - ai.support * 2);
        state.message = `Soin IA (+${Math.round(amount)} PV)`;
        state.messageTime = 1.5;
      }
      return;
    }
    if (state.ally.cooldown > 0) return;
    let target = null;
    let bestDistance = Infinity;
    for (const enemy of state.enemies) {
      const enemyDistance = Math.hypot(enemy.x - state.ally.x, enemy.y - state.ally.y);
      if (enemyDistance < 8 && enemyDistance < bestDistance) {
        target = enemy;
        bestDistance = enemyDistance;
      }
    }
    if (target) {
      const damage = (16 + ai.aggression * 12 + ai.accuracy * 8) * CHARACTERS[state.ally.id].damage * (state.synergyActive > 0 ? 1.5 : 1);
      target.hp -= damage;
      state.ally.cooldown = Math.max(0.45, 1.2 - ai.aggression * 0.6);
      if (target.hp <= 0) {
        removeEnemy(target);
        state.allyKills += 1;
      }
    }
  }

  function spawnMatchLoot() {
    if (!arena) return;
    if (state.loot.filter(item => item.type === 'crate').length >= 3) return;
    const candidates = arena.enemySpawns.filter(spawn => {
      const distance = Math.hypot(spawn.x - state.posX, spawn.y - state.posY);
      return distance > 2 && distance < 10;
    });
    const spawn = candidates.length
      ? candidates[Math.floor(Math.random() * candidates.length)]
      : arena.enemySpawns[Math.floor(Math.random() * arena.enemySpawns.length)];
    if (!spawn) return;
    const crateTypes = ['weapon', 'health', 'utility', 'score'];
    const crateType = crateTypes[Math.floor(Math.random() * crateTypes.length)];
    state.loot.push({ x: spawn.x, y: spawn.y, type: 'crate', crateType, ttl: 30, rarity: rollRarity() });
  }

  function applyGeneratedContent(content) {
    if (!content) return;
    if (content.id === 'reinforcements') {
      spawnEnemy();
      spawnEnemy();
    } else if (content.id === 'treasure') {
      if (arena && arena.enemySpawns.length) {
        const spawn = arena.enemySpawns[Math.floor(Math.random() * arena.enemySpawns.length)];
        state.loot.push({ x: spawn.x, y: spawn.y, type: 'crate', crateType: 'weapon', ttl: 30, rarity: RARITIES[3] });
      }
    } else if (content.id === 'allyBoost') {
      state.damageBoost = Math.max(state.damageBoost, 10);
      state.synergyActive = Math.max(state.synergyActive, 10);
    } else if (content.id === 'blackout') {
      state.blackoutTimer = Math.max(state.blackoutTimer, 5);
    } else if (content.id === 'bounty') {
      state.bounty = { remaining: 3, reward: 300 };
    } else if (content.id === 'heal') {
      state.health = Math.min(maxHealth(), state.health + 25);
    }
  }

  function spawnGeneratedContent() {
    if (!state.contentAI) state.contentAI = GameAI.createContentAI();
    const content = GameAI.generateContent(getPlayerObservation(), state.contentAI);
    state.activeContent = content;
    state.contentLog = state.contentLog || [];
    state.contentLog.unshift({ id: content.id, title: content.title, serial: content.serial });
    if (state.contentLog.length > 8) state.contentLog.pop();
    applyGeneratedContent(content);
    state.message = `Contenu IA : ${content.title} — ${content.text}`;
    state.messageTime = 5;
    state.contentTimer = 40;
  }

  function updateMatchLoot(dt) {
    state.matchLootTimer -= dt;
    if (state.matchLootTimer <= 0) {
      spawnMatchLoot();
      state.matchLootTimer = 25;
    }
  }

  function dropLoot(enemy) {
    const roll = Math.random();
    let type = 'bonus';
    if (roll < 0.35) type = 'health';
    else if (roll < 0.65) type = 'ammo';
    else if (roll < 0.85) type = 'equipment';
    if (enemy.type === 'boss') type = 'equipment';
    const item = { x: enemy.x, y: enemy.y, type, ttl: 20, rarity: enemy.type === 'boss' ? RARITIES[3] : rollRarity() };
    if (type === 'equipment') item.weapon = LOADOUT_ORDER[Math.floor(Math.random() * LOADOUT_ORDER.length)];
    state.loot.push(item);
    state.materials += 1;
    state.reputation += 1;
    const newTier = state.reputation >= 50 ? 3 : state.reputation >= 25 ? 2 : state.reputation >= 10 ? 1 : 0;
    if (newTier > state.reputationTier) {
      state.reputationTier = newTier;
      if (newTier === 1) state.bonusDamage += 0.05;
      if (newTier === 2) state.bonusHealth += 10;
      if (newTier === 3) state.bonusCooldownReduction = Math.min(0.5, state.bonusCooldownReduction + 0.1);
      state.message = `Réputation niveau ${newTier} !`;
      state.messageTime = 2;
    }
  }

  function updateLoot(dt) {
    const remaining = [];
    for (const item of state.loot) {
      const rarityMultiplier = item.rarity ? item.rarity.multiplier : 1;
      item.ttl -= dt;
      const distance = Math.hypot(state.posX - item.x, state.posY - item.y);
      if (distance < 1) {
        if (item.type === 'health') {
          const amount = Math.round(25 * rarityMultiplier);
          state.health = Math.min(maxHealth(), state.health + amount);
          state.message = `+${amount} PV`;
        } else if (item.type === 'ammo') {
          const id = currentWeaponId();
          const amount = Math.round(10 * rarityMultiplier);
          state.ammoByWeapon[id] = Math.min(WEAPONS[id].ammo, state.ammoByWeapon[id] + amount);
          state.message = `+${amount} munitions`;
        } else if (item.type === 'bonus') {
          addScore(50 * rarityMultiplier);
          state.message = `+${50 * rarityMultiplier} points`;
        } else if (item.type === 'crate') {
          if (item.crateType === 'weapon') {
            const id = LOADOUT_ORDER[Math.floor(Math.random() * LOADOUT_ORDER.length)];
            state.ammoByWeapon[id] = WEAPONS[id].ammo;
            if (!state.unlocked.includes(id)) state.unlocked.push(id);
            state.message = `Coffre arme : ${WEAPONS[id].name} !`;
          } else if (item.crateType === 'health') {
            const amount = Math.round(50 * rarityMultiplier);
            state.health = Math.min(maxHealth(), state.health + amount);
            state.message = `Coffre soin : +${amount} PV`;
          } else if (item.crateType === 'utility') {
            for (const type of Object.keys(state.utilityAmmo)) state.utilityAmmo[type] += Math.max(1, Math.round(rarityMultiplier));
            state.message = 'Coffre utilitaires : +1 charge';
          } else {
            addScore(200 * rarityMultiplier);
            state.message = `Coffre score : +${200 * rarityMultiplier} points`;
          }
          state.messageTime = 2;
          continue;
        } else if (item.type === 'equipment') {
          const id = item.weapon;
          state.ammoByWeapon[id] = WEAPONS[id].ammo;
          if (!state.unlocked.includes(id)) state.unlocked.push(id);
          addScore(100 * rarityMultiplier);
          state.message = `Équipement récupéré : ${WEAPONS[id].name}`;
        }
        state.messageTime = 2;
        continue;
      }
      if (item.ttl > 0) remaining.push(item);
    }
    state.loot = remaining;
  }

  function updateEnemies(dt) {
    state.utilityTimer -= dt;
    if (state.utilityTimer <= 0 && state.enemies.length) {
      const distances = state.enemies.map(enemy => Math.hypot(enemy.x - state.posX, enemy.y - state.posY));
      const context = {
        distance: distances.reduce((total, value) => total + value, 0) / distances.length,
        enemyHealth: Math.min(...state.enemies.map(enemy => enemy.hp / (enemy.maxHp || 100))),
        playerHealth: state.health / Math.max(1, maxHealth()),
        allyHealth: state.ally ? 0.8 : 0.2,
        enemyCount: state.enemies.length
      };
      const intent = GameAI.chooseAction(state.enemyLearner, context);
      for (const enemy of state.enemies) enemy.intent = enemy.type === 'tank' ? 'defensive' : intent;
      state.utilityTimer = 1;
    }
    for (const enemy of state.enemies) {
      if (state.gameOver) return;
      if (enemy.hacked > 0) {
        enemy.hacked = Math.max(0, enemy.hacked - dt);
        continue;
      }
      if (enemy.slowTimer > 0) enemy.slowTimer = Math.max(0, enemy.slowTimer - dt);
      if (enemy.blind > 0) {
        enemy.blind -= dt;
        continue;
      }
      const dx = state.posX - enemy.x;
      const dy = state.posY - enemy.y;
      const distance = Math.hypot(dx, dy);
      const elevatedPlayer = state.posZ > 0.05;
      enemy.cooldown -= dt;
      if (enemy.type === 'boss') {
        const bossUpdate = GameAI.updateBoss(enemy, { health: state.health / Math.max(1, maxHealth()) }, dt);
        if (bossUpdate.changed) {
          enemy.damage = (25 + bossUpdate.phase * 5) * (state.director ? state.director.damageMultiplier : 1);
          state.message = `Boss phase ${bossUpdate.phase} : ${bossUpdate.attack}`;
          state.messageTime = 2;
        }
      }
      const prediction = GameAI.predictPlayer(state.playerHistory, 0.35) || { x: state.posX, y: state.posY };
      let targetX = prediction.x;
      let targetY = prediction.y;
      let speedFactor = 1;
      if (enemy.intent === 'aggressive') {
        const side = enemy.flankSide || 1;
        const length = distance || 1;
        targetX += -dy / length * side * 1.5;
        targetY += dx / length * side * 1.5;
        speedFactor = 1.15;
      } else if (enemy.intent === 'defensive' && distance < 4) {
        targetX = enemy.x + (enemy.x - state.posX);
        targetY = enemy.y + (enemy.y - state.posY);
        speedFactor = 0.8;
      } else if (enemy.intent === 'support') {
        enemy.hp = Math.min(enemy.maxHp || 100, enemy.hp + 3 * dt);
        speedFactor = 0.9;
      }
      if (enemy.slowTimer > 0) speedFactor *= 0.45;
      if (enemy.type === 'sniper' || enemy.type === 'boss') {
        const maxRange = enemy.type === 'boss' ? 12 : 10;
        if (distance <= 3 && enemy.cooldown <= 0) {
          damagePlayer(enemy.damage * (state.ally && state.ally.role === 'tank' && Math.hypot(state.ally.x - state.posX, state.ally.y - state.posY) < 5 ? 0.9 : 1));
          enemy.cooldown = 1;
          playTone(90, 0.12, 'sawtooth');
          state.message = enemy.type === 'boss' ? 'Boss attaque !' : 'Sniper touche !';
          state.messageTime = 1;
          if (state.health <= 0) endGame();
        } else if (distance > 3 && distance < maxRange && enemy.cooldown <= 0) {
          const wall = castRay(dx / distance, dy / distance);
          if (wall.distance > distance || elevatedPlayer) {
            const elevationFactor = elevatedPlayer ? 0.75 : 1;
            damagePlayer(enemy.damage * (state.ally && state.ally.role === 'tank' && Math.hypot(state.ally.x - state.posX, state.ally.y - state.posY) < 5 ? 0.9 : 1) * elevationFactor);
            enemy.cooldown = 2;
            playTone(500, 0.08, 'square');
            state.message = enemy.type === 'boss' ? 'Boss attaque !' : 'Sniper touche !';
            state.messageTime = 1;
            if (state.health <= 0) endGame();
          }
        } else if (distance >= maxRange) {
          moveEnemyToward(enemy, targetX, targetY, enemy.speed * dt * speedFactor, dt);
        }
        continue;
      }
      if (distance > 0.55) {
        const speed = (enemy.speed || 0.7 + state.wave * 0.08) * dt * speedFactor;
        moveEnemyToward(enemy, targetX, targetY, speed, dt);
      }
      const meleeRange = elevatedPlayer ? 1.35 : 0.75;
      if (distance < meleeRange && enemy.cooldown <= 0) {
        const elevationFactor = elevatedPlayer ? 0.7 : 1;
        damagePlayer(enemy.damage * (state.ally && state.ally.role === 'tank' && Math.hypot(state.ally.x - state.posX, state.ally.y - state.posY) < 5 ? 0.9 : 1) * elevationFactor);
        enemy.cooldown = 1;
        playTone(90, 0.12, 'sawtooth');
        if (state.health <= 0) endGame();
      }
    }
  }

  function updateObjective(dt) {
    if (!state.objective) return false;
    const distance = Math.hypot(state.posX - state.objective.x, state.posY - state.objective.y);
    if (state.gameMode === 'capture') {
      if (distance < 1.5) state.objective.progress += dt * 20;
      else state.objective.progress = Math.max(0, state.objective.progress - dt * 5);
      if (state.objective.progress >= 100) {
        addScore(200);
        nextArena();
        return true;
      }
    } else if (state.gameMode === 'extraction') {
      if (state.kills < 5) return false;
      if (distance < 1.5) state.objective.progress += dt * 50;
      else state.objective.progress = Math.max(0, state.objective.progress - dt * 10);
      if (state.objective.progress >= 100) {
        addScore(200);
        nextArena();
        return true;
      }
    }
    return false;
  }

  function updateHotZone(dt) {
    if (!state.hotZone) {
      state.hotZoneTimer -= dt;
      if (state.hotZoneTimer <= 0) {
        const spawn = arena.enemySpawns[Math.floor(Math.random() * arena.enemySpawns.length)];
        state.hotZone = { x: spawn.x, y: spawn.y, time: 15, tick: 0 };
        state.message = 'Zone chaude !';
        state.messageTime = 2;
      }
      return;
    }
    state.hotZone.time -= dt;
    const distance = Math.hypot(state.posX - state.hotZone.x, state.posY - state.hotZone.y);
    if (distance < 1.5) {
      state.hotZone.tick += dt;
      if (state.hotZone.tick >= 1) {
        addScore(10);
        state.hotZone.tick = 0;
      }
    }
    if (state.hotZone.time <= 0) {
      state.hotZone = null;
      state.hotZoneTimer = 30;
      state.message = 'Zone chaude terminée';
      state.messageTime = 2;
    }
  }

  function update(dt) {
    if (state.paused || state.gameOver) return;
    if (AntiCheat.decide() && !state.antiCheatLock) {
      state.antiCheatLock = true;
      state.paused = true;
      state.message = 'Anti-triche : suspicion détectée';
      state.messageTime = 3;
      document.exitPointerLock();
      return;
    }
    state.matchTime -= dt;
    if (state.matchTime <= 0) {
      nextArena();
      return;
    }
    state.eventTimer -= dt;
    if (state.eventTimer <= 0) {
      triggerEvent();
      state.eventTimer = 20;
    }
    if (state.eventTime > 0) {
      state.eventTime -= dt;
      if (state.eventTime <= 0) state.eventActive = null;
    }
    if (state.trapBoost > 0) state.trapBoost -= dt;
    state.blackoutTimer = Math.max(0, state.blackoutTimer - dt);
    updateDebris(dt);
    if (state.mode === 'mutation') {
      state.mutationTimer -= dt;
      if (state.mutationTimer <= 0) {
        mutateArena();
        state.mutationTimer = 6;
      }
      state.monsterTimer -= dt;
      if (state.monsterTimer <= 0) {
        if (state.enemies.length < 6) {
          spawnEnemy();
          state.message = 'Monstre arrivé !';
          state.messageTime = 2;
        }
        state.monsterTimer = 10;
      }
    }
    state.slotCooldown[0] = Math.max(0, state.slotCooldown[0] - dt);
    state.slotCooldown[1] = Math.max(0, state.slotCooldown[1] - dt);
    state.meleeCooldown = Math.max(0, state.meleeCooldown - dt);
    state.muzzle = Math.max(0, state.muzzle - dt);
    state.recoil = Math.max(0, state.recoil - dt * 0.5);
    state.messageTime = Math.max(0, state.messageTime - dt);
    while (state.totalKills >= state.nextSkillAt) {
      state.skillPoints += 1;
      state.nextSkillAt += 5;
      state.message = 'Point de compétence gagné !';
      state.messageTime = 2;
    }
    if (state.reloading > 0) {
      state.reloading -= dt;
      if (state.reloading <= 0) {
        for (const slot of [0, 1]) {
          const id = state.loadout[slot];
          state.ammoByWeapon[id] = WEAPONS[id].ammo;
        }
      }
    }
    const previousX = state.posX;
    const previousY = state.posY;
    updatePlayer(dt);
    updateClimb(dt);
    if (!AntiCheat.validateMovement(Math.hypot(state.posX - previousX, state.posY - previousY), dt, state.hasteTimer > 0 ? 1.5 : 1)) {
      state.posX = previousX;
      state.posY = previousY;
    }
    state.aiTime += dt;
    state.playerHistoryTimer -= dt;
    if (state.playerHistoryTimer <= 0) {
      state.playerHistory.push({ x: state.posX, y: state.posY, t: state.aiTime });
      if (state.playerHistory.length > 12) state.playerHistory.shift();
      state.playerHistoryTimer = 0.1;
    }
    state.directorTimer -= dt;
    if (state.directorTimer <= 0) {
      GameAI.updateDirector(state.director, { ...getPlayerObservation(), kills: state.kills });
      state.directorTimer = 15;
    }
    state.narrativeTimer -= dt;
    if (state.narrativeTimer <= 0) {
      const narrative = GameAI.generateNarrative(getPlayerObservation());
      state.message = `Mission IA : ${narrative.text}`;
      state.messageTime = 4;
      state.narrativeTimer = 35;
    }
    state.contentTimer -= dt;
    if (state.contentTimer <= 0) spawnGeneratedContent();
    updateEnemies(dt);
    if (state.gameOver) return;
    updateSummons(dt);
    updateTraps(dt);
    if (state.gameOver) return;
    updateLoot(dt);
    updateMatchLoot(dt);
    updateAntiCamp(dt);
    if (state.gameOver) return;
    updateAbility(dt);
    updateGrenades(dt);
    if (state.gameOver) return;
    updateHotZone(dt);
    if (updateObjective(dt)) return;
    if (state.enemies.length === 0) {
      state.spawnTimer += dt;
      if (state.spawnTimer > 2) {
        if (state.gameMode === 'elimination' && state.wave >= 3) nextArena();
        else {
          state.wave += 1;
          spawnWave();
          state.message = `Vague ${state.wave}`;
          state.messageTime = 2;
        }
      }
    }
  }

  function viewHorizon() {
    return canvas.height / 2 + state.posZ * canvas.height * 0.18;
  }

  function drawEnemy(enemy, dirX, dirY, planeX, planeY) {
    const spriteX = enemy.x - state.posX;
    const spriteY = enemy.y - state.posY;
    const inverseDeterminant = 1 / (planeX * dirY - dirX * planeY);
    const transformX = inverseDeterminant * (dirY * spriteX - dirX * spriteY);
    const transformY = inverseDeterminant * (-planeY * spriteX + planeX * spriteY);
    if (transformY <= 0.1) return;
    const screenX = canvas.width / 2 * (1 + transformX / transformY);
    const sizeFactor = enemy.type === 'boss' ? 1.1 : enemy.type === 'monster' ? 0.8 : enemy.type === 'tank' ? 0.85 : enemy.type === 'rusher' ? 0.55 : enemy.type === 'sniper' ? 0.6 : 0.65;
    const size = Math.abs(canvas.height / transformY) * sizeFactor;
    if (screenX < -size || screenX > canvas.width + size) return;
    const column = Math.max(0, Math.min(canvas.width - 1, Math.floor(screenX)));
    if (transformY > zBuffer[column]) return;
    const top = viewHorizon() - size / 2;
    const color = enemy.type === 'boss' ? '#4a0f0f' : enemy.type === 'traitor' ? '#ff2bd6' : enemy.type === 'monster' ? '#7a2bd4' : enemy.type === 'tank' ? '#7a1f1f' : enemy.type === 'rusher' ? '#d97a2b' : enemy.type === 'sniper' ? '#2b7ad9' : '#b52b2b';
    const headColor = enemy.type === 'boss' ? '#ff2bd6' : enemy.type === 'traitor' ? '#ff8ad8' : enemy.type === 'monster' ? '#b26bff' : enemy.type === 'tank' ? '#b52b2b' : enemy.type === 'rusher' ? '#ffb36b' : enemy.type === 'sniper' ? '#6bb6ff' : '#e05a4a';
    ctx.fillStyle = color;
    ctx.fillRect(screenX - size * 0.22, top + size * 0.25, size * 0.44, size * 0.65);
    ctx.fillStyle = headColor;
    ctx.fillRect(screenX - size * 0.16, top, size * 0.32, size * 0.28);
    ctx.fillStyle = '#111';
    ctx.fillRect(screenX - size * 0.12, top + size * 0.08, size * 0.24, size * 0.06);
    ctx.fillStyle = '#fff';
    ctx.fillRect(screenX - size * 0.22, top - size * 0.08, size * 0.44 * Math.max(0, Math.min(1, enemy.hp / (enemy.maxHp || 100))), 4);
  }

  function drawDebris(particle, dirX, dirY, planeX, planeY) {
    const spriteX = particle.x - state.posX;
    const spriteY = particle.y - state.posY;
    const inverseDeterminant = 1 / (planeX * dirY - dirX * planeY);
    const transformX = inverseDeterminant * (dirY * spriteX - dirX * spriteY);
    const transformY = inverseDeterminant * (-planeY * spriteX + planeX * spriteY);
    if (transformY <= 0.1) return;
    const screenX = canvas.width / 2 * (1 + transformX / transformY);
    const screenY = viewHorizon() - particle.z * canvas.height / transformY;
    const size = Math.max(1, canvas.height / transformY * particle.size);
    const column = Math.max(0, Math.min(canvas.width - 1, Math.floor(screenX)));
    if (transformY > zBuffer[column]) return;
    ctx.globalAlpha = Math.max(0, particle.life / particle.maxLife);
    ctx.fillStyle = particle.color;
    ctx.fillRect(screenX - size / 2, screenY - size / 2, size, size);
    ctx.globalAlpha = 1;
  }

  function drawMarker(x, y, color, label, dirX, dirY, planeX, planeY) {
    const spriteX = x - state.posX;
    const spriteY = y - state.posY;
    const inverseDeterminant = 1 / (planeX * dirY - dirX * planeY);
    const transformX = inverseDeterminant * (dirY * spriteX - dirX * spriteY);
    const transformY = inverseDeterminant * (-planeY * spriteX + planeX * spriteY);
    if (transformY <= 0.1) return;
    const screenX = canvas.width / 2 * (1 + transformX / transformY);
    const size = Math.abs(canvas.height / transformY) * 0.18;
    const horizon = viewHorizon();
    const column = Math.max(0, Math.min(canvas.width - 1, Math.floor(screenX)));
    if (transformY > zBuffer[column]) return;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(screenX, horizon, size, 0, Math.PI * 2);
    ctx.fill();
    if (label) {
      ctx.fillStyle = '#fff';
      ctx.font = '14px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(label, screenX, horizon - size - 8);
    }
  }

  function render() {
    const width = canvas.width;
    const height = canvas.height;
    const horizon = viewHorizon();
    const lowQuality = isLowQuality();
    const dirX = Math.cos(state.angle);
    const dirY = Math.sin(state.angle);
    const planeX = -dirY * FOV_PLANE;
    const planeY = dirX * FOV_PLANE;
    ctx.fillStyle = '#090014';
    ctx.fillRect(0, 0, width, horizon);
    ctx.fillStyle = '#05010d';
    ctx.fillRect(0, horizon, width, height - horizon);
    ctx.strokeStyle = 'rgba(0,240,255,0.12)';
    ctx.lineWidth = 1;
    for (let i = 1; i <= 8; i += 1) {
      const y = horizon + (height - horizon) * (i / 8);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }
    for (let i = -8; i <= 8; i += 1) {
      ctx.beginPath();
      ctx.moveTo(width / 2 + i * 20, horizon);
      ctx.lineTo(width / 2 + i * 120, height);
      ctx.stroke();
    }
    if (zBuffer.length !== width) zBuffer = new Array(width);
    zBuffer.fill(Infinity);
    const rayStep = lowQuality ? 4 : width >= 2560 ? 4 : width >= 1600 ? 3 : 2;
    for (let x = 0; x < width; x += rayStep) {
      const cameraX = 2 * x / width - 1;
      const rayX = dirX + planeX * cameraX;
      const rayY = dirY + planeY * cameraX;
      const hit = castRay(rayX, rayY);
      const nextX = Math.min(width, x + rayStep);
      const lineHeight = height / hit.distance;
      const shade = Math.max(35, 150 - hit.distance * 18);
      if (hit.cell === 'S') ctx.fillStyle = 'rgb(120,20,40)';
      else if (hit.cell === 'F') ctx.fillStyle = 'rgb(140,70,20)';
      else if (hit.cell === 'D') ctx.fillStyle = `rgb(${shade * 0.45},${shade * 0.2},${shade * 0.55})`;
      else ctx.fillStyle = hit.side === 0 ? `rgb(${shade * 0.25},${shade * 0.15},${shade * 0.45})` : `rgb(${shade * 0.15},${shade * 0.25},${shade * 0.5})`;
      ctx.fillRect(x, horizon - lineHeight / 2, nextX - x, lineHeight);
      if (!lowQuality) {
        ctx.strokeStyle = hit.cell === 'S' ? '#ff2b2b' : hit.cell === 'F' ? '#ff8a2b' : hit.cell === 'D' ? '#ffd34d' : hit.side === 0 ? '#ff2bd6' : '#00f0ff';
        ctx.shadowColor = ctx.strokeStyle;
        ctx.shadowBlur = 8;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x, horizon - lineHeight / 2);
        ctx.lineTo(nextX, horizon - lineHeight / 2);
        ctx.moveTo(x, horizon + lineHeight / 2);
        ctx.lineTo(nextX, horizon + lineHeight / 2);
        ctx.stroke();
        ctx.shadowBlur = 0;
      }
      zBuffer.fill(hit.distance, x, nextX);
    }
    const enemies = [...state.enemies].sort((a, b) => {
      return Math.hypot(b.x - state.posX, b.y - state.posY) - Math.hypot(a.x - state.posX, a.y - state.posY);
    });
    for (const enemy of enemies) drawEnemy(enemy, dirX, dirY, planeX, planeY);
    for (const particle of state.debris) drawDebris(particle, dirX, dirY, planeX, planeY);
    if (state.objective) {
      const label = state.gameMode === 'capture' ? `CAP ${Math.floor(state.objective.progress)}%` : 'EXT';
      drawMarker(state.objective.x, state.objective.y, '#4dff88', label, dirX, dirY, planeX, planeY);
    }
    if (state.hotZone) drawMarker(state.hotZone.x, state.hotZone.y, '#ffd34d', 'ZONE', dirX, dirY, planeX, planeY);
    for (const grenade of state.activeGrenades) drawMarker(grenade.x, grenade.y, '#ffd34d', '', dirX, dirY, planeX, planeY);
    for (const zone of state.fireZones) drawMarker(zone.x, zone.y, '#ff6b2b', 'FEU', dirX, dirY, planeX, planeY);
    for (const zone of state.gasZones) {
      const color = zone.type === 'void' ? '#b26bff' : zone.type === 'toxic' ? '#7cff4d' : '#b8b8d8';
      const label = zone.type === 'void' ? 'NÉANT' : zone.type === 'toxic' ? 'TOXIK' : 'FUMEE';
      drawMarker(zone.x, zone.y, color, label, dirX, dirY, planeX, planeY);
    }
    for (const c4 of state.activeC4) drawMarker(c4.x, c4.y, '#ff3b3b', 'C4', dirX, dirY, planeX, planeY);
    if (state.ally) drawMarker(state.ally.x, state.ally.y, '#4dff88', CHARACTERS[state.ally.id].name, dirX, dirY, planeX, planeY);
    for (const summon of state.summons) drawMarker(summon.x, summon.y, summon.color, summon.name, dirX, dirY, planeX, planeY);
    for (const item of state.loot) {
      const color = item.rarity ? item.rarity.color : item.type === 'health' ? '#4dff88' : item.type === 'ammo' || item.type === 'crate' ? '#ffd34d' : item.type === 'bonus' ? '#ff2bd6' : '#00f0ff';
      const label = item.type === 'health' ? '+' : item.type === 'ammo' ? 'AMMO' : item.type === 'bonus' ? 'BONUS' : item.type === 'crate' ? 'COFFRE' : WEAPONS[item.weapon].name;
      drawMarker(item.x, item.y, color, label, dirX, dirY, planeX, planeY);
    }
    if (!lowQuality) {
      const now = performance.now();
      ctx.strokeStyle = 'rgba(0,200,255,0.18)';
      ctx.lineWidth = 1;
      for (const drop of rainDrops) {
        const y = ((drop.y + now * drop.speed) % 1) * height;
        const x = drop.x * width + y * 0.15;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x - 4, y + 14);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(0,0,0,0.06)';
      for (let y = 0; y < height; y += 4) ctx.fillRect(0, y, width, 1);
    }
    if (state.demolitionFlash > 0) {
      ctx.fillStyle = `rgba(0,240,255,${state.demolitionFlash * 0.5})`;
      ctx.fillRect(0, 0, width, height);
    }
    const gunY = height - 90 + state.recoil * 120;
    const gunPositions = state.dualWield ? [width / 2 - 60, width / 2 + 60] : [width / 2];
    for (const gunX of gunPositions) {
      ctx.fillStyle = '#222';
      ctx.fillRect(gunX - 18, gunY, 36, 100);
      ctx.fillStyle = '#444';
      ctx.fillRect(gunX - 8, gunY - 45, 16, 55);
    }
    if (state.muzzle > 0) {
      ctx.fillStyle = '#ffd34d';
      for (const gunX of gunPositions) {
        ctx.beginPath();
        ctx.arc(gunX, gunY - 50, 18, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.strokeStyle = '#00f0ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(width / 2 - 10, horizon);
    ctx.lineTo(width / 2 + 10, horizon);
    ctx.moveTo(width / 2, horizon - 10);
    ctx.lineTo(width / 2, horizon + 10);
    ctx.stroke();
    const weapon = currentWeapon();
    const ammo = state.ammoByWeapon[currentWeaponId()];
    const weaponLabel = state.dualWield
      ? `Dual : ${WEAPONS[state.loadout[0]].name} + ${WEAPONS[state.loadout[1]].name}`
      : `${weapon.name} [${state.currentSlot + 1}]`;
    const ammoLabel = state.dualWield
      ? `Mun ${state.ammoByWeapon[state.loadout[0]]}/${WEAPONS[state.loadout[0]].ammo} | ${state.ammoByWeapon[state.loadout[1]]}/${WEAPONS[state.loadout[1]].ammo}`
      : `Mun ${ammo}/${weapon.ammo}`;
    if (state.blackoutTimer > 0) {
      ctx.fillStyle = 'rgba(0,0,0,0.65)';
      ctx.fillRect(0, 0, width, height);
    }
    ctx.textAlign = 'left';
    ctx.font = '18px monospace';
    ctx.fillStyle = '#00f0ff';
    ctx.fillText(`Arène ${state.arenaIndex + 1}/${ArenaSystem.count}`, 16, 28);
    ctx.fillText(`Temps ${Math.ceil(state.matchTime)}s`, 16, 54);
    ctx.fillText(`Jeu ${state.gameMode} · ${state.mode} · ${state.faction}`, 16, 80);
    ctx.fillText(`Vague ${state.wave}`, 16, 106);
    ctx.fillText(`Vie ${Math.max(0, Math.ceil(state.health))}`, 16, 132);
    ctx.fillText(weaponLabel, 16, 158);
    ctx.fillText(`${ammoLabel} · ${currentUtilityName()} ${state.utilityAmmo[state.utility]} · C4 ${state.utilityAmmo.c4}`, 16, 184);
    ctx.fillText(`Score ${state.score}`, 16, 210);
    const characterTree = CHARACTER_SKILL_TREE[state.character] || [];
    const treeUnlocked = characterTree.filter(node => state.exclusiveSkills.includes(node.id)).length;
    ctx.fillText(`Arbre ${treeUnlocked}/${characterTree.length} · 4/5/6/0`, 16, 260);
    const campPercent = Math.min(100, Math.floor(state.campTime / 12 * 100));
    ctx.textAlign = 'right';
    ctx.fillText(`Anti-triche ${AntiCheat.getSuspicion()}%`, width - 16, 28);
    ctx.fillText(`Anti-campeur ${campPercent}%`, width - 16, 54);
    if (state.eventActive) ctx.fillText(`Événement ${state.eventActive} ${Math.ceil(state.eventTime)}s`, width - 16, 80);
    if (state.ally) {
      const aiLabel = state.allyAI ? ` · IA G${state.allyAI.generation}` : '';
      ctx.fillText(`Allié ${CHARACTERS[state.ally.id].name} (${state.ally.role}${aiLabel})`, width - 16, 106);
    }
    if (state.enemies.some(enemy => enemy.type === 'traitor')) ctx.fillText('Traître actif', width - 16, 184);
    if (state.malusTimer > 0) ctx.fillText(state.malus, width - 16, 210);
    ctx.fillText(`Comp ${state.skillPoints} · Rép ${state.reputation} · Mat ${state.materials}`, width - 16, 236);
    ctx.fillText(`V${state.skills.vitality} D${state.skills.damage} C${state.skills.cooldown}`, width - 16, 262);
    if (state.director) ctx.fillText(`Director ${Math.round(state.director.difficulty * 100)}%`, width - 16, 282);
    if (state.enemySquad) ctx.fillText(`Escouade G${state.enemySquad.generation}`, width - 16, 306);
    if (state.synergyActive > 0) ctx.fillText(`Synergie ${Math.ceil(state.synergyActive)}s`, width - 16, 132);
    const abilityTier = RARITIES[abilityRarity(currentAbilityId())];
    ctx.fillText(`${currentAbilityName()} [${abilityTier.name}] ${state.abilityCooldown > 0 ? Math.ceil(state.abilityCooldown) + 's' : 'PRÊTE'}`, width - 16, 158);
    if (state.summons.length) ctx.fillText(`Invocations ${state.summons.length}`, width - 16, 380);
    if (state.character === 'magician') {
      const spell = currentSpell();
      ctx.textAlign = 'right';
      ctx.font = '16px monospace';
      ctx.fillStyle = spell.rarity.color;
      const spellCooldown = state.spellCooldown > 0 ? `${Math.ceil(state.spellCooldown)}s` : 'Y';
      ctx.fillText(`${spell.name} · ${spell.categoryLabel} · PWR ${spell.powerRating} · ${spell.rarity.name} · ${spellCooldown}`, width - 16, 404);
      ctx.fillStyle = '#00f0ff';
    }
    if (state.reloading > 0) {
      ctx.textAlign = 'left';
      ctx.fillText('RECHARGEMENT...', 16, 236);
    }
    if (state.messageTime > 0) {
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ff2bd6';
      ctx.fillText(state.message, width / 2, 60);
    }
    if (state.contentLog && state.contentLog.length) {
      ctx.textAlign = 'center';
      ctx.font = '14px monospace';
      ctx.fillStyle = '#ffd34d';
      ctx.fillText(`IA : ${state.contentLog[0].title}`, width / 2, 90);
    }
    if (state.bounty) {
      ctx.textAlign = 'right';
      ctx.font = '18px monospace';
      ctx.fillStyle = '#00f0ff';
      ctx.fillText(`Prime IA ${state.bounty.remaining} · +${state.bounty.reward}`, width - 16, 330);
    }
    if (state.climbMode || state.posZ > 0.05) {
      ctx.textAlign = 'right';
      ctx.font = '16px monospace';
      ctx.fillStyle = '#ffd34d';
      ctx.fillText(`Escalade ${Math.round(state.posZ * 100)}% · tir libre`, width - 16, 354);
    }
    if (state.paused || state.gameOver) {
      ctx.fillStyle = 'rgba(0,0,0,0.65)';
      ctx.fillRect(0, 0, width, height);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ff2bd6';
      ctx.font = '36px monospace';
      ctx.fillText(state.gameOver ? 'FIN DE PARTIE' : 'batle racoon duty x3d', width / 2, height / 2 - 20);
      ctx.fillStyle = '#00f0ff';
      ctx.font = '20px monospace';
      ctx.fillText(state.gameOver ? 'Clique pour rejouer' : 'Clique pour jouer ou reprendre', width / 2, height / 2 + 25);
    }
  }

  function isLowQuality() {
    return state.quality === 'low' || (state.quality === 'auto' && state.lowQuality);
  }

  function setQuality(quality) {
    if (!['auto', 'high', 'low'].includes(quality)) return;
    state.quality = quality;
    state.lowQuality = false;
    state.frameAverage = 0;
    state.qualityTimer = 0;
    resize();
    const labels = { auto: 'automatique', high: 'élevé', low: 'économique' };
    state.message = `Graphisme : ${labels[quality]}`;
    state.messageTime = 2;
  }

  function cycleQuality() {
    const qualities = ['auto', 'high', 'low'];
    const index = qualities.indexOf(state.quality);
    setQuality(qualities[(index + 1) % qualities.length]);
  }

  function updateQuality(rawDt) {
    if (state.quality !== 'auto' || state.lowQuality || !Number.isFinite(rawDt) || rawDt <= 0 || rawDt > 0.25) return;
    state.frameAverage = state.frameAverage ? state.frameAverage * 0.9 + rawDt * 0.1 : rawDt;
    state.qualityTimer += rawDt;
    if (state.qualityTimer < 2) return;
    if (state.frameAverage >= 0.033) {
      state.lowQuality = true;
      resize();
      state.message = 'Graphisme économique activé automatiquement';
      state.messageTime = 2;
    }
    state.qualityTimer = 0;
    state.frameAverage = 0;
  }

  function resize() {
    const width = Math.max(1, window.innerWidth);
    const height = Math.max(1, window.innerHeight);
    const maxWidth = isLowQuality() ? 960 : 1920;
    const maxHeight = isLowQuality() ? 540 : 1080;
    const scale = Math.min(1, maxWidth / width, maxHeight / height);
    canvas.width = Math.max(1, Math.floor(width * scale));
    canvas.height = Math.max(1, Math.floor(height * scale));
  }

  canvas.addEventListener('click', event => {
    if (!AntiCheat.validateEvent(event)) return;
    if (state.antiCheatLock) {
      AntiCheat.reset();
      state.antiCheatLock = false;
      state.paused = false;
      canvas.requestPointerLock();
      return;
    }
    if (state.gameOver) {
      resetGame();
      canvas.requestPointerLock();
      return;
    }
    if (document.pointerLockElement !== canvas) {
      state.paused = false;
      canvas.requestPointerLock();
      return;
    }
    shoot();
  });

  document.addEventListener('pointerlockchange', () => {
    if (document.pointerLockElement !== canvas && !state.gameOver) state.paused = true;
  });

  document.addEventListener('mousemove', event => {
    if (!AntiCheat.validateEvent(event)) return;
    if (document.pointerLockElement === canvas) state.angle += event.movementX * 0.002;
  });

  window.addEventListener('keydown', event => {
    if (!AntiCheat.validateEvent(event)) return;
    const key = event.key.toLowerCase();
    if (event.repeat && key !== ' ') return;
    if (state.characterSelect) {
      if (key === '1') selectCharacter('gwaenosaure');
      if (key === '2') selectCharacter('the-ironic-mask');
      if (key === '3') selectCharacter('pool');
      if (key === '4') selectCharacter('ghost');
      if (key === '5') selectCharacter('magician');
      return;
    }
    if (key === 'k') {
      cycleQuality();
      return;
    }
    if (key === 'p') {
      openCharacterSelect();
      return;
    }
    if (state.paused || state.gameOver) return;
    state.keys[key] = true;
    if (key === 'r') startReload();
    if (key === 'm') toggleMode();
    if (key === 'tab') {
      cycleGameMode();
      event.preventDefault();
    }
    if (key === 'q') switchSlot();
    if (key === '1') cycleLoadout(0);
    if (key === '2') cycleLoadout(1);
    if (key === 'g') throwGrenade();
    if (key === 'h') cycleUtility();
    if (key === 'c') placeC4();
    if (key === 'f') toggleDualWield();
    if (key === 'v') melee();
    if (key === 'e') useAbility();
    if (key === 'x') craft();
    if (key === 'l') cycleFaction();
    if (key === 'control') {
      toggleClimb();
      event.preventDefault();
    }
    if (key === 't') {
      if (state.character === 'magician') cycleSpell();
      else cycleAbility();
    }
    if (key === 'y' && state.character === 'magician') castSpell();
    if (key === 'u' && state.character === 'magician') cycleSpellSort();
    if (key === '4') unlockExclusiveSkill(0);
    if (key === '5') unlockExclusiveSkill(1);
    if (key === '6') unlockExclusiveSkill(2);
    if (key === '0') unlockNextExclusiveSkill();
    if (key === '7') spendSkill('vitality');
    if (key === '8') spendSkill('damage');
    if (key === '9') spendSkill('cooldown');
    if (event.code === 'Space') {
      shoot();
      event.preventDefault();
    }
  });

  window.addEventListener('keyup', event => {
    if (!AntiCheat.validateEvent(event)) return;
    state.keys[event.key.toLowerCase()] = false;
  });

  window.addEventListener('resize', resize);

  function frame(time) {
    const rawDt = (time - state.lastTime) / 1000 || 0;
    const dt = Math.min(rawDt, 0.05);
    state.lastTime = time;
    updateQuality(rawDt);
    updateGamepad(dt);
    update(dt);
    render();
    requestAnimationFrame(frame);
  }

  if (document.querySelectorAll) {
    document.querySelectorAll('.character-card').forEach(button => {
      button.addEventListener('click', () => selectCharacter(button.dataset.character));
    });
  }

  resize();
  resetGame();
  state.characterSelect = true;
  state.paused = true;
  updateCharacterCards();
  requestAnimationFrame(frame);
})();
