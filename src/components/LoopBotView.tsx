'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Flame,
  Loader2,
  Send,
  Sparkles,
} from 'lucide-react';
import { HOSTELS, WAVE_SLOTS } from '@/lib/seed-data';
import type { ChatMessage, MenuItem, WaveSlotId } from '@/lib/types';

interface LoopBotViewProps {
  hostelId: number;
  selectedSlot: WaveSlotId;
  messages: ChatMessage[];
  isThinking: boolean;
  addingId: string | null;
  cartCount: number;
  errorMsg: string | null;
  pendingPrompt?: string | null;
  onConsumePendingPrompt?: () => void;
  onSend: (prompt: string) => void;
  onAdd: (item: MenuItem) => void;
  onGoCheckout: () => void;
  onDismissError: () => void;
}

const CHIPS = [
  'Spicy high-protein roll under ₹200 for the 10:45 PM wave',
  'South Indian breakfast under ₹160 for 8:15 AM',
  'Veg protein bowl under ₹180',
];

export function LoopBotView({
  hostelId,
  selectedSlot,
  messages,
  isThinking,
  addingId,
  cartCount,
  errorMsg,
  pendingPrompt,
  onConsumePendingPrompt,
  onSend,
  onAdd,
  onGoCheckout,
  onDismissError,
}: LoopBotViewProps) {
  const [text, setText] = useState('');
  const endRef = useRef<HTMLDivElement>(null);
  const lastDispatchedRef = useRef<string | null>(null);
  const hostel = HOSTELS.find((h) => h.id === hostelId) ?? HOSTELS[4];

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isThinking, errorMsg]);

  useEffect(() => {
    if (!pendingPrompt) {
      lastDispatchedRef.current = null;
      return;
    }
    if (!isThinking && lastDispatchedRef.current !== pendingPrompt) {
      lastDispatchedRef.current = pendingPrompt;
      onSend(pendingPrompt);
      onConsumePendingPrompt?.();
    }
  }, [pendingPrompt, isThinking, onSend, onConsumePendingPrompt]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() || isThinking) return;
    onSend(text.trim());
    setText('');
  };

  return (
    <div className="flex flex-col h-[calc(100vh-148px)] min-h-[500px] max-h-[700px] rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden">
      {/* Header */}
      <div className="px-3.5 py-2.5 bg-[#12100E] text-white flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-[#FF5200] flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4 text-white" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-black tracking-wide leading-none truncate">
              LoopBot · Taste &amp; Budget AI
            </div>
            <div className="text-[10px] text-white/65 mt-0.5 truncate">
              {hostel.name} · {WAVE_SLOTS[selectedSlot].time} Wave · /food MCP
            </div>
          </div>
        </div>
        {cartCount > 0 && (
          <button
            type="button"
            onClick={onGoCheckout}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FF5200] hover:bg-[#E04800] text-white text-[10.5px] font-bold shrink-0"
          >
            Checkout ({cartCount}) <ArrowRight className="w-3 h-3" />
          </button>
        )}
      </div>

      {/* Chat Messages */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3 bg-[#F6F5F2]">
        {messages.map((m) => (
          <div
            key={m.id}
            className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div className="max-w-[94%] space-y-1.5">
              <div
                className={`px-3 py-2 rounded-2xl text-xs font-medium leading-relaxed shadow-sm ${
                  m.role === 'user'
                    ? 'bg-[#12100E] text-white rounded-br-sm'
                    : 'bg-white text-[#12100E] border border-slate-200 rounded-bl-sm'
                }`}
              >
                {m.content}
              </div>

              {m.pipeline && m.pipeline.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {m.pipeline.map((step, idx) => (
                    <span
                      key={`${step.tool}-${idx}`}
                      className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[9.5px] font-mono font-bold border ${
                        step.mode === 'live'
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                          : 'bg-amber-50 border-amber-200 text-amber-800'
                      }`}
                    >
                      <CheckCircle2 className="w-2.5 h-2.5" />
                      {step.tool}
                      <span className="opacity-70">{step.mode === 'live' ? 'LIVE' : 'SIM'}</span>
                    </span>
                  ))}
                </div>
              )}

              {m.items && m.items.length > 0 && (
                <div className="space-y-2 pt-0.5">
                  {m.items.map((item) => {
                    const added = m.addedIds?.includes(item.id);
                    const busy = addingId === item.id;
                    return (
                      <div
                        key={item.id}
                        className="rounded-xl bg-white border border-slate-200 p-3 shadow-sm space-y-1.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-xs font-black text-[#12100E] leading-snug">
                              {item.name}
                            </div>
                            <div className="flex items-center gap-1.5 text-[10px] font-semibold text-slate-500 mt-0.5 flex-wrap">
                              <span className="inline-flex items-center gap-0.5 text-[#FF5200]">
                                <Flame className="w-3 h-3" />
                                {item.kitchenName}
                              </span>
                              <span>·</span>
                              <span>{item.veg ? 'Veg' : 'Non-veg'}</span>
                              <span>·</span>
                              <span>{item.proteinGrams}g protein</span>
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <div className="text-[10px] line-through text-slate-400">
                              ₹{item.soloTotal}
                            </div>
                            <div className="text-sm font-black text-emerald-600 leading-none">
                              ₹{item.waveTotal}
                            </div>
                          </div>
                        </div>

                        {/* Positive Fuel Badges */}
                        <div className="flex flex-wrap gap-1">
                          {item.badges.map((b) => (
                            <span
                              key={b.label}
                              className="px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[9.5px] font-bold"
                            >
                              {b.label}
                            </span>
                          ))}
                        </div>

                        {/* Explainable Ranking Line */}
                        <div className="flex items-end justify-between gap-2 pt-0.5">
                          <p className="text-[10px] text-slate-600 leading-snug flex-1 italic">
                            {item.whyThisPick ||
                              `Why this pick: Matches your wave budget (₹${item.price}) with ${item.proteinGrams}g natural protein.`}
                          </p>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => onAdd(item)}
                            className={`px-3 py-1.5 rounded-lg text-[10.5px] font-black text-white shrink-0 transition flex items-center gap-1 ${
                              added
                                ? 'bg-emerald-600 hover:bg-emerald-700'
                                : 'bg-[#FF5200] hover:bg-[#E04800]'
                            } disabled:opacity-60`}
                          >
                            {busy ? (
                              <Loader2 className="w-3 h-3 animate-spin" />
                            ) : added ? (
                              'Added ✓'
                            ) : (
                              '+ Add'
                            )}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        ))}

        {isThinking && (
          <div className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-white border border-slate-200 text-[11px] font-bold text-slate-700 shadow-sm">
            <Loader2 className="w-3.5 h-3.5 text-[#FF5200] animate-spin" />
            Discovering /food MCP tools &amp; ranking picks...
          </div>
        )}

        {errorMsg && (
          <div className="rounded-xl bg-rose-50 border border-rose-200 p-2.5 flex items-start justify-between gap-2 text-[11px] text-rose-800">
            <div className="flex items-start gap-1.5">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
            <button
              type="button"
              onClick={onDismissError}
              className="text-[10px] font-bold underline shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        <div ref={endRef} />
      </div>

      {/* Prompt Input & Quick Chips */}
      <div className="p-2.5 bg-white border-t border-slate-200 space-y-2 shrink-0">
        <div className="flex gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
          {CHIPS.map((c) => (
            <button
              key={c}
              type="button"
              disabled={isThinking}
              onClick={() => onSend(c)}
              className="px-2.5 py-1 rounded-full bg-orange-50 hover:bg-[#FF5200] hover:text-white border border-orange-200 text-[#D94600] text-[10px] font-bold whitespace-nowrap transition disabled:opacity-50"
            >
              {c}
            </button>
          ))}
        </div>

        <form onSubmit={submit} className="flex gap-1.5">
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Spicy high-protein roll under ₹200..."
            className="flex-1 rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-medium focus:outline-none focus:border-[#FF5200]"
          />
          <button
            type="submit"
            disabled={!text.trim() || isThinking}
            aria-label="Send message"
            className="w-9 h-9 rounded-xl bg-[#FF5200] hover:bg-[#E04800] text-white flex items-center justify-center disabled:opacity-40 shrink-0"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
