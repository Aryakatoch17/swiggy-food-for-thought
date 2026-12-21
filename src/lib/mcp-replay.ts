import { ANCHOR_KITCHENS, HOSTELS, MENU_CATALOG, WAVE_SLOTS } from './seed-data';
import type { WaveSlotId } from './types';

export function buildSimulatedMcpResponse(tool: string, args: Record<string, unknown> = {}) {
  const hostelId = Number(args.hostelId ?? 7);
  const hostel = HOSTELS.find((h) => h.id === hostelId) ?? HOSTELS[6];
  const slotId = (args.slotId as WaveSlotId) ?? 'night-2245';
  const slot = WAVE_SLOTS[slotId] ?? WAVE_SLOTS['night-2245'];

  let structuredContent: Record<string, unknown>;

  switch (tool) {
    case 'get_addresses':
      structuredContent = {
        gate: `${hostel.name} Gate`,
        zone: 'CAMPUSLOOP_WAVE_ENABLED',
        curfew: '23:00',
      };
      break;
    case 'get_food_orders':
      structuredContent = {
        ordersCount: 11,
        monthlySpent: 2140,
        monthlyBudget: 3500,
      };
      break;
    case 'search_menu': {
      const q = String(args.query ?? '').toLowerCase();
      const maxPrice = typeof args.maxPrice === 'number' ? args.maxPrice : 260;
      const matches = MENU_CATALOG.filter(
        (m) =>
          m.price <= maxPrice &&
          (!q || m.tags.some((t) => q.includes(t) || t.includes(q)) || m.name.toLowerCase().includes(q))
      ).slice(0, 3);
      structuredContent = {
        wave: `${slot.time} ${slot.title}`,
        anchors: ANCHOR_KITCHENS.map((k) => k.name),
        results: (matches.length ? matches : MENU_CATALOG.slice(0, 2)).map((m) => ({
          id: m.id,
          name: m.name,
          price: m.price,
          kitchen: m.kitchenName,
        })),
      };
      break;
    }
    case 'get_restaurant_menu':
      structuredContent = {
        restaurantId: args.restaurantId ?? 'roll-mafia',
        inStock: true,
        swiggySeal: true,
      };
      break;
    case 'update_food_cart':
      structuredContent = {
        cartId: `CART-CL-${hostel.short}`,
        itemId: args.itemId ?? 'rm-paneer-wrap',
        status: 'UPDATED',
        capInr: 1000,
      };
      break;
    case 'fetch_food_coupons':
      structuredContent = {
        applied: 'CAMPUSWAVE20',
        batchDiscountInr: 20,
        deliveryFee: 0,
        pooledFee: 6,
      };
      break;
    case 'get_food_cart': {
      const sub = Number(args.foodSubtotal ?? 210);
      const waveTotal = Math.max(0, sub - (sub >= 160 ? 20 : 15) + 6 + (sub === 210 ? 20 : Math.round(sub * 0.095)));
      structuredContent = { foodSubtotal: sub, deliveryFee: 0, pooledFee: 6, waveTotal };
      break;
    }
    case 'get_payment_options':
      structuredContent = { preferred: 'UPI_SPLIT', safeDemoLock: true };
      break;
    case 'place_food_order':
      structuredContent = {
        blockedBySafeDemoLock: true,
        simulatedBatchId: `CL-${hostel.short}-${slotId === 'night-2245' ? '2245' : '0815'}-89`,
      };
      break;
    default:
      structuredContent = { tool, status: 'OK' };
  }

  return {
    structuredContent,
    content: [{ type: 'text' as const, text: JSON.stringify(structuredContent) }],
  };
}
