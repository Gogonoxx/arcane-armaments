/**
 * Arcane Armaments — Element Data
 *
 * Complete lookup table for all 10 elemental attack types.
 * Each element defines base damage, damage type, traits, secondary effects,
 * saving throws, and scaling at Greater Enchanted (grade 2+).
 */

export const MODULE_ID = 'arcane-armaments';

export const AA_FLAG = `flags.${MODULE_ID}`;

// ─── Elements ────────────────────────────────────────────────────────────────

export const ELEMENTS = {
  acid: {
    label: 'AA.element.acid',
    damageType: 'acid',
    baseDie: { number: 1, faces: 6 },   // 1d6
    traits: ['magical', 'evocation', 'acid'],
    effect: {
      type: 'terrain',
      description: 'AA.effect.acid',    // 10ft burst permanent difficult terrain
    },
    save: null,
    scaling: null,
  },

  cold: {
    label: 'AA.element.cold',
    damageType: 'cold',
    baseDie: { number: 1, faces: 6 },   // 1d6
    traits: ['magical', 'evocation', 'cold'],
    effect: {
      type: 'debuff',
      description: 'AA.effect.cold',
      base: '-5 foot penalty to movement speed',
      scaled: '-10 foot penalty to movement speed',
    },
    save: 'fortitude',
    scaling: { threshold: 2, field: 'speedPenalty', base: 5, scaled: 10 },
  },

  electricity: {
    label: 'AA.element.electricity',
    damageType: 'electricity',
    baseDie: { number: 1, faces: 6 },   // 1d6
    traits: ['magical', 'evocation', 'electricity'],
    effect: {
      type: 'sustain',
      description: 'AA.effect.electricity',  // Sustain: full damage again, 60ft range
    },
    save: null,
    scaling: null,  // Sustain damage scales with enchanted grade automatically
  },

  fire: {
    label: 'AA.element.fire',
    damageType: 'fire',
    baseDie: { number: 2, faces: 4 },   // 2d4
    traits: ['magical', 'evocation', 'fire'],
    effect: {
      type: 'projectiles',
      description: 'AA.effect.fire',  // Two projectiles, separate targets
    },
    save: null,
    scaling: null,
  },

  sonic: {
    label: 'AA.element.sonic',
    damageType: 'sonic',
    baseDie: { number: 1, faces: 6 },   // 1d6
    traits: ['magical', 'evocation', 'sonic'],
    effect: {
      type: 'condition',
      description: 'AA.effect.sonic',
      condition: 'Deafened',
    },
    save: 'fortitude',
    scaling: null,
  },

  vitality: {
    label: 'AA.element.vitality',
    damageType: 'vitality',
    baseDie: { number: 1, faces: 4 },   // 1d4
    traits: ['magical', 'necromancy', 'vitality'],
    effect: {
      type: 'siphon',
      description: 'AA.effect.vitality',  // Life Siphon: Temp HP = damage dealt
    },
    save: null,
    scaling: null,
  },

  void: {
    label: 'AA.element.void',
    damageType: 'void',
    baseDie: { number: 1, faces: 6 },   // 1d6
    traits: ['magical', 'evocation', 'void'],
    effect: {
      type: 'pierce',
      description: 'AA.effect.void',  // Ignores cover and shield AC bonuses
    },
    save: null,
    scaling: null,
  },

  force: {
    label: 'AA.element.force',
    damageType: 'force',
    baseDie: { number: 1, faces: 4 },   // 1d4
    traits: ['magical', 'evocation', 'force'],
    effect: {
      type: 'push',
      description: 'AA.effect.force',
      base: '5 feet',
      scaled: '10 feet',
    },
    save: 'fortitude',
    scaling: { threshold: 2, field: 'pushDistance', base: 5, scaled: 10 },
  },

  mental: {
    label: 'AA.element.mental',
    damageType: 'mental',
    baseDie: { number: 1, faces: 4 },   // 1d4
    traits: ['magical', 'enchantment', 'mental'],
    effect: {
      type: 'cone',
      description: 'AA.effect.mental',  // 15ft cone + Frightened 1
      coneSize: 15,
      condition: 'Frightened',
      conditionValue: 1,
    },
    save: 'will',
    scaling: null,
  },

  poison: {
    label: 'AA.element.poison',
    damageType: 'poison',
    baseDie: { number: 1, faces: 6 },   // 1d6
    traits: ['magical', 'evocation', 'poison'],
    effect: {
      type: 'persistent',
      description: 'AA.effect.poison',
      base: '1d6 persistent poison',
      scaled: '2d6 persistent poison',
    },
    save: 'fortitude',
    scaling: { threshold: 2, field: 'persistentDice', base: '1d6', scaled: '2d6' },
  },
};

