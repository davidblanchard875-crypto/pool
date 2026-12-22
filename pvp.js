(() => {
  'use strict';

  const canvas = document.getElementById('pvp');
  const ctx = canvas.getContext('2d');
  const walls = [
    { x: 350, y: 120, w: 100, h: 40 },
    { x: 350, y: 440, w: 100, h: 40 },
    { x: 180, y: 220, w: 40, h: 160 },
    { x: 580, y: 220, w: 40, h: 160 }
  ];
  const state = {
    players: [],
    bullets: [],
    keys: {},
    winner: null,
    lastTime: 0
  };

  function reset() {
    state.players = [
      { id: 'P1', x: 150, y: 300, health: 100, cooldown: 0, color: '#00f0ff' },
      { id: 'P2', x: 650, y: 300, health: 100, cooldown: 0, color: '#ff2bd6' }
    ];
    state.bullets = [];
    state.winner = null;
    state.keys = {};
  }

  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }

  function circleHitsWall(x, y, radius) {
    return walls.some(wall => x + radius > wall.x && x - radius < wall.x + wall.w && y + radius > wall.y && y - radius < wall.y + wall.h);
  }

  function movePlayer(player, dx, dy) {
    const radius = 14;
    if (!circleHitsWall(player.x + dx, player.y, radius)) player.x += dx;
    if (!circleHitsWall(player.x, player.y + dy, radius)) player.y += dy;
    player.x = Math.max(radius, Math.min(canvas.width - radius, player.x));
    player.y = Math.max(radius, Math.min(canvas.height - radius, player.y));
  }

  function shoot(player, target) {
    if (state.winner || player.cooldown > 0) return;
    player.cooldown = 0.35;
    const dx = target.x - player.x;
    const dy = target.y - player.y;
    const distance = Math.hypot(dx, dy) || 1;
    state.bullets.push({
      x: player.x,
      y: player.y,
      vx: dx / distance * 600,
      vy: dy / distance * 600,
      owner: player.id,
      life: 1.5,
      color: player.color
    });
  }

  function update(dt) {
    if (state.winner) return;
    const [p1, p2] = state.players;
    p1.cooldown = Math.max(0, p1.cooldown - dt);
    p2.cooldown = Math.max(0, p2.cooldown - dt);
    const speed = 180 * dt;
    if (state.keys.w) movePlayer(p1, 0, -speed);
    if (state.keys.s) movePlayer(p1, 0, speed);
    if (state.keys.a) movePlayer(p1, -speed, 0);
    if (state.keys.d) movePlayer(p1, speed, 0);
    if (state.keys.arrowup) movePlayer(p2, 0, -speed);
    if (state.keys.arrowdown) movePlayer(p2, 0, speed);
    if (state.keys.arrowleft) movePlayer(p2, -speed, 0);
    if (state.keys.arrowright) movePlayer(p2, speed, 0);
    if (state.keys[' ']) shoot(p1, p2);
    if (state.keys.enter) shoot(p2, p1);
    const remaining = [];
    for (const bullet of state.bullets) {
      bullet.life -= dt;
      bullet.x += bullet.vx * dt;
      bullet.y += bullet.vy * dt;
      if (bullet.life <= 0 || bullet.x < 0 || bullet.y < 0 || bullet.x > canvas.width || bullet.y > canvas.height) continue;
      if (circleHitsWall(bullet.x, bullet.y, 3)) continue;
      const target = bullet.owner === 'P1' ? p2 : p1;
      if (Math.hypot(target.x - bullet.x, target.y - bullet.y) < 16) {
        target.health -= 10;
        if (target.health <= 0) {
          target.health = 0;
          state.winner = bullet.owner;
          state.bullets = [];
          return;
        }
        continue;
      }
      remaining.push(bullet);
    }
    state.bullets = remaining;
  }

  function drawPlayer(player) {
    ctx.save();
    ctx.shadowColor = player.color;
    ctx.shadowBlur = 18;
    ctx.fillStyle = player.color;
    ctx.beginPath();
    ctx.arc(player.x, player.y, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#fff';
    ctx.font = '16px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(player.id, player.x, player.y - 24);
    ctx.fillStyle = '#222';
    ctx.fillRect(player.x - 25, player.y - 42, 50, 6);
    ctx.fillStyle = player.color;
    ctx.fillRect(player.x - 25, player.y - 42, 50 * player.health / 100, 6);
  }

  function render() {
    ctx.fillStyle = '#090014';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = 'rgba(0,240,255,0.08)';
    ctx.lineWidth = 1;
    for (let x = 0; x < canvas.width; x += 40) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, canvas.height);
      ctx.stroke();
    }
    for (let y = 0; y < canvas.height; y += 40) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(canvas.width, y);
      ctx.stroke();
    }
    for (const wall of walls) {
      ctx.fillStyle = '#242038';
      ctx.fillRect(wall.x, wall.y, wall.w, wall.h);
      ctx.strokeStyle = '#ff2bd6';
      ctx.shadowColor = '#ff2bd6';
      ctx.shadowBlur = 8;
      ctx.strokeRect(wall.x, wall.y, wall.w, wall.h);
      ctx.shadowBlur = 0;
    }
    for (const bullet of state.bullets) {
      ctx.fillStyle = bullet.color;
      ctx.beginPath();
      ctx.arc(bullet.x, bullet.y, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const player of state.players) drawPlayer(player);
    ctx.textAlign = 'center';
    ctx.font = '20px monospace';
    ctx.fillStyle = '#00f0ff';
    ctx.fillText('DUEL LOCAL — P1 cyan vs P2 magenta', canvas.width / 2, 36);
    if (state.winner) {
      ctx.fillStyle = 'rgba(0,0,0,0.7)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = state.winner === 'P1' ? '#00f0ff' : '#ff2bd6';
      ctx.font = '42px monospace';
      ctx.fillText(`${state.winner} GAGNE`, canvas.width / 2, canvas.height / 2);
      ctx.fillStyle = '#fff';
      ctx.font = '20px monospace';
      ctx.fillText('Appuie sur R pour recommencer', canvas.width / 2, canvas.height / 2 + 40);
    }
  }

  window.addEventListener('keydown', event => {
    const key = event.key.toLowerCase();
    if (key === 'r') {
      reset();
      return;
    }
    state.keys[key] = true;
    if (key === ' ' || key === 'enter' || key.startsWith('arrow')) event.preventDefault();
  });

  window.addEventListener('keyup', event => {
    state.keys[event.key.toLowerCase()] = false;
  });

  window.addEventListener('resize', resize);

  function frame(time) {
    const dt = Math.min((time - state.lastTime) / 1000 || 0, 0.05);
    state.lastTime = time;
    update(dt);
    render();
    requestAnimationFrame(frame);
  }

  resize();
  reset();
  requestAnimationFrame(frame);
})();
