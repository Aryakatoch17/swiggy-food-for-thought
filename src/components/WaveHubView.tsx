'use client';

import React, { useEffect, useState } from 'react';
import { BadgeCheck, ChevronRight, Clock, Flame, MessageCircle, ShieldAlert, Sparkles, X } from 'lucide-react';
import { ANCHOR_KITCHENS, HOSTELS, WAVE_SLOTS } from '@/lib/seed-data';
import type { WavePoolState, WaveSlotId } from '@/lib/types';
import { CircularStampSeal, FlameEdge } from './FireGraphics';

interface WaveHubViewProps {
  studentName: string;
  hostelId: number;
  monthlyBudget: number;
  monthlySpent: number;
  wavePools: Record<WaveSlotId, WavePoolState>;
  showAlertBanner: boolean;
  onChangeHostel: (id: number) => void;
  onDismissAlert: () => void;
  onAskLoopBot: (prefill: string, slot: WaveSlotId) => void;
  onWhatsAppRescue: (slot: WaveSlotId) => void;
}

function useCountdown(mins: number) {
  const [sec, setSec] = useState(mins * 60);
  useEffect(() => {
    const id = setInterval(() => setSec((s) => (s > 60 ? s - 1 : mins * 60)), 1000);
    return () => clearInterval(id);
  }, [mins]);
  return `${Math.floor(sec / 60)}m ${String(sec % 60).padStart(2, '0')}s`;
}

