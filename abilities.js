const ABILITY_TYPES = [
  { id: 'blink', name: 'Blink', rarity: 0, unlock: 0 },
  { id: 'aegis', name: 'Aegis', rarity: 1, unlock: 250 },
  { id: 'haste', name: 'Haste', rarity: 0, unlock: 0 },
  { id: 'freeze', name: 'Freeze', rarity: 1, unlock: 250 },
  { id: 'gravity', name: 'Gravity Well', rarity: 2, unlock: 750 },
  { id: 'meteor', name: 'Meteor', rarity: 3, unlock: 1500 },
  { id: 'chain', name: 'Chain Lightning', rarity: 2, unlock: 750 },
  { id: 'clone', name: 'Clone Magique', rarity: 2, unlock: 750 },
  { id: 'wolf', name: 'Loup Spectral', rarity: 2, unlock: 1000 },
  { id: 'shockwave', name: 'Shockwave', rarity: 1, unlock: 250 },
  { id: 'nanites', name: 'Nanites', rarity: 0, unlock: 0 },
  { id: 'rainbow', name: 'Rainbow Bomb', rarity: 3, unlock: 2000 }
];

const CHARACTER_SKILL_TREE = {
  gwaenosaure: [
    { id: 'dino_blink', name: 'Dash Fantôme Dino', base: 'blink', rarity: 1, cost: 1 },
    { id: 'dino_quake', name: 'Quake Queue', base: 'shockwave', rarity: 2, cost: 2 },
    { id: 'dino_meteor', name: 'Météore Dino', base: 'meteor', rarity: 3, cost: 3 },
    { id: 'dino_void', name: 'Néant Gravitaire', base: 'voidSingularity', rarity: 3, cost: 4 },
    { id: 'dino_meteors', name: 'Pluie de Météores', base: 'meteorShower', rarity: 3, cost: 5 }
  ],
  'the-ironic-mask': [
    { id: 'mask_aegis', name: 'Aegis Ironique', base: 'aegis', rarity: 1, cost: 1 },
    { id: 'mask_freeze', name: 'Givre Masqué', base: 'freeze', rarity: 2, cost: 2 },
    { id: 'mask_rainbow', name: 'Rainbow Bastion', base: 'rainbow', rarity: 3, cost: 3 },
    { id: 'mask_solar', name: 'Aegis Solaire', base: 'solarAegis', rarity: 3, cost: 4 },
    { id: 'mask_rainbow_void', name: 'Singularité Arc-en-Ciel', base: 'rainbowSingularity', rarity: 3, cost: 5 }
  ],
  pool: [
    { id: 'pool_shock', name: 'Onde Opérateur', base: 'shockwave', rarity: 1, cost: 1 },
    { id: 'pool_meteor', name: 'Cluster Démolition', base: 'meteor', rarity: 2, cost: 2 },
    { id: 'pool_nanites', name: 'Nanites POOL', base: 'nanites', rarity: 3, cost: 3 },
    { id: 'pool_portal', name: 'Portail du Vide', base: 'voidPortal', rarity: 3, cost: 4 },
    { id: 'pool_clone_king', name: 'Roi des Clones', base: 'cloneKing', rarity: 3, cost: 5 }
  ],
  ghost: [
    { id: 'ghost_blink', name: 'Blink Au-delà', base: 'blink', rarity: 1, cost: 1 },
    { id: 'ghost_freeze', name: 'Freeze Spectral', base: 'freeze', rarity: 2, cost: 2 },
    { id: 'ghost_clone', name: 'Clone Fantôme', base: 'clone', rarity: 3, cost: 3 },
    { id: 'ghost_time', name: 'Arrêt du Temps', base: 'timeStop', rarity: 3, cost: 4 },
    { id: 'ghost_swarm', name: 'Essaim Spectral', base: 'spectralSwarm', rarity: 3, cost: 5 }
  ],
  magician: [
    { id: 'mage_wolf', name: 'Loup du Sortilège', base: 'wolf', rarity: 1, cost: 1 },
    { id: 'mage_dragon', name: 'Dragon Firestorm', base: 'meteor', rarity: 2, cost: 2 },
    { id: 'mage_rainbow', name: 'Rainbow Grimoire', base: 'rainbow', rarity: 3, cost: 3 },
    { id: 'mage_cosmic', name: 'Dragon Cosmique', base: 'cosmicDragon', rarity: 3, cost: 4 }
  ]
};
