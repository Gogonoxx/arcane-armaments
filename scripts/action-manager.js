/**
 * Arcane Armaments — Action Manager
 *
 * Creates, updates, and removes elemental attack Action Items on actors.
 * Each wand/staff with an element gets an embedded action on the owning actor
 * that contains inline rolls for spell attack + element-specific damage/effects.
 */

import {
  MODULE_ID, ELEMENTS, calculateDamage, calculateFireProjectiles, getScaledEffect,
} from './element-data.js';

// ─── Description Builders ────────────────────────────────────────────────────

/**
 * Build the full HTML description for an elemental attack action.
 */
function buildDescription(element, enchantedGrade, itemName) {
  const data = ELEMENTS[element];
  if (!data) return '<p>No element configured.</p>';

  const dmg = calculateDamage(element, enchantedGrade);
  const damageStr = `${dmg.number}d${dmg.faces}`;
  const scaled = getScaledEffect(element, enchantedGrade);

  switch (data.effect.type) {
    case 'projectiles':
      return buildFireDescription(enchantedGrade, itemName);
    case 'sustain':
      return buildSustainDescription(element, damageStr, dmg.damageType, itemName);
    case 'cone':
      return buildConeDescription(element, damageStr, dmg.damageType, data, itemName);
    case 'terrain':
      return buildTerrainDescription(element, damageStr, dmg.damageType, itemName);
    case 'siphon':
      return buildSiphonDescription(element, damageStr, dmg.damageType, itemName);
    case 'pierce':
      return buildPierceDescription(element, damageStr, dmg.damageType, itemName);
    case 'persistent':
      return buildPersistentDescription(element, damageStr, dmg.damageType, scaled, itemName);
    default:
      return buildSaveDescription(element, damageStr, dmg.damageType, data, scaled, itemName);
  }
}

// ─── Element-Specific Builders ───────────────────────────────────────────────

function buildFireDescription(enchantedGrade, itemName) {
  const proj = calculateFireProjectiles(enchantedGrade);
  const perDmg = `${proj.perProjectile.number}d${proj.perProjectile.faces}`;
  const totalDmg = `${proj.total.number}d${proj.total.faces}`;

  return `
    <p><strong>Two Fire Projectiles</strong> — Range 60 feet</p>
    <p>You launch two fire projectiles from your ${itemName}. Each targets a creature within range
    (can target the same or different creatures). Make a separate spell attack roll for each.
    <strong>No MAP increase between projectiles</strong> — MAP increases only after both resolve.</p>
    <hr>
    <p><strong>Projectile 1:</strong> @Check[type:spell-attack] — @Damage[${perDmg}[fire]]{${perDmg} fire}</p>
    <p><strong>Projectile 2:</strong> @Check[type:spell-attack] — @Damage[${perDmg}[fire]]{${perDmg} fire}</p>
    <hr>
    <p><em>Total: ${totalDmg} fire damage (split ${perDmg} + ${perDmg})</em></p>
  `.trim();
}

function buildSustainDescription(element, damageStr, damageType, itemName) {
  return `
    <p><strong>Lightning Strike</strong> — Range 60 feet</p>
    <p>@Check[type:spell-attack] — @Damage[${damageStr}[${damageType}]]{${damageStr} ${damageType}}</p>
    <hr>
    <p><strong>Sustain</strong> <span class="action-glyph">1</span>: The target takes
    @Damage[${damageStr}[${damageType}]]{${damageStr} ${damageType}} damage again.
    You can Sustain this effect each round (1 action) for up to 1 minute.
    The effect ends if the target moves beyond 60 feet from you or if you don't Sustain.</p>
  `.trim();
}

function buildConeDescription(element, damageStr, damageType, data, itemName) {
  return `
    <p><strong>Psychic Blast</strong> — 15-foot cone</p>
    <p>You unleash a wave of psychic energy from your ${itemName} in a 15-foot cone.
    All creatures in the area take @Damage[${damageStr}[${damageType}]]{${damageStr} ${damageType}} damage.</p>
    <p>Each creature in the cone must attempt a @Check[type:will|against:spell-dc]{Will Save}
    or become @UUID[Compendium.pf2e.conditionitems.Frightened]{Frightened 1}.</p>
  `.trim();
}

function buildTerrainDescription(element, damageStr, damageType, itemName) {
  return `
    <p><strong>Acid Bolt</strong> — Range 60 feet</p>
    <p>@Check[type:spell-attack] — @Damage[${damageStr}[${damageType}]]{${damageStr} ${damageType}}</p>
    <hr>
    <p><strong>Effect:</strong> On hit, the acid creates a 10-foot burst of permanent difficult terrain
    (acid puddle) centered on the target's space.</p>
  `.trim();
}

function buildSiphonDescription(element, damageStr, damageType, itemName) {
  return `
    <p><strong>Life Siphon</strong> — Range 60 feet</p>
    <p>@Check[type:spell-attack] — @Damage[${damageStr}[${damageType}]]{${damageStr} ${damageType}}</p>
    <hr>
    <p><strong>Effect:</strong> You gain temporary Hit Points equal to the damage dealt by this attack.</p>
  `.trim();
}

function buildPierceDescription(element, damageStr, damageType, itemName) {
  return `
    <p><strong>Void Strike</strong> — Range 60 feet</p>
    <p>@Check[type:spell-attack] — @Damage[${damageStr}[${damageType}]]{${damageStr} ${damageType}}</p>
    <hr>
    <p><strong>Effect:</strong> This attack ignores AC bonuses from cover and raised shields.</p>
  `.trim();
}

