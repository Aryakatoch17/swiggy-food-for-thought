import foodFixture from '../../fixtures/food-mcp.json';
import { calculateCheckoutComparison, MODELED_CONFIG } from './economics';
import { HOSTELS, MENU_CATALOG, WAVE_SLOTS } from './seed-data';
import type { McpToolDescriptor, WaveSlotId } from './types';

/**
 * Mock fixture tool registry exposed via listTools() behind the exact same
 * interface as live Swiggy Food MCP `tools/list`.
 * Only /food tools exist here (no Dineout / Scenes / Instamart calls).
 */
export const MOCK_FOOD_TOOLS: McpToolDescriptor[] = [
  {
    name: 'get_addresses',
    description: 'Retrieve saved delivery addresses for the authenticated student.',
    inputSchema: {
      type: 'object',
      properties: { hostelId: { type: 'number', description: 'Optional hostel block number' } },
    },
  },
  {
    name: 'get_food_orders',
    description: 'Retrieve recent food order history to hydrate monthly pocket-money spend.',
    inputSchema: {
      type: 'object',
      properties: { limit: { type: 'number' } },
    },
  },
  {
    name: 'search_restaurants',
    description: 'Search nearby campus restaurants serving the selected wave.',
    inputSchema: {
      type: 'object',
      properties: { query: { type: 'string' }, addressId: { type: 'string' } },
      required: ['query'],
    },
  },
  {
    name: 'search_menu',
    description: 'Search menu items across restaurants by dish keywords and price cap.',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string' },
        maxPrice: { type: 'number' },
        slotId: { type: 'string' },
        vegOnly: { type: 'boolean' },
      },
      required: ['query'],
    },
  },
  {
    name: 'get_restaurant_menu',
    description: 'Fetch detailed menu items, protein info, and stock status for a restaurant.',
    inputSchema: {
      type: 'object',
      properties: { restaurantId: { type: 'string' } },
      required: ['restaurantId'],
    },
  },
  {
    name: 'update_food_cart',
    description: 'Add or update an item in the Swiggy Food MCP cart (enforces ₹1,000 cap).',
    inputSchema: {
      type: 'object',
      properties: {
        itemId: { type: 'string' },
        restaurantId: { type: 'string' },
        quantity: { type: 'number' },
        addressId: { type: 'string' },
      },
      required: ['itemId'],
    },
  },
  {
    name: 'fetch_food_coupons',
    description: 'Fetch applicable campus wave coupons for the current cart.',
    inputSchema: {
      type: 'object',
      properties: { foodSubtotal: { type: 'number' } },
    },
  },
  {
    name: 'get_food_cart',
    description: 'Fetch the current Swiggy Food cart subtotal and applied fees.',
    inputSchema: {
      type: 'object',
      properties: { foodSubtotal: { type: 'number' }, itemIds: { type: 'array', items: { type: 'string' } } },
    },
  },
  {
    name: 'get_payment_options',
    description: 'List available payment options for the current Swiggy Food cart.',
    inputSchema: {
      type: 'object',
      properties: { amount: { type: 'number' } },
    },
  },
  {
    name: 'place_food_order',
    description: 'Place the food order (IRREVERSIBLE — blocked when Safe Demo Mode is ON).',
    inputSchema: {
      type: 'object',
      properties: {
        addressId: { type: 'string' },
        paymentId: { type: 'string' },
        total: { type: 'number' },
      },
    },
  },
];

/** In-memory simulated cart so mock mode mirrors real stateful MCP cart calls */
const g = globalThis as unknown as {
  __clMockCart?: { items: { itemId: string; name: string; price: number; qty: number }[] };
};

function getMockCart() {
  if (!g.__clMockCart) g.__clMockCart = { items: [] };
  return g.__clMockCart;
}

export function resetMockCart() {
  g.__clMockCart = { items: [] };
}

