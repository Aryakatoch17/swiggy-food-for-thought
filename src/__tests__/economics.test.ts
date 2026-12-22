import { describe, expect, it } from 'vitest';
import {
  calculateCheckoutComparison,
  calculatePerTripEconomics,
  calculateUnitEconomics,
  MODELED_CONFIG,
  validateMcpCartCap,
  WAVE_BREAK_EVEN_ORDERS,
} from '@/lib/economics';
import { parseStudentIntent, rankMenuItems } from '@/lib/intent-parser';
import {
  getOAuthSession,
  isCartMutationTool,
  isPlaceOrderTool,
  parseMcpToolResult,
  setOAuthSession,
} from '@/lib/mcp-client';
import { buildSimulatedMcpResponse, MOCK_FOOD_TOOLS, resetMockCart } from '@/lib/mcp-replay';
import { MENU_CATALOG, WAVE_SLOT_ORDER, WAVE_SLOTS } from '@/lib/seed-data';

describe('CampusLoop — Unit Economics & Modeled Config', () => {
  it('exposes modeled constants in one config file', () => {
    expect(MODELED_CONFIG.label).toBe('modeled');
    expect(MODELED_CONFIG.solo.platformFeeInclGstInr).toBe(17.58);
    expect(WAVE_BREAK_EVEN_ORDERS).toBe(2);
  });

  it('verifies exact 1x guardrail, 2x floor, 3x direct, 4x captain', () => {
    const r1 = calculateUnitEconomics(1, 210);
    expect(r1.guardrailActive).toBe(true);
    expect(r1.cmPerOrder).toBe(0);
    expect(r1.unguardedWaveCm).toBe(-16.87);

    expect(calculateUnitEconomics(2, 210).cmPerOrder).toBe(4.13);
    expect(calculateUnitEconomics(3, 210).cmPerOrder).toBe(14.13);
    expect(calculateUnitEconomics(4, 210).cmPerOrder).toBe(13.13);
  });

  it('verifies exact ₹210 checkout savings (₹285.83 -> ₹216.00) and ₹0 empty cart', () => {
    const empty = calculateCheckoutComparison(0);
    expect(empty.soloTotal).toBe(0);
    expect(empty.waveTotal).toBe(0);

    const cmp = calculateCheckoutComparison(210);
    expect(cmp.soloTotal).toBe(285.83);
    expect(cmp.waveTotal).toBe(216.0);
    expect(cmp.savings).toBe(69.83);
    expect(cmp.savingsPercent.toFixed(1)).toBe('24.4');
    expect(cmp.modeled).toBe(true);
  });

  it('computes per-trip rider economics with break-even = 2', () => {
    const solo = calculatePerTripEconomics(1);
    expect(solo.isProfitableBatch).toBe(false);
    expect(solo.soloRiderCostPerOrder).toBe(58);
    expect(solo.breakEvenOrders).toBe(2);

    const two = calculatePerTripEconomics(2);
    expect(two.isProfitableBatch).toBe(true);
    expect(two.batchedRiderCostPerOrder).toBe(37);
    expect(two.riderCostSavedPerOrder).toBe(21);
  });

  it('enforces ₹1,000 MCP cart cap boundary strictly', () => {
    expect(validateMcpCartCap(0).allowed).toBe(true);
    expect(validateMcpCartCap(1000).allowed).toBe(true);
    expect(validateMcpCartCap(1000.01).allowed).toBe(false);
    expect(validateMcpCartCap(1050).allowed).toBe(false);
  });
});

