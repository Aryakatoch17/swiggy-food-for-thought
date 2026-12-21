'use client';

import React, { useState } from 'react';
import { ShieldAlert, Zap } from 'lucide-react';
import {
  calculatePilotPnl,
  calculateUnitEconomics,
  formatInr,
  STATUS_QUO_SOLO_CM,
} from '@/lib/economics';
import { HOSTELS } from '@/lib/seed-data';
import type { WavePoolState, WaveSlotId } from '@/lib/types';

interface OpsSimulatorViewProps {
  wavePools: Record<number, Record<WaveSlotId, WavePoolState>>;
  onSurge: () => void;
}

const PRESETS = [
  { label: 'Solo', batch: 1, solo: true },
  { label: '1× Guard', batch: 1, solo: false },
  { label: '2× Floor', batch: 2, solo: false },
  { label: '4× Captain', batch: 4, solo: false },
];

export function OpsSimulatorView({ wavePools, onSurge }: OpsSimulatorViewProps) {
  const [batch, setBatch] = useState(4);
  const [aov, setAov] = useState(210);
  const [isSolo, setIsSolo] = useState(false);

  const econ = calculateUnitEconomics(batch, aov);
  const pilot = calculatePilotPnl(Math.max(2, batch), aov);
  const displayCm = isSolo && batch === 1 ? STATUS_QUO_SOLO_CM : econ.cmPerOrder;

  const bars = HOSTELS.map((h) => ({
    label: h.short,
    count: wavePools[h.id]?.['night-2245']?.orderCount ?? 2,
  }));
  const maxBar = Math.max(6, ...bars.map((b) => b.count));

  return (
    <div className="space-y-4 pb-8">
      {/* KPI Strip — Bold Poster Numbers */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div
          className={`rounded-2xl border-2 border-[#12100E] p-3.5 shadow-[0_4px_0_#12100E] ${
            displayCm < 0 ? 'bg-[#DC2626] text-white' : econ.guardrailActive && !isSolo ? 'bg-amber-300 text-[#12100E]' : 'bg-[#16A34A] text-white'
          }`}
        >
          <div className="font-micro opacity-80">CM / Order</div>
          <div className="font-display text-3xl leading-none mt-1">
            {displayCm > 0 ? `+${formatInr(displayCm)}` : formatInr(displayCm)}
          </div>
        </div>

        <div className="rounded-2xl bg-white border-2 border-[#12100E] p-3.5 shadow-[0_4px_0_#12100E]">
          <div className="font-micro text-slate-500">Savings</div>
          <div className="font-display text-3xl text-[#12100E] leading-none mt-1">
            {econ.guardrailActive ? '₹0' : formatInr(econ.studentSavings, 0)}
          </div>
        </div>

        <div className="rounded-2xl bg-[#12100E] text-white border-2 border-[#12100E] p-3.5 shadow-[0_4px_0_#FF3B00]">
          <div className="font-micro text-[#FF6319]">Rider Trip</div>
          <div className="font-display text-3xl leading-none mt-1">₹{econ.riderTripPayout}</div>
        </div>

        <div className="rounded-2xl bg-white border-2 border-[#12100E] p-3.5 shadow-[0_4px_0_#12100E]">
          <div className="font-micro text-slate-500">Handoff</div>
          <div className="font-display text-2xl text-[#12100E] leading-none mt-2">
            {econ.handoffLabel}
          </div>
        </div>
      </div>

      {econ.guardrailActive && (
        <div className="rounded-2xl bg-rose-50 border-2 border-[#DC2626] px-4 py-2.5 text-xs font-bold text-[#DC2626] flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 shrink-0" />
          GUARDRAIL: ₹0 solo burn (vs Solo baseline -₹2.20 / -0.9% · unguarded wave {formatInr(econ.unguardedWaveCm)})
        </div>
      )}

      {/* Clean Sliders + 4 Presets */}
      <div className="rounded-3xl bg-white border-2 border-[#12100E] p-5 shadow-[0_5px_0_#12100E] space-y-4">
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => {
            const active = batch === p.batch && isSolo === p.solo;
            return (
              <button
                key={p.label}
                type="button"
                onClick={() => {
                  setBatch(p.batch);
                  setIsSolo(p.solo);
                }}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-black uppercase tracking-wider border-2 transition ${
                  active
                    ? 'bg-[#FF3B00] border-[#12100E] text-white'
                    : 'bg-[#F4F1EC] border-transparent text-[#12100E] hover:border-[#12100E]'
                }`}
              >
                {p.label}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 text-xs font-bold">
          <div>
            <div className="flex justify-between mb-1.5">
              <span>Batch Size</span>
              <span className="font-display text-base text-[#FF3B00]">{batch}×</span>
            </div>
            <input
              type="range"
              min={1}
              max={6}
              value={batch}
              onChange={(e) => {
                setBatch(Number(e.target.value));
                setIsSolo(false);
              }}
              className="w-full swiggy-slider"
            />
          </div>
          <div>
            <div className="flex justify-between mb-1.5">
              <span>Food AOV</span>
              <span className="font-display text-base text-[#16A34A]">₹{aov}</span>
            </div>
            <input
              type="range"
              min={180}
              max={260}
              step={5}
              value={aov}
              onChange={(e) => setAov(Number(e.target.value))}
              className="w-full swiggy-slider"
            />
          </div>
        </div>
      </div>

      {/* Bottom Split: H1–H8 Telemetry + 14K Pilot P&L */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 rounded-3xl bg-white border-2 border-[#12100E] p-4 shadow-[0_5px_0_#12100E]">
          <div className="flex items-center justify-between gap-2 mb-3">
            <span className="font-display text-xl text-[#12100E]">Hostels 1–8</span>
            <button
              type="button"
              onClick={onSurge}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#FF3B00] hover:bg-[#D92900] text-white text-[11px] font-black uppercase"
            >
              <Zap className="w-3.5 h-3.5" />
              Exam Surge
            </button>
          </div>

          <div className="relative h-40 flex items-end justify-between gap-2 pt-4 pb-5 border-b-2 border-[#12100E]">
            <div
              className="absolute left-0 right-0 border-t-2 border-dashed border-[#DC2626] pointer-events-none"
              style={{ bottom: `calc(20px + ${(2 / maxBar) * 115}px)` }}
            >
              <span className="absolute right-0 -top-5 bg-rose-50 text-[#DC2626] px-1.5 rounded text-[9.5px] font-black">
                2× Floor
              </span>
            </div>
            {bars.map((b) => (
              <div key={b.label} className="flex-1 flex flex-col items-center justify-end gap-1">
                <span className="font-mono text-[10px] font-bold">{b.count}×</span>
                <div
                  className={`w-full max-w-[30px] rounded-t-lg transition-all duration-500 ${
                    b.count < 2 ? 'bg-[#DC2626]' : b.count >= 4 ? 'bg-[#16A34A]' : 'bg-[#FF3B00]'
                  }`}
                  style={{ height: `${Math.max(14, (b.count / maxBar) * 115)}px` }}
                />
                <span className="text-[10px] font-bold text-slate-600">{b.label}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-3xl bg-[#12100E] text-white border-2 border-[#12100E] p-5 shadow-[0_5px_0_#FF3B00] flex flex-col justify-between gap-3">
          <div>
            <div className="font-micro text-[#FF6319]">4-Week Pilot P&amp;L</div>
            <div className="font-display text-3xl mt-1">14,000 Orders</div>
          </div>
          <div className="space-y-1.5 text-xs">
            <div className="flex justify-between">
              <span className="text-white/60">Wave CM</span>
              <span className="font-display text-lg text-emerald-400">
                +₹{pilot.totalCm.toLocaleString('en-IN')}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-white/60">vs Solo Swing</span>
              <span className="font-display text-lg text-amber-300">
                +₹{pilot.marginSwing.toLocaleString('en-IN')}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-white/60">Hardware Capex</span>
              <span className="font-display text-lg text-white">₹0</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