export function WaveHubView({
  studentName,
  hostelId,
  monthlyBudget,
  monthlySpent,
  wavePools,
  showAlertBanner,
  onChangeHostel,
  onDismissAlert,
  onAskLoopBot,
  onWhatsAppRescue,
}: WaveHubViewProps) {
  const hostel = HOSTELS.find((h) => h.id === hostelId) ?? HOSTELS[6];
  const nightTimer = useCountdown(WAVE_SLOTS['night-2245'].countdownMins);
  const morningTimer = useCountdown(WAVE_SLOTS['morning-815'].countdownMins);

  return (
    <div className="space-y-5 pb-8">
      {/* Bold FireFork Poster Hero — Minimal & Punchy */}
      <section className="relative rounded-3xl bg-fire-poster text-white overflow-hidden shadow-2xl border-2 border-[#12100E]">
        <div className="relative z-10 px-5 pt-4 flex items-center justify-between text-white/85 font-micro">
          <span className="inline-flex items-center gap-1.5">
            <BadgeCheck className="w-3.5 h-3.5 text-amber-300" />
            {studentName} · Verified
          </span>
          <select
            value={hostelId}
            onChange={(e) => onChangeHostel(Number(e.target.value))}
            aria-label="Hostel"
            className="bg-[#12100E]/85 text-white rounded-full px-3 py-1 text-[10.5px] font-bold tracking-wider uppercase border border-white/20 cursor-pointer focus:outline-none"
          >
            {HOSTELS.map((h) => (
              <option key={h.id} value={h.id}>
                {h.name}
              </option>
            ))}
          </select>
        </div>

        {/* Outlined Ghost Watermark */}
        <div
          aria-hidden="true"
          className="pointer-events-none select-none absolute inset-x-0 top-10 flex flex-col items-center leading-[0.82] opacity-90 overflow-hidden"
        >
          <span className="font-display text-stroke-ember text-[88px] sm:text-[134px] whitespace-nowrap">
            CAMPUSLOOP
          </span>
          <span className="font-display text-stroke-ember text-[88px] sm:text-[134px] whitespace-nowrap">
            ZERO FEE
          </span>
        </div>

        <div className="relative z-10 px-6 pt-5 pb-3 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-3">
            <h1 className="font-display text-5xl sm:text-6xl leading-[0.92] drop-shadow-[0_6px_0_#12100E]">
              POOL &amp; EAT
              <br />
              FOR ₹0 FEE
            </h1>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => onAskLoopBot('Spicy protein roll under ₹200', 'night-2245')}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#12100E] hover:bg-black text-white font-display text-lg tracking-wider shadow-[0_4px_0_rgba(255,255,255,0.22)] transition active:translate-y-0.5"
              >
                <Sparkles className="w-4 h-4 text-[#FF3B00]" />
                Ask LoopBot
                <ChevronRight className="w-4 h-4" />
              </button>

              <div className="rounded-xl bg-[#12100E]/85 border border-white/15 px-3.5 py-2 text-xs">
                <span className="text-white/60 mr-1.5">Budget</span>
                <span className="font-display text-lg text-emerald-400">
                  ₹{monthlySpent.toLocaleString('en-IN')}
                </span>
                <span className="text-white/50"> / ₹{monthlyBudget.toLocaleString('en-IN')}</span>
              </div>
            </div>
          </div>

          <CircularStampSeal label="• ₹0 DELIVERY • ANCHOR WAVE " className="hidden sm:block shrink-0" />
        </div>

        <FlameEdge color="#F4F1EC" />
      </section>

      {/* Optional Slim Proactive Banner */}
      {showAlertBanner && (
        <div className="rounded-2xl bg-[#12100E] text-white px-4 py-3 flex items-center justify-between gap-3 border-2 border-[#FF3B00] shadow-md">
          <div className="text-xs font-bold flex items-center gap-2">
            <Flame className="w-4 h-4 text-[#FF3B00] shrink-0" />
            <span>Mess closes 9 PM · Join {hostel.name} 10:45 PM Wave before cutoff!</span>
          </div>
          <button
            type="button"
            onClick={onDismissAlert}
            className="text-white/60 hover:text-white shrink-0"
            aria-label="Dismiss"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* JUST 2 Clean, Savvy Wave Poster Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {(['night-2245', 'morning-815'] as WaveSlotId[]).map((slotId, i) => {
          const meta = WAVE_SLOTS[slotId];
          const pool = wavePools[slotId];
          const count = pool.orderCount;
          const isRisk = count === 1;
          const isCaptain = count >= 4;
          const timer = slotId === 'night-2245' ? nightTimer : morningTimer;
          const pct = Math.min(100, Math.round((count / 4) * 100));
          const isDark = i === 1;

          const kitchens = ANCHOR_KITCHENS.filter((k) =>
            slotId === 'morning-815' ? k.id !== 'roll-mafia' : k.id !== 'south-spice'
          );

          return (
            <div
              key={slotId}
              className={`rounded-3xl border-2 border-[#12100E] shadow-[0_6px_0_#12100E] overflow-hidden flex flex-col justify-between transition hover:-translate-y-0.5 ${
                isRisk
                  ? 'bg-rose-50 text-[#12100E]'
                  : isDark
                  ? 'bg-[#12100E] text-white'
                  : 'bg-white text-[#12100E]'
              }`}
            >
              <div className="p-5 space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className={`font-micro ${isDark ? 'text-[#FF6319]' : 'text-[#FF3B00]'}`}>
                      {meta.cutoff}
                    </div>
                    <h2 className="font-display text-3xl leading-none mt-1">
                      {meta.time} {meta.title}
                    </h2>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-mono text-[11px] font-bold shrink-0 ${
                      isDark ? 'bg-white/10 text-white' : 'bg-[#12100E] text-white'
                    }`}
                  >
                    <Clock className="w-3 h-3 text-[#FF3B00]" />
                    {timer}
                  </span>
                </div>

                {/* Pool Bar */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="font-display text-lg tracking-wide">{count} / 4 Pooled</span>
                    <span className={isRisk ? 'text-[#DC2626]' : 'text-[#16A34A]'}>
                      {isRisk ? 'Need 1 More!' : isCaptain ? 'Wave Captain ON' : '₹0 Delivery ✓'}
                    </span>
                  </div>
                  <div className={`h-3 rounded-full overflow-hidden ${isDark ? 'bg-white/15' : 'bg-slate-200'}`}>
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        isRisk ? 'bg-[#DC2626]' : isCaptain ? 'bg-[#16A34A]' : 'bg-[#FF3B00]'
                      }`}
                      style={{ width: `${Math.max(15, pct)}%` }}
                    />
                  </div>
                </div>

                {/* 2 Compact Anchor Kitchen Chips */}
                <div className="flex flex-wrap gap-2">
                  {kitchens.map((k) => (
                    <span
                      key={k.id}
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold border ${
                        isDark
                          ? 'bg-white/10 border-white/15 text-white'
                          : 'bg-[#F4F1EC] border-[#12100E]/15 text-[#12100E]'
                      }`}
                    >
                      <Flame className="w-3 h-3 text-[#FF3B00]" />
                      {k.name}
                      <span className="text-[#16A34A]">{pool.activeKitchenCounts[k.id] ?? 0}×</span>
                    </span>
                  ))}
                </div>
              </div>

              <div className="px-5 pb-5">
                {isRisk ? (
                  <button
                    type="button"
                    onClick={() => onWhatsAppRescue(slotId)}
                    className="w-full py-3 rounded-xl bg-[#16A34A] hover:bg-emerald-700 text-white font-display text-lg tracking-wider flex items-center justify-center gap-2 transition"
                  >
                    <MessageCircle className="w-4 h-4" />
                    Nudge WhatsApp (1 → 2)
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      onAskLoopBot(
                        slotId === 'morning-815' ? '9 AM breakfast' : 'Spicy roll under ₹200',
                        slotId
                      )
                    }
                    className={`w-full py-3 rounded-xl font-display text-lg tracking-wider flex items-center justify-center gap-2 transition ${
                      isDark
                        ? 'bg-[#FF3B00] hover:bg-[#D92900] text-white'
                        : 'bg-[#12100E] hover:bg-black text-white'
                    }`}
                  >
                    {isRisk && <ShieldAlert className="w-4 h-4" />}
                    Order {meta.time} Wave
                    <ChevronRight className="w-4 h-4 text-[#FF3B00]" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