describe('CampusLoop — Intent Parsing, Ranking & Safety Guards', () => {
  it('parses all 4 waves, veg preference, and price caps accurately', () => {
    expect(parseStudentIntent('breakfast idli under ₹150').slotId).toBe('morning-815');
    expect(parseStudentIntent('lunch biryani under 220').slotId).toBe('lunch-1300');
    expect(parseStudentIntent('evening chai momos under 160').slotId).toBe('evening-1730');
    const night = parseStudentIntent('Spicy high-protein roll under Rs 200 for the 10:45 PM wave');
    expect(night.slotId).toBe('night-2245');
    expect(night.maxPrice).toBe(200);
    expect(night.spicyWanted).toBe(true);
    expect(night.proteinWanted).toBe(true);
    expect(parseStudentIntent('veg paneer bowl under 180').vegOnly).toBe(true);
    expect(parseStudentIntent('spicy egg roll').vegOnly).toBe(false);
  });

  it('ranks with explainable Why this pick and positive-only Fuel Badges', () => {
    const intent = parseStudentIntent('veg paneer bowl under 180', 'night-2245');
    const ranked = rankMenuItems(MENU_CATALOG, intent, 'veg paneer bowl under 180');
    expect(ranked.length).toBeGreaterThan(0);
    expect(ranked[0].veg).toBe(true);
    for (const item of ranked) {
      expect(item.whyThisPick).toMatch(/^Why this pick:/);
      for (const b of item.badges) {
        expect(b.label).not.toMatch(/calorie|guilt|diet|weight|fat|cheat/i);
      }
    }
  });

  it('detects place-order and cart-mutation tool names defensively', () => {
    expect(isPlaceOrderTool('place_food_order')).toBe(true);
    expect(isPlaceOrderTool('checkout_order')).toBe(true);
    expect(isPlaceOrderTool('submit_order')).toBe(true);
    expect(isPlaceOrderTool('get_food_orders')).toBe(false);
    expect(isCartMutationTool('update_food_cart')).toBe(true);
    expect(isCartMutationTool('get_food_cart')).toBe(false);
  });

  it('drops expired OAuth sessions automatically', () => {
    setOAuthSession({
      accessToken: 'expired-token',
      expiresAt: new Date(Date.now() - 60_000).toISOString(),
    });
    expect(getOAuthSession()).toBeNull();
    setOAuthSession({
      accessToken: 'fresh-token',
      expiresAt: new Date(Date.now() + 60_000).toISOString(),
    });
    expect(getOAuthSession()?.accessToken).toBe('fresh-token');
    setOAuthSession(null);
  });
});

describe('CampusLoop — 4 Waves & MCP Tool Contract', () => {
  it('defines all 4 scheduled daily waves', () => {
    expect(WAVE_SLOT_ORDER).toHaveLength(4);
    expect(WAVE_SLOT_ORDER.map((id) => WAVE_SLOTS[id].time)).toEqual([
      '8:15 AM',
      '1:00 PM',
      '5:30 PM',
      '10:45 PM',
    ]);
  });

  it('parses structuredContent first and falls back to content[0].text', () => {
    const s = parseMcpToolResult({ structuredContent: { ok: true } });
    expect(s.source).toBe('structuredContent');
    expect(s.payload).toEqual({ ok: true });

    const t = parseMcpToolResult({ content: [{ type: 'text', text: '{"hello":"world"}' }] });
    expect(t.source).toBe('content[0].text');
    expect(t.payload).toEqual({ hello: 'world' });
  });

  it('handles NaN / negative / duplicate mock cart mutations safely', () => {
    resetMockCart();
    buildSimulatedMcpResponse('update_food_cart', { itemId: 'rm-double-egg', quantity: 2, reset: true });
    const dup = buildSimulatedMcpResponse('update_food_cart', { itemId: 'rm-double-egg', quantity: 1 });
    expect(dup.structuredContent.foodSubtotal).toBe(570);
    const badCoupon = buildSimulatedMcpResponse('fetch_food_coupons', { foodSubtotal: 'not-a-number' });
    expect(badCoupon.structuredContent.applied).toBe('CAMPUSWAVE20');
    const badQty = buildSimulatedMcpResponse('update_food_cart', { itemId: 'rm-double-egg', quantity: -99 });
    expect(badQty.structuredContent.foodSubtotal).toBe(0);
    const nanCart = buildSimulatedMcpResponse('get_food_cart', { foodSubtotal: NaN });
    expect(nanCart.structuredContent.foodSubtotal).toBe(0);
  });

  it('exposes /food tools only in mock registry', () => {
    const names = MOCK_FOOD_TOOLS.map((t) => t.name).join(' ');
    expect(names).not.toMatch(/dineout|instamart|scenes/i);
    const orders = buildSimulatedMcpResponse('get_food_orders');
    expect(orders.structuredContent.monthlySpent).toBeGreaterThan(0);
  });
});