function buildPersistentDescription(element, damageStr, damageType, scaled, itemName) {
  const persistentDice = scaled?.isScaled ? '2d6' : '1d6';

  return `
    <p><strong>Venomous Strike</strong> — Range 60 feet</p>
    <p>@Check[type:spell-attack] — @Damage[${damageStr}[${damageType}]]{${damageStr} ${damageType}}</p>
    <hr>
    <p><strong>Effect:</strong> On hit, the target must succeed on a
    @Check[type:fortitude|against:spell-dc]{Fortitude Save}
    or take @Damage[${persistentDice}[poison]]{${persistentDice} persistent poison} damage.</p>
  `.trim();
}

/**
 * Generic builder for elements with a save-based secondary effect
 * (Cold speed reduction, Force push, Sonic deafened).
 */
function buildSaveDescription(element, damageStr, damageType, data, scaled, itemName) {
  const saveType = data.save;
  const saveLabel = saveType.charAt(0).toUpperCase() + saveType.slice(1);

  // Build effect description based on element
  let effectText = '';
  switch (element) {
    case 'cold': {
      const penalty = scaled?.isScaled ? 10 : 5;
      effectText = `take a -${penalty} foot penalty to movement speed until the end of their next turn`;
      break;
    }
    case 'force': {
      const distance = scaled?.isScaled ? 10 : 5;
      effectText = `be pushed ${distance} feet`;
      break;
    }
    case 'sonic':
      effectText = `become @UUID[Compendium.pf2e.conditionitems.Deafened]{Deafened}`;
      break;
    default:
      effectText = data.effect.description;
  }

  const attackName = {
    cold: 'Frost Strike',
    force: 'Force Bolt',
    sonic: 'Sonic Blast',
  }[element] ?? 'Elemental Strike';

  return `
    <p><strong>${attackName}</strong> — Range 60 feet</p>
    <p>@Check[type:spell-attack] — @Damage[${damageStr}[${damageType}]]{${damageStr} ${damageType}}</p>
    <hr>
    <p><strong>Effect:</strong> On hit, the target must succeed on a
    @Check[type:${saveType}|against:spell-dc]{${saveLabel} Save}
    or ${effectText}.</p>
  `.trim();
}

// ─── Elemental Attack Names ──────────────────────────────────────────────────

const ATTACK_NAMES = {
  acid: 'Acid Bolt',
  cold: 'Frost Strike',
  electricity: 'Lightning Strike',
  fire: 'Fire Barrage',
  sonic: 'Sonic Blast',
  vitality: 'Life Siphon',
  void: 'Void Strike',
  force: 'Force Bolt',
  mental: 'Psychic Blast',
  poison: 'Venomous Strike',
};

// ─── Action Manager ──────────────────────────────────────────────────────────

export class ActionManager {
  /**
   * Sync the elemental attack action on an actor for a given source item.
   * Removes existing action (if any) and creates a new one if element is set.
   */
  static async syncAction(actor, sourceItem, element, enchantedGrade) {
    // Always remove old action first
    await ActionManager.removeAction(actor, sourceItem.id);

    // If no element, nothing to create
    if (!element || !ELEMENTS[element]) return;

    const data = ELEMENTS[element];
    const attackName = ATTACK_NAMES[element] ?? 'Elemental Attack';
    const description = buildDescription(element, enchantedGrade, sourceItem.name);

    const actionData = {
      type: 'action',
      name: `${attackName} (${sourceItem.name})`,
      img: getElementIcon(element),
      system: {
        actionType: { value: 'action' },
        actions: { value: 1 },
        traits: { value: data.traits },
        description: { value: description },
      },
      flags: {
        [MODULE_ID]: {
          sourceItemId: sourceItem.id,
          isElementalAttack: true,
          element,
          enchantedGrade,
        },
      },
    };

    const created = await actor.createEmbeddedDocuments('Item', [actionData]);
    if (created?.length) {
      console.log(`${MODULE_ID} | Created "${attackName}" action on ${actor.name} (source: ${sourceItem.name})`);
    }
  }

  /**
   * Remove elemental attack action(s) created by a specific source item.
   */
  static async removeAction(actor, sourceItemId) {
    const toDelete = actor.items
      .filter(i => i.flags?.[MODULE_ID]?.sourceItemId === sourceItemId
                 && i.flags?.[MODULE_ID]?.isElementalAttack)
      .map(i => i.id);

    if (toDelete.length > 0) {
      await actor.deleteEmbeddedDocuments('Item', toDelete);
      console.log(`${MODULE_ID} | Removed ${toDelete.length} action(s) from ${actor.name} (source: ${sourceItemId})`);
    }
  }
}

// ─── Icon Helper ─────────────────────────────────────────────────────────────

function getElementIcon(element) {
  const icons = {
    acid: 'icons/magic/acid/projectile-faceted-glob.webp',
    cold: 'icons/magic/water/snowflake-ice-blue.webp',
    electricity: 'icons/magic/lightning/bolt-strike-blue.webp',
    fire: 'icons/magic/fire/projectile-fireball-orange.webp',
    sonic: 'icons/magic/sonic/explosion-shock-wave-teal.webp',
    vitality: 'icons/magic/life/heart-glowing-green.webp',
    void: 'icons/magic/unholy/orb-glowing-purple.webp',
    force: 'icons/magic/control/energy-stream-purple.webp',
    mental: 'icons/magic/perception/eye-ringed-glow-angry-purple.webp',
    poison: 'icons/magic/death/skull-poison-green.webp',
  };
  return icons[element] ?? 'icons/svg/mystery-man.svg';
}
