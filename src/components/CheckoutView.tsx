'use client';

import React, { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  CreditCard,
  Loader2,
  Lock,
  MapPin,
  ShieldAlert,
  ShoppingBag,
  Trash2,
  Unlock,
  UserCheck,
} from 'lucide-react';
import {
  calculateCheckoutComparison,
  calculatePerTripEconomics,
  formatInr,
  MCP_MAX_CART_CAP_INR,
  MODELED_CONFIG,
  validateMcpCartCap,
} from '@/lib/economics';
import { HOSTELS, WAVE_SLOTS } from '@/lib/seed-data';
import type {
  CartItem,
  CommittedOrder,
  FallbackConsent,
  McpMode,
  OrderStage,
  PaymentOption,
  WavePoolState,
  WaveSlotId,
} from '@/lib/types';

interface CheckoutViewProps {
  hostelId: number;
  slotId: WaveSlotId;
  pool: WavePoolState;
  cart: CartItem[];
  mcpCartSubtotal: number | null;
  mcpMode: McpMode;
  paymentOptions: PaymentOption[];
  selectedPaymentId: string;
  consent: FallbackConsent;
  safeDemoMode: boolean;
  committed: CommittedOrder | null;
  isPlacing: boolean;
  orderError: string | null;
  onSelectPayment: (id: string) => void;
  onChangeConsent: (c: FallbackConsent) => void;
  onToggleSafeDemoMode: () => void;
  onCommit: () => void;
  onRemoveItem: (index: number) => void;
  onNextStage: () => void;
  onResetOrder: () => void;
  onGoLoopBot: () => void;
}

const STAGES: { id: OrderStage; label: string }[] = [
  { id: 'wave-locked', label: 'Locked' },
  { id: 'kitchen-prep', label: 'Kitchen Prep' },
  { id: 'rider-en-route', label: '1 Rider' },
  { id: 'captain-handoff', label: 'Gate Pickup' },
];

