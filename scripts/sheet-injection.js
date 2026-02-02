/**
 * Arcane Armaments — Sheet Injection
 *
 * Injects custom dropdowns into Wand, Staff, and Grimoire item sheets
 * for selecting element, potency, and enchanted grade.
 */

import {
  MODULE_ID, ELEMENTS, ENCHANTED_GRADES, POTENCY_LEVELS,
  isWand, isStaff, isGrimoire, calculateDamage, calculateFireProjectiles, getScaledEffect,
} from './element-data.js';

// ─── Main Hook ───────────────────────────────────────────────────────────────

export function registerSheetInjection() {
  Hooks.on('renderItemSheetPF2e', (sheet, html, data) => {
    const item = sheet.item;
    if (isWand(item) || isStaff(item)) {
      injectWandStaffFields(html, item, sheet);
    } else if (isGrimoire(item)) {
      injectGrimoireFields(html, item, sheet);
    }
  });
}

// ─── Wand / Staff Injection ──────────────────────────────────────────────────

function injectWandStaffFields(html, item, sheet) {
  const flags = item.flags?.[MODULE_ID] ?? {};
  const element = flags.element ?? '';
  const potency = flags.potency ?? 0;
  const enchantedGrade = flags.enchantedGrade ?? 0;

  // Build attack preview text
  let previewText = '';
  if (element && ELEMENTS[element]) {
    const dmg = calculateDamage(element, enchantedGrade);
    if (element === 'fire') {
      const proj = calculateFireProjectiles(enchantedGrade);
      previewText = `${proj.perProjectile.number}d${proj.perProjectile.faces} + ${proj.perProjectile.number}d${proj.perProjectile.faces} ${dmg.damageType} (two projectiles)`;
    } else {
      previewText = `${dmg.number}d${dmg.faces} ${dmg.damageType}`;
    }
    const effect = getScaledEffect(element, enchantedGrade);
    if (effect?.type === 'cone') previewText += ' (15ft cone)';
    else if (effect?.type === 'sustain') previewText += ' (sustain)';
    else if (effect?.type === 'terrain') previewText += ' (difficult terrain)';
  }

  const sectionHtml = `
    <div class="aa-section">
      <div class="aa-header">
        <span class="aa-icon">\u26A1</span>
        <span>${game.i18n.localize('AA.title')}</span>
      </div>
      <div class="aa-fields">
        <label>${game.i18n.localize('AA.label.element')}</label>
        <select data-aa-field="element">
          <option value="">${game.i18n.localize('AA.element.none')}</option>
          ${Object.entries(ELEMENTS).map(([key, data]) =>
            `<option value="${key}" ${key === element ? 'selected' : ''}>${game.i18n.localize(data.label)}</option>`
          ).join('')}
        </select>

        <label>${game.i18n.localize('AA.label.potency')}</label>
        <select data-aa-field="potency">
          ${Object.entries(POTENCY_LEVELS).map(([key, data]) =>
            `<option value="${key}" ${Number(key) === potency ? 'selected' : ''}>${game.i18n.localize(data.label)}</option>`
          ).join('')}
        </select>

        <label>${game.i18n.localize('AA.label.enchantedGrade')}</label>
        <select data-aa-field="enchantedGrade">
          ${Object.entries(ENCHANTED_GRADES).map(([key, data]) =>
            `<option value="${key}" ${Number(key) === enchantedGrade ? 'selected' : ''}>${game.i18n.localize(data.label)}</option>`
          ).join('')}
        </select>
      </div>
      ${previewText ? `<div class="aa-preview">${previewText}</div>` : ''}
    </div>
  `;

  // Find insertion point — after the item details section
  const detailsSection = html[0]?.querySelector('.item-details, .tab[data-tab="details"], [data-tab="details"]')
    ?? html.find('.item-details, .tab[data-tab="details"], [data-tab="details"]')[0];

  if (detailsSection) {
    const container = document.createElement('div');
    container.innerHTML = sectionHtml.trim();
    const section = container.firstElementChild;

    // Insert at the beginning of the details tab
    detailsSection.prepend(section);
  } else {
    // Fallback: append to the form
    const form = html[0]?.querySelector('form') ?? html.find('form')[0];
    if (form) {
      const container = document.createElement('div');
      container.innerHTML = sectionHtml.trim();
      form.appendChild(container.firstElementChild);
    }
  }

  // Bind change handlers
  const selects = (html[0] ?? html).querySelectorAll
    ? (html[0] ?? html).querySelectorAll('[data-aa-field]')
    : html.find('[data-aa-field]');

  for (const select of selects) {
    select.addEventListener('change', async (event) => {
      const field = event.target.dataset.aaField;
      let value = event.target.value;

      // Convert numeric fields
      if (field === 'potency' || field === 'enchantedGrade') {
        value = Number(value);
      }

      // Update the item flag
      await item.update({ [`flags.${MODULE_ID}.${field}`]: value });
    });
  }
}

// ─── Grimoire Injection ──────────────────────────────────────────────────────

function injectGrimoireFields(html, item, sheet) {
  const flags = item.flags?.[MODULE_ID] ?? {};
  const potency = flags.potency ?? 0;

  const bonusText = potency > 0
    ? game.i18n.localize('AA.label.spellDCBonus').replace('{value}', potency)
    : '';

  const sectionHtml = `
    <div class="aa-section aa-grimoire">
      <div class="aa-header">
        <span class="aa-icon">\uD83D\uDCD6</span>
        <span>${game.i18n.localize('AA.title')}</span>
      </div>
      <div class="aa-fields">
        <label>${game.i18n.localize('AA.label.potency')}</label>
        <select data-aa-field="potency">
          ${Object.entries(POTENCY_LEVELS).map(([key, data]) =>
            `<option value="${key}" ${Number(key) === potency ? 'selected' : ''}>${game.i18n.localize(data.label)}</option>`
          ).join('')}
        </select>
        ${bonusText ? `<span class="aa-bonus-text">\u2192 ${bonusText}</span>` : ''}
      </div>
    </div>
  `;

  const detailsSection = html[0]?.querySelector('.item-details, .tab[data-tab="details"], [data-tab="details"]')
    ?? html.find('.item-details, .tab[data-tab="details"], [data-tab="details"]')[0];

  if (detailsSection) {
    const container = document.createElement('div');
    container.innerHTML = sectionHtml.trim();
    detailsSection.prepend(container.firstElementChild);
  } else {
    const form = html[0]?.querySelector('form') ?? html.find('form')[0];
    if (form) {
      const container = document.createElement('div');
      container.innerHTML = sectionHtml.trim();
      form.appendChild(container.firstElementChild);
    }
  }

  // Bind change handler
  const selects = (html[0] ?? html).querySelectorAll
    ? (html[0] ?? html).querySelectorAll('[data-aa-field]')
    : html.find('[data-aa-field]');

  for (const select of selects) {
    select.addEventListener('change', async (event) => {
      const value = Number(event.target.value);
      await item.update({ [`flags.${MODULE_ID}.potency`]: value });
    });
  }
}
