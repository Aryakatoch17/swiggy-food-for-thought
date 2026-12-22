'use client';

import React, { useEffect, useState } from 'react';
import {
  BadgeCheck,
  BellRing,
  ChevronRight,
  Clock,
  Edit3,
  Flame,
  MessageCircle,
  ShieldAlert,
  Sparkles,
  Trophy,
  Vote,
  X,
} from 'lucide-react';
import {
  HOSTELS,
  PHASE2_COLAB_VOTE,
  PHASE2_SQUAD_XP,
  WAVE_SLOT_ORDER,
  WAVE_SLOTS,
} from '@/lib/seed-data';
import type { BudgetSource, WavePoolState, WaveSlotId } from '@/lib/types';

interface WaveHubViewProps {
  studentName: string;
  hostelId: number;
  monthlyBudget: number;
  monthlySpent: number;
  budgetSource: BudgetSource;
  selectedSlot: WaveSlotId;
  wavePools: Record<WaveSlotId, WavePoolState>;
  showAlertBanner: boolean;
  onChangeHostel: (id: number) => void;
  onSelectSlot: (slot: WaveSlotId) => void;
  onDismissAlert: () => void;
  onAskLoopBot: (prefill: string, slot: WaveSlotId) => void;
  onWhatsAppRescue: (slot: WaveSlotId) => void;
  onManualBudgetUpdate: (spent: number, budget: number) => void;
}

function getSecondsUntilCutoff(cutoffHour: number, cutoffMinute: number, now: Date): number {
  const target = new Date(now);
  target.setHours(cutoffHour, cutoffMinute, 0, 0);
  if (target.getTime() <= now.getTime()) {
    target.setDate(target.getDate() + 1);
  }
  return Math.max(0, Math.floor((target.getTime() - now.getTime()) / 1000));
}

function formatCountdown(totalSec: number): string {
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  if (hrs > 0) return `${hrs}h ${String(mins).padStart(2, '0')}m`;
  return `${mins}m ${String(secs).padStart(2, '0')}s`;
}

