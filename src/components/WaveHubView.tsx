'use client';

import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  BadgeCheck,
  Bell,
  ChevronRight,
  Clock,
  MessageCircle,
  Pencil,
  ShieldAlert,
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
    <div className="space-y-4">
      {/* Greeting + Verified Hostel Badge */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white border border-[#E9E4DC] text-[11px] font-medium text-[#161311] shadow-[0_1px_2px_rgba(22,19,17,0.03)]">
            <BadgeCheck className="w-3.5 h-3.5 text-[#15803D] shrink-0" strokeWidth={2} />
            <span>{hostel.name} - Verified Student</span>
          </div>

          <select
            value={hostelId}
            onChange={(e) => onChangeHostel(Number(e.target.value))}
            aria-label="Select hostel block"
            className="bg-transparent text-[#6B645E] hover:text-[#161311] text-[11px] font-semibold focus:outline-none cursor-pointer"
          >
            {HOSTELS.map((h) => (
              <option key={h.id} value={h.id}>
                Switch ({h.short})
              </option>
            ))}
          </select>
        </div>

        <div>
          <h1 className="text-[22px] font-bold tracking-[-0.02em] text-[#161311] leading-tight">
            Hi {studentName}, ready to pool?
          </h1>
          <p className="text-[12.5px] text-[#6B645E] mt-1 leading-relaxed">
            Scheduled orders batch into one rider trip to {hostel.gateLocation}.
          </p>
        </div>
      </div>

      {/* Slim Proactive Nudge Notification */}
      {showAlertBanner && (
        <div className="rounded-2xl bg-[#161311] text-white px-3.5 py-3 flex items-start justify-between gap-2.5 shadow-[0_2px_8px_rgba(22,19,17,0.12)] border-l-[3px] border-l-[#FC8019]">
          <button
            type="button"
            onClick={() =>
              onAskLoopBot(
                'Spicy high-protein roll under ₹200 for the 10:45 PM wave',
                'night-2245'
              )
            }
            className="flex-1 text-left flex items-start gap-2.5 group"
          >
            <Bell className="w-4 h-4 text-[#FC8019] shrink-0 mt-0.5" strokeWidth={1.75} />
            <div>
              <div className="text-[12.5px] font-semibold leading-snug text-white group-hover:text-[#FFF4EC] transition">
                Mess closes 9 PM - 10:45 wave open, 30 min left
              </div>
              <div className="text-[11px] text-[#D6CEC5] mt-0.5 inline-flex items-center gap-1">
                Order with LoopBot <ArrowRight className="w-3 h-3" />
              </div>
            </div>
          </button>
          <button
            type="button"
            onClick={onDismissAlert}
            className="text-white/40 hover:text-white p-0.5 transition shrink-0"
            aria-label="Dismiss nudge"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Featured Next Wave Pool Card */}
      <section className="card-surface rounded-2xl p-4 space-y-3.5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-semibold text-[#6B645E]">
                Next wave · {activeMeta.time}
              </span>
              <span className="px-1.5 py-0.5 rounded-full bg-[#FFFBEB] border border-[#FDE68A] text-[#B45309] text-[9.5px] font-medium">
                simulated for demo
              </span>
            </div>
            <div className="text-[17px] font-bold tracking-[-0.01em] text-[#161311] mt-1 tabular-nums">
              {poolCount} of 4 orders pooled
            </div>
          </div>

          <span
            className={`px-2.5 py-1 rounded-full text-[10.5px] font-semibold shrink-0 ${
              isRisk
                ? 'bg-[#FEF2F2] text-[#B91C1C] border border-[#FECACA]'
                : 'bg-[#ECFDF3] text-[#15803D] border border-[#BBF7D0]'
            }`}
          >
            {isRisk ? 'Solo fee' : '₹0 delivery'}
          </span>
        </div>

        {/* Slim Progress Bar */}
        <div className="h-2 rounded-full bg-[#EFECE7] overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              isRisk ? 'bg-[#B91C1C]' : 'bg-[#FC8019]'
            }`}
            style={{ width: `${Math.max(12, poolPct)}%` }}
          />
        </div>

        {/* Readable 2-step Fee Meter */}
        <div className="grid grid-cols-2 gap-2">
          <div
            className={`rounded-xl px-3 py-2 border text-[11px] transition ${
              isRisk
                ? 'bg-[#FEF2F2] border-[#FECACA] text-[#B91C1C]'
                : 'bg-[#F7F5F2] border-transparent text-[#6B645E]'
            }`}
          >
            <div className="font-semibold">1 order</div>
            <div className="text-[10.5px] opacity-85 mt-0.5">Standard fee</div>
          </div>
          <div
            className={`rounded-xl px-3 py-2 border text-[11px] transition ${
              !isRisk
                ? 'bg-[#ECFDF3] border-[#BBF7D0] text-[#15803D]'
                : 'bg-[#F7F5F2] border-transparent text-[#6B645E]'
            }`}
          >
            <div className="font-semibold">2+ orders</div>
            <div className="text-[10.5px] opacity-90 mt-0.5">₹0 delivery + ₹6 pooled</div>
          </div>
        </div>

        {isRisk ? (
          <div className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] p-3 space-y-2.5">
            <div className="flex items-start gap-2 text-[11.5px] text-[#991B1B] leading-snug">
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-[#B91C1C]" strokeWidth={1.75} />
              <span>
                If pool &lt; 2 at cutoff, falls back to standard checkout (no subsidised solo trip).
              </span>
            </div>
            <button
              type="button"
              onClick={() => onWhatsAppRescue(selectedSlot)}
              className="w-full py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-[12px] font-semibold flex items-center justify-center gap-1.5 transition"
            >
              <MessageCircle className="w-3.5 h-3.5" strokeWidth={2} />
              Simulate roommate join (1 → 2)
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => onAskLoopBot(activeMeta.prefillPrompt, selectedSlot)}
            className="w-full py-2.5 rounded-xl bg-[#FC8019] hover:bg-[#E56F0C] text-white text-[13px] font-semibold flex items-center justify-center gap-1.5 shadow-[0_1px_2px_rgba(252,128,25,0.3)] transition"
          >
            Order for {activeMeta.time} wave
            <ChevronRight className="w-4 h-4" strokeWidth={2} />
          </button>
        )}
      </section>

      {/* 4 Daily Drop Waves */}
      <section className="space-y-2">
        <div className="flex items-center justify-between px-0.5">
          <h2 className="text-[12px] font-semibold text-[#6B645E]">
            Today&apos;s Drop Waves
          </h2>
          <span className="text-[11px] text-[#6B645E]">T-45 min cutoff</span>
        </div>

        <div className="card-surface rounded-2xl overflow-hidden divide-y divide-[#EFECE7]">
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
                className={`px-3.5 py-3 flex items-center justify-between gap-2 cursor-pointer transition ${
                  isSelected ? 'bg-[#FFF4EC]' : 'bg-white hover:bg-[#FAF9F7]'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${
                      isSelected
                        ? 'bg-[#FC8019]'
                        : lowPool
                        ? 'bg-[#D6CFC7]'
                        : 'bg-[#15803D]'
                    }`}
                  />
                  <div className="min-w-0">
                    <div className="flex items-baseline gap-1.5">
                      <span className="text-[14px] font-bold text-[#161311] tabular-nums">
                        {meta.time}
                      </span>
                      <span className="text-[12px] font-medium text-[#6B645E] truncate">
                        {meta.title}
                      </span>
                    </div>
                    <div className="text-[11px] text-[#6B645E] mt-0.5 tabular-nums">
                      {meta.cutoffLabel} · {pool.orderCount} pooled ·{' '}
                      <span className={lowPool ? 'text-[#B91C1C] font-medium' : 'text-[#15803D] font-medium'}>
                        {lowPool ? 'Needs 1' : '₹0 del'}
                      </span>
                    </div>
                  </div>
                </div>

                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#F7F5F2] border border-[#E9E4DC] text-[#161311] font-mono text-[10.5px] font-medium tabular-nums shrink-0">
                  <Clock className="w-3 h-3 text-[#6B645E]" strokeWidth={1.75} />
                  {secsLeft === null ? '--:--' : formatCountdown(secsLeft)}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Pocket-Money Meter (MCP Hydrated + Manual Fallback) */}
      <section className="card-surface rounded-2xl p-4 space-y-2.5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[12px] font-semibold text-[#161311]">
                Pocket-money this month
              </span>
              <span
                className={`px-1.5 py-0.5 rounded-full text-[9.5px] font-medium border ${
                  budgetSource.mode === 'live'
                    ? 'bg-[#ECFDF3] border-[#BBF7D0] text-[#15803D]'
                    : budgetSource.mode === 'manual'
                    ? 'bg-[#F7F5F2] border-[#E9E4DC] text-[#6B645E]'
                    : 'bg-[#FFFBEB] border-[#FDE68A] text-[#B45309]'
                }`}
              >
                {budgetSource.mode === 'live'
                  ? 'Live MCP'
                  : budgetSource.mode === 'manual'
                  ? 'Manual'
                  : 'Simulated MCP'}
              </span>
            </div>
            <div className="text-[15px] font-bold text-[#161311] mt-1 tabular-nums">
              ₹{monthlySpent.toLocaleString('en-IN')}
              <span className="text-[#6B645E] font-medium text-[12.5px]">
                {' '}
                of ₹{monthlyBudget.toLocaleString('en-IN')}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setEditingBudget((v) => !v)}
            className="inline-flex items-center gap-1 text-[11.5px] font-medium text-[#6B645E] hover:text-[#161311] transition"
          >
            <Pencil className="w-3 h-3" strokeWidth={1.75} />
            {editingBudget ? 'Cancel' : 'Edit'}
          </button>
        </div>

        <div className="h-1.5 rounded-full bg-[#EFECE7] overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              budgetPct > 85 ? 'bg-[#B91C1C]' : 'bg-[#161311]'
            }`}
            style={{ width: `${Math.max(4, budgetPct)}%` }}
          />
        </div>

        {budgetSource.ordersCount !== undefined && !editingBudget && (
          <p className="text-[11px] text-[#6B645E]">
            From {budgetSource.ordersCount} recent order{budgetSource.ordersCount === 1 ? '' : 's'}
            {budgetSource.mode === 'simulated' ? ' (fixture fallback).' : ' via Swiggy Food MCP.'}
          </p>
        )}

        {editingBudget && (
          <form onSubmit={saveBudget} className="grid grid-cols-2 gap-2.5 pt-1">
            <label className="text-[11px] font-medium text-[#6B645E]">
              Spent (₹)
              <input
                type="number"
                min={0}
                value={spentDraft}
                onChange={(e) => setSpentDraft(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E9E4DC] bg-[#F7F5F2] px-2.5 py-1.5 text-[12.5px] font-semibold text-[#161311] tabular-nums focus:outline-none focus:border-[#FC8019]"
              />
            </label>
            <label className="text-[11px] font-medium text-[#6B645E]">
              Monthly cap (₹)
              <input
                type="number"
                min={500}
                value={budgetDraft}
                onChange={(e) => setBudgetDraft(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E9E4DC] bg-[#F7F5F2] px-2.5 py-1.5 text-[12.5px] font-semibold text-[#161311] tabular-nums focus:outline-none focus:border-[#FC8019]"
              />
            </label>
            <button
              type="submit"
              className="col-span-2 py-2 rounded-xl bg-[#161311] hover:bg-black text-white text-[12px] font-semibold transition"
            >
              Save manual entry
            </button>
          </form>
        )}
      </section>

      {/* Two Quiet Mock Cards — Labelled "Phase 2" */}
      <div className="grid grid-cols-2 gap-2.5 pt-0.5">
        <div className="rounded-2xl bg-[#FFFFFF]/70 border border-dashed border-[#D6CFC7] p-3 space-y-2">
          <div className="flex items-center justify-between gap-1">
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#161311] truncate">
              <Vote className="w-3.5 h-3.5 text-[#6B645E] shrink-0" strokeWidth={1.75} />
              Co-Lab Vote
            </span>
            <span className="px-1.5 py-0.5 rounded-full bg-[#EFECE7] text-[#6B645E] text-[9px] font-medium shrink-0">
              {PHASE2_COLAB_VOTE.phaseLabel}
            </span>
          </div>
          <p className="text-[10.5px] text-[#6B645E] leading-snug">
            {PHASE2_COLAB_VOTE.prompt}
          </p>
          <div className="space-y-1">
            {PHASE2_COLAB_VOTE.options.map((opt) => {
              const chosen = votedOption === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setVotedOption(opt.id)}
                  className={`w-full px-2.5 py-1.5 rounded-lg border text-left text-[10.5px] font-medium flex items-center justify-between transition ${
                    chosen
                      ? 'bg-[#FFF4EC] border-[#FBD9B8] text-[#C2540A]'
                      : 'bg-[#F7F5F2] border-transparent text-[#161311] hover:border-[#E9E4DC]'
                  }`}
                >
                  <span className="truncate">{opt.label}</span>
                  <span className="tabular-nums text-[#6B645E]">
                    {chosen ? opt.votes + 1 : opt.votes}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl bg-[#FFFFFF]/70 border border-dashed border-[#D6CFC7] p-3 flex flex-col justify-between gap-2">
          <div>
            <div className="flex items-center justify-between gap-1">
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#161311] truncate">
                <Trophy className="w-3.5 h-3.5 text-[#6B645E] shrink-0" strokeWidth={1.75} />
                {PHASE2_SQUAD_XP.title}
              </span>
              <span className="px-1.5 py-0.5 rounded-full bg-[#EFECE7] text-[#6B645E] text-[9px] font-medium shrink-0">
                {PHASE2_SQUAD_XP.phaseLabel}
              </span>
            </div>
            <div className="text-[14px] font-bold text-[#161311] mt-2 tabular-nums">
              {PHASE2_SQUAD_XP.xp}{' '}
              <span className="text-[11px] font-medium text-[#6B645E]">
                / {PHASE2_SQUAD_XP.nextGoal} XP
              </span>
            </div>
            <div className="text-[10.5px] text-[#6B645E] mt-0.5">
              {PHASE2_SQUAD_XP.squadName}
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="h-1.5 rounded-full bg-[#EFECE7] overflow-hidden">
              <div
                className="h-full bg-[#B45309]/70 rounded-full"
                style={{
                  width: `${Math.round((PHASE2_SQUAD_XP.xp / PHASE2_SQUAD_XP.nextGoal) * 100)}%`,
                }}
              />
            </div>
            <div className="text-[10px] text-[#6B645E] leading-snug">
              {PHASE2_SQUAD_XP.streak}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
