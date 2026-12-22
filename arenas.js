const ArenaSystem = (() => {
  'use strict';

  const count = 12000;
  const events = ['pieges', 'ennemis', 'bonus', 'zone'];

  function random(seed) {
    let value = seed >>> 0;
    return () => {
      value = (value + 0x6D2B79F5) >>> 0;
      let t = value;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function generate(index) {
    const rand = random(index * 1013 + 7);
    const large = rand() < 0.5;
    const size = large ? 18 + Math.floor(rand() * 5) : 12 + Math.floor(rand() * 4);
    const grid = Array.from({ length: size }, () => Array(size).fill('.'));
    for (let i = 0; i < size; i += 1) {
      grid[0][i] = '#';
      grid[size - 1][i] = '#';
      grid[i][0] = '#';
      grid[i][size - 1] = '#';
    }
    const wallCount = Math.floor(size * size * (large ? 0.08 : 0.12));
    for (let i = 0; i < wallCount; i += 1) {
      const x = 1 + Math.floor(rand() * (size - 2));
      const y = 1 + Math.floor(rand() * (size - 2));
      grid[y][x] = rand() < 0.2 ? 'D' : '#';
      if (rand() < 0.3 && x + 1 < size - 1) grid[y][x + 1] = rand() < 0.2 ? 'D' : '#';
    }
    const startX = 1;
    const startY = 1;
    for (let y = startY - 1; y <= startY + 1; y += 1) {
      for (let x = startX - 1; x <= startX + 1; x += 1) {
        if (y > 0 && y < size - 1 && x > 0 && x < size - 1) grid[y][x] = '.';
      }
    }
    const traps = [];
    const trapCount = 6 + Math.floor(rand() * 10);
    for (let i = 0; i < trapCount; i += 1) {
      const x = 1 + Math.floor(rand() * (size - 2));
      const y = 1 + Math.floor(rand() * (size - 2));
      if (Math.abs(x - startX) < 2 && Math.abs(y - startY) < 2) continue;
      grid[y][x] = rand() < 0.5 ? 'S' : 'F';
      traps.push({ x, y, type: grid[y][x] });
    }
    const demolitionX = startX + 2;
    const demolitionY = startY;
    grid[demolitionY][demolitionX] = 'D';
    for (let i = traps.length - 1; i >= 0; i -= 1) {
      if (traps[i].x === demolitionX && traps[i].y === demolitionY) traps.splice(i, 1);
    }
    const reachable = [];
    const queue = [[startX, startY]];
    const seen = new Set([`${startX},${startY}`]);
    for (let head = 0; head < queue.length; head += 1) {
      const [x, y] = queue[head];
      if (grid[y][x] === '.') reachable.push({ x: x + 0.5, y: y + 0.5 });
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx;
        const ny = y + dy;
        const key = `${nx},${ny}`;
        if (nx <= 0 || ny <= 0 || nx >= size - 1 || ny >= size - 1 || seen.has(key)) continue;
        if (grid[ny][nx] === '.') {
          seen.add(key);
          queue.push([nx, ny]);
        }
      }
    }
    const playerSpawn = { x: startX + 0.5, y: startY + 0.5 };
    const far = reachable.filter(point => Math.hypot(point.x - playerSpawn.x, point.y - playerSpawn.y) > size * 0.35);
    const pool = far.length ? far : reachable;
    for (let i = pool.length - 1; i > 0; i -= 1) {
      const j = Math.floor(rand() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    const enemySpawns = pool.slice(0, 10);
    if (!enemySpawns.length) {
      grid[size - 2][size - 2] = '.';
      enemySpawns.push({ x: size - 1.5, y: size - 1.5 });
    }
    const event = events[Math.floor(rand() * events.length)];
    return { index, size, large, map: grid, traps, playerSpawn, enemySpawns, event };
  }

  return { count, generate };
})();
