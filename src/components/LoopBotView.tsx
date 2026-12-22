'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  ArrowUp,
  Loader2,
  RotateCcw,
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
  cartItemIds: string[];
  errorMsg: string | null;
  pendingPrompt?: string | null;
  onConsumePendingPrompt?: () => void;
  onSend: (prompt: string) => void;
  onAdd: (item: MenuItem) => void;
  onResetChat: () => void;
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
  cartItemIds,
  errorMsg,
  pendingPrompt,
  onConsumePendingPrompt,
  onSend,
  onAdd,
  onResetChat,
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
    <div className="flex flex-col flex-1 min-h-0 h-full card-surface rounded-2xl overflow-hidden">
      {/* Minimal Sub-header */}
      <div className="px-4 py-3 border-b border-[#EFECE7] bg-white flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-7 h-7 rounded-full bg-[#FFF4EC] border border-[#FBD9B8] text-[#FC8019] flex items-center justify-center shrink-0">
            <Sparkles className="w-3.5 h-3.5" strokeWidth={2} />
          </div>
          <div className="min-w-0 leading-tight">
            <div className="text-[13px] font-bold text-[#161311] truncate">LoopBot</div>
            <div className="text-[11px] text-[#6B645E] truncate">
              {hostel.name} · {WAVE_SLOTS[selectedSlot].time} wave
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {cartCount > 0 && (
            <button
              type="button"
              onClick={onGoCheckout}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FFF4EC] border border-[#FBD9B8] text-[#C2540A] hover:bg-[#FC8019] hover:text-white hover:border-[#FC8019] text-[11px] font-semibold transition tabular-nums"
            >
              Checkout ({cartCount}) <ArrowRight className="w-3 h-3" />
            </button>
          )}
          <button
            type="button"
            onClick={onResetChat}
            title="Refresh chat"
            aria-label="Refresh chat"
            className="p-1.5 rounded-full text-[#6B645E] hover:text-[#161311] hover:bg-[#F7F5F2] transition"
          >
            <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.75} />
          </button>
        </div>
      </div>

      {/* Conversation Stream */}
      <div className="flex-1 overflow-y-auto px-3.5 py-4 space-y-4 bg-[#FAF9F7]">
        {messages.map((m) => (
          <div
            key={m.id}
            className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div className={`space-y-2 ${m.role === 'user' ? 'max-w-[85%]' : 'w-full'}`}>
              <div
                className={`px-3.5 py-2.5 rounded-2xl text-[13px] leading-relaxed ${
                  m.role === 'user'
                    ? 'bg-[#161311] text-white rounded-br-sm font-medium'
                    : 'bg-white text-[#161311] border border-[#E9E4DC] rounded-bl-sm shadow-[0_1px_2px_rgba(22,19,17,0.03)]'
                }`}
              >
                {m.content}
              </div>

              {/* Subtle Runtime Tool Discovery Strip */}
              {m.pipeline && m.pipeline.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 px-1">
                  {m.pipeline.map((step, idx) => (
                    <span
                      key={`${step.tool}-${idx}`}
                      className="inline-flex items-center gap-1 text-[10px] font-mono text-[#6B645E]"
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          step.mode === 'live' ? 'bg-[#15803D]' : 'bg-[#D97706]'
                        }`}
                      />
                      <span>{step.tool}</span>
                      {idx < m.pipeline!.length - 1 && (
                        <span className="text-[#D6CFC7] pl-0.5">·</span>
                      )}
                    </span>
                  ))}
                  <span
                    className={`ml-auto px-1.5 py-0.5 rounded text-[9px] font-semibold uppercase ${
                      m.pipeline.some((p) => p.mode === 'live')
                        ? 'bg-[#ECFDF3] text-[#15803D]'
                        : 'bg-[#FFFBEB] text-[#B45309]'
                    }`}
                  >
                    {m.pipeline.some((p) => p.mode === 'live') ? 'LIVE' : 'SIM'}
                  </span>
                </div>
              )}

              {/* Clean Recommendation Cards */}
              {m.items && m.items.length > 0 && (
                <div className="space-y-2.5 pt-0.5">
                  {m.items.map((item) => {
                    const added = cartItemIds.includes(item.id);
                    const busy = addingId === item.id;
                    const anyBusy = addingId !== null;
                    return (
                      <div
                        key={item.id}
                        className="rounded-2xl bg-white border border-[#E9E4DC] p-3.5 shadow-[0_1px_3px_rgba(22,19,17,0.04)] space-y-2.5"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span
                                className={`w-2.5 h-2.5 rounded-[3px] border flex items-center justify-center shrink-0 ${
                                  item.veg ? 'border-[#15803D]' : 'border-[#B91C1C]'
                                }`}
                                title={item.veg ? 'Vegetarian' : 'Non-vegetarian'}
                              >
                                <span
                                  className={`w-1.5 h-1.5 rounded-full ${
                                    item.veg ? 'bg-[#15803D]' : 'bg-[#B91C1C]'
                                  }`}
                                />
                              </span>
                              <h3 className="text-[13.5px] font-bold text-[#161311] leading-snug truncate">
                                {item.name}
                              </h3>
                            </div>
                            <div className="text-[11px] text-[#6B645E] mt-0.5 pl-4">
                              {item.kitchenName} · {item.proteinGrams}g protein
                            </div>
                          </div>

                          <div className="text-right shrink-0 tabular-nums leading-tight">
                            <div className="text-[10.5px] line-through text-[#9A928A]">
                              ₹{item.soloTotal}
                            </div>
                            <div className="text-[14.5px] font-bold text-[#15803D]">
                              ₹{item.waveTotal}
                            </div>
                          </div>
                        </div>

                        {/* Positive Fuel Badges */}
                        <div className="flex flex-wrap gap-1.5">
                          {item.badges.map((b) => (
                            <span
                              key={b.label}
                              className="px-2 py-0.5 rounded-full bg-[#ECFDF3] border border-[#BBF7D0] text-[#15803D] text-[10px] font-medium"
                            >
                              {b.label}
                            </span>
                          ))}
                        </div>

                        {/* Explainable Ranking + Single Clean Action */}
                        <div className="flex items-end justify-between gap-3 pt-1 border-t border-[#F4F1EC]">
                          <p className="text-[11px] text-[#6B645E] italic leading-snug flex-1">
                            {item.whyThisPick ||
                              `Why this pick: Fits your wave budget (₹${item.price}) with ${item.proteinGrams}g natural protein.`}
                          </p>
                          <button
                            type="button"
                            disabled={anyBusy}
                            onClick={() => onAdd(item)}
                            className={`px-3.5 py-1.5 rounded-xl text-[11.5px] font-semibold shrink-0 transition flex items-center gap-1 ${
                              added
                                ? 'bg-[#ECFDF3] text-[#15803D] border border-[#BBF7D0]'
                                : 'bg-[#FC8019] hover:bg-[#E56F0C] text-white'
                            } disabled:opacity-60`}
                          >
                            {busy ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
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
          <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-white border border-[#E9E4DC] text-[12px] font-medium text-[#6B645E] shadow-[0_1px_2px_rgba(22,19,17,0.03)]">
            <Loader2 className="w-3.5 h-3.5 text-[#FC8019] animate-spin" />
            Discovering /food tools &amp; ranking picks...
          </div>
        )}

        {errorMsg && (
          <div className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] p-3 flex items-start justify-between gap-2 text-[11.5px] text-[#991B1B]">
            <div className="flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-[#B91C1C] shrink-0 mt-0.5" strokeWidth={1.75} />
              <span>{errorMsg}</span>
            </div>
            <button
              type="button"
              onClick={onDismissError}
              className="text-[11px] font-semibold underline shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        <div ref={endRef} />
      </div>

      {/* Composer */}
      <div className="p-3 bg-white border-t border-[#EFECE7] space-y-2.5 shrink-0">
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
          {CHIPS.map((c) => (
            <button
              key={c}
              type="button"
              disabled={isThinking}
              onClick={() => onSend(c)}
              className="px-3 py-1 rounded-full bg-[#F7F5F2] hover:bg-[#FFF4EC] border border-[#E9E4DC] hover:border-[#FBD9B8] text-[#161311] text-[11px] font-medium whitespace-nowrap transition disabled:opacity-50"
            >
              {c}
            </button>
          ))}
        </div>

        <form onSubmit={submit} className="flex items-center gap-2">
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Spicy high-protein roll under ₹200..."
            className="flex-1 rounded-full border border-[#E9E4DC] bg-[#F7F5F2] px-4 py-2 text-[12.5px] text-[#161311] placeholder:text-[#9A928A] focus:outline-none focus:bg-white focus:border-[#FC8019] transition"
          />
          <button
            type="submit"
            disabled={!text.trim() || isThinking}
            aria-label="Send message"
            className="w-9 h-9 rounded-full bg-[#FC8019] hover:bg-[#E56F0C] text-white flex items-center justify-center disabled:opacity-35 shrink-0 transition"
          >
            <ArrowUp className="w-4 h-4" strokeWidth={2.25} />
          </button>
        </form>
      </div>
    </div>
  );
}