export function WaveHubView({
  studentName,
  hostelId,
  monthlyBudget,
  monthlySpent,
  budgetSource,
  selectedSlot,
  wavePools,
  showAlertBanner,
  onChangeHostel,
  onSelectSlot,
  onDismissAlert,
  onAskLoopBot,
  onWhatsAppRescue,
  onManualBudgetUpdate,
}: WaveHubViewProps) {
  const hostel = HOSTELS.find((h) => h.id === hostelId) ?? HOSTELS[4];
  const [now, setNow] = useState<Date | null>(null);
  const [editingBudget, setEditingBudget] = useState(false);
  const [spentDraft, setSpentDraft] = useState(String(monthlySpent));
  const [budgetDraft, setBudgetDraft] = useState(String(monthlyBudget));
  const [votedOption, setVotedOption] = useState<string | null>(null);

  useEffect(() => {
    setNow(new Date());
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    setSpentDraft(String(monthlySpent));
    setBudgetDraft(String(monthlyBudget));
  }, [monthlySpent, monthlyBudget]);

  const activePool = wavePools[selectedSlot] ?? wavePools['night-2245'];
  const activeMeta = WAVE_SLOTS[selectedSlot] ?? WAVE_SLOTS['night-2245'];
  const poolCount = activePool.orderCount;
  const isRisk = poolCount < 2;
  const poolPct = Math.min(100, Math.round((poolCount / 4) * 100));
  const budgetPct = Math.min(100, Math.round((monthlySpent / Math.max(1, monthlyBudget)) * 100));

  const saveBudget = (e: React.FormEvent) => {
    e.preventDefault();
    const s = Math.max(0, Number(spentDraft) || 0);
    const b = Math.max(500, Number(budgetDraft) || 3500);
    onManualBudgetUpdate(s, b);
    setEditingBudget(false);
  };

  return (
    <div className="space-y-3.5 pb-6">
      {/* Header Hero Card */}
      <section className="rounded-2xl bg-[#FF5200] text-white p-4 shadow-md border border-[#12100E]/10 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#12100E] text-white text-[10.5px] font-bold">
            <BadgeCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span>{hostel.name} - Verified Student</span>
          </div>
          <select
            value={hostelId}
            onChange={(e) => onChangeHostel(Number(e.target.value))}
            aria-label="Select hostel"
            className="bg-white/20 hover:bg-white/25 text-white rounded-full px-2.5 py-1 text-[10px] font-bold border border-white/30 focus:outline-none cursor-pointer"
          >
            {HOSTELS.map((h) => (
              <option key={h.id} value={h.id} className="text-[#12100E]">
                {h.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <h1 className="text-xl font-black tracking-tight leading-tight">
            Hey {studentName}, pool into the next Drop Wave
          </h1>
          <p className="text-[11.5px] text-white/90 mt-0.5">
            One rider trip to {hostel.gateLocation} · ₹0 delivery at 2+ orders.
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            onAskLoopBot(
              'Spicy high-protein roll under ₹200 for the 10:45 PM wave',
              'night-2245'
            )
          }
          className="w-full py-2.5 px-3 rounded-xl bg-[#12100E] hover:bg-black text-white text-xs font-bold flex items-center justify-center gap-1.5 transition"
        >
          <Sparkles className="w-3.5 h-3.5 text-[#FF5200]" />
          Ask LoopBot for tonight&apos;s wave
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </section>

      {/* Proactive Nudge Banner */}
      {showAlertBanner && (
        <div className="rounded-xl bg-[#12100E] text-white p-3 border-l-4 border-[#FF5200] flex items-start justify-between gap-2 shadow-sm">
          <button
            type="button"
            onClick={() =>
              onAskLoopBot(
                'Spicy high-protein roll under ₹200 for the 10:45 PM wave',
                'night-2245'
              )
            }
            className="flex-1 text-left flex items-start gap-2 group"
          >
            <BellRing className="w-4 h-4 text-[#FF5200] shrink-0 mt-0.5" />
            <div>
              <div className="text-[11.5px] font-bold leading-snug group-hover:underline">
                Mess closes 9 PM - 10:45 wave open, 30 min left
              </div>
              <div className="text-[10px] text-amber-300 font-semibold mt-0.5">
                Tap to open LoopBot with prefilled query →
              </div>
            </div>
          </button>
          <button
            type="button"
            onClick={onDismissAlert}
            className="text-white/50 hover:text-white p-0.5 shrink-0"
            aria-label="Dismiss nudge"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Next Wave Pool Progress + Fee Meter */}
      <section className="rounded-2xl bg-white border border-slate-200 p-3.5 shadow-sm space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] font-black uppercase tracking-wider text-[#FF5200]">
                Next Wave · {activeMeta.time}
              </span>
              <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[9px] font-bold">
                simulated for demo
              </span>
            </div>
            <div className="text-sm font-black text-[#12100E] mt-0.5">
              {poolCount} / 4 orders pooled · {hostel.short}
            </div>
          </div>
          <span
            className={`px-2 py-1 rounded-full text-[10px] font-bold shrink-0 ${
              isRisk ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700'
            }`}
          >
            {isRisk ? '1 order · Solo fee' : '2+ · ₹0 del + ₹6'}
          </span>
        </div>

        {/* Progress Bar */}
        <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              isRisk ? 'bg-rose-500' : 'bg-emerald-500'
            }`}
            style={{ width: `${Math.max(15, poolPct)}%` }}
          />
        </div>

        {/* Fee Meter */}
        <div className="grid grid-cols-2 gap-1.5 text-[10px]">
          <div
            className={`rounded-lg px-2 py-1.5 border font-semibold ${
              isRisk
                ? 'bg-rose-50 border-rose-300 text-rose-800'
                : 'bg-slate-50 border-slate-200 text-slate-500'
            }`}
          >
            <div className="font-bold">1 order</div>
            <div>Standard fee</div>
          </div>
          <div
            className={`rounded-lg px-2 py-1.5 border font-semibold ${
              !isRisk
                ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                : 'bg-slate-50 border-slate-200 text-slate-500'
            }`}
          >
            <div className="font-bold">2+ orders</div>
            <div>₹0 delivery + ₹6 pooled</div>
          </div>
        </div>

        {isRisk && (
          <div className="rounded-lg bg-rose-50 border border-rose-200 p-2 space-y-2">
            <div className="flex items-start gap-1.5 text-[10.5px] font-semibold text-rose-800">
              <ShieldAlert className="w-3.5 h-3.5 shrink-0 mt-0.5 text-rose-600" />
              <span>
                Pool &lt; 2 at cutoff: falls back to standard checkout (no subsidised solo trip).
              </span>
            </div>
            <button
              type="button"
              onClick={() => onWhatsAppRescue(selectedSlot)}
              className="w-full py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold flex items-center justify-center gap-1"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              Simulate roommate join (1 → 2)
            </button>
          </div>
        )}
      </section>

      {/* 4 Scheduled Drop Waves */}
      <section className="space-y-2">
        <div className="flex items-center justify-between px-0.5">
          <h2 className="text-xs font-black uppercase tracking-wider text-slate-700">
            4 Daily Drop Waves
          </h2>
          <span className="text-[10px] text-slate-500 font-medium">T-45 min cutoff</span>
        </div>

        <div className="space-y-2">
          {WAVE_SLOT_ORDER.map((slotId) => {
            const meta = WAVE_SLOTS[slotId];
            const pool = wavePools[slotId];
            const isSelected = slotId === selectedSlot;
            const secsLeft = now
              ? getSecondsUntilCutoff(meta.cutoffHour, meta.cutoffMinute, now)
              : null;
            const lowPool = pool.orderCount < 2;

            return (
              <div
                key={slotId}
                onClick={() => onSelectSlot(slotId)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') onSelectSlot(slotId);
                }}
                className={`rounded-xl p-3 border transition cursor-pointer ${
                  isSelected
                    ? 'bg-orange-50 border-[#FF5200] shadow-sm'
                    : 'bg-white border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm font-black text-[#12100E]">{meta.time}</span>
                      <span className="text-[11px] font-bold text-slate-600">{meta.title}</span>
                    </div>
                    <div className="text-[10px] text-slate-500 mt-0.5">
                      {meta.cutoffLabel} · {pool.orderCount} pooled (demo)
                    </div>
                  </div>
                  <div className="text-right shrink-0 space-y-1">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#12100E] text-white font-mono text-[10px] font-bold">
                      <Clock className="w-2.5 h-2.5 text-[#FF5200]" />
                      {secsLeft === null ? '--:--' : formatCountdown(secsLeft)}
                    </span>
                    <div
                      className={`text-[9.5px] font-bold ${
                        lowPool ? 'text-rose-600' : 'text-emerald-600'
                      }`}
                    >
                      {lowPool ? 'Needs 1 more' : '₹0 del unlocked'}
                    </div>
                  </div>
                </div>

                {isSelected && (
                  <div className="mt-2 pt-2 border-t border-orange-200/70 flex items-center justify-between gap-2">
                    <span className="text-[10px] text-slate-600 font-medium truncate">
                      Captain: {pool.captainName}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onAskLoopBot(meta.prefillPrompt, slotId);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FF5200] hover:bg-[#E04800] text-white text-[10.5px] font-bold shrink-0"
                    >
                      <Flame className="w-3 h-3" />
                      Order Wave
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Monthly Pocket-Money Meter (MCP hydrated + manual fallback) */}
      <section className="rounded-2xl bg-white border border-slate-200 p-3.5 shadow-sm space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-600">
                Pocket-Money Meter
              </span>
              <span
                className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                  budgetSource.mode === 'live'
                    ? 'bg-emerald-100 text-emerald-700'
                    : budgetSource.mode === 'manual'
                    ? 'bg-blue-100 text-blue-700'
                    : 'bg-amber-100 text-amber-800'
                }`}
              >
                {budgetSource.mode === 'live'
                  ? 'LIVE MCP'
                  : budgetSource.mode === 'manual'
                  ? 'Manual entry'
                  : 'SIMULATED MCP'}
              </span>
            </div>
            <div className="text-sm font-black text-[#12100E] mt-0.5">
              ₹{monthlySpent.toLocaleString('en-IN')}
              <span className="text-slate-400 font-semibold text-xs">
                {' '}
                / ₹{monthlyBudget.toLocaleString('en-IN')}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setEditingBudget((v) => !v)}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-bold"
          >
            <Edit3 className="w-3 h-3" />
            {editingBudget ? 'Cancel' : 'Edit'}
          </button>
        </div>

        <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all ${
              budgetPct > 85 ? 'bg-rose-500' : 'bg-[#FF5200]'
            }`}
            style={{ width: `${Math.max(4, budgetPct)}%` }}
          />
        </div>

        {budgetSource.ordersCount !== undefined && !editingBudget && (
          <div className="text-[10px] text-slate-500">
            Hydrated from {budgetSource.ordersCount} recent order{budgetSource.ordersCount === 1 ? '' : 's'}
            {budgetSource.mode === 'simulated' ? ' (fixture fallback).' : ' via Swiggy Food MCP.'}
          </div>
        )}

        {editingBudget && (
          <form onSubmit={saveBudget} className="grid grid-cols-2 gap-2 pt-1">
            <label className="text-[10px] font-semibold text-slate-600">
              Spent (₹)
              <input
                type="number"
                min={0}
                value={spentDraft}
                onChange={(e) => setSpentDraft(e.target.value)}
                className="mt-0.5 w-full rounded-lg border border-slate-300 px-2 py-1 text-xs font-bold text-[#12100E]"
              />
            </label>
            <label className="text-[10px] font-semibold text-slate-600">
              Monthly budget (₹)
              <input
                type="number"
                min={500}
                value={budgetDraft}
                onChange={(e) => setBudgetDraft(e.target.value)}
                className="mt-0.5 w-full rounded-lg border border-slate-300 px-2 py-1 text-xs font-bold text-[#12100E]"
              />
            </label>
            <button
              type="submit"
              className="col-span-2 py-1.5 rounded-lg bg-[#12100E] text-white text-[11px] font-bold"
            >
              Save manual entry
            </button>
          </form>
        )}
      </section>

      {/* Two Small Static Mock Cards — Labelled "Phase 2" */}
      <div className="grid grid-cols-2 gap-2.5">
        <div className="rounded-xl bg-white border border-dashed border-slate-300 p-3 space-y-2">
          <div className="flex items-center justify-between gap-1">
            <span className="inline-flex items-center gap-1 text-[10px] font-black text-slate-800">
              <Vote className="w-3 h-3 text-[#FF5200]" />
              {PHASE2_COLAB_VOTE.title}
            </span>
            <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[8.5px] font-bold uppercase shrink-0">
              {PHASE2_COLAB_VOTE.phaseLabel}
            </span>
          </div>
          <p className="text-[10px] text-slate-500 leading-tight">{PHASE2_COLAB_VOTE.prompt}</p>
          <div className="space-y-1">
            {PHASE2_COLAB_VOTE.options.map((opt) => {
              const chosen = votedOption === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setVotedOption(opt.id)}
                  className={`w-full px-2 py-1 rounded-lg border text-left text-[9.5px] font-bold flex items-center justify-between ${
                    chosen
                      ? 'bg-orange-50 border-[#FF5200] text-[#FF5200]'
                      : 'bg-slate-50 border-slate-200 text-slate-700'
                  }`}
                >
                  <span className="truncate">{opt.label}</span>
                  <span>{chosen ? opt.votes + 1 : opt.votes}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="rounded-xl bg-white border border-dashed border-slate-300 p-3 space-y-2 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-1">
              <span className="inline-flex items-center gap-1 text-[10px] font-black text-slate-800">
                <Trophy className="w-3 h-3 text-amber-500" />
                {PHASE2_SQUAD_XP.title}
              </span>
              <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[8.5px] font-bold uppercase shrink-0">
                {PHASE2_SQUAD_XP.phaseLabel}
              </span>
            </div>
            <div className="text-xs font-black text-[#12100E] mt-1.5">
              {PHASE2_SQUAD_XP.xp} / {PHASE2_SQUAD_XP.nextGoal} XP
            </div>
            <div className="text-[9.5px] text-slate-500">{PHASE2_SQUAD_XP.squadName}</div>
          </div>
          <div className="space-y-1">
            <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full bg-amber-500 rounded-full"
                style={{ width: `${Math.round((PHASE2_SQUAD_XP.xp / PHASE2_SQUAD_XP.nextGoal) * 100)}%` }}
              />
            </div>
            <div className="text-[9px] font-semibold text-amber-700 leading-tight">
              {PHASE2_SQUAD_XP.streak}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
