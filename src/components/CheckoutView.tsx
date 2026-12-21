'use client';

import React, { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Copy,
  MessageCircle,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { CAPTAIN_CREDIT_PER_ORDER, calculateCheckoutComparison, formatInr, validateMcpCartCap } from '@/lib/economics';
import { HOSTELS, WAVE_SLOTS } from '@/lib/seed-data';
import type { CartItem, CommittedOrder, FallbackConsent, OrderStage, WavePoolState, WaveSlotId } from '@/lib/types';
import { FlameEdge } from './FireGraphics';

interface CheckoutViewProps {
  hostelId: number;
  slotId: WaveSlotId;
  pool: WavePoolState;
  cart: CartItem[];
  consent: FallbackConsent;
  splitWays: 1 | 2 | 3 | 4;
  committed: CommittedOrder | null;
  onChangeConsent: (c: FallbackConsent) => void;
  onChangeSplit: (w: 1 | 2 | 3 | 4) => void;
  onRescue: () => void;
  onCommit: () => void;
  onNextStage: () => void;
  onResetOrder: () => void;
  onVerifyPin: (pin: string) => boolean;
  onToast: (msg: string) => void;
}

const STAGES: { id: OrderStage; label: string }[] = [
  { id: 'wave-locked', label: 'Locked' },
  { id: 'kitchen-prep', label: 'Batched Prep' },
  { id: 'rider-en-route', label: '1 Rider' },
  { id: 'gate-handoff', label: 'Gate PIN' },
];

export function CheckoutView({
  hostelId,
  slotId,
  pool,
  cart,
  consent,
  splitWays,
  committed,
  onChangeConsent,
  onChangeSplit,
  onRescue,
  onCommit,
  onNextStage,
  onResetOrder,
  onVerifyPin,
  onToast,
}: CheckoutViewProps) {
  const [captainOpen, setCaptainOpen] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinErr, setPinErr] = useState('');

  const hostel = HOSTELS.find((h) => h.id === hostelId) ?? HOSTELS[6];
  const meta = WAVE_SLOTS[slotId];

  // POST-CHECKOUT: CLEAN QR + PIN GATE PASS
  if (committed) {
    const idx = STAGES.findIndex((s) => s.id === committed.stage);
    const credits = committed.bags.length * CAPTAIN_CREDIT_PER_ORDER;
    const qrValue = JSON.stringify({
      batchId: committed.batchId,
      hostel: hostel.name,
      slot: committed.slotLabel,
      pin: committed.pin,
      total: committed.total,
    });

    return (
      <div className="space-y-4 pb-8">
        <div className="rounded-3xl bg-fire-poster text-white border-2 border-[#12100E] shadow-2xl overflow-hidden">
          <div className="px-6 pt-5 pb-3 flex flex-col sm:flex-row items-center gap-6">
            <div className="bg-white p-3 rounded-2xl border-2 border-[#12100E] shadow-lg shrink-0">
              <QRCodeSVG value={qrValue} size={136} fgColor="#12100E" />
            </div>

            <div className="flex-1 text-center sm:text-left space-y-2">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#12100E] text-emerald-400 text-[11px] font-bold uppercase tracking-wider">
                <ShieldCheck className="w-3.5 h-3.5" />
                {committed.handedOff ? 'Handed Off ✓' : 'Seal Verified'}
              </div>

              <div>
                <div className="font-micro text-white/75">Pickup PIN · {hostel.name}</div>
                <div className="font-display text-6xl tracking-[0.14em] leading-none drop-shadow-[0_4px_0_#12100E]">
                  {committed.pin}
                </div>
              </div>

              <div className="flex flex-wrap gap-2 justify-center sm:justify-start pt-1">
                <button
                  type="button"
                  onClick={() => setCaptainOpen((o) => !o)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#12100E] text-white text-xs font-bold uppercase tracking-wide"
                >
                  <UserCheck className="w-3.5 h-3.5 text-[#FF3B00]" />
                  {captainOpen ? 'Hide Captain' : 'Captain View'}
                </button>
                <button
                  type="button"
                  onClick={onResetOrder}
                  className="px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold uppercase tracking-wide"
                >
                  New Order
                </button>
              </div>
            </div>
          </div>
          <FlameEdge color="#F4F1EC" />
        </div>

        {/* Sleek 4-Step Horizontal Stepper */}
        <div className="rounded-2xl bg-white border-2 border-[#12100E] p-4 shadow-[0_4px_0_#12100E] space-y-3">
          <div className="flex items-center justify-between">
            <span className="font-display text-xl text-[#12100E]">Wave Stage</span>
            <button
              type="button"
              disabled={idx >= STAGES.length - 1}
              onClick={onNextStage}
              className="px-3 py-1.5 rounded-xl bg-[#FF3B00] hover:bg-[#D92900] text-white text-xs font-bold uppercase disabled:opacity-40"
            >
              Next Stage →
            </button>
          </div>
          <div className="grid grid-cols-4 gap-2">
            {STAGES.map((s, i) => (
              <div
                key={s.id}
                className={`rounded-xl py-2 px-1 text-center text-[11px] font-bold border-2 transition ${
                  i === idx
                    ? 'bg-[#FF3B00] border-[#12100E] text-white'
                    : i < idx
                    ? 'bg-emerald-50 border-[#16A34A] text-[#16A34A]'
                    : 'bg-slate-100 border-transparent text-slate-400'
                }`}
              >
                {s.label}
              </div>
            ))}
          </div>
        </div>

        {/* Compact Captain Drawer */}
        {captainOpen && (
          <div className="rounded-2xl bg-[#12100E] text-white border-2 border-[#FF3B00] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="font-display text-xl flex items-center gap-1.5">
                <Award className="w-5 h-5 text-[#FF3B00]" />
                Captain: {committed.captainName}
              </div>
              <span className="px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-bold">
                +₹{credits.toFixed(0)} Credits
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              {committed.bags.map((b) => (
                <div
                  key={b.bagId}
                  className={`rounded-xl p-2.5 border ${
                    b.handedOff
                      ? 'bg-emerald-500/15 border-emerald-500/40'
                      : b.isCurrentUser
                      ? 'bg-[#FF3B00]/20 border-[#FF3B00]'
                      : 'bg-white/5 border-white/10'
                  }`}
                >
                  <div className="font-bold">{b.studentName} · {b.room}</div>
                  <div className="text-[10.5px] text-white/70">{b.handedOff ? 'Released ✓' : b.isCurrentUser ? `PIN ${committed.pin}` : 'At Gate'}</div>
                </div>
              ))}
            </div>

            {!committed.handedOff ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (onVerifyPin(pinInput.trim())) {
                    setPinErr('');
                    setPinInput('');
                  } else {
                    setPinErr(`Enter ${committed.pin}`);
                  }
                }}
                className="flex gap-2"
              >
                <input
                  value={pinInput}
                  maxLength={4}
                  onChange={(e) => setPinInput(e.target.value.replace(/\D/g, ''))}
                  placeholder={`PIN ${committed.pin}`}
                  className="flex-1 rounded-xl bg-white/10 border border-white/20 px-3 py-2 font-mono text-sm text-white"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#16A34A] text-white text-xs font-black uppercase"
                >
                  Verify &amp; Release
                </button>
              </form>
            ) : (
              <div className="text-xs text-emerald-300 font-bold flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" /> Bag released · ₹5.50 credit queued!
              </div>
            )}
            {pinErr && <div className="text-xs text-rose-400 font-bold">{pinErr}</div>}
          </div>
        )}
      </div>
    );
  }

  // PRE-CHECKOUT: CLEAN COMPARISON + SPLIT + GUARDRAIL
  const subtotal = cart.length > 0 ? cart.reduce((s, c) => s + c.menuItem.price * c.qty, 0) : 210;
  const pricing = calculateCheckoutComparison(subtotal);
  const cap = validateMcpCartCap(pricing.waveTotal);
  const isRisk = pool.orderCount === 1;
  const perPerson = pricing.waveTotal / splitWays;

  return (
    <div className="space-y-4 pb-8">
      {/* Side-by-Side Comparison Poster */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="rounded-3xl bg-white border-2 border-[#12100E] p-5 space-y-2 shadow-[0_5px_0_#12100E]">
          <div className="font-micro text-slate-400">Solo Order</div>
          <div className="font-display text-4xl line-through decoration-[#DC2626] text-slate-500">
            {formatInr(pricing.soloTotal)}
          </div>
          <div className="text-xs text-slate-500 font-medium">
            ₹{pricing.solo.food} + ₹32 del + ₹17.58 fee + ₹{pricing.solo.packGst} tax
          </div>
        </div>

        <div className="rounded-3xl bg-[#FF3B00] text-white border-2 border-[#12100E] p-5 space-y-2 shadow-[0_5px_0_#12100E]">
          <div className="flex items-center justify-between">
            <span className="font-micro text-amber-200">{meta.time} Wave</span>
            <span className="px-2 py-0.5 rounded-full bg-[#12100E] text-emerald-400 text-[10.5px] font-black">
              SAVE {formatInr(pricing.savings)}
            </span>
          </div>
          <div className="font-display text-4xl drop-shadow-[0_3px_0_#12100E]">
            {formatInr(pricing.waveTotal)}
          </div>
          <div className="text-xs text-white/90 font-medium">
            ₹{pricing.wave.food} - ₹{pricing.wave.discount} off + ₹0 del + ₹6 fee + ₹{pricing.wave.packGst} tax
          </div>
        </div>
      </div>

      {/* Roommate Split (1×–4×) */}
      <div className="rounded-2xl bg-white border-2 border-[#12100E] p-4 shadow-[0_4px_0_#12100E] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="font-micro text-[#FF3B00]">Roommate Split</div>
          <div className="font-display text-2xl text-[#12100E]">
            {formatInr(perPerson)} <span className="font-sans text-xs font-bold text-slate-500">/ person</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="inline-flex bg-[#12100E] p-1 rounded-xl gap-1">
            {([1, 2, 3, 4] as const).map((w) => (
              <button
                key={w}
                type="button"
                onClick={() => onChangeSplit(w)}
                className={`px-3 py-1 rounded-lg text-xs font-black ${
                  splitWays === w ? 'bg-[#FF3B00] text-white' : 'text-white/60 hover:text-white'
                }`}
              >
                {w}×
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => {
              navigator.clipboard?.writeText(`upi://pay?am=${perPerson.toFixed(2)}`);
              onToast(`Copied ${splitWays}× UPI link (${formatInr(perPerson)}/each)`);
            }}
            className="p-2.5 rounded-xl bg-[#F4F1EC] border-2 border-[#12100E] hover:bg-[#12100E] hover:text-white transition"
            title="Copy UPI Split Link"
          >
            <Copy className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Hard <2-Order Guardrail Box */}
      <div
        className={`rounded-2xl p-4 border-2 space-y-3 ${
          isRisk ? 'bg-rose-50 border-[#DC2626]' : 'bg-white border-[#12100E]/20'
        }`}
      >
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2 text-xs font-black">
            {isRisk ? <ShieldAlert className="w-4 h-4 text-[#DC2626]" /> : <ShieldCheck className="w-4 h-4 text-[#16A34A]" />}
            <span className={isRisk ? 'text-[#DC2626]' : 'text-[#12100E]'}>
              {isRisk ? 'Pool = 1 · Guardrail Active' : `Pool = ${pool.orderCount} · Fallback Consent`}
            </span>
          </div>
          {isRisk && (
            <button
              type="button"
              onClick={onRescue}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#16A34A] text-white text-xs font-bold"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              WhatsApp Rescue (1 → 2)
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-bold">
          {(
            [
              { id: 'auto-solo', label: 'Auto-convert to solo' },
              { id: 'auto-cancel', label: 'Auto-cancel + instant refund' },
            ] as const
          ).map((opt) => (
            <label
              key={opt.id}
              className={`flex items-center gap-2 px-3 py-2 rounded-xl border-2 cursor-pointer ${
                consent === opt.id ? 'bg-[#FFF1EB] border-[#FF3B00]' : 'bg-[#F4F1EC] border-transparent'
              }`}
            >
              <input
                type="radio"
                checked={consent === opt.id}
                onChange={() => onChangeConsent(opt.id)}
                className="accent-[#FF3B00]"
              />
              {opt.label}
            </label>
          ))}
        </div>
      </div>

      {/* Primary Action */}
      <button
        type="button"
        disabled={!cap.allowed}
        onClick={onCommit}
        className="w-full py-4 rounded-2xl bg-[#12100E] hover:bg-black text-white font-display text-2xl tracking-wider shadow-[0_6px_0_#FF3B00] flex items-center justify-center gap-2 transition active:translate-y-0.5 disabled:opacity-40"
      >
        Confirm Wave · {formatInr(pricing.waveTotal)}
        <ArrowRight className="w-5 h-5 text-[#FF3B00]" />
      </button>
    </div>
  );
}
