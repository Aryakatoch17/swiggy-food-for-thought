import { describe, expect, it } from 'vitest';
import {
  calculateCheckoutComparison,
  calculatePerTripEconomics,
  calculateUnitEconomics,
  MODELED_CONFIG,
  validateMcpCartCap,
  WAVE_BREAK_EVEN_ORDERS,
} from '@/lib/economics';
import { parseMcpToolResult } from '@/lib/mcp-client';
import { buildSimulatedMcpResponse, MOCK_FOOD_TOOLS } from '@/lib/mcp-replay';
import { WAVE_SLOT_ORDER, WAVE_SLOTS } from '@/lib/seed-data';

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

  it('verifies exact ₹210 checkout savings (₹285.83 -> ₹216.00)', () => {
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

  it('enforces ₹1,000 MCP cart cap', () => {
    expect(validateMcpCartCap(1000).allowed).toBe(true);
    expect(validateMcpCartCap(1050).allowed).toBe(false);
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

  it('exposes /food tools only in mock registry', () => {
    const names = MOCK_FOOD_TOOLS.map((t) => t.name).join(' ');
    expect(names).not.toMatch(/dineout|instamart|scenes/i);
    const orders = buildSimulatedMcpResponse('get_food_orders');
    expect(orders.structuredContent.monthlySpent).toBeGreaterThan(0);
  });
});