export function CheckoutView({
  hostelId,
  slotId,
  pool,
  cart,
  mcpCartSubtotal,
  mcpMode,
  paymentOptions,
  selectedPaymentId,
  consent,
  safeDemoMode,
  committed,
  isPlacing,
  orderError,
  onSelectPayment,
  onChangeConsent,
  onToggleSafeDemoMode,
  onCommit,
  onRemoveItem,
  onNextStage,
  onResetOrder,
  onGoLoopBot,
}: CheckoutViewProps) {
  const [confirmOpen, setConfirmOpen] = useState(false);

  const hostel = HOSTELS.find((h) => h.id === hostelId) ?? HOSTELS[4];
  const meta = WAVE_SLOTS[slotId];

  // POST-CHECKOUT: WAVE CAPTAIN PICKUP CODE + QR + TRACKER
  if (committed) {
    const idx = STAGES.findIndex((s) => s.id === committed.stage);
    const qrPayload = JSON.stringify({
      pickupCode: committed.pickupCode,
      batchId: committed.batchId,
      captain: committed.captainName,
      gate: committed.gateLocation,
      slot: committed.slotLabel,
    });

    return (
      <div className="space-y-3.5 pb-6">
        <section className="rounded-2xl bg-[#FF5200] text-white p-4 shadow-md space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-black uppercase tracking-wider bg-[#12100E] px-2.5 py-1 rounded-full">
              Wave Captain Pickup Code
            </span>
            <span
              className={`text-[9.5px] font-bold px-2 py-0.5 rounded-full ${
                committed.simulated ? 'bg-amber-200 text-amber-900' : 'bg-emerald-200 text-emerald-900'
              }`}
            >
              {committed.simulated ? 'SIMULATED' : 'LIVE ORDER'}
            </span>
          </div>

          <div className="flex flex-col items-center bg-white text-[#12100E] rounded-xl p-4 space-y-2">
            <QRCodeSVG value={qrPayload} size={140} fgColor="#12100E" />
            <div className="text-center">
              <div className="text-[10px] font-bold uppercase tracking-widest text-slate-500">
                Show to Wave Captain
              </div>
              <div className="font-mono text-2xl font-black tracking-[0.18em] text-[#12100E]">
                {committed.pickupCode}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 text-[11px]">
            <div className="rounded-xl bg-[#12100E]/90 p-2.5 space-y-0.5">
              <div className="flex items-center gap-1 text-[9.5px] text-white/65 font-bold uppercase">
                <UserCheck className="w-3 h-3 text-emerald-400" />
                Wave Captain (mock)
              </div>
              <div className="font-bold text-white truncate">{committed.captainName}</div>
            </div>
            <div className="rounded-xl bg-[#12100E]/90 p-2.5 space-y-0.5">
              <div className="flex items-center gap-1 text-[9.5px] text-white/65 font-bold uppercase">
                <MapPin className="w-3 h-3 text-amber-300" />
                Gate Location
              </div>
              <div className="font-bold text-white truncate">{committed.gateLocation}</div>
            </div>
          </div>

          <div className="flex items-center justify-between text-[11px] font-semibold bg-white/15 rounded-xl px-3 py-2">
            <span>
              {committed.slotLabel} Wave · {committed.batchId}
            </span>
            <span className="font-black">
              Saved {formatInr(committed.savings)} ({committed.savingsPercent.toFixed(1)}%)
            </span>
          </div>
        </section>

        {/* Wave Tracker */}
        <section className="rounded-2xl bg-white border border-slate-200 p-3.5 shadow-sm space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black text-[#12100E]">Wave Tracker</span>
            <button
              type="button"
              disabled={idx >= STAGES.length - 1}
              onClick={onNextStage}
              className="px-2.5 py-1 rounded-lg bg-[#FF5200] text-white text-[10px] font-bold disabled:opacity-40"
            >
              Advance →
            </button>
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {STAGES.map((s, i) => (
              <div
                key={s.id}
                className={`rounded-lg py-2 px-1 text-center text-[9.5px] font-bold border ${
                  i === idx
                    ? 'bg-[#FF5200] border-[#FF5200] text-white'
                    : i < idx
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
                    : 'bg-slate-50 border-slate-200 text-slate-400'
                }`}
              >
                {s.label}
              </div>
            ))}
          </div>
        </section>

        <button
          type="button"
          onClick={onResetOrder}
          className="w-full py-2.5 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50"
        >
          Start another wave order
        </button>
      </div>
    );
  }

  // EMPTY CART STATE
  if (cart.length === 0) {
    return (
      <div className="rounded-2xl bg-white border border-slate-200 p-6 text-center space-y-3 shadow-sm">
        <div className="w-11 h-11 rounded-full bg-orange-50 text-[#FF5200] mx-auto flex items-center justify-center">
          <ShoppingBag className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-sm font-black text-[#12100E]">Your wave cart is empty</h2>
          <p className="text-[11.5px] text-slate-500 mt-1">
            Ask LoopBot to find dishes and add one to see Solo vs Wave savings.
          </p>
        </div>
        <button
          type="button"
          onClick={onGoLoopBot}
          className="px-4 py-2 rounded-xl bg-[#FF5200] hover:bg-[#E04800] text-white text-xs font-bold"
        >
          Open LoopBot →
        </button>
      </div>
    );
  }

  const localSubtotal = cart.reduce((s, c) => s + c.menuItem.price * c.qty, 0);
  const effectiveSubtotal = mcpCartSubtotal && mcpCartSubtotal > 0 ? mcpCartSubtotal : localSubtotal;
  const pricing = calculateCheckoutComparison(effectiveSubtotal);
  const tripOrders = Math.max(1, pool.orderCount + 1);
  const tripEcon = calculatePerTripEconomics(tripOrders);
  const cap = validateMcpCartCap(effectiveSubtotal);
  const isRisk = pool.orderCount < 2;

  const handlePlaceClick = () => {
    if (!cap.allowed || isPlacing) return;
    if (safeDemoMode) {
      onCommit();
    } else {
      setConfirmOpen(true);
    }
  };

  return (
    <div className="space-y-3 pb-6">
      {/* Cart Items + MCP Subtotal */}
      <section className="rounded-2xl bg-white border border-slate-200 p-3.5 shadow-sm space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-black text-[#12100E]">
            MCP Cart · {meta.time} Wave
          </span>
          <span
            className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
              mcpMode === 'live'
                ? 'bg-emerald-100 text-emerald-700'
                : 'bg-amber-100 text-amber-800'
            }`}
          >
            {mcpMode === 'live' ? 'LIVE /food' : 'SIMULATED /food'}
          </span>
        </div>

        <div className="divide-y divide-slate-100">
          {cart.map((c, idx) => (
            <div key={`${c.menuItem.id}-${idx}`} className="py-1.5 flex items-center justify-between gap-2 text-xs">
              <div className="min-w-0 flex-1">
                <div className="font-bold text-[#12100E] truncate">{c.menuItem.name}</div>
                <div className="text-[10px] text-slate-500">
                  {c.menuItem.kitchenName} × {c.qty}
                </div>
              </div>
              <span className="font-bold text-[#12100E] shrink-0">
                ₹{c.menuItem.price * c.qty}
              </span>
              <button
                type="button"
                onClick={() => onRemoveItem(idx)}
                aria-label={`Remove ${c.menuItem.name}`}
                className="p-1 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>

        <div className="pt-1.5 border-t border-slate-200 flex items-center justify-between text-xs font-black">
          <span>MCP Cart Subtotal</span>
          <span>{formatInr(effectiveSubtotal)}</span>
        </div>

        {!cap.allowed && (
          <div className="rounded-lg bg-rose-50 border border-rose-200 px-2.5 py-1.5 text-[10.5px] font-bold text-rose-700 flex items-center gap-1.5">
            <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
            Exceeds ₹{MCP_MAX_CART_CAP_INR} MCP v1 cart cap. Remove an item to continue.
          </div>
        )}
      </section>

      {/* Solo vs Wave Comparison (Rupee + Percent Saved, Modeled) */}
      <section className="rounded-2xl bg-white border border-slate-200 p-3.5 shadow-sm space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-black text-[#12100E]">Solo vs Wave Checkout</span>
          <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[9px] font-bold uppercase">
            {MODELED_CONFIG.label}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-2.5 space-y-1">
            <div className="text-[10px] font-bold uppercase text-slate-500">Solo checkout</div>
            <div className="text-lg font-black text-slate-600 line-through">
              {formatInr(pricing.soloTotal)}
            </div>
            <div className="text-[9.5px] text-slate-500 leading-tight space-y-0.5">
              <div>Items: ₹{pricing.solo.food}</div>
              <div>Delivery: ₹{pricing.solo.delivery} (modeled)</div>
              <div>Platform incl. GST: ₹{pricing.solo.platform} (modeled)</div>
              <div>Pack &amp; GST: ₹{pricing.solo.packGst} (modeled)</div>
            </div>
          </div>

          <div className="rounded-xl bg-orange-50 border border-[#FF5200] p-2.5 space-y-1">
            <div className="text-[10px] font-bold uppercase text-[#FF5200]">Wave checkout</div>
            <div className="text-lg font-black text-[#12100E]">
              {formatInr(pricing.waveTotal)}
            </div>
            <div className="text-[9.5px] text-slate-700 leading-tight space-y-0.5">
              <div>Items: ₹{pricing.wave.food}</div>
              <div className="text-emerald-700 font-semibold">
                Wave off: -₹{pricing.wave.discount}
              </div>
              <div>Delivery: ₹{pricing.wave.delivery} + ₹{pricing.wave.pooledFee} pooled</div>
              <div>Pack &amp; GST: ₹{pricing.wave.packGst} (modeled)</div>
            </div>
          </div>
        </div>

        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 flex items-center justify-between text-xs font-black text-emerald-800">
          <span>You save on this wave</span>
          <span>
            {formatInr(pricing.savings)} ({pricing.savingsPercent.toFixed(1)}%)
          </span>
        </div>
      </section>

      {/* Tiny Per-Trip Economics Panel (Modeled) */}
      <section className="rounded-xl bg-[#12100E] text-white p-3 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[10.5px] font-black uppercase tracking-wider text-amber-300">
            Per-trip economics
          </span>
          <span className="px-1.5 py-0.5 rounded bg-white/15 text-white/80 text-[8.5px] font-bold uppercase">
            {tripEcon.label}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-1.5 text-center">
          <div className="rounded-lg bg-white/10 p-1.5">
            <div className="text-[9px] text-white/65">Orders/trip</div>
            <div className="text-sm font-black">{tripEcon.ordersPerTrip}×</div>
          </div>
          <div className="rounded-lg bg-white/10 p-1.5">
            <div className="text-[9px] text-white/65">Rider/order solo</div>
            <div className="text-sm font-black text-rose-300">
              ₹{tripEcon.soloRiderCostPerOrder}
            </div>
          </div>
          <div className="rounded-lg bg-white/10 p-1.5">
            <div className="text-[9px] text-white/65">Batched</div>
            <div className="text-sm font-black text-emerald-300">
              ₹{tripEcon.batchedRiderCostPerOrder}
            </div>
          </div>
        </div>

        <div className="text-[10px] text-white/75 flex items-center justify-between">
          <span>Break-even = {tripEcon.breakEvenOrders} orders</span>
          <span className="text-emerald-300 font-bold">
            Saves ₹{tripEcon.riderCostSavedPerOrder}/order vs solo
          </span>
        </div>
      </section>

      {/* Payment Options from MCP */}
      <section className="rounded-2xl bg-white border border-slate-200 p-3.5 shadow-sm space-y-2">
        <div className="flex items-center gap-1.5 text-xs font-black text-[#12100E]">
          <CreditCard className="w-3.5 h-3.5 text-[#FF5200]" />
          Payment options (from MCP)
        </div>
        <div className="space-y-1.5">
          {paymentOptions.map((opt) => (
            <label
              key={opt.id}
              className={`flex items-center gap-2.5 p-2 rounded-xl border cursor-pointer text-xs ${
                selectedPaymentId === opt.id
                  ? 'bg-orange-50 border-[#FF5200]'
                  : 'bg-slate-50 border-slate-200'
              }`}
            >
              <input
                type="radio"
                name="payment"
                checked={selectedPaymentId === opt.id}
                onChange={() => onSelectPayment(opt.id)}
                className="accent-[#FF5200]"
              />
              <div className="min-w-0">
                <div className="font-bold text-[#12100E]">{opt.label}</div>
                {opt.subtitle && (
                  <div className="text-[10px] text-slate-500">{opt.subtitle}</div>
                )}
              </div>
            </label>
          ))}
        </div>
      </section>

      {/* Fallback Consent if Pool < 2 */}
      {isRisk && (
        <section className="rounded-xl bg-rose-50 border border-rose-200 p-3 space-y-1.5 text-[10.5px]">
          <div className="font-bold text-rose-800">
            Pool currently &lt; 2: choose cutoff fallback
          </div>
          <div className="grid grid-cols-2 gap-1.5 font-semibold">
            {(
              [
                { id: 'auto-solo', label: 'Standard checkout' },
                { id: 'auto-cancel', label: 'Auto-cancel + refund' },
              ] as const
            ).map((opt) => (
              <label
                key={opt.id}
                className={`flex items-center gap-1.5 px-2 py-1.5 rounded-lg border cursor-pointer ${
                  consent === opt.id ? 'bg-white border-rose-500' : 'bg-white/60 border-rose-200'
                }`}
              >
                <input
                  type="radio"
                  checked={consent === opt.id}
                  onChange={() => onChangeConsent(opt.id)}
                  className="accent-rose-600"
                />
                {opt.label}
              </label>
            ))}
          </div>
        </section>
      )}

      {/* Safe Demo Mode Toggle */}
      <section className="rounded-xl bg-white border border-slate-200 px-3 py-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          {safeDemoMode ? (
            <Lock className="w-4 h-4 text-emerald-600 shrink-0" />
          ) : (
            <Unlock className="w-4 h-4 text-rose-600 shrink-0" />
          )}
          <div className="min-w-0">
            <div className="text-xs font-black text-[#12100E]">Safe Demo Mode</div>
            <div className="text-[10px] text-slate-500 leading-tight">
              {safeDemoMode
                ? 'ON — blocks real place-order calls; simulates pass.'
                : 'OFF — live irreversible order (confirm modal required).'}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onToggleSafeDemoMode}
          aria-pressed={safeDemoMode}
          className={`w-11 h-6 rounded-full transition relative shrink-0 ${
            safeDemoMode ? 'bg-emerald-500' : 'bg-rose-500'
          }`}
        >
          <span
            className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${
              safeDemoMode ? 'left-5' : 'left-0.5'
            }`}
          />
        </button>
      </section>

      {orderError && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 p-2.5 text-[11px] font-semibold text-rose-800">
          {orderError}
        </div>
      )}

      {/* Primary Place Order Button */}
      <button
        type="button"
        disabled={!cap.allowed || isPlacing}
        onClick={handlePlaceClick}
        className="w-full py-3.5 rounded-2xl bg-[#FF5200] hover:bg-[#E04800] text-white text-sm font-black shadow-md flex items-center justify-center gap-2 disabled:opacity-40 transition"
      >
        {isPlacing ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            Generating pickup code...
          </>
        ) : (
          <>
            {safeDemoMode ? 'Simulate Wave Order' : 'Place Live Wave Order'} ·{' '}
            {formatInr(pricing.waveTotal)}
            <ArrowRight className="w-4 h-4" />
          </>
        )}
      </button>

      {/* Explicit Confirmation Modal when Safe Demo Mode is OFF */}
      {confirmOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="w-full max-w-[340px] rounded-2xl bg-white p-5 space-y-3 shadow-2xl border border-rose-200">
            <div className="flex items-center gap-2 text-rose-700 font-black text-sm">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              Confirm Live Irreversible Order
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Safe Demo Mode is <strong>OFF</strong>. Placing this order will invoke the live
              Swiggy Food MCP place-order tool once (never retried) for{' '}
              <strong>{formatInr(pricing.waveTotal)}</strong> to {hostel.gateLocation}.
            </p>
            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                className="flex-1 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmOpen(false);
                  onCommit();
                }}
                className="flex-1 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black flex items-center justify-center gap-1"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                Place Order
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
