/**
 * Arcane Armaments — Rule Builder
 *
 * Builds Rule Element arrays (FlatModifier) for injection into item system.rules.
 * Called from preUpdateItem hook in main.js.
 *
 * Wands & Staves: FlatModifier on "spell-attack" (item bonus = potency)
 * Grimoires:      FlatModifier on "spell-dc"     (item bonus = potency)
 */

import { AA_FLAG } from './element-data.js';

/**
 * Build Rule Elements for an item based on its type and AA flags.
 *
 * @param {'wand'|'staff'|'grimoire'} itemType
 * @param {number} potency - 0-3
 * @param {string} element - Element key (only for wand/staff)
 * @param {number} enchantedGrade - 0-3 (only for wand/staff)
 * @returns {object[]} Array of Rule Element objects tagged with AA_FLAG
 */
export function buildRulesForItem(itemType, potency, element, enchantedGrade) {
  const rules = [];

  if (potency <= 0) return rules;

  if (itemType === 'grimoire') {
    // Grimoire: item bonus to spell DC
    rules.push({
      key: 'FlatModifier',
      selector: 'spell-dc',
      type: 'item',
      value: potency,
      label: 'Arcane Armaments Potency',
      slug: 'aa-spell-dc',
      [AA_FLAG]: true,
    });
  } else {
    // Wand / Staff: item bonus to spell attack rolls
    rules.push({
      key: 'FlatModifier',
      selector: 'spell-attack',
      type: 'item',
      value: potency,
      label: 'Arcane Armaments Potency',
      slug: 'aa-spell-attack',
      [AA_FLAG]: true,
    });
  }

  return rules;
}
