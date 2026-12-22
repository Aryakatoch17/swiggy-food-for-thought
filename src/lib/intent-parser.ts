import { MENU_CATALOG, WAVE_SLOTS } from './seed-data';
import type { MenuItem, WaveSlotId } from './types';

export interface ParsedIntent {
  slotId: WaveSlotId;
  maxPrice: number;
  vegOnly: boolean;
  spicyWanted: boolean;
  proteinWanted: boolean;
  query: string;
}

export function parseStudentIntent(prompt: string, fallbackSlot: WaveSlotId = 'night-2245'): ParsedIntent {
  const lower = prompt.toLowerCase();

  let slotId: WaveSlotId = fallbackSlot;
  if (/8:?15|breakfast|morning|idli|dosa|pesarattu|pre-?class/.test(lower)) slotId = 'morning-815';
  else if (/1:?00\s*pm|1\s*pm|lunch|midday|afternoon|biryani/.test(lower)) slotId = 'lunch-1300';
  else if (/5:?30|evening|chai|momo|snack|post-?lab/.test(lower)) slotId = 'evening-1730';
  else if (/10:?45|night|late|study|curfew|dinner/.test(lower)) slotId = 'night-2245';

  const priceMatch = lower.match(/(?:under|below|max|within|<|<=|rs\.?|₹)\s*₹?\s*(\d{2,4})/);
  const maxPrice = priceMatch ? Math.min(1000, Math.max(80, Number(priceMatch[1]))) : 250;
  const vegOnly = /\bveg\b|\bpaneer\b|\bidli\b|\bdosa\b|\bmoong\b/.test(lower) && !/chicken|egg|non-?veg/.test(lower);
  const spicyWanted = /spicy|chilli|peri|schezwan|masala|podi|tikka|tangy/.test(lower);
  const proteinWanted = /protein|high[- ]?protein|gym|egg|chicken|paneer|dal|rajma/.test(lower);

  const query =
    lower.replace(/(?:under|below|for the|wave|rs\.?|₹|\d{1,2}:\d{2}\s*(?:am|pm)?|\d{2,4})/g, ' ').replace(/\s+/g, ' ').trim() ||
    (slotId === 'morning-815' ? 'breakfast' : slotId === 'evening-1730' ? 'spicy snack' : 'spicy protein roll');

  return { slotId, maxPrice, vegOnly, spicyWanted, proteinWanted, query };
}

/**
 * Taste-first, budget-first explainable ranker.
 * Guarantees positive "Fuel Badges" only — never calorie-shaming, guilt, or weight-loss language.
 */
export function rankMenuItems(
  candidates: MenuItem[],
  intent: ParsedIntent,
  rawPrompt: string
): MenuItem[] {
  const lower = rawPrompt.toLowerCase();
  const tokens = lower.split(/[^a-z0-9]+/).filter((w) => w.length >= 3);

  const scored = candidates.map((item) => {
    let score = 0;
    const reasons: string[] = [];

    if (item.price <= intent.maxPrice) {
      score += 8;
      reasons.push(`fits your ₹${intent.maxPrice} cap (₹${item.price} item)`);
    } else {
      score -= Math.min(10, Math.round((item.price - intent.maxPrice) / 10));
    }

    if (item.slots.includes(intent.slotId)) {
      score += 5;
      reasons.push(`ready for the ${WAVE_SLOTS[intent.slotId].time} wave`);
    }

    if (intent.vegOnly) {
      if (item.veg) {
        score += 5;
        reasons.push('100% vegetarian pick');
      } else {
        score -= 12;
      }
    }

    if (intent.spicyWanted && (item.spicyLevel === 'high' || item.spicyLevel === 'medium')) {
      score += 4;
      reasons.push(`${item.spicyLevel}-spice kick matches your craving`);
    }

    if (intent.proteinWanted && item.proteinGrams >= 17) {
      score += 5;
      reasons.push(`${item.proteinGrams}g natural protein`);
    }

    for (const w of tokens) {
      if (item.name.toLowerCase().includes(w)) score += 3;
      else if (item.tags.some((t) => t === w || t.includes(w))) score += 2;
    }

    if (item.hostelCount >= 2) {
      score += 2;
      reasons.push(`${item.hostelCount} hostel mates already pooling`);
    }

    const whyThisPick =
      reasons.length > 0
        ? `Why this pick: ${reasons.slice(0, 2).join(' · ')}.`
        : `Why this pick: Rated ${item.rating ?? 4.5}★ from ${item.kitchenName} with ${item.proteinGrams}g protein.`;

    return { item: { ...item, whyThisPick }, score };
  });

  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((x) => x.item);
}

export function fallbackMessage(intent: ParsedIntent): string {
  const slot = WAVE_SLOTS[intent.slotId];
  return `Top taste-first picks for the ${slot.time} ${slot.title} wave under ₹${intent.maxPrice} — ₹0 delivery when 2+ orders pool:`;
}

export function buildCatalogById(ids?: string[]): MenuItem[] {
  if (!ids || ids.length === 0) return MENU_CATALOG;
  const set = new Set(ids);
  const found = MENU_CATALOG.filter((m) => set.has(m.id));
  return found.length > 0 ? found : MENU_CATALOG;
}
