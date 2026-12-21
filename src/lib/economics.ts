import type { HandoffMode } from './types';

export const MCP_MAX_CART_CAP_INR = 1000;
export const CAPTAIN_CREDIT_PER_ORDER = 5.5;
export const STATUS_QUO_SOLO_CM = -2.2;
export const STATUS_QUO_SOLO_CM_PERCENT = -0.9;
export const PROMO_PER_ORDER = 3.5;
export const OTHER_VAR_PER_ORDER = 6.65;

export const RIDER_TRIP_PAYOUT_BY_BATCH: Record<number, number> = {
  1: 58,
  2: 74,
  3: 81,
  4: 90,
  5: 100,
  6: 110,
};

export interface UnitEconomicsResult {
  batchSize: number;
  aov: number;
  adjRevenue: number;
  promo: number;
  otherVar: number;
  riderTripPayout: number;
  riderCostPerOrder: number;
  riderLiftVsSolo: number;
  riderLiftPercent: number;
  captainCreditPerOrder: number;
  handoffMode: HandoffMode;
  handoffLabel: string;
  guardrailActive: boolean;
  unguardedWaveCm: number;
  cmPerOrder: number;
  cmPercent: number;
  studentSavings: number;
  studentSavingsPercent: number;
}

export function round2(v: number): number {
  return Math.round((v + Number.EPSILON) * 100) / 100;
}

export function getRiderTripPayout(batchSize: number): number {
  const c = Math.max(1, Math.min(6, Math.round(batchSize)));
  return RIDER_TRIP_PAYOUT_BY_BATCH[c] ?? 58 + (c - 1) * 10;
}

export function getHandoffMode(batchSize: number): HandoffMode {
  if (batchSize <= 1) return 'auto-fallback';
  if (batchSize <= 3) return 'direct-gate';
  return 'wave-captain';
}

export function getHandoffLabel(mode: HandoffMode): string {
  if (mode === 'auto-fallback') return 'Auto-Fallback';
  if (mode === 'direct-gate') return 'Direct Gate';
  return 'Wave Captain';
}

export function calculateUnitEconomics(batchSize: number, aov: number): UnitEconomicsResult {
  const safeBatch = Math.max(1, Math.min(6, Math.round(batchSize)));
  const safeAov = Math.max(100, aov);

  const adjRevenue = round2(safeAov * 0.22 + 5.08);
  const riderTripPayout = getRiderTripPayout(safeBatch);
  const riderCostPerOrder = round2(riderTripPayout / safeBatch);
  const captainCreditPerOrder = safeBatch >= 4 ? CAPTAIN_CREDIT_PER_ORDER : 0;
  const handoffMode = getHandoffMode(safeBatch);
  const rawWaveCm = round2(
    adjRevenue - riderTripPayout / safeBatch - PROMO_PER_ORDER - OTHER_VAR_PER_ORDER - captainCreditPerOrder
  );
  const guardrailActive = safeBatch === 1;
  const cmPerOrder = guardrailActive ? 0 : rawWaveCm;
  const cmPercent = guardrailActive ? 0 : round2((cmPerOrder / safeAov) * 100);

  const checkout = calculateCheckoutComparison(safeAov);
  const riderLiftVsSolo = riderTripPayout - RIDER_TRIP_PAYOUT_BY_BATCH[1];

  return {
    batchSize: safeBatch,
    aov: safeAov,
    adjRevenue,
    promo: PROMO_PER_ORDER,
    otherVar: OTHER_VAR_PER_ORDER,
    riderTripPayout,
    riderCostPerOrder,
    riderLiftVsSolo,
    riderLiftPercent: round2((riderLiftVsSolo / RIDER_TRIP_PAYOUT_BY_BATCH[1]) * 100),
    captainCreditPerOrder,
    handoffMode,
    handoffLabel: getHandoffLabel(handoffMode),
    guardrailActive,
    unguardedWaveCm: rawWaveCm,
    cmPerOrder,
    cmPercent,
    studentSavings: guardrailActive ? 0 : checkout.savings,
    studentSavingsPercent: guardrailActive ? 0 : checkout.savingsPercent,
  };
}

export interface CheckoutComparison {
  food: number;
  soloTotal: number;
  waveTotal: number;
  savings: number;
  savingsPercent: number;
  solo: { food: number; delivery: number; platform: number; packGst: number; total: number };
  wave: { food: number; discount: number; delivery: number; pooledFee: number; packGst: number; total: number };
}

export function calculateCheckoutComparison(foodSubtotal: number): CheckoutComparison {
  const food = round2(Math.max(0, foodSubtotal));
  if (food === 0) {
    return {
      food: 0,
      soloTotal: 0,
      waveTotal: 0,
      savings: 0,
      savingsPercent: 0,
      solo: { food: 0, delivery: 0, platform: 0, packGst: 0, total: 0 },
      wave: { food: 0, discount: 0, delivery: 0, pooledFee: 0, packGst: 0, total: 0 },
    };
  }

  const soloPack = food === 210 ? 26.25 : round2(food * 0.125);
  const soloTotal = round2(food + 32 + 17.58 + soloPack);

  const discount = food >= 160 ? 20 : round2(food * 0.1);
  const wavePack = food === 210 ? 20 : round2(Math.max(12, food * 0.095));
  const waveTotal = round2(Math.max(0, food - discount + 6 + wavePack));

  const savings = round2(soloTotal - waveTotal);
  return {
    food,
    soloTotal,
    waveTotal,
    savings,
    savingsPercent: round2((savings / soloTotal) * 100),
    solo: { food, delivery: 32, platform: 17.58, packGst: soloPack, total: soloTotal },
    wave: { food, discount, delivery: 0, pooledFee: 6, packGst: wavePack, total: waveTotal },
  };
}

export function validateMcpCartCap(cartTotal: number) {
  const total = round2(Math.max(0, cartTotal));
  const allowed = total <= MCP_MAX_CART_CAP_INR;
  return {
    allowed,
    cartTotal: total,
    cap: MCP_MAX_CART_CAP_INR,
    remaining: round2(MCP_MAX_CART_CAP_INR - total),
    reason: allowed ? undefined : `Exceeds ₹${MCP_MAX_CART_CAP_INR} MCP v1 cart cap.`,
  };
}

export function calculatePilotPnl(avgBatchSize = 4, avgAov = 210) {
  const totalOrders = 500 * 28; // 14,000 orders
  const econ = calculateUnitEconomics(avgBatchSize, avgAov);
  const totalCm = Math.round(totalOrders * econ.cmPerOrder);
  const baselineSoloLoss = Math.round(totalOrders * STATUS_QUO_SOLO_CM);
  return {
    totalOrders,
    totalCm,
    marginSwing: totalCm - baselineSoloLoss,
    hardwareCapex: 0,
  };
}

export function formatInr(amount: number, decimals = 2): string {
  const formatted = Math.abs(amount).toLocaleString('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  return amount < 0 ? `-₹${formatted}` : `₹${formatted}`;
}