export function buildSimulatedMcpResponse(tool: string, args: Record<string, unknown> = {}) {
  const hostelId = Number(args.hostelId ?? foodFixture.defaultHostelId ?? 5);
  const hostel = HOSTELS.find((h) => h.id === hostelId) ?? HOSTELS[4];
  const slotId = (args.slotId as WaveSlotId) ?? 'night-2245';
  const slot = WAVE_SLOTS[slotId] ?? WAVE_SLOTS['night-2245'];

  let structuredContent: Record<string, unknown>;

  switch (tool) {
    case 'get_addresses': {
      const matched = foodFixture.addresses.find((a) => a.hostelId === hostelId);
      structuredContent = {
        defaultAddressId: matched?.id ?? `addr-h${hostel.id}-gate`,
        addresses: [
          {
            id: matched?.id ?? `addr-h${hostel.id}-gate`,
            label: `${hostel.name} Main Gate`,
            addressLine: matched?.addressLine ?? `${hostel.name} Main Gate, North Campus Loop`,
            gateLocation: hostel.gateLocation,
            captainName: hostel.captains[0],
            campusWaveEnabled: true,
          },
        ],
      };
      break;
    }
    case 'get_food_orders':
      structuredContent = {
        ...foodFixture.orderHistory,
        note: 'Simulated order history fixture',
      };
      break;
    case 'search_restaurants': {
      const q = String(args.query ?? '').toLowerCase();
      const hits = foodFixture.restaurants.filter(
        (r) => !q || r.name.toLowerCase().includes(q) || r.cuisine.toLowerCase().includes(q)
      );
      structuredContent = {
        wave: `${slot.time} ${slot.title}`,
        restaurants: (hits.length ? hits : foodFixture.restaurants).slice(0, 4),
      };
      break;
    }
    case 'search_menu': {
      const q = String(args.query ?? '').toLowerCase();
      const maxPrice = typeof args.maxPrice === 'number' && args.maxPrice > 0 ? args.maxPrice : 260;
      const vegOnly = Boolean(args.vegOnly);
      const tokens = q.split(/[^a-z0-9]+/).filter((w) => w.length >= 3);
      const matches = MENU_CATALOG.filter((m) => {
        if (m.price > maxPrice) return false;
        if (vegOnly && !m.veg) return false;
        if (tokens.length === 0) return true;
        return tokens.some(
          (w) =>
            m.name.toLowerCase().includes(w) ||
            (m.description ?? '').toLowerCase().includes(w) ||
            m.tags.some((t) => t.includes(w) || w.includes(t))
        );
      });
      const fallbackPool = MENU_CATALOG.filter((m) => (!vegOnly || m.veg) && m.price <= maxPrice + 40);
      const list = (matches.length ? matches : fallbackPool.length ? fallbackPool : MENU_CATALOG).slice(0, 4);
      structuredContent = {
        wave: `${slot.time} ${slot.title}`,
        query: args.query ?? '',
        maxPrice,
        results: list.map((m) => ({
          id: m.id,
          name: m.name,
          kitchenId: m.kitchenId,
          kitchenName: m.kitchenName,
          price: m.price,
          veg: m.veg,
          proteinGrams: m.proteinGrams,
          spicyLevel: m.spicyLevel,
          rating: m.rating,
        })),
      };
      break;
    }
    case 'get_restaurant_menu': {
      const restaurantId = String(args.restaurantId ?? 'roll-mafia');
      const restaurant = foodFixture.restaurants.find((r) => r.id === restaurantId) ?? foodFixture.restaurants[0];
      const items = MENU_CATALOG.filter((m) => m.kitchenId === restaurant.id);
      structuredContent = {
        restaurant,
        inStock: true,
        items: items.map((m) => ({
          id: m.id,
          name: m.name,
          price: m.price,
          veg: m.veg,
          proteinGrams: m.proteinGrams,
        })),
      };
      break;
    }
    case 'update_food_cart': {
      const cart = getMockCart();
      if (args.reset) {
        cart.items = [];
      }
      const itemId = String(args.itemId ?? '');
      const catalogItem = MENU_CATALOG.find((m) => m.id === itemId);
      const rawDelta = typeof args.quantity === 'number' && Number.isFinite(args.quantity) ? Math.trunc(args.quantity) : 1;
      const deltaQty = rawDelta;
      if (catalogItem) {
        const existing = cart.items.find((c) => c.itemId === itemId);
        if (existing) {
          existing.qty = Math.max(0, existing.qty + deltaQty);
          if (existing.qty === 0) cart.items = cart.items.filter((c) => c.itemId !== itemId);
        } else if (deltaQty > 0) {
          cart.items.push({ itemId: catalogItem.id, name: catalogItem.name, price: catalogItem.price, qty: deltaQty });
        }
      }
      const subtotal = cart.items.reduce((s, c) => s + c.price * c.qty, 0);
      structuredContent = {
        cartId: `CART-CL-${hostel.short}`,
        status: 'UPDATED',
        items: cart.items,
        foodSubtotal: subtotal,
        capInr: MODELED_CONFIG.mcpCartCapInr,
      };
      break;
    }
    case 'fetch_food_coupons': {
      const rawSub = Number(args.foodSubtotal);
      const cartSub =
        Number.isFinite(rawSub) && rawSub >= 0
          ? rawSub
          : getMockCart().items.reduce((s, c) => s + c.price * c.qty, 0);
      const eligible = foodFixture.coupons.filter((c) => cartSub >= c.minSubtotal);
      structuredContent = {
        availableCoupons: foodFixture.coupons,
        applied: eligible[0]?.code ?? null,
        discountAmount: eligible[0]?.discountAmount ?? 0,
      };
      break;
    }
    case 'get_food_cart': {
      const cart = getMockCart();
      const computedSub = cart.items.reduce((s, c) => s + c.price * c.qty, 0);
      const foodSubtotal =
        typeof args.foodSubtotal === 'number' && Number.isFinite(args.foodSubtotal) && args.foodSubtotal > 0
          ? args.foodSubtotal
          : computedSub;
      const cmp = calculateCheckoutComparison(foodSubtotal);
      structuredContent = {
        cartId: `CART-CL-${hostel.short}`,
        items: cart.items,
        foodSubtotal: cmp.food,
        deliveryFee: cmp.wave.delivery,
        pooledFee: cmp.wave.pooledFee,
        waveTotal: cmp.waveTotal,
        soloTotalModeled: cmp.soloTotal,
        savings: cmp.savings,
        savingsPercent: cmp.savingsPercent,
        modeled: true,
      };
      break;
    }
    case 'get_payment_options':
      structuredContent = {
        options: foodFixture.paymentOptions,
        preferredId: foodFixture.paymentOptions[0].id,
      };
      break;
    case 'place_food_order': {
      const batchId = `CL-${hostel.short}-${slotId.replace(/\D/g, '') || '2245'}`;
      resetMockCart();
      structuredContent = {
        simulated: true,
        status: 'SIMULATED_ORDER_PLACED',
        batchId,
        captainName: hostel.captains[0],
        gateLocation: hostel.gateLocation,
        note: 'Safe Demo Mode ON — no real Swiggy order was placed.',
      };
      break;
    }
    default:
      structuredContent = { tool, status: 'OK', args };
  }

  return {
    structuredContent,
    content: [{ type: 'text' as const, text: JSON.stringify(structuredContent) }],
  };
}
