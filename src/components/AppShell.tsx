'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { BarChart3, ChevronLeft, Flame, QrCode, Settings2, Sparkles, Terminal } from 'lucide-react';
import { calculateCheckoutComparison, validateMcpCartCap } from '@/lib/economics';
import { createInitialWavePools, HOSTELS, MENU_CATALOG, SAMPLE_BAGS, WAVE_SLOTS } from '@/lib/seed-data';
import type { AppState, ChatMessage, CommittedOrder, McpAuthStatus, McpMode, McpToolLog, MenuItem, OrderStage, ViewId, WaveSlotId } from '@/lib/types';
import { CheckoutView } from './CheckoutView';
import { DemoControlPanel } from './DemoControlPanel';
import { CampusFlameLogo } from './FireGraphics';
import { LoopBotView } from './LoopBotView';
import { McpInspector } from './McpInspector';
import { OpsSimulatorView } from './OpsSimulatorView';
import { WaveHubView } from './WaveHubView';

const STORAGE_KEY = 'swiggy_campusloop_waves_v2';
const STAGE_ORDER: OrderStage[] = ['wave-locked', 'kitchen-prep', 'rider-en-route', 'gate-handoff'];

function initState(): AppState {
  return {
    studentName: 'Aarav',
    hostelId: 7,
    monthlyBudget: 3500,
    monthlySpent: 2140,
    selectedSlot: 'night-2245',
    mcpMode: 'simulated',
    safeDemoLock: true,
    showAlertBanner: true,
    wavePools: createInitialWavePools(),
    cart: [],
    consent: 'auto-cancel',
    splitWays: 4,
    committedOrder: null,
    chatMessages: [
      {
        id: 'welcome',
        role: 'assistant',
        content: 'Yo Aarav! Hostel 7 is at 3/4 orders for 10:45 PM — ₹0 delivery unlocked. What are you craving?',
      },
    ],
    mcpLogs: [],
  };
}

