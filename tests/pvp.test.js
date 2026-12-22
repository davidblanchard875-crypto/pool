const test = require('node:test');
const assert = require('node:assert/strict');
const { createPvp } = require('./helpers');

test('reset efface les entrées encore pressées', () => {
  const game = createPvp();
  const { state } = game.api;
  game.listeners.keydown({ key: ' ', preventDefault: () => {} });
  assert.equal(state.keys[' '], true);
  game.listeners.keydown({ key: 'r', preventDefault: () => {} });
  assert.ok(!state.keys[' ']);
});

test('le gagnant ne change pas dans la même frame', () => {
  const { api } = createPvp();
  const { state } = api;
  const [p1, p2] = state.players;
  p1.health = 10;
  p2.health = 10;
  state.bullets = [
    { x: p2.x, y: p2.y, vx: 0, vy: 0, owner: 'P1', life: 1, color: '#00f0ff' },
    { x: p1.x, y: p1.y, vx: 0, vy: 0, owner: 'P2', life: 1, color: '#ff2bd6' }
  ];
  api.update(0.016);
  assert.equal(state.winner, 'P1');
});
