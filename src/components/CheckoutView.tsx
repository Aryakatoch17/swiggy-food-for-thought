'use client';

import React, { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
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
  effectiveLive: boolean;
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
  { id: 'kitchen-prep', label: 'Prep' },
  { id: 'rider-en-route', label: '1 Rider' },
  { id: 'captain-handoff', label: 'Gate' },
];

export function CheckoutView({
  hostelId,
  slotId,
  pool,
  cart,
  mcpCartSubtotal,
  mcpMode,
  effectiveLive,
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

  // POST-CHECKOUT: CALM, TACTILE WAVE CAPTAIN PICKUP CODE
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
      <div className="space-y-4">
        <section className="card-surface rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="text-[11px] font-medium text-[#6B645E]">
                {committed.slotLabel} Wave · {committed.batchId}
              </div>
              <h1 className="text-[18px] font-bold tracking-[-0.01em] text-[#161311] mt-0.5">
                Wave Captain Pickup Code
              </h1>
            </div>
            <span
              className={`px-2 py-0.5 rounded-full text-[9.5px] font-semibold border shrink-0 ${
                committed.simulated
                  ? 'bg-[#FFFBEB] border-[#FDE68A] text-[#B45309]'
                  : 'bg-[#ECFDF3] border-[#BBF7D0] text-[#15803D]'
              }`}
            >
              {committed.simulated ? 'SIMULATED' : 'LIVE'}
            </span>
          </div>

          <div className="rounded-2xl bg-[#FAF9F7] border border-[#E9E4DC] p-5 flex flex-col items-center space-y-3">
            <div className="p-2.5 bg-white rounded-xl border border-[#E9E4DC]">
              <QRCodeSVG value={qrPayload} size={144} fgColor="#161311" />
            </div>
            <div className="text-center">
              <div className="text-[10.5px] font-medium text-[#6B645E]">
                Show to your Wave Captain at the gate
              </div>
              <div className="font-mono text-[26px] font-bold tracking-[0.16em] text-[#161311] mt-1 tabular-nums">
                {committed.pickupCode}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-xl bg-[#F7F5F2] border border-[#EFECE7] p-3 space-y-0.5">
              <div className="flex items-center gap-1 text-[10px] font-medium text-[#6B645E]">
                <UserCheck className="w-3 h-3 text-[#15803D]" strokeWidth={1.75} />
                Wave Captain (mock)
              </div>
              <div className="text-[12.5px] font-bold text-[#161311] truncate">
                {committed.captainName}
              </div>
            </div>
            <div className="rounded-xl bg-[#F7F5F2] border border-[#EFECE7] p-3 space-y-0.5">
              <div className="flex items-center gap-1 text-[10px] font-medium text-[#6B645E]">
                <MapPin className="w-3 h-3 text-[#FC8019]" strokeWidth={1.75} />
                Gate location
              </div>
              <div className="text-[12.5px] font-bold text-[#161311] truncate">
                {committed.gateLocation}
              </div>
            </div>
          </div>

          <div className="rounded-xl bg-[#ECFDF3] border border-[#BBF7D0] px-3.5 py-2.5 flex items-center justify-between text-[12px] text-[#15803D] font-semibold tabular-nums">
            <span>Wave savings</span>
            <span>
              {formatInr(committed.savings)} ({committed.savingsPercent.toFixed(1)}%)
            </span>
          </div>
        </section>

        {/* Minimal Horizontal Step Tracker */}
        <section className="card-surface rounded-2xl p-4 space-y-3.5">
          <div className="flex items-center justify-between">
            <span className="text-[12.5px] font-bold text-[#161311]">Wave status</span>
            <button
              type="button"
              disabled={idx >= STAGES.length - 1}
              onClick={onNextStage}
              className="px-2.5 py-1 rounded-full bg-[#FFF4EC] border border-[#FBD9B8] text-[#C2540A] text-[10.5px] font-semibold disabled:opacity-40 transition"
            >
              Advance →
            </button>
          </div>

          <div className="relative flex items-start justify-between">
            <div className="absolute top-[11px] left-[12%] right-[12%] h-[2px] bg-[#EFECE7]" />
            <div
              className="absolute top-[11px] left-[12%] h-[2px] bg-[#FC8019] transition-all duration-300"
              style={{ width: `${(idx / (STAGES.length - 1)) * 76}%` }}
            />
            {STAGES.map((s, i) => {
              const done = i < idx;
              const current = i === idx;
              return (
                <div key={s.id} className="relative z-10 flex flex-col items-center gap-1.5 w-1/4">
                  <div
                    className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold transition ${
                      done
                        ? 'bg-[#FC8019] text-white'
                        : current
                        ? 'bg-[#FC8019] text-white ring-4 ring-[#FFF4EC]'
                        : 'bg-white border border-[#D6CFC7] text-[#9A928A]'
                    }`}
                  >
                    {done ? <Check className="w-3.5 h-3.5" strokeWidth={2.5} /> : i + 1}
                  </div>
                  <span
                    className={`text-[10.5px] font-medium ${
                      current || done ? 'text-[#161311]' : 'text-[#9A928A]'
                    }`}
                  >
                    {s.label}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        <button
          type="button"
          onClick={onResetOrder}
          className="w-full py-2.5 rounded-xl bg-white border border-[#E9E4DC] hover:bg-[#FAF9F7] text-[12.5px] font-semibold text-[#161311] transition"
        >
          Start another wave order
        </button>
      </div>
    );
  }

  // EMPTY CART STATE
  if (cart.length === 0) {
    return (
      <div className="card-surface rounded-2xl p-8 text-center space-y-3 mt-4">
        <div className="w-12 h-12 rounded-2xl bg-[#FFF4EC] border border-[#FBD9B8] text-[#FC8019] mx-auto flex items-center justify-center">
          <ShoppingBag className="w-5 h-5" strokeWidth={1.75} />
        </div>
        <div className="space-y-1">
          <h2 className="text-[15px] font-bold text-[#161311]">Your wave cart is empty</h2>
          <p className="text-[12.5px] text-[#6B645E] leading-relaxed">
            Ask LoopBot for dishes and add one to compare Solo vs Wave pricing.
          </p>
        </div>
        <button
          type="button"
          onClick={onGoLoopBot}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#FC8019] hover:bg-[#E56F0C] text-white text-[12.5px] font-semibold transition"
        >
          Open LoopBot <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    );
  }

  const localSubtotal = cart.reduce((s, c) => s + c.menuItem.price * c.qty, 0);
  const effectiveSubtotal =
    mcpCartSubtotal && mcpCartSubtotal > 0 ? mcpCartSubtotal : localSubtotal;
  const pricing = calculateCheckoutComparison(effectiveSubtotal);
  const tripOrders = Math.max(1, pool.orderCount + 1);
  const tripEcon = calculatePerTripEconomics(tripOrders);
  const cap = validateMcpCartCap(effectiveSubtotal);
  const isRisk = pool.orderCount < 2;

  const handlePlaceClick = () => {
    if (!cap.allowed || isPlacing) return;
    if (safeDemoMode) onCommit();
    else setConfirmOpen(true);
  };

  return (
    <div className="space-y-3.5">
      {/* Cart Items */}
      <section className="card-surface rounded-2xl p-4 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[13px] font-bold text-[#161311]">
            Your order · {meta.time} wave
          </h2>
          <span
            className={`px-2 py-0.5 rounded-full text-[9.5px] font-medium border ${
              mcpMode === 'live'
                ? 'bg-[#ECFDF3] border-[#BBF7D0] text-[#15803D]'
                : 'bg-[#FFFBEB] border-[#FDE68A] text-[#B45309]'
            }`}
          >
            {mcpMode === 'live' ? 'Live /food' : 'Simulated /food'}
          </span>
        </div>

        <div className="divide-y divide-[#EFECE7]">
          {cart.map((c, idx) => (
            <div
              key={`${c.menuItem.id}-${idx}`}
              className="py-2 flex items-center justify-between gap-2.5"
            >
              <div className="min-w-0 flex-1">
                <div className="text-[12.5px] font-semibold text-[#161311] truncate">
                  {c.menuItem.name}
                </div>
                <div className="text-[11px] text-[#6B645E]">
                  {c.menuItem.kitchenName} × {c.qty}
                </div>
              </div>
              <span className="text-[12.5px] font-semibold text-[#161311] tabular-nums shrink-0">
                ₹{c.menuItem.price * c.qty}
              </span>
              <button
                type="button"
                onClick={() => onRemoveItem(idx)}
                aria-label={`Remove ${c.menuItem.name}`}
                className="p-1.5 rounded-lg text-[#9A928A] hover:text-[#B91C1C] hover:bg-[#FEF2F2] transition shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} />
              </button>
            </div>
          ))}
        </div>

        <div className="pt-2 border-t border-[#E9E4DC] flex items-center justify-between text-[12.5px] font-bold tabular-nums">
          <span>MCP Cart Subtotal</span>
          <span>{formatInr(effectiveSubtotal)}</span>
        </div>

        {!cap.allowed && (
          <div className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] px-3 py-2 text-[11px] font-medium text-[#B91C1C] flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 shrink-0" strokeWidth={1.75} />
            Exceeds ₹{MCP_MAX_CART_CAP_INR} MCP v1 cart cap. Remove an item to continue.
          </div>
        )}
      </section>

      {/* Side-by-Side Solo vs Wave Comparison */}
      <section className="card-surface rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-[13px] font-bold text-[#161311]">Solo vs Wave</h2>
          <span className="px-2 py-0.5 rounded-full bg-[#FFFBEB] border border-[#FDE68A] text-[#B45309] text-[9.5px] font-medium">
            {MODELED_CONFIG.label}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div className="rounded-xl bg-[#F7F5F2] border border-[#E9E4DC] p-3 space-y-1.5">
            <div className="text-[10.5px] font-semibold text-[#6B645E]">Solo checkout</div>
            <div className="text-[18px] font-bold text-[#6B645E] line-through tabular-nums">
              {formatInr(pricing.soloTotal)}
            </div>
            <div className="text-[10.5px] text-[#6B645E] leading-relaxed tabular-nums space-y-0.5">
              <div>Items ₹{pricing.solo.food}</div>
              <div>Delivery ₹{pricing.solo.delivery}</div>
              <div>Platform ₹{pricing.solo.platform}</div>
              <div>Pack &amp; GST ₹{pricing.solo.packGst}</div>
            </div>
          </div>

          <div className="rounded-xl bg-[#FFF4EC] border border-[#FBD9B8] p-3 space-y-1.5">
            <div className="text-[10.5px] font-semibold text-[#C2540A]">Wave checkout</div>
            <div className="text-[18px] font-bold text-[#161311] tabular-nums">
              {formatInr(pricing.waveTotal)}
            </div>
            <div className="text-[10.5px] text-[#5C493A] leading-relaxed tabular-nums space-y-0.5">
              <div>Items ₹{pricing.wave.food}</div>
              <div className="text-[#15803D] font-semibold">Wave off −₹{pricing.wave.discount}</div>
              <div>₹{pricing.wave.delivery} del + ₹{pricing.wave.pooledFee} pooled</div>
              <div>Pack &amp; GST ₹{pricing.wave.packGst}</div>
            </div>
          </div>
        </div>

        <div className="rounded-xl bg-[#ECFDF3] border border-[#BBF7D0] px-3.5 py-2.5 flex items-center justify-between text-[12.5px] font-bold text-[#15803D] tabular-nums">
          <span>You save</span>
          <span>
            {formatInr(pricing.savings)} ({pricing.savingsPercent.toFixed(1)}%)
          </span>
        </div>
      </section>

      {/* Compact Per-Trip Economics Strip */}
      <section className="rounded-2xl bg-[#161311] text-white p-3.5 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold text-[#E7E1DA]">
            Per-trip economics
          </span>
          <span className="px-1.5 py-0.5 rounded-full bg-white/10 text-[#D6CEC5] text-[9px] font-medium">
            {tripEcon.label}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2 tabular-nums">
          <div>
            <div className="text-[10px] text-[#A89F96]">Orders/trip</div>
            <div className="text-[14px] font-bold text-white mt-0.5">{tripEcon.ordersPerTrip}×</div>
          </div>
          <div>
            <div className="text-[10px] text-[#A89F96]">Solo rider</div>
            <div className="text-[14px] font-bold text-[#FCA5A5] mt-0.5">
              ₹{tripEcon.soloRiderCostPerOrder}
            </div>
          </div>
          <div>
            <div className="text-[10px] text-[#A89F96]">Batched</div>
            <div className="text-[14px] font-bold text-[#86EFAC] mt-0.5">
              ₹{tripEcon.batchedRiderCostPerOrder}
            </div>
          </div>
        </div>

        <div className="pt-2 border-t border-white/10 text-[10.5px] text-[#D6CEC5] flex items-center justify-between tabular-nums">
          <span>Break-even = {tripEcon.breakEvenOrders} orders</span>
          <span className="text-[#86EFAC] font-medium">
            −₹{tripEcon.riderCostSavedPerOrder}/order
          </span>
        </div>
      </section>

      {/* Payment Options from MCP */}
      <section className="card-surface rounded-2xl p-4 space-y-2.5">
        <div className="flex items-center gap-1.5 text-[12.5px] font-bold text-[#161311]">
          <CreditCard className="w-3.5 h-3.5 text-[#6B645E]" strokeWidth={1.75} />
          Payment method
          <span className="ml-auto text-[10px] font-medium text-[#6B645E]">from MCP</span>
        </div>
        <div className="space-y-1.5">
          {paymentOptions.map((opt) => {
            const active = selectedPaymentId === opt.id;
            return (
              <label
                key={opt.id}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl border cursor-pointer transition ${
                  active
                    ? 'bg-[#FFF4EC] border-[#FBD9B8]'
                    : 'bg-[#FAF9F7] border-transparent hover:border-[#E9E4DC]'
                }`}
              >
                <input
                  type="radio"
                  name="payment"
                  checked={active}
                  onChange={() => onSelectPayment(opt.id)}
                  className="accent-[#FC8019]"
                />
                <div className="min-w-0 leading-tight">
                  <div className="text-[12.5px] font-semibold text-[#161311]">{opt.label}</div>
                  {opt.subtitle && (
                    <div className="text-[10.5px] text-[#6B645E] mt-0.5">{opt.subtitle}</div>
                  )}
                </div>
              </label>
            );
          })}
        </div>
      </section>

      {/* Fallback Consent when Pool < 2 */}
      {isRisk && (
        <section className="rounded-2xl bg-[#FEF2F2] border border-[#FECACA] p-3.5 space-y-2 text-[11px]">
          <div className="font-semibold text-[#991B1B] leading-snug">
            Currently 1 order pooled — adding yours makes 2 (unlocks ₹0 delivery). If a wave stays
            &lt; 2 at cutoff, choose fallback:
          </div>
          <div className="grid grid-cols-2 gap-2 font-medium">
            {(
              [
                { id: 'auto-solo', label: 'Standard checkout' },
                { id: 'auto-cancel', label: 'Auto-cancel + refund' },
              ] as const
            ).map((opt) => (
              <label
                key={opt.id}
                className={`flex items-center gap-1.5 px-2.5 py-2 rounded-xl border cursor-pointer ${
                  consent === opt.id
                    ? 'bg-white border-[#B91C1C] text-[#161311]'
                    : 'bg-white/60 border-[#FECACA] text-[#6B645E]'
                }`}
              >
                <input
                  type="radio"
                  checked={consent === opt.id}
                  onChange={() => onChangeConsent(opt.id)}
                  className="accent-[#B91C1C]"
                />
                {opt.label}
              </label>
            ))}
          </div>
        </section>
      )}

      {/* Reassuring Safe Demo Mode Switch */}
      <section className="card-surface rounded-2xl px-4 py-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          {safeDemoMode ? (
            <Lock className="w-4 h-4 text-[#15803D] shrink-0" strokeWidth={1.75} />
          ) : (
            <Unlock className="w-4 h-4 text-[#B91C1C] shrink-0" strokeWidth={1.75} />
          )}
          <div className="min-w-0 leading-tight">
            <div className="text-[12.5px] font-semibold text-[#161311]">Safe Demo Mode</div>
            <div className="text-[10.5px] text-[#6B645E] mt-0.5">
              {safeDemoMode
                ? 'ON — real place-order calls are blocked.'
                : 'OFF — live irreversible order (confirm required).'}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onToggleSafeDemoMode}
          aria-pressed={safeDemoMode}
          className={`w-11 h-6 rounded-full transition relative shrink-0 ${
            safeDemoMode ? 'bg-[#15803D]' : 'bg-[#B91C1C]'
          }`}
        >
          <span
            className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow-sm transition-transform ${
              safeDemoMode ? 'left-5' : 'left-0.5'
            }`}
          />
        </button>
      </section>

      {orderError && (
        <div className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] p-3 text-[11.5px] font-medium text-[#991B1B]">
          {orderError}
        </div>
      )}

      {/* Single Primary Orange CTA */}
      <button
        type="button"
        disabled={!cap.allowed || isPlacing}
        onClick={handlePlaceClick}
        className="w-full py-3.5 rounded-2xl bg-[#FC8019] hover:bg-[#E56F0C] text-white text-[14px] font-bold shadow-[0_2px_8px_rgba(252,128,25,0.3)] flex items-center justify-center gap-2 disabled:opacity-40 transition tabular-nums"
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
            <ArrowRight className="w-4 h-4" strokeWidth={2} />
          </>
        )}
      </button>

      {/* Explicit Irreversible Order Confirm Modal */}
      {confirmOpen && (
        <div className="fixed inset-0 z-50 bg-[#161311]/55 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="w-full max-w-[340px] rounded-2xl bg-white p-5 space-y-3.5 shadow-2xl border border-[#E9E4DC]">
            <div className="flex items-center gap-2 text-[#B91C1C] font-bold text-[14px]">
              <AlertTriangle className="w-5 h-5 shrink-0" strokeWidth={1.75} />
              Confirm live irreversible order
            </div>
            <p className="text-[12.5px] text-[#6B645E] leading-relaxed">
              Safe Demo Mode is <strong className="text-[#161311]">OFF</strong>. Continuing calls
              the Swiggy Food MCP place-order tool once (never retried) for{' '}
              <strong className="text-[#161311] tabular-nums">
                {formatInr(pricing.waveTotal)}
              </strong>{' '}
              to {hostel.gateLocation}.
              {!effectiveLive && (
                <span className="block mt-2 text-[11px] font-medium text-[#B45309] bg-[#FFFBEB] border border-[#FDE68A] rounded-lg px-2.5 py-1.5">
                  Heads up: USE_MOCK_MCP=true or OAuth disconnected, so the server will still return
                  a SIMULATED result.
                </span>
              )}
            </p>
            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                className="flex-1 py-2.5 rounded-xl border border-[#E9E4DC] bg-[#F7F5F2] text-[12.5px] font-semibold text-[#161311]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmOpen(false);
                  onCommit();
                }}
                className="flex-1 py-2.5 rounded-xl bg-[#B91C1C] hover:bg-[#991B1B] text-white text-[12.5px] font-semibold"
              >
                Place Order
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