export function AppShell() {
  const [state, setState] = useState<AppState>(() => initState());
  const [hydrated, setHydrated] = useState(false);
  const [view, setView] = useState<ViewId>('waves');
  const [inspectorOpen, setInspectorOpen] = useState(true);
  const [demoOpen, setDemoOpen] = useState(false);
  const [authStatus, setAuthStatus] = useState<McpAuthStatus | null>(null);
  const [isThinking, setIsThinking] = useState(false);
  const [addingId, setAddingId] = useState<string | null>(null);
  const [pendingPrompt, setPendingPrompt] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((p) => (p === msg ? null : p)), 2800);
  }, []);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<AppState>;
        setState((p) => ({ ...p, ...parsed, mcpLogs: parsed.mcpLogs?.slice(0, 20) ?? [] }));
      }
    } catch {
      // ignore
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...state, mcpLogs: state.mcpLogs.slice(0, 15) }));
    } catch {
      // ignore
    }
  }, [state, hydrated]);

  const callMcp = useCallback(
    async (tool: string, args: Record<string, unknown> = {}, cartTotalInr?: number) => {
      const res = await fetch('/api/mcp/call', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tool, args, mode: state.mcpMode, safeDemoLock: state.safeDemoLock, cartTotalInr }),
      });
      const log = (await res.json()) as McpToolLog;
      if (log?.tool) setState((p) => ({ ...p, mcpLogs: [log, ...p.mcpLogs].slice(0, 30) }));
      return log;
    },
    [state.mcpMode, state.safeDemoLock]
  );

  useEffect(() => {
    fetch('/api/mcp/auth/status').then((r) => r.json()).then(setAuthStatus).catch(() => {});
  }, []);

  useEffect(() => {
    if (hydrated && state.mcpLogs.length === 0) callMcp('get_food_orders', { hostelId: state.hostelId });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
      if (e.shiftKey && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        setDemoOpen((o) => !o);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const currentPools = state.wavePools[state.hostelId] ?? state.wavePools[7];
  const currentPool = currentPools[state.selectedSlot];
  const cartCount = state.cart.reduce((s, c) => s + c.qty, 0);

  const handleSend = useCallback(
    async (prompt: string) => {
      setState((p) => ({ ...p, chatMessages: [...p.chatMessages, { id: `u-${Date.now()}`, role: 'user', content: prompt }] }));
      setIsThinking(true);
      try {
        const res = await fetch('/api/loopbot', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ prompt, hostelId: state.hostelId, slotId: state.selectedSlot, mode: state.mcpMode, safeDemoLock: state.safeDemoLock }),
        });
        const data = (await res.json()) as { slotId: WaveSlotId; message: string; items: MenuItem[]; logs: McpToolLog[] };
        const msg: ChatMessage = {
          id: `b-${Date.now()}`,
          role: 'assistant',
          content: data.message,
          pipeline: (data.logs ?? []).map((l) => ({ tool: l.tool, latencyMs: l.latencyMs })),
          items: data.items,
          addedIds: [],
        };
        setState((p) => ({
          ...p,
          selectedSlot: data.slotId ?? p.selectedSlot,
          chatMessages: [...p.chatMessages, msg],
          mcpLogs: [...(data.logs ?? []).slice().reverse(), ...p.mcpLogs].slice(0, 30),
        }));
      } finally {
        setIsThinking(false);
      }
    },
    [state.hostelId, state.selectedSlot, state.mcpMode, state.safeDemoLock]
  );

  const handleAdd = useCallback(
    async (item: MenuItem) => {
      const nextTotal = state.cart.reduce((s, c) => s + c.menuItem.price * c.qty, 0) + item.price;
      setAddingId(item.id);
      if (!validateMcpCartCap(nextTotal).allowed) {
        await callMcp('update_food_cart', { itemId: item.id }, nextTotal);
        showToast('Blocked by ₹1,000 MCP cap!');
        setAddingId(null);
        return;
      }
      await callMcp('update_food_cart', { itemId: item.id, hostelId: state.hostelId }, nextTotal);
      await callMcp('fetch_food_coupons', { hostelId: state.hostelId });
      await callMcp('get_food_cart', { hostelId: state.hostelId, foodSubtotal: nextTotal });
      await callMcp('get_payment_options', { hostelId: state.hostelId });

      setState((p) => ({
        ...p,
        cart: [...p.cart, { menuItem: item, qty: 1, slotId: p.selectedSlot }],
        committedOrder: null,
        chatMessages: p.chatMessages.map((m) =>
          m.items?.some((i) => i.id === item.id) ? { ...m, addedIds: Array.from(new Set([...(m.addedIds ?? []), item.id])) } : m
        ),
      }));
      showToast(`Added ${item.name}!`);
      setAddingId(null);
    },
    [state.cart, state.hostelId, callMcp, showToast]
  );

  const handleRescue = (slotId: WaveSlotId) => {
    setState((p) => {
      const target = p.wavePools[p.hostelId][slotId];
      return {
        ...p,
        wavePools: {
          ...p.wavePools,
          [p.hostelId]: {
            ...p.wavePools[p.hostelId],
            [slotId]: { ...target, orderCount: Math.max(2, target.orderCount + 1) },
          },
        },
      };
    });
    showToast('WhatsApp rescue! Roommate joined → ₹0 fee unlocked!');
  };

  const handleCommit = async () => {
    const items = state.cart.length > 0 ? state.cart : [{ menuItem: MENU_CATALOG[1], qty: 1, slotId: state.selectedSlot }];
    const sub = items.reduce((s, c) => s + c.menuItem.price * c.qty, 0);
    const pricing = calculateCheckoutComparison(sub);
    await callMcp('place_food_order', { hostelId: state.hostelId, total: pricing.waveTotal }, pricing.waveTotal);

    const hostel = HOSTELS.find((h) => h.id === state.hostelId) ?? HOSTELS[6];
    const nextSize = Math.max(currentPool.orderCount + 1, 2);
    const order: CommittedOrder = {
      batchId: `CL-${hostel.short}-2245`,
      hostelId: state.hostelId,
      slotId: state.selectedSlot,
      slotLabel: WAVE_SLOTS[state.selectedSlot].time,
      pin: '4829',
      items,
      total: pricing.waveTotal,
      soloTotal: pricing.soloTotal,
      savings: pricing.savings,
      splitWays: state.splitWays,
      consent: state.consent,
      stage: nextSize >= 4 ? 'gate-handoff' : 'wave-locked',
      handedOff: false,
      poolSizeAtCommit: nextSize,
      captainName: hostel.captains[0],
      bags: [
        ...SAMPLE_BAGS,
        { bagId: 'BAG-104', studentName: state.studentName, room: `${hostel.short}-302`, summary: items[0].menuItem.name, handedOff: false, isCurrentUser: true },
      ],
    };

    setState((p) => ({
      ...p,
      committedOrder: order,
      cart: [],
      monthlySpent: p.monthlySpent + Math.round(pricing.waveTotal),
      wavePools: {
        ...p.wavePools,
        [p.hostelId]: {
          ...p.wavePools[p.hostelId],
          [p.selectedSlot]: { ...p.wavePools[p.hostelId][p.selectedSlot], orderCount: nextSize, captainClaimed: nextSize >= 4, captainName: nextSize >= 4 ? hostel.captains[0] : null },
        },
      },
    }));
    showToast(`Gate Pass ready! PIN 4829 · Pool at ${nextSize}`);
  };

  const nav: { id: ViewId; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: 'waves', label: 'Waves', icon: <Flame className="w-4 h-4" /> },
    { id: 'loopbot', label: 'LoopBot', icon: <Sparkles className="w-4 h-4" /> },
    { id: 'pass', label: 'Pass', icon: <QrCode className="w-4 h-4" />, badge: cartCount || (state.committedOrder ? 1 : undefined) },
    { id: 'ops', label: 'Ops', icon: <BarChart3 className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-swirl-bone text-[#141110]">
      <div className={`flex flex-col min-h-screen transition-all duration-300 ${inspectorOpen ? 'lg:w-[70%] w-full' : 'w-full'}`}>
        {/* Bold Minimal FireFork Top Bar */}
        <header className="sticky top-0 z-30 bg-[#12100E] text-white border-b-2 border-[#FF3B00] px-4 py-2.5">
          <div className="max-w-5xl mx-auto flex items-center justify-between gap-2">
            <button type="button" onClick={() => setView('waves')} className="flex items-center gap-2 shrink-0">
              <div className="w-8 h-8 rounded-xl bg-[#FF3B00] flex items-center justify-center text-white">
                <CampusFlameLogo className="w-5 h-5" />
              </div>
              <span className="font-display text-lg tracking-wider hidden sm:inline">
                Campus<span className="text-[#FF3B00]">Loop</span>
              </span>
            </button>

            <nav className="flex items-center gap-1">
              {nav.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => setView(n.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold uppercase tracking-wider transition ${
                    view === n.id ? 'bg-[#FF3B00] text-white' : 'text-white/70 hover:text-white hover:bg-white/10'
                  }`}
                >
                  {n.icon}
                  <span className="hidden sm:inline">{n.label}</span>
                  {n.badge !== undefined && (
                    <span className="px-1.5 rounded-full bg-[#12100E] text-white text-[10px] font-black">{n.badge}</span>
                  )}
                </button>
              ))}
            </nav>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setDemoOpen((o) => !o)}
                className="p-2 rounded-xl bg-white/10 hover:bg-[#FF3B00] text-white transition"
                title="Shift + D"
              >
                <Settings2 className="w-4 h-4" />
              </button>
              {!inspectorOpen && (
                <button
                  type="button"
                  onClick={() => setInspectorOpen(true)}
                  className="hidden lg:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white/10 text-white text-[11px] font-bold"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <Terminal className="w-3.5 h-3.5 text-[#FF3B00]" />
                  MCP
                </button>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 w-full max-w-5xl mx-auto px-4 pt-5">
          {view === 'waves' && (
            <WaveHubView
              studentName={state.studentName}
              hostelId={state.hostelId}
              monthlyBudget={state.monthlyBudget}
              monthlySpent={state.monthlySpent}
              wavePools={currentPools}
              showAlertBanner={state.showAlertBanner}
              onChangeHostel={(id) => {
                setState((p) => ({ ...p, hostelId: id }));
                callMcp('get_addresses', { hostelId: id });
              }}
              onDismissAlert={() => setState((p) => ({ ...p, showAlertBanner: false }))}
              onAskLoopBot={(prefill, slot) => {
                setState((p) => ({ ...p, selectedSlot: slot }));
                setPendingPrompt(prefill);
                setView('loopbot');
              }}
              onWhatsAppRescue={handleRescue}
            />
          )}

          {view === 'loopbot' && (
            <LoopBotView
              hostelId={state.hostelId}
              selectedSlot={state.selectedSlot}
              messages={state.chatMessages}
              isThinking={isThinking}
              addingId={addingId}
              cartCount={cartCount}
              pendingPrompt={pendingPrompt}
              onConsumePendingPrompt={() => setPendingPrompt(null)}
              onSend={handleSend}
              onAdd={handleAdd}
              onGoPass={() => setView('pass')}
            />
          )}

          {view === 'pass' && (
            <CheckoutView
              hostelId={state.hostelId}
              slotId={state.selectedSlot}
              pool={currentPool}
              cart={state.cart}
              consent={state.consent}
              splitWays={state.splitWays}
              committed={state.committedOrder}
              onChangeConsent={(c) => setState((p) => ({ ...p, consent: c }))}
              onChangeSplit={(w) => setState((p) => ({ ...p, splitWays: w }))}
              onRescue={() => handleRescue(state.selectedSlot)}
              onCommit={handleCommit}
              onNextStage={() =>
                setState((p) => {
                  if (!p.committedOrder) return p;
                  const i = STAGE_ORDER.indexOf(p.committedOrder.stage);
                  return { ...p, committedOrder: { ...p.committedOrder, stage: STAGE_ORDER[Math.min(3, i + 1)] } };
                })
              }
              onResetOrder={() => setState((p) => ({ ...p, committedOrder: null, cart: [] }))}
              onVerifyPin={(pin) => {
                if (state.committedOrder?.pin !== pin) return false;
                setState((p) =>
                  p.committedOrder
                    ? {
                        ...p,
                        committedOrder: {
                          ...p.committedOrder,
                          handedOff: true,
                          bags: p.committedOrder.bags.map((b) => (b.isCurrentUser ? { ...b, handedOff: true } : b)),
                        },
                      }
                    : p
                );
                showToast('PIN verified! Bag released (+₹5.50 credit)');
                return true;
              }}
              onToast={showToast}
            />
          )}

          {view === 'ops' && (
            <OpsSimulatorView
              wavePools={state.wavePools}
              onSurge={() => {
                setState((p) => {
                  const next = { ...p.wavePools };
                  for (const h of HOSTELS) {
                    const bump = h.id === 7 ? 5 : Math.min(6, Math.max(3, next[h.id]['night-2245'].orderCount + 2));
                    next[h.id] = {
                      ...next[h.id],
                      'night-2245': { ...next[h.id]['night-2245'], orderCount: bump, captainClaimed: bump >= 4, captainName: bump >= 4 ? h.captains[0] : null },
                    };
                  }
                  return { ...p, wavePools: next };
                });
                showToast('Exam-Night Surge! All hostels cleared 2× floor.');
              }}
            />
          )}
        </main>
      </div>

      {inspectorOpen && (
        <div className="hidden lg:block lg:w-[30%] lg:h-screen lg:sticky lg:top-0">
          <McpInspector
            logs={state.mcpLogs}
            mcpMode={state.mcpMode}
            authStatus={authStatus}
            safeDemoLock={state.safeDemoLock}
            onToggleMode={(mode: McpMode) => setState((p) => ({ ...p, mcpMode: mode }))}
            onToggleSafeLock={() => setState((p) => ({ ...p, safeDemoLock: !p.safeDemoLock }))}
            onClear={() => setState((p) => ({ ...p, mcpLogs: [] }))}
            onCollapse={() => setInspectorOpen(false)}
          />
        </div>
      )}

      <DemoControlPanel
        open={demoOpen}
        onClose={() => setDemoOpen(false)}
        hostel7Count={state.wavePools[7]['night-2245'].orderCount}
        onTriggerBanner={() => {
          setState((p) => ({ ...p, showAlertBanner: true }));
          setView('waves');
        }}
        onSetHostel7Count={(n) => {
          setState((p) => ({
            ...p,
            hostelId: 7,
            selectedSlot: 'night-2245',
            wavePools: {
              ...p.wavePools,
              7: {
                ...p.wavePools[7],
                'night-2245': { ...p.wavePools[7]['night-2245'], orderCount: n, captainClaimed: n >= 4, captainName: n >= 4 ? HOSTELS[6].captains[0] : null },
              },
            },
          }));
          showToast(`Hostel 7 set to ${n}× orders`);
        }}
        onReset={() => {
          localStorage.removeItem(STORAGE_KEY);
          setState(initState());
          setView('waves');
          showToast('Demo reset!');
        }}
      />

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 rounded-xl bg-[#12100E] text-white px-4 py-2.5 text-xs font-bold shadow-2xl border-2 border-[#FF3B00]">
          {toast}
        </div>
      )}
    </div>
  );
}
