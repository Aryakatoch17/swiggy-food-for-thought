/**
 * Single source of truth for all modeled pricing, solo overhead,
 * wave fees, and per-trip unit economics constants.
 *
 * Every fee/cost constant below is explicitly labelled "modeled" in the UI
 * and is never presented as live Swiggy internal billing data.
 */

export const MODELED_CONFIG = {
  label: 'modeled' as const,
  solo: {
    deliveryFeeInr: 32,
    platformFeeInclGstInr: 17.58,
    packagingGstRate: 0.125,
    packagingAt210Inr: 26.25,
  },
  wave: {
    deliveryFeeInr: 0,
    pooledFeeInr: 6,
    discountMinSubtotalInr: 160,
    discountFlatInr: 20,
    discountFallbackRate: 0.1,
    packagingGstRate: 0.095,
    packagingMinInr: 12,
    packagingAt210Inr: 20,
  },
  trip: {
    breakEvenOrders: 2,
    riderTripPayoutByBatch: {
      1: 58,
      2: 74,
      3: 81,
      4: 90,
      5: 100,
      6: 110,
    } as Record<number, number>,
    statusQuoSoloCmInr: -2.2,
    statusQuoSoloCmPercent: -0.9,
    promoPerOrderInr: 3.5,
    otherVarPerOrderInr: 6.65,
    captainCreditPerOrderInr: 5.5,
  },
  mcpCartCapInr: 1000,
} as const;

export const MCP_MAX_CART_CAP_INR = MODELED_CONFIG.mcpCartCapInr;
export const CAPTAIN_CREDIT_PER_ORDER = MODELED_CONFIG.trip.captainCreditPerOrderInr;
export const STATUS_QUO_SOLO_CM = MODELED_CONFIG.trip.statusQuoSoloCmInr;
export const STATUS_QUO_SOLO_CM_PERCENT = MODELED_CONFIG.trip.statusQuoSoloCmPercent;
export const PROMO_PER_ORDER = MODELED_CONFIG.trip.promoPerOrderInr;
export const OTHER_VAR_PER_ORDER = MODELED_CONFIG.trip.otherVarPerOrderInr;
export const WAVE_BREAK_EVEN_ORDERS = MODELED_CONFIG.trip.breakEvenOrders;
export const RIDER_TRIP_PAYOUT_BY_BATCH = MODELED_CONFIG.trip.riderTripPayoutByBatch;

export interface PerTripEconomics {
  ordersPerTrip: number;
  soloRiderCostPerOrder: number;
  batchedRiderCostPerOrder: number;
  riderCostSavedPerOrder: number;
  riderTripPayout: number;
  breakEvenOrders: number;
  isProfitableBatch: boolean;
  label: 'modeled';
}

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

export function calculatePerTripEconomics(ordersPerTrip: number): PerTripEconomics {
  const safeOrders = Math.max(1, Math.min(6, Math.round(ordersPerTrip)));
  const soloRiderCostPerOrder = RIDER_TRIP_PAYOUT_BY_BATCH[1];
  const riderTripPayout = getRiderTripPayout(safeOrders);
  const batchedRiderCostPerOrder = round2(riderTripPayout / safeOrders);
  const riderCostSavedPerOrder = round2(soloRiderCostPerOrder - batchedRiderCostPerOrder);
  return {
    ordersPerTrip: safeOrders,
    soloRiderCostPerOrder,
    batchedRiderCostPerOrder,
    riderCostSavedPerOrder,
    riderTripPayout,
    breakEvenOrders: WAVE_BREAK_EVEN_ORDERS,
    isProfitableBatch: safeOrders >= WAVE_BREAK_EVEN_ORDERS,
    label: 'modeled',
  };
}

export function calculateUnitEconomics(batchSize: number, aov: number): UnitEconomicsResult {
  const safeBatch = Math.max(1, Math.min(6, Math.round(batchSize)));
  const safeAov = Math.max(100, aov);

  const adjRevenue = round2(safeAov * 0.22 + 5.08);
  const riderTripPayout = getRiderTripPayout(safeBatch);
  const riderCostPerOrder = round2(riderTripPayout / safeBatch);
  const captainCreditPerOrder = safeBatch >= 4 ? CAPTAIN_CREDIT_PER_ORDER : 0;
  const rawWaveCm = round2(
    adjRevenue - riderTripPayout / safeBatch - PROMO_PER_ORDER - OTHER_VAR_PER_ORDER - captainCreditPerOrder
  );
  const guardrailActive = safeBatch < WAVE_BREAK_EVEN_ORDERS;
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
  modeled: true;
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
      modeled: true,
      solo: { food: 0, delivery: 0, platform: 0, packGst: 0, total: 0 },
      wave: { food: 0, discount: 0, delivery: 0, pooledFee: 0, packGst: 0, total: 0 },
    };
  }

  const soloCfg = MODELED_CONFIG.solo;
  const waveCfg = MODELED_CONFIG.wave;

  const soloPack =
    food === 210 ? soloCfg.packagingAt210Inr : round2(food * soloCfg.packagingGstRate);
  const soloTotal = round2(food + soloCfg.deliveryFeeInr + soloCfg.platformFeeInclGstInr + soloPack);

  const discount =
    food >= waveCfg.discountMinSubtotalInr
      ? waveCfg.discountFlatInr
      : round2(food * waveCfg.discountFallbackRate);
  const wavePack =
    food === 210
      ? waveCfg.packagingAt210Inr
      : round2(Math.max(waveCfg.packagingMinInr, food * waveCfg.packagingGstRate));
  const waveTotal = round2(Math.max(0, food - discount + waveCfg.deliveryFeeInr + waveCfg.pooledFeeInr + wavePack));

  const savings = round2(soloTotal - waveTotal);
  return {
    food,
    soloTotal,
    waveTotal,
    savings,
    savingsPercent: round2((savings / soloTotal) * 100),
    modeled: true,
    solo: {
      food,
      delivery: soloCfg.deliveryFeeInr,
      platform: soloCfg.platformFeeInclGstInr,
      packGst: soloPack,
      total: soloTotal,
    },
    wave: {
      food,
      discount,
      delivery: waveCfg.deliveryFeeInr,
      pooledFee: waveCfg.pooledFeeInr,
      packGst: wavePack,
      total: waveTotal,
    },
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
  const totalOrders = 500 * 28;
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
