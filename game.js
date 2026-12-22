(() => {
  'use strict';

  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const FOV = Math.PI / 3;
  let map = [];
  let arena = null;
  const state = {
    posX: 2.5,
    posY: 2.5,
    angle: Math.PI / 2,
    health: 100,
    ammo: 30,
    score: 0,
    wave: 1,
    enemies: [],
    keys: {},
    paused: true,
    gameOver: false,
    reloading: 0,
    shootCooldown: 0,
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
    antiCheatLock: false
  };
  let zBuffer = [];
  let audioContext = null;
  const gamepadState = { moveX: 0, moveY: 0, run: false, shootHeld: false, reloadHeld: false, startHeld: false, modeHeld: false };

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

  function toggleMode() {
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
    state.message = 'Arène en mutation !';
    state.messageTime = 2;
  }

  function loadArena(index) {
    state.arenaIndex = ((index % ArenaSystem.count) + ArenaSystem.count) % ArenaSystem.count;
    arena = ArenaSystem.generate(state.arenaIndex);
    map = arena.map;
    state.posX = arena.playerSpawn.x;
    state.posY = arena.playerSpawn.y;
    state.angle = 0;
    state.health = 100;
    state.ammo = 30;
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
    state.shootCooldown = 0;
    state.spawnTimer = 0;
    spawnWave();
    state.message = `Arène #${state.arenaIndex + 1}/${ArenaSystem.count}`;
    state.messageTime = 2;
  }

  function nextArena() {
    loadArena(state.arenaIndex + 1);
  }

  function resetGame() {
    state.score = 0;
    state.gameOver = false;
    state.paused = false;
    state.antiCheatLock = false;
    AntiCheat.reset();
    loadArena(0);
  }

  function spawnEnemy() {
    if (!arena || !arena.enemySpawns.length) return;
    const spawn = arena.enemySpawns[Math.floor(Math.random() * arena.enemySpawns.length)];
    const monster = state.mode === 'mutation';
    state.enemies.push({
      x: spawn.x,
      y: spawn.y,
      hp: monster ? 150 : 100,
      cooldown: 0,
      type: monster ? 'monster' : 'soldier',
      speed: monster ? 1.2 : null,
      damage: monster ? 15 : 10
    });
  }

  function spawnWave() {
    if (!arena) return;
    const count = state.mode === 'mutation' ? Math.min(1 + state.wave, arena.enemySpawns.length) : Math.min(2 + state.wave, arena.enemySpawns.length);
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
    if (canMove(state.posX + dx, state.posY)) state.posX += dx;
    if (canMove(state.posX, state.posY + dy)) state.posY += dy;
  }

  function updateGamepad(dt) {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const pad = pads && pads[0];
    if (!pad) {
      gamepadState.moveX = 0;
      gamepadState.moveY = 0;
      gamepadState.run = false;
      gamepadState.shootHeld = false;
      gamepadState.reloadHeld = false;
      gamepadState.startHeld = false;
      gamepadState.modeHeld = false;
      return;
    }
    if (!AntiCheat.validateGamepad(pad)) {
      gamepadState.moveX = 0;
      gamepadState.moveY = 0;
      return;
    }
    const deadzone = 0.18;
    const leftX = Math.abs(pad.axes[0]) > deadzone ? pad.axes[0] : 0;
    const leftY = Math.abs(pad.axes[1]) > deadzone ? pad.axes[1] : 0;
    const rightX = Math.abs(pad.axes[2]) > deadzone ? pad.axes[2] : 0;
    gamepadState.moveX = leftX;
    gamepadState.moveY = leftY;
    gamepadState.run = Boolean(pad.buttons[10] && pad.buttons[10].pressed);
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
    if (modePressed && !gamepadState.modeHeld) toggleMode();
    gamepadState.modeHeld = modePressed;
  }

  function updatePlayer(dt) {
    const keyboardForward = (state.keys.w || state.keys.arrowup ? 1 : 0) - (state.keys.s || state.keys.arrowdown ? 1 : 0);
    const keyboardStrafe = (state.keys.d || state.keys.arrowright ? 1 : 0) - (state.keys.a || state.keys.arrowleft ? 1 : 0);
    const forward = Math.max(-1, Math.min(1, keyboardForward - gamepadState.moveY));
    const strafe = Math.max(-1, Math.min(1, keyboardStrafe + gamepadState.moveX));
    if (!forward && !strafe) return;
    const length = Math.hypot(forward, strafe);
    const speed = (state.keys.shift || gamepadState.run ? 4 : 2.5) * dt / length;
    const dx = (Math.cos(state.angle) * forward + Math.cos(state.angle + Math.PI / 2) * strafe) * speed;
    const dy = (Math.sin(state.angle) * forward + Math.sin(state.angle + Math.PI / 2) * strafe) * speed;
    tryMove(dx, dy);
  }

  function startReload() {
    if (state.reloading <= 0 && state.ammo < 30 && !state.gameOver) {
      state.reloading = 1.5;
      playTone(300, 0.08, 'triangle');
    }
  }

  function shoot() {
    if (state.paused || state.gameOver || state.reloading > 0 || state.shootCooldown > 0) return;
    if (state.ammo <= 0) {
      startReload();
      return;
    }
    state.ammo -= 1;
    state.shootCooldown = 0.12;
    state.muzzle = 0.06;
    state.recoil = 0.08;
    playTone(140, 0.06, 'square');
    let target = null;
    let targetDistance = Infinity;
    let targetPerfectAim = false;
    for (const enemy of state.enemies) {
      const dx = enemy.x - state.posX;
      const dy = enemy.y - state.posY;
      const distance = Math.hypot(dx, dy);
      const difference = Math.abs(normalizeAngle(Math.atan2(dy, dx) - state.angle));
      if (difference < Math.atan2(0.45, distance) + 0.02 && distance < targetDistance) {
        const wall = castRay(dx / distance, dy / distance);
        if (wall.distance > distance) {
          target = enemy;
          targetDistance = distance;
          targetPerfectAim = difference < 0.005;
        }
      }
    }
    if (target) {
      target.hp -= 34;
      playTone(650, 0.05, 'triangle');
      if (target.hp <= 0) {
        state.enemies = state.enemies.filter(enemy => enemy !== target);
        state.score += 100;
        state.message = 'Ennemi éliminé !';
        state.messageTime = 1.5;
      }
    }
    AntiCheat.registerShot(Boolean(target), targetPerfectAim);
  }

  function triggerEvent() {
    const event = arena.event;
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
      state.health = Math.min(100, state.health + 25);
      state.ammo = 30;
      state.message = 'Bonus : vie et munitions !';
    } else {
      state.message = 'Zone hostile : anti-campeur renforcé !';
    }
    state.messageTime = 2;
  }

  function updateTraps(dt) {
    for (const trap of arena.traps) {
      const distance = Math.hypot(state.posX - (trap.x + 0.5), state.posY - (trap.y + 0.5));
      if (distance < 1.3) {
        state.health -= (state.trapBoost > 0 ? 18 : 8) * dt;
        if (state.health <= 0) endGame();
      }
    }
    for (const enemy of state.enemies) {
      for (const trap of arena.traps) {
        if (Math.hypot(enemy.x - (trap.x + 0.5), enemy.y - (trap.y + 0.5)) < 1.1) enemy.hp -= 12 * dt;
      }
    }
    state.enemies = state.enemies.filter(enemy => {
      if (enemy.hp <= 0) {
        state.score += 100;
        return false;
      }
      return true;
    });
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
      state.health -= (state.eventActive === 'zone' ? 10 : 5) * dt;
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

  function updateEnemies(dt) {
    for (const enemy of state.enemies) {
      const dx = state.posX - enemy.x;
      const dy = state.posY - enemy.y;
      const distance = Math.hypot(dx, dy);
      enemy.cooldown -= dt;
      if (distance > 0.55) {
        const speed = (enemy.speed || 0.7 + state.wave * 0.08) * dt;
        const moveX = dx / distance * speed;
        const moveY = dy / distance * speed;
        if (canMove(enemy.x + moveX, enemy.y)) enemy.x += moveX;
        if (canMove(enemy.x, enemy.y + moveY)) enemy.y += moveY;
      }
      if (distance < 0.75 && enemy.cooldown <= 0) {
        state.health -= enemy.damage || 10;
        enemy.cooldown = 1;
        playTone(90, 0.12, 'sawtooth');
        if (state.health <= 0) endGame();
      }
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
          state.message = 'Monstre arrived !';
          state.messageTime = 2;
        }
        state.monsterTimer = 10;
      }
    }
    state.shootCooldown = Math.max(0, state.shootCooldown - dt);
    state.muzzle = Math.max(0, state.muzzle - dt);
    state.recoil = Math.max(0, state.recoil - dt * 0.5);
    state.messageTime = Math.max(0, state.messageTime - dt);
    if (state.reloading > 0) {
      state.reloading -= dt;
      if (state.reloading <= 0) state.ammo = 30;
    }
    const previousX = state.posX;
    const previousY = state.posY;
    updatePlayer(dt);
    if (!AntiCheat.validateMovement(Math.hypot(state.posX - previousX, state.posY - previousY))) {
      state.posX = previousX;
      state.posY = previousY;
    }
    updateEnemies(dt);
    updateTraps(dt);
    updateAntiCamp(dt);
    if (state.enemies.length === 0) {
      state.spawnTimer += dt;
      if (state.spawnTimer > 2) {
        if (state.wave >= 3) nextArena();
        else {
          state.wave += 1;
          spawnWave();
          state.message = `Vague ${state.wave}`;
          state.messageTime = 2;
        }
      }
    }
  }

  function drawEnemy(enemy, dirX, dirY, planeX, planeY) {
    const spriteX = enemy.x - state.posX;
    const spriteY = enemy.y - state.posY;
    const inverseDeterminant = 1 / (planeX * dirY - dirX * planeY);
    const transformX = inverseDeterminant * (dirY * spriteX - dirX * spriteY);
    const transformY = inverseDeterminant * (-planeY * spriteX + planeX * spriteY);
    if (transformY <= 0.1) return;
    const screenX = canvas.width / 2 * (1 + transformX / transformY);
    const size = Math.abs(canvas.height / transformY) * (enemy.type === 'monster' ? 0.8 : 0.65);
    if (screenX < -size || screenX > canvas.width + size) return;
    const column = Math.max(0, Math.min(canvas.width - 1, Math.floor(screenX)));
    if (transformY > zBuffer[column]) return;
    const top = canvas.height / 2 - size / 2;
    ctx.fillStyle = enemy.type === 'monster' ? '#7a2bd4' : '#b52b2b';
    ctx.fillRect(screenX - size * 0.22, top + size * 0.25, size * 0.44, size * 0.65);
    ctx.fillStyle = enemy.type === 'monster' ? '#b26bff' : '#e05a4a';
    ctx.fillRect(screenX - size * 0.16, top, size * 0.32, size * 0.28);
    ctx.fillStyle = '#111';
    ctx.fillRect(screenX - size * 0.12, top + size * 0.08, size * 0.24, size * 0.06);
    ctx.fillStyle = '#fff';
    ctx.fillRect(screenX - size * 0.22, top - size * 0.08, size * 0.44 * Math.max(0, enemy.hp / 100), 4);
  }

  function render() {
    const width = canvas.width;
    const height = canvas.height;
    const dirX = Math.cos(state.angle);
    const dirY = Math.sin(state.angle);
    const planeX = -dirY * Math.tan(FOV / 2);
    const planeY = dirX * Math.tan(FOV / 2);
    ctx.fillStyle = '#26303d';
    ctx.fillRect(0, 0, width, height / 2);
    ctx.fillStyle = '#17191d';
    ctx.fillRect(0, height / 2, width, height / 2);
    zBuffer = new Array(width).fill(Infinity);
    for (let x = 0; x < width; x += 2) {
      const cameraX = 2 * x / width - 1;
      const rayX = dirX + planeX * cameraX;
      const rayY = dirY + planeY * cameraX;
      const hit = castRay(rayX, rayY);
      const lineHeight = height / hit.distance;
      const shade = Math.max(35, 150 - hit.distance * 18);
      if (hit.cell === 'S') ctx.fillStyle = 'rgb(180,40,40)';
      else if (hit.cell === 'F') ctx.fillStyle = 'rgb(220,120,30)';
      else ctx.fillStyle = hit.side === 0 ? `rgb(${shade},${shade * 0.55},${shade * 0.35})` : `rgb(${shade * 0.7},${shade * 0.45},${shade * 0.3})`;
      ctx.fillRect(x, height / 2 - lineHeight / 2, 2, lineHeight);
      zBuffer[x] = hit.distance;
      zBuffer[Math.min(width - 1, x + 1)] = hit.distance;
    }
    const enemies = [...state.enemies].sort((a, b) => {
      return Math.hypot(b.x - state.posX, b.y - state.posY) - Math.hypot(a.x - state.posX, a.y - state.posY);
    });
    for (const enemy of enemies) drawEnemy(enemy, dirX, dirY, planeX, planeY);
    const gunY = height - 90 + state.recoil * 120;
    ctx.fillStyle = '#222';
    ctx.fillRect(width / 2 - 18, gunY, 36, 100);
    ctx.fillStyle = '#444';
    ctx.fillRect(width / 2 - 8, gunY - 45, 16, 55);
    if (state.muzzle > 0) {
      ctx.fillStyle = '#ffd34d';
      ctx.beginPath();
      ctx.arc(width / 2, gunY - 50, 18, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(width / 2 - 10, height / 2);
    ctx.lineTo(width / 2 + 10, height / 2);
    ctx.moveTo(width / 2, height / 2 - 10);
    ctx.lineTo(width / 2, height / 2 + 10);
    ctx.stroke();
    ctx.textAlign = 'left';
    ctx.font = '18px monospace';
    ctx.fillStyle = '#fff';
    ctx.fillText(`Arène ${state.arenaIndex + 1}/${ArenaSystem.count}`, 16, 28);
    ctx.fillText(`Temps ${Math.ceil(state.matchTime)}s`, 16, 54);
    ctx.fillText(`Vague ${state.wave}/3`, 16, 80);
    ctx.fillText(`Vie ${state.health}`, 16, 106);
    ctx.fillText(`Mun ${state.ammo}/30`, 16, 132);
    ctx.fillText(`Score ${state.score}`, 16, 158);
    const campPercent = Math.min(100, Math.floor(state.campTime / 12 * 100));
    ctx.textAlign = 'right';
    ctx.fillText(`Anti-campeur ${campPercent}%`, width - 16, 28);
    if (state.eventActive) ctx.fillText(`Événement ${state.eventActive} ${Math.ceil(state.eventTime)}s`, width - 16, 54);
    ctx.fillText(`Mode ${state.mode}`, width - 16, 80);
    ctx.fillText(`Anti-triche ${AntiCheat.getSuspicion()}%`, width - 16, 106);
    if (state.reloading > 0) {
      ctx.textAlign = 'left';
      ctx.fillText('RECHARGEMENT...', 16, 184);
    }
    if (state.messageTime > 0) {
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffd34d';
      ctx.fillText(state.message, width / 2, 60);
    }
    if (state.paused || state.gameOver) {
      ctx.fillStyle = 'rgba(0,0,0,0.65)';
      ctx.fillRect(0, 0, width, height);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fff';
      ctx.font = '36px monospace';
      ctx.fillText(state.gameOver ? 'GAME OVER' : 'POOL FPS', width / 2, height / 2 - 20);
      ctx.font = '20px monospace';
      ctx.fillText(state.gameOver ? 'Clique pour rejouer' : 'Clique pour jouer ou reprendre', width / 2, height / 2 + 25);
    }
  }

  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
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
    state.keys[key] = true;
    if (key === 'r') startReload();
    if (key === 'm') toggleMode();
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
    const dt = Math.min((time - state.lastTime) / 1000 || 0, 0.05);
    state.lastTime = time;
    updateGamepad(dt);
    update(dt);
    render();
    requestAnimationFrame(frame);
  }

  resize();
  AntiCheat.reset();
  loadArena(0);
  state.paused = true;
  requestAnimationFrame(frame);
})();
