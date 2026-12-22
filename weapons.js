const WEAPONS = {
  pulse9: { name: 'Pulse-9', damage: 18, rate: 0.35, ammo: 30, pellets: 3, spread: 0.02, range: 20 },
  swift9: { name: 'Swift-9', damage: 12, rate: 0.08, ammo: 40, pellets: 1, spread: 0.03, range: 15 },
  ragdrain: { name: 'Ragdrain', damage: 12, rate: 0.8, ammo: 8, pellets: 6, spread: 0.12, range: 8, knockback: 0.5 },
  longshot: { name: 'Longshot', damage: 100, rate: 1, ammo: 5, pellets: 1, spread: 0.001, range: 30, critical: 150 },
  boomstick: { name: 'Boomstick', damage: 80, rate: 1.2, ammo: 4, pellets: 1, spread: 0, range: 20, explosion: 2 }
};

const LOADOUT_ORDER = ['pulse9', 'swift9', 'ragdrain', 'longshot', 'boomstick'];
const WEAPON_UNLOCKS = { pulse9: 0, swift9: 0, ragdrain: 500, longshot: 1000, boomstick: 1500 };
