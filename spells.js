const SpellSystem = (() => {
  'use strict';

  const component = (id, name, extra = {}) => ({ id, name, ...extra });
  const categoryNames = {
    offense: 'Offensive',
    control: 'Contrôle',
    defense: 'Défense',
    summon: 'Invocation',
    utility: 'Utilitaire'
  };
  const components = [
    {
      key: 'element',
      values: [
        component('fire', 'Feu'), component('ice', 'Givre'), component('void', 'Vide'),
        component('lightning', 'Foudre'), component('nature', 'Nature'), component('arcane', 'Arcane'),
        component('poison', 'Poison'), component('holy', 'Sacré'), component('shadow', 'Ombre'),
        component('cosmic', 'Cosmique')
      ]
    },
    {
      key: 'shape',
      values: [
        component('bolt', 'Trait'), component('orb', 'Orbe'), component('beam', 'Rayon'),
        component('wave', 'Vague'), component('rain', 'Pluie'), component('spike', 'Pic'),
        component('ring', 'Anneau'), component('dragon', 'Dragon'), component('wolf', 'Loup'),
        component('portal', 'Portail')
      ]
    },
    {
      key: 'effect',
      values: [
        component('damage', 'Dégâts', { category: 'offense' }),
        component('slow', 'Ralentissement', { category: 'control' }),
        component('burn', 'Incendie', { category: 'offense' }),
        component('freeze', 'Gel', { category: 'control' }),
        component('pull', 'Aspiration', { category: 'control' }),
        component('blind', 'Aveuglement', { category: 'control' }),
        component('heal', 'Soin', { category: 'defense' }),
        component('shield', 'Bouclier', { category: 'defense' }),
        component('summon', 'Invocation', { category: 'summon' }),
        component('score', 'Score', { category: 'utility' })
      ]
    },
    {
      key: 'target',
      values: [
        component('self', 'Soi'), component('nearest', 'Plus proche'), component('area', 'Zone'),
        component('forward', 'Frontale'), component('random', 'Aléatoire'), component('ally', 'Allié'),
        component('boss', 'Boss'), component('all', 'Tous'), component('single', 'Unique'),
        component('chain', 'Chaîne')
      ]
    },
    {
      key: 'modifier',
      values: [
        component('normal', 'Standard'), component('rapid', 'Rapide'), component('heavy', 'Lourde'),
        component('precise', 'Précise'), component('wild', 'Sauvage'), component('stable', 'Stable'),
        component('echo', 'Écho'), component('piercing', 'Perforante'), component('homing', 'Guidée'),
        component('overloaded', 'Surchargée')
      ]
    },
    {
      key: 'rarity',
      values: [
        { id: 'common', name: 'Commun', rank: 0, multiplier: 1, color: '#9aa0a6' },
        { id: 'rare', name: 'Rare', rank: 1, multiplier: 1.15, color: '#2b7ad9' },
        { id: 'epic', name: 'Épique', rank: 2, multiplier: 1.3, color: '#7a2bd4' },
        { id: 'legendary', name: 'Légendaire', rank: 3, multiplier: 1.5, color: '#ffd34d' },
        { id: 'mythic', name: 'Mythique', rank: 4, multiplier: 1.7, color: '#ff2bd6' },
        { id: 'divine', name: 'Divin', rank: 5, multiplier: 1.9, color: '#fff2a8' },
        { id: 'ancient', name: 'Antique', rank: 6, multiplier: 2.1, color: '#b26bff' },
        { id: 'stellar', name: 'Stellaire', rank: 7, multiplier: 2.3, color: '#00f0ff' },
        { id: 'primordial', name: 'Primordial', rank: 8, multiplier: 2.6, color: '#4dff88' },
        { id: 'infinite', name: 'Infini', rank: 9, multiplier: 3, color: '#ffffff' }
      ]
    },
    { key: 'duration', values: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] },
    { key: 'power', values: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] },
    { key: 'radius', values: [1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 6] },
    { key: 'cooldown', values: [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10] },
    {
      key: 'summon',
      values: [
        { id: 'pixie', name: 'Pixie', speed: 2.2, damage: 12, range: 8, rate: 0.7 },
        { id: 'dragon', name: 'Dragon', speed: 1.4, damage: 24, range: 7, rate: 1.1 },
        { id: 'golem', name: 'Golem', speed: 0.9, damage: 34, range: 5, rate: 1.5 },
        { id: 'wolf', name: 'Loup', speed: 2.8, damage: 28, range: 7, rate: 0.6 },
        { id: 'clone', name: 'Clone', speed: 2, damage: 18, range: 8, rate: 0.8 },
        { id: 'spectralWolf', name: 'Loup Spectral', speed: 3, damage: 22, range: 8, rate: 0.55 },
        { id: 'cosmicDragon', name: 'Dragon Cosmique', speed: 2, damage: 45, range: 9, rate: 0.8 },
        { id: 'cloneKing', name: 'Roi des Clones', speed: 2.8, damage: 40, range: 9, rate: 0.55 },
        { id: 'phantom', name: 'Phantom', speed: 2.5, damage: 20, range: 7, rate: 0.8 },
        { id: 'treant', name: 'Tréant', speed: 0.7, damage: 40, range: 5, rate: 1.6 }
      ]
    },
    {
      key: 'visual',
      values: [
        { id: 'neon', name: 'Néon', color: '#00f0ff' },
        { id: 'rainbow', name: 'Arc-en-ciel', color: '#ff2bd6' },
        { id: 'ghost', name: 'Fantôme', color: '#b8f5ff' },
        { id: 'fire', name: 'Feu', color: '#ff8a2b' },
        { id: 'ice', name: 'Givre', color: '#6bb6ff' },
        { id: 'void', name: 'Vide', color: '#7a2bd4' },
        { id: 'gold', name: 'Or', color: '#ffd34d' },
        { id: 'purple', name: 'Violet', color: '#b26bff' },
        { id: 'green', name: 'Vert', color: '#4dff88' },
        { id: 'white', name: 'Blanc', color: '#ffffff' }
      ]
    },
    { key: 'variant', values: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] }
  ];
  const count = components.reduce((total, item) => total * item.values.length, 1);

  function generate(index) {
    if (!Number.isSafeInteger(index) || index < 0 || index >= count) throw new RangeError('Index de sort invalide');
    let remainder = index;
    const selected = {};
    for (let componentIndex = components.length - 1; componentIndex >= 0; componentIndex -= 1) {
      const item = components[componentIndex];
      const valueIndex = remainder % item.values.length;
      selected[item.key] = item.values[valueIndex];
      remainder = Math.floor(remainder / item.values.length);
    }
    const powerRating = Math.round(selected.power * selected.rarity.multiplier * 10) / 10;
    return {
      id: index,
      ...selected,
      type: selected.element.id,
      typeName: selected.element.name,
      category: selected.effect.category,
      categoryLabel: categoryNames[selected.effect.category],
      powerRating,
      name: `${selected.rarity.name} ${selected.element.name} ${selected.shape.name}`,
      description: `${selected.effect.name} · ${selected.target.name} · ${selected.modifier.name}`
    };
  }

  function randomSpell(random = Math.random) {
    const roll = random();
    const index = Math.max(0, Math.min(count - 1, Math.floor(roll * count)));
    return generate(index);
  }

  function sort(spells, criterion = 'rarity') {
    return [...spells].sort((a, b) => {
      if (criterion === 'power') return b.powerRating - a.powerRating || a.id - b.id;
      if (criterion === 'type') {
        return a.categoryLabel.localeCompare(b.categoryLabel) || a.typeName.localeCompare(b.typeName) || a.id - b.id;
      }
      return b.rarity.rank - a.rarity.rank || b.powerRating - a.powerRating || a.id - b.id;
    });
  }

  function filter(spells, options = {}) {
    const category = options.category || null;
    const type = options.type || null;
    const minPower = options.minPower || 0;
    const maxRarity = Number.isFinite(options.maxRarity) ? options.maxRarity : 9;
    return spells.filter(spell => {
      if (category && spell.category !== category) return false;
      if (type && spell.type !== type) return false;
      return spell.powerRating >= minPower && spell.rarity.rank <= maxRarity;
    });
  }

  function sample(size = 100, criterion = 'rarity') {
    const total = Math.max(0, Math.min(1000, Math.floor(size)));
    if (!total) return [];
    let seed = 0x51f15e;
    const spells = Array.from({ length: total }, () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return generate(Math.floor(seed / 4294967296 * count));
    });
    return sort(spells, criterion);
  }

  return { count, generate, randomSpell, sort, filter, sample };
})();
