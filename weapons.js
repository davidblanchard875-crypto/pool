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
  rpg7: { name: 'RPG-7', damage: 100, rate: 1.5, ammo: 3, pellets: 1, spread: 0, range: 25, explosion: 2.5 },
  railgun: { name: 'Railgun Nova', damage: 70, rate: 0.75, ammo: 8, pellets: 1, spread: 0, range: 35, critical: 110, pierce: true },
  tesla: { name: 'Tesla Coil', damage: 16, rate: 0.22, ammo: 30, pellets: 1, spread: 0.02, range: 14, effect: 'chain' },
  plasma: { name: 'Plasma Lobster', damage: 32, rate: 0.38, ammo: 18, pellets: 1, spread: 0.01, range: 18, explosion: 1.4, effect: 'burn' },
  rubber: { name: 'Poulet Rubber', damage: 6, rate: 0.28, ammo: 24, pellets: 1, spread: 0.08, range: 10, effect: 'confetti' },
  disco: { name: 'Disco Ballistic', damage: 8, rate: 0.18, ammo: 36, pellets: 1, spread: 0.06, range: 12, effect: 'blind' },
  spaghetti: { name: 'Spaghetti Cannon', damage: 9, rate: 0.45, ammo: 16, pellets: 5, spread: 0.18, range: 8, effect: 'slow' },
  toxicgun: { name: 'Toxik Pen', damage: 7, rate: 0.12, ammo: 40, pellets: 1, spread: 0.03, range: 12, effect: 'gas' },
  dreamdart: { name: 'Dream Dart', damage: 3, rate: 0.55, ammo: 12, pellets: 1, spread: 0.01, range: 16, effect: 'sleep' },
  trojan: { name: 'Trojan Key', damage: 5, rate: 0.65, ammo: 10, pellets: 1, spread: 0, range: 18, effect: 'hack' },
  emptoaster: { name: 'EMP Toaster', damage: 12, rate: 0.9, ammo: 8, pellets: 1, spread: 0, range: 15, effect: 'emp' },
  cluster: { name: 'Cluster Cupid', damage: 40, rate: 1.3, ammo: 5, pellets: 1, spread: 0, range: 20, explosion: 1.8, effect: 'cluster' },
  boomboom: { name: 'Boum-Boum', damage: 75, rate: 1.5, ammo: 4, pellets: 1, spread: 0, range: 18, explosion: 2.8, effect: 'confetti' }
};

const LOADOUT_ORDER = [
  'pulse9', 'swift9', 'ak47', 'm4a1', 'desert', 'ragdrain', 'mp5', 'ump45',
  'longshot', 'awp', 'boomstick', 'rpg7', 'railgun', 'tesla', 'plasma', 'rubber',
  'disco', 'spaghetti', 'toxicgun', 'dreamdart', 'trojan', 'emptoaster', 'cluster', 'boomboom'
];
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
  rpg7: 2000,
  railgun: 0,
  tesla: 300,
  plasma: 600,
  rubber: 0,
  disco: 350,
  spaghetti: 700,
  toxicgun: 0,
  dreamdart: 800,
  trojan: 0,
  emptoaster: 1000,
  cluster: 1200,
  boomboom: 1800
};
const UTILITY_TYPES = ['pulse', 'semtex', 'molotov', 'flashbang', 'toxic', 'smoke', 'emp', 'cluster', 'confetti', 'sticky'];
const GRENADE_SPECS = {
  pulse: { name: 'Pulse', timer: 1.5, damage: 80, radius: 2.5 },
  semtex: { name: 'Semtex', timer: 2, damage: 120, radius: 2, target: true },
  molotov: { name: 'Molotov', zone: 'fire', time: 5, radius: 1.5 },
  flashbang: { name: 'Flashbang', blind: 3, radius: 4 },
  toxic: { name: 'Gaz toxique', zone: 'toxic', time: 6, radius: 2 },
  smoke: { name: 'Fumigène', zone: 'smoke', time: 5, radius: 2.5 },
  emp: { name: 'EMP', hack: 4, radius: 5 },
  cluster: { name: 'Cluster', timer: 1.5, damage: 60, radius: 1.8, cluster: true },
  confetti: { name: 'Confettis', timer: 1, damage: 10, radius: 2, blind: 3 },
  sticky: { name: 'Sticky Bomb', timer: 2, damage: 100, radius: 2.2, target: true }
};
