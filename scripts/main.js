/**
 * Arcane Armaments — Foundry VTT Module
 *
 * Implements the Wildfinder variant rule for Staves, Wands & Grimoires.
 * Adds elemental attacks, enchantment grades, and spell attack/DC bonuses.
 *
 * Architecture:
 *   renderItemSheetPF2e → inject custom dropdowns
 *   preUpdateItem       → inject/remove FlatModifier Rule Elements
 *   updateItem          → create/remove Attack Action Items on the actor
 *   deleteItem          → clean up Action Items from the actor
 *   createItem          → handle items added to actors (drag & drop)
 */

import { MODULE_ID, AA_FLAG, isWand, isStaff, isGrimoire, isArcaneArmamentsItem, getAAItemType } from './element-data.js';
import { registerSheetInjection } from './sheet-injection.js';
import { buildRulesForItem } from './rule-builder.js';
import { ActionManager } from './action-manager.js';

// ─── Hooks ───────────────────────────────────────────────────────────────────

Hooks.once('init', () => {
  console.log(`${MODULE_ID} | Initializing Arcane Armaments`);
});

Hooks.once('ready', () => {
  console.log(`${MODULE_ID} | Ready`);
  registerSheetInjection();
});

/**
 * preUpdateItem — fires BEFORE the item is updated in the database.
 * We intercept flag changes to inject/remove FlatModifier Rule Elements.
 */
Hooks.on('preUpdateItem', (item, changes, options, userId) => {
  if (!isArcaneArmamentsItem(item)) return;

  // Check if AA flags are being changed
  const flagChanges = changes?.flags?.[MODULE_ID];
  if (!flagChanges) return;

  const itemType = getAAItemType(item);

  // Determine the effective state after this update
  const currentFlags = item.flags?.[MODULE_ID] ?? {};
  const newPotency = flagChanges.potency ?? currentFlags.potency ?? 0;
  const newElement = flagChanges.element ?? currentFlags.element ?? '';
  const newGrade = flagChanges.enchantedGrade ?? currentFlags.enchantedGrade ?? 0;

  console.log(`${MODULE_ID} | Flag change on "${item.name}": element=${newElement}, potency=${newPotency}, grade=${newGrade}`);

  // Get current rules, filtering out any existing AA rules
  const currentRules = (item.system.rules ?? []).filter(r => !r[AA_FLAG]);

  // Build new AA rules based on the updated flags
  const newRules = buildRulesForItem(itemType, newPotency, newElement, newGrade);

  // Merge: existing non-AA rules + new AA rules
  changes.system = changes.system ?? {};
  changes.system.rules = [...currentRules, ...newRules];
});

/**
 * updateItem — fires AFTER the item is updated in the database.
 * We manage Action Items on the actor here (async operations).
 */
Hooks.on('updateItem', async (item, changes, options, userId) => {
  if (!isArcaneArmamentsItem(item)) return;
  if (!changes?.flags?.[MODULE_ID]) return;
  if (!item.actor) return;

  const itemType = getAAItemType(item);

  // Only wands and staves get attack actions
  if (itemType === 'grimoire') return;

  const flags = item.flags?.[MODULE_ID] ?? {};
  const element = flags.element ?? '';
  const enchantedGrade = flags.enchantedGrade ?? 0;

  await ActionManager.syncAction(item.actor, item, element, enchantedGrade);
});

/**
 * deleteItem — fires when an item is deleted from an actor.
 * Clean up any attack actions we created.
 */
Hooks.on('deleteItem', async (item, options, userId) => {
  if (!isArcaneArmamentsItem(item)) return;
  if (!item.actor) return;

  await ActionManager.removeAction(item.actor, item.id);
});

/**
 * createItem — fires when an item is added to an actor (e.g. drag & drop).
 * If the item already has AA flags, create the attack action.
 */
Hooks.on('createItem', async (item, options, userId) => {
  if (!isArcaneArmamentsItem(item)) return;
  if (!item.actor) return;

  const itemType = getAAItemType(item);
  if (itemType === 'grimoire') return;

  const flags = item.flags?.[MODULE_ID] ?? {};
  const element = flags.element ?? '';
  const enchantedGrade = flags.enchantedGrade ?? 0;

  if (element) {
    await ActionManager.syncAction(item.actor, item, element, enchantedGrade);
  }
});
