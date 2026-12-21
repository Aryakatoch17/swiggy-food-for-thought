import { describe, expect, it } from 'vitest';
import {
  calculateCheckoutComparison,
  calculatePilotPnl,
  calculateUnitEconomics,
  validateMcpCartCap,
} from '@/lib/economics';

describe('CampusLoop Waves — Unit Economics & Guardrails', () => {
  it('verifies exact 1x guardrail, 2x floor, 3x direct, 4x captain', () => {
    const r1 = calculateUnitEconomics(1, 210);
    expect(r1.guardrailActive).toBe(true);
    expect(r1.cmPerOrder).toBe(0);
    expect(r1.unguardedWaveCm).toBe(-16.87);

    expect(calculateUnitEconomics(2, 210).cmPerOrder).toBe(4.13);
    expect(calculateUnitEconomics(3, 210).cmPerOrder).toBe(14.13);
    expect(calculateUnitEconomics(4, 210).cmPerOrder).toBe(13.13);
    expect(calculateUnitEconomics(5, 210).cmPerOrder).toBe(15.63);
  });

  it('verifies exact ₹210 checkout savings (₹285.83 -> ₹216.00)', () => {
    const cmp = calculateCheckoutComparison(210);
    expect(cmp.soloTotal).toBe(285.83);
    expect(cmp.waveTotal).toBe(216.0);
    expect(cmp.savings).toBe(69.83);
    expect(cmp.savingsPercent.toFixed(1)).toBe('24.4');
  });

  it('enforces ₹1,000 MCP cart cap and 14K pilot P&L', () => {
    expect(validateMcpCartCap(1000).allowed).toBe(true);
    expect(validateMcpCartCap(1050).allowed).toBe(false);
    expect(calculatePilotPnl(4, 210).totalOrders).toBe(14000);
  });
});
