# Arcane Armaments — Architecture

## Overview

Implements the Wildfinder variant rule for Staves, Wands & Grimoires. Adds elemental attacks with secondary effects, enchantment grades (damage dice), and potency bonuses (spell attack / spell DC).

## Data Flow

```
User selects Element/Potency/Grade in Item Sheet
    ↓
renderItemSheetPF2e (sheet-injection.js)
    → Injects dropdowns into wand/staff/grimoire sheets
    → On change: item.update({ flags.arcane-armaments.* })
    ↓
preUpdateItem (main.js)
    → Reads new flag values
    → Strips old AA rules from system.rules
    → Builds new FlatModifier rules (rule-builder.js)
    → Writes merged rules to changes.system.rules
    ↓
updateItem (main.js)
    → For wands/staves: calls ActionManager.syncAction()
    → Removes old attack action from actor
    → Creates new attack action with updated description
    ↓
Actor's data preparation picks up FlatModifier rules
    → Spell attack / spell DC bonuses applied
    → Action appears in Actions tab
```

## File Structure

```
arcane-armaments/
├── module.json              # Foundry module manifest
├── ARCHITECTURE.md          # This file
├── scripts/
│   ├── main.js              # Hook orchestration (preUpdateItem, updateItem, etc.)
│   ├── element-data.js      # Element definitions, damage calc, item type helpers
│   ├── rule-builder.js      # Builds FlatModifier Rule Elements
│   ├── action-manager.js    # Creates/removes Action Items on actors
│   └── sheet-injection.js   # Injects dropdowns into item sheets
├── lang/
│   ├── en.json              # English translations
│   └── de.json              # German translations
└── styles/
    └── arcane-armaments.css  # Dropdown styling
```

## Data Storage

All custom data in item flags (NOT in PF2E rune system):

```javascript
// Wands & Staves:
item.flags['arcane-armaments'] = {
  element: 'fire',       // acid|cold|electricity|fire|sonic|vitality|void|force|mental|poison
  potency: 2,            // 0-3 → item bonus to spell attack
  enchantedGrade: 2,     // 0-3 → damage dice multiplier
}

// Grimoires:
item.flags['arcane-armaments'] = {
  potency: 1,            // 0-3 → item bonus to spell DC
}
```

## Rule Elements Injected

Tagged with `flags.arcane-armaments: true` for identification/cleanup.

- **Wands/Staves**: `FlatModifier` on selector `"spell-attack"`, type `"item"`, value = potency
- **Grimoires**: `FlatModifier` on selector `"spell-dc"`, type `"item"`, value = potency

## Action Items

Embedded action items on actors (type: "action") with:
- `flags.arcane-armaments.sourceItemId` → links back to source wand/staff
- `flags.arcane-armaments.isElementalAttack: true` → identifies AA actions
- Description with PF2E inline enrichers (`@Check`, `@Damage`, `@UUID`)

## Item Type Detection

| Item | PF2E Type | Detection |
|------|-----------|-----------|
| Wand | consumable | `system.category === 'wand'` OR trait `'wand'` |
| Staff | weapon | `system.baseItem === 'staff'` OR trait `'staff'` |
| Grimoire | equipment | trait `'grimoire'` |

## Dependencies

| If you change... | Also update... |
|------------------|----------------|
| Element data (element-data.js) | Action descriptions (action-manager.js), lang files |
| Flag structure | sheet-injection.js, main.js, rule-builder.js, action-manager.js |
| Rule Element format | rule-builder.js, main.js (filter logic) |
| Action Item structure | action-manager.js, main.js (sync/cleanup logic) |
| CSS classes | sheet-injection.js, arcane-armaments.css |

## Element Effects Quick Reference

| Element | Die | Save | Effect | Scales at Greater |
|---------|-----|------|--------|-------------------|
| Acid | 1d6 | — | 10ft burst difficult terrain | — |
| Cold | 1d6 | Fort | -5ft speed | -10ft |
| Electricity | 1d6 | — | Sustain (full dmg, 60ft range) | Sustain dmg scales |
| Fire | 2d4 | — | 2 projectiles (no MAP between) | — |
| Sonic | 1d6 | Fort | Deafened | — |
| Vitality | 1d4 | — | Temp HP = damage dealt | — |
| Void | 1d6 | — | Ignores cover+shield AC | — |
| Force | 1d4 | Fort | Push 5ft | Push 10ft |
| Mental | 1d4 | Will | 15ft cone + Frightened 1 | — |
| Poison | 1d6 | Fort | 1d6 persistent | 2d6 persistent |
