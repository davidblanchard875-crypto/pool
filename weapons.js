const WEAPONS = {
  pulse9: { name: 'Pulse-9', damage: 18, rate: 0.35, ammo: 30, pellets: 3, spread: 0.02, range: 20 },
  swift9: { name: 'Swift-9', damage: 12, rate: 0.08, ammo: 40, pellets: 1, spread: 0.03, range: 15 },
  ak47: { name: 'AK-47', damage: 30, rate: 0.12, ammo: 30, pellets: 1, spread: 0.04, range: 20 },
  m4a1: { name: 'M4A1', damage: 22, rate: 0.1, ammo: 30, pellets: 1, spread: 0.025, range: 20 },
  desert: { name: 'Desert Eagle', damage: 60, rate: 0.5, ammo: 7, pellets: 1, spread: 0.01, range: 15 },
  ragdrain: { name: 'Ragdrain', damage: 12, rate: 0.8, ammo: 8, pellets: 6, spread: 0.12, range: 8, knockback: 0.5 },
  mp5: { name: 'MP5', damage: 14, rate: 0.07, ammo: 40, pellets: 1, spread: 0.02, range: 15 },
  ump45: { name: 'UMP45', damage: 20, rate: 0.12, ammo: 30, pellets: 1, spread: 0.035, range: 12 },
  longshot: { name: 'Longshot', damage: 100, rate: 1, ammo: 5, pellets: 1, spread: 0.001, range: 30, critical: 150 },
  awp: { name: 'AWP', damage: 150, rate: 1.5, ammo: 5, pellets: 1, spread: 0.001, range: 40, critical: 200 },
  boomstick: { name: 'Boomstick', damage: 80, rate: 1.2, ammo: 4, pellets: 1, spread: 0, range: 20, explosion: 2 },
  rpg7: { name: 'RPG-7', damage: 100, rate: 1.5, ammo: 3, pellets: 1, spread: 0, range: 25, explosion: 2.5 }
};

const LOADOUT_ORDER = ['pulse9', 'swift9', 'ak47', 'm4a1', 'desert', 'ragdrain', 'mp5', 'ump45', 'longshot', 'awp', 'boomstick', 'rpg7'];
const WEAPON_UNLOCKS = {
  pulse9: 0,
  swift9: 0,
  ak47: 0,
  m4a1: 0,
  desert: 250,
  ragdrain: 500,
  mp5: 750,
  ump45: 1000,
  longshot: 1000,
  awp: 1500,
  boomstick: 1500,
  rpg7: 2000
};
const UTILITY_TYPES = ['pulse', 'semtex', 'molotov', 'flashbang'];
