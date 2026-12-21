import { MENU_CATALOG } from './seed-data';
import type { MenuItem, WaveSlotId } from './types';

export function parseStudentIntent(prompt: string, fallbackSlot: WaveSlotId = 'night-2245') {
  const lower = prompt.toLowerCase();
  const isMorning = /breakfast|morning|9\s*am|class|idli|dosa|coffee/.test(lower);
  const slotId: WaveSlotId = isMorning ? 'morning-815' : fallbackSlot;
  const priceMatch = lower.match(/(?:under|<|below)\s*₹?\s*(\d{2,4})/);
  const maxPrice = priceMatch ? Number(priceMatch[1]) : 260;
  const vegOnly = /\bveg\b|\bpaneer\b|\bidli\b|\bdosa\b/.test(lower) && !/chicken|egg/.test(lower);

  const items: MenuItem[] = MENU_CATALOG.map((item) => {
    let score = 0;
    if (item.slots.includes(slotId)) score += 6;
    if (item.price <= maxPrice) score += 5;
    if (vegOnly && item.veg) score += 4;
    if (vegOnly && !item.veg) score -= 8;
    for (const w of lower.split(/[^a-z0-9]+/)) {
      if (w.length >= 3 && item.tags.some((t) => t.includes(w) || w.includes(t))) score += 3;
    }
    return { item, score };
  })
    .sort((a, b) => b.score - a.score)
    .slice(0, 2)
    .map((x) => x.item);

  return {
    slotId,
    maxPrice,
    query: isMorning ? 'breakfast' : vegOnly ? 'veg bowl' : 'spicy roll',
    message: isMorning
      ? 'Top 8:15 AM Morning Fuel picks — ₹0 delivery pooled:'
      : `Best Anchor-Kitchen drops under ₹${maxPrice} — ₹0 delivery:`,
    items,
  };
}
