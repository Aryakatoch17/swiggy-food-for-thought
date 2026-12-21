'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, CheckCircle2, Flame, Loader2, Send, Sparkles } from 'lucide-react';
import { HOSTELS, WAVE_SLOTS } from '@/lib/seed-data';
import type { ChatMessage, MenuItem, WaveSlotId } from '@/lib/types';

interface LoopBotViewProps {
  hostelId: number;
  selectedSlot: WaveSlotId;
  messages: ChatMessage[];
  isThinking: boolean;
  addingId: string | null;
  cartCount: number;
  pendingPrompt?: string | null;
  onConsumePendingPrompt?: () => void;
  onSend: (prompt: string) => void;
  onAdd: (item: MenuItem) => void;
  onGoPass: () => void;
}

const CHIPS = ['Spicy roll under ₹200', '9 AM breakfast', 'Veg bowl under ₹180'];

export function LoopBotView({
  hostelId,
  selectedSlot,
  messages,
  isThinking,
  addingId,
  cartCount,
  pendingPrompt,
  onConsumePendingPrompt,
  onSend,
  onAdd,
  onGoPass,
}: LoopBotViewProps) {
  const [text, setText] = useState('');
  const endRef = useRef<HTMLDivElement>(null);
  const hostel = HOSTELS.find((h) => h.id === hostelId) ?? HOSTELS[6];

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isThinking]);

  useEffect(() => {
    if (pendingPrompt && !isThinking) {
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
    <div className="flex flex-col h-[calc(100vh-132px)] min-h-[520px] rounded-3xl bg-white border-2 border-[#12100E] shadow-[0_6px_0_#12100E] overflow-hidden">
      {/* Slim Fire Header */}
      <div className="px-5 py-3 bg-[#12100E] text-white flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#FF3B00] flex items-center justify-center">
            <Sparkles className="w-4 h-4 text-white" />
          </div>
          <div>
            <div className="font-display text-lg tracking-wider leading-none">LoopBot AI</div>
            <div className="font-micro text-[9px] text-white/60 mt-0.5">
              {hostel.short} · {WAVE_SLOTS[selectedSlot].time} Wave
            </div>
          </div>
        </div>
        {cartCount > 0 && (
          <button
            type="button"
            onClick={onGoPass}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FF3B00] hover:bg-[#D92900] text-white font-display text-sm tracking-wider"
          >
            Pass ({cartCount}) <ArrowRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#F4F1EC]">
        {messages.map((m) => (
          <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[90%] space-y-2 ${m.role === 'user' ? 'items-end' : 'items-start'}`}>
              <div
                className={`px-4 py-2.5 rounded-2xl text-sm font-medium border ${
                  m.role === 'user'
                    ? 'bg-[#12100E] text-white border-[#12100E] rounded-br-sm'
                    : 'bg-white text-[#12100E] border-[#12100E]/20 rounded-bl-sm'
                }`}
              >
                {m.content}
              </div>

              {m.pipeline && (
                <div className="flex flex-wrap gap-1.5">
                  {m.pipeline.map((s) => (
                    <span
                      key={s.tool}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white border border-[#12100E]/15 text-[10px] font-mono font-bold text-[#12100E]"
                    >
                      <CheckCircle2 className="w-3 h-3 text-[#16A34A]" />
                      {s.tool}
                    </span>
                  ))}
                </div>
              )}

              {m.items && (
                <div className="space-y-2">
                  {m.items.map((item) => {
                    const added = m.addedIds?.includes(item.id);
                    const busy = addingId === item.id;
                    return (
                      <div
                        key={item.id}
                        className="rounded-2xl bg-white border-2 border-[#12100E] p-3.5 shadow-[0_3px_0_#12100E] flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="font-display text-xl text-[#12100E] leading-tight truncate">
                            {item.name}
                          </div>
                          <div className="flex items-center gap-2 text-[11px] font-bold text-slate-500 mt-0.5 flex-wrap">
                            <span className="inline-flex items-center gap-1 text-[#FF3B00]">
                              <Flame className="w-3 h-3" />
                              {item.kitchenName}
                            </span>
                            <span>★ {item.hostelCount} in wave</span>
                          </div>
                          <div className="flex gap-1.5 mt-1.5 flex-wrap">
                            {item.badges.map((b) => (
                              <span
                                key={b.label}
                                className="px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-[#16A34A] text-[10px] font-bold"
                              >
                                {b.label}
                              </span>
                            ))}
                          </div>
                        </div>

                        <div className="text-right shrink-0 space-y-1.5">
                          <div className="text-[11px] font-bold">
                            <span className="line-through text-slate-400 mr-1">₹{item.soloTotal}</span>
                            <span className="font-display text-xl text-[#16A34A]">₹{item.waveTotal}</span>
                          </div>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => onAdd(item)}
                            className={`px-3.5 py-1.5 rounded-xl text-xs font-black uppercase tracking-wider text-white transition ${
                              added ? 'bg-[#16A34A]' : 'bg-[#FF3B00] hover:bg-[#D92900]'
                            }`}
                          >
                            {busy ? '...' : added ? 'Added ✓' : '+ Add'}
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
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-white border border-[#12100E]/20 text-xs font-bold">
            <Loader2 className="w-4 h-4 text-[#FF3B00] animate-spin" />
            Running Swiggy Food MCP...
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* Prompt Bar */}
      <div className="p-3 bg-white border-t-2 border-[#12100E] space-y-2">
        <div className="flex flex-wrap gap-1.5">
          {CHIPS.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => onSend(c)}
              className="px-3 py-1 rounded-full bg-[#FFF1EB] hover:bg-[#FF3B00] hover:text-white border border-[#FF3B00]/40 text-[#D92900] text-[11px] font-bold transition"
            >
              {c}
            </button>
          ))}
        </div>
        <form onSubmit={submit} className="flex gap-2">
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Ask for rolls, bowls, or breakfast..."
            className="flex-1 rounded-xl border-2 border-[#12100E]/20 bg-[#F4F1EC] px-3.5 py-2 text-sm font-medium focus:outline-none focus:border-[#FF3B00]"
          />
          <button
            type="submit"
            disabled={!text.trim() || isThinking}
            className="w-10 h-10 rounded-xl bg-[#FF3B00] hover:bg-[#D92900] text-white flex items-center justify-center disabled:opacity-40"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
