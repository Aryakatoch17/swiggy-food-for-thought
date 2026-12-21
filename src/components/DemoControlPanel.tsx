'use client';

import React from 'react';
import { BellRing, RotateCcw, X, Zap } from 'lucide-react';

interface DemoControlPanelProps {
  open: boolean;
  onClose: () => void;
  hostel7Count: number;
  onTriggerBanner: () => void;
  onSetHostel7Count: (n: number) => void;
  onReset: () => void;
}

export function DemoControlPanel({
  open,
  onClose,
  hostel7Count,
  onTriggerBanner,
  onSetHostel7Count,
  onReset,
}: DemoControlPanelProps) {
  if (!open) return null;

  return (
    <div className="fixed bottom-4 left-4 z-50 w-[300px] rounded-2xl bg-[#12100E] text-white shadow-2xl border-2 border-[#FF3B00] overflow-hidden">
      <div className="px-4 py-2.5 bg-[#0B0908] border-b border-white/10 flex items-center justify-between">
        <span className="font-display text-sm tracking-wider flex items-center gap-1.5">
          <Zap className="w-3.5 h-3.5 text-[#FF3B00]" />
          Presenter (Shift+D)
        </span>
        <button type="button" onClick={onClose} className="text-white/60 hover:text-white">
          <X className="w-4 h-4" />
        </button>
      </div>
      <div className="p-3 space-y-2 text-xs">
        <button
          type="button"
          onClick={onTriggerBanner}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-xl bg-[#FF3B00]/20 hover:bg-[#FF3B00]/30 border border-[#FF3B00] text-white font-bold"
        >
          <BellRing className="w-3.5 h-3.5 text-[#FF6319]" />
          Show 9 PM Mess Alert
        </button>

        <div className="grid grid-cols-3 gap-1.5 pt-1">
          {[
            { n: 1, label: '1× Risk' },
            { n: 3, label: '3× Gate' },
            { n: 4, label: '4× Capt' },
          ].map((p) => (
            <button
              key={p.n}
              type="button"
              onClick={() => onSetHostel7Count(p.n)}
              className={`py-2 rounded-xl font-bold border transition ${
                hostel7Count === p.n
                  ? 'bg-[#FF3B00] border-[#FF3B00] text-white'
                  : 'bg-white/5 border-white/10 text-white/75 hover:bg-white/10'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={onReset}
          className="w-full flex items-center justify-center gap-1.5 py-2 rounded-xl bg-white/10 hover:bg-rose-600/40 font-bold"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset Demo
        </button>
      </div>
    </div>
  );
}