// ─── Enchanted Grades ────────────────────────────────────────────────────────

export const ENCHANTED_GRADES = {
  0: { label: 'AA.grade.none', damageMult: 1 },
  1: { label: 'AA.grade.enchanted', damageMult: 2 },
  2: { label: 'AA.grade.greater', damageMult: 3 },
  3: { label: 'AA.grade.major', damageMult: 4 },
};

// ─── Potency Levels ──────────────────────────────────────────────────────────

export const POTENCY_LEVELS = {
  0: { label: 'AA.potency.none', value: 0 },
  1: { label: 'AA.potency.plus1', value: 1 },
  2: { label: 'AA.potency.plus2', value: 2 },
  3: { label: 'AA.potency.plus3', value: 3 },
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

/**
 * Calculate total damage dice for an element at a given enchanted grade.
 * @param {string} element - Element key (e.g. 'fire')
 * @param {number} enchantedGrade - 0-3
 * @returns {{ number: number, faces: number, damageType: string }}
 */
export function calculateDamage(element, enchantedGrade) {
  const data = ELEMENTS[element];
  if (!data) return null;
  const mult = ENCHANTED_GRADES[enchantedGrade]?.damageMult ?? 1;
  return {
    number: data.baseDie.number * mult,
    faces: data.baseDie.faces,
    damageType: data.damageType,
  };
}

/**
 * For Fire element: calculate per-projectile damage (total / 2).
 * @param {string} element - Must be 'fire'
 * @param {number} enchantedGrade - 0-3
 * @returns {{ perProjectile: { number: number, faces: number }, total: { number: number, faces: number } }}
 */
export function calculateFireProjectiles(enchantedGrade) {
  const total = calculateDamage('fire', enchantedGrade);
  return {
    total,
    perProjectile: {
      number: total.number / 2,
      faces: total.faces,
      damageType: total.damageType,
    },
  };
}

/**
 * Get the scaled effect value for an element at a given enchanted grade.
 * Returns the base effect if below threshold, scaled effect otherwise.
 */
export function getScaledEffect(element, enchantedGrade) {
  const data = ELEMENTS[element];
  if (!data?.scaling) return data?.effect ?? null;

  const isScaled = enchantedGrade >= data.scaling.threshold;
  return {
    ...data.effect,
    currentValue: isScaled ? data.scaling.scaled : data.scaling.base,
    isScaled,
  };
}

// ─── Item Type Helpers ───────────────────────────────────────────────────────

export function isWand(item) {
  return item.type === 'consumable' &&
    (item.system?.category === 'wand' || item.system?.traits?.value?.includes('wand'));
}

export function isStaff(item) {
  return item.type === 'weapon' &&
    (item.system?.baseItem === 'staff' || item.system?.traits?.value?.includes('staff'));
}

export function isGrimoire(item) {
  return item.type === 'equipment' &&
    item.system?.traits?.value?.includes('grimoire');
}

export function isArcaneArmamentsItem(item) {
  return isWand(item) || isStaff(item) || isGrimoire(item);
}

export function getAAItemType(item) {
  if (isWand(item)) return 'wand';
  if (isStaff(item)) return 'staff';
  if (isGrimoire(item)) return 'grimoire';
  return null;
}
