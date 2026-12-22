'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Flame, QrCode, Sparkles, Terminal } from 'lucide-react';
import { calculateCheckoutComparison, validateMcpCartCap } from '@/lib/economics';
import {
  createInitialWavePools,
  DEFAULT_HOSTEL_ID,
  generatePickupCode,
  HOSTELS,
  MOCK_PAYMENT_OPTIONS,
  WAVE_SLOTS,
} from '@/lib/seed-data';
import type {
  AppState,
  ChatMessage,
  CommittedOrder,
  McpAuthStatus,
  McpMode,
  McpToolLog,
  MenuItem,
  OrderStage,
  PaymentOption,
  ViewId,
  WaveSlotId,
} from '@/lib/types';
import { CheckoutView } from './CheckoutView';
import { LoopBotView } from './LoopBotView';
import { McpInspector } from './McpInspector';
import { WaveHubView } from './WaveHubView';

const STORAGE_KEY = 'swiggy_campusloop_v3';
const STAGE_ORDER: OrderStage[] = [
  'wave-locked',
  'kitchen-prep',
  'rider-en-route',
  'captain-handoff',
];

function buildWelcomeMessage(studentName: string, hostelId: number): ChatMessage {
  const hostel = HOSTELS.find((h) => h.id === hostelId) ?? HOSTELS[4];
  return {
    id: `welcome-${hostel.id}-${Date.now()}`,
    role: 'assistant',
    content: `Hi ${studentName} — you’re on ${hostel.name} (${hostel.gateLocation}). Tell me what you’re craving, your budget, and which wave.`,
  };
}

function initState(): AppState {
  return {
    studentName: 'Aarav',
    hostelId: DEFAULT_HOSTEL_ID,
    monthlyBudget: 3500,
    monthlySpent: 2140,
    budgetSource: { hydratedFromMcp: false, mode: 'simulated' },
    selectedSlot: 'night-2245',
    mcpMode: 'simulated',
    safeDemoMode: true,
    showAlertBanner: true,
    wavePools: createInitialWavePools(),
    cart: [],
    mcpCartSubtotal: null,
    paymentOptions: MOCK_PAYMENT_OPTIONS,
    selectedPaymentId: MOCK_PAYMENT_OPTIONS[0].id,
    consent: 'auto-cancel',
    committedOrder: null,
    chatMessages: [buildWelcomeMessage('Aarav', DEFAULT_HOSTEL_ID)],
    mcpLogs: [],
  };
}

export function AppShell() {
  const [state, setState] = useState<AppState>(() => initState());
  const [hydrated, setHydrated] = useState(false);
  const [view, setView] = useState<ViewId>('waves');
  const [inspectorOpen, setInspectorOpen] = useState(true);
  const [mobileInspectorOpen, setMobileInspectorOpen] = useState(false);
  const [authStatus, setAuthStatus] = useState<McpAuthStatus | null>(null);
  const [isThinking, setIsThinking] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [addingId, setAddingId] = useState<string | null>(null);
  const [isPlacing, setIsPlacing] = useState(false);
  const [orderError, setOrderError] = useState<string | null>(null);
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
        setState((p) => ({
          ...p,
          ...parsed,
          wavePools: parsed.wavePools ?? p.wavePools,
          mcpLogs: parsed.mcpLogs?.slice(0, 20) ?? [],
        }));
      }
    } catch {
      // ignore corrupted storage
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ ...state, mcpLogs: state.mcpLogs.slice(0, 15) })
      );
    } catch {
      // ignore quota errors
    }
  }, [state, hydrated]);

  const callMcp = useCallback(
    async (
      tool: string,
      args: Record<string, unknown> = {},
      cartTotalInr?: number
    ): Promise<McpToolLog | null> => {
      try {
        const res = await fetch('/api/mcp/call', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            tool,
            args,
            mode: state.mcpMode,
            safeDemoMode: state.safeDemoMode,
            cartTotalInr,
          }),
        });
        const log = (await res.json()) as McpToolLog & { error?: string };
        if (log?.tool) {
          setState((p) => ({ ...p, mcpLogs: [log, ...p.mcpLogs].slice(0, 30) }));
          return log;
        }
        return null;
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'MCP call failed');
        return null;
      }
    },
    [state.mcpMode, state.safeDemoMode, showToast]
  );

  const discoverTools = useCallback(async () => {
    try {
      const res = await fetch(`/api/mcp/tools?mode=${state.mcpMode}`);
      const data = (await res.json()) as { log?: McpToolLog; tools?: unknown[] };
      if (data.log) {
        setState((p) => ({ ...p, mcpLogs: [data.log!, ...p.mcpLogs].slice(0, 30) }));
        showToast(`Discovered ${data.tools?.length ?? 0} /food tools`);
      }
    } catch {
      showToast('Failed to list MCP tools');
    }
  }, [state.mcpMode, showToast]);

  // Fetch OAuth / mock env status once on mount and surface OAuth callback feedback
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const oauthParam = params.get('oauth');
    const justConnected = oauthParam === 'connected';
    if (justConnected) {
      showToast('Swiggy /food OAuth connected');
      window.history.replaceState({}, '', window.location.pathname);
    } else if (oauthParam === 'error') {
      const reason = params.get('reason') || 'failed';
      showToast(`OAuth error: ${reason}`);
      window.history.replaceState({}, '', window.location.pathname);
    }

    fetch('/api/mcp/auth/status')
      .then((r) => r.json())
      .then((s: McpAuthStatus) => {
        setAuthStatus(s);
        if (s.connected && !s.mockEnvFlag) {
          setState((p) => ({
            ...p,
            mcpMode: 'live',
            budgetSource: justConnected
              ? { hydratedFromMcp: false, mode: 'live' }
              : p.budgetSource,
          }));
        }
      })
      .catch(() => {});
  }, [showToast]);

  // Hydrate monthly pocket-money meter from MCP order history on load or after OAuth connect
  useEffect(() => {
    if (!hydrated || state.budgetSource.hydratedFromMcp) return;
    (async () => {
      const log = await callMcp('get_food_orders', { hostelId: state.hostelId, limit: 15 });
      if (!log) return;
      const resp = log.response ?? {};
      const spent =
        typeof resp.monthlySpent === 'number'
          ? resp.monthlySpent
          : Array.isArray(resp.recentOrders)
          ? resp.recentOrders.reduce(
              (s, o) => s + Number((o as { amount?: number }).amount ?? 0),
              0
            )
          : state.monthlySpent;
      const budget =
        typeof resp.monthlyBudget === 'number' ? resp.monthlyBudget : state.monthlyBudget;
      const ordersCount =
        typeof resp.ordersCount === 'number'
          ? resp.ordersCount
          : Array.isArray(resp.recentOrders)
          ? resp.recentOrders.length
          : undefined;

      setState((p) => ({
        ...p,
        monthlySpent: spent,
        monthlyBudget: budget,
        budgetSource: { hydratedFromMcp: true, mode: log.mode, ordersCount },
      }));
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, state.budgetSource.hydratedFromMcp]);

  const currentPools = state.wavePools[state.hostelId] ?? state.wavePools[DEFAULT_HOSTEL_ID];
  const currentPool = currentPools[state.selectedSlot] ?? currentPools['night-2245'];
  const cartCount = state.cart.reduce((s, c) => s + c.qty, 0);

  const handleSend = useCallback(
    async (prompt: string) => {
      if (isThinking) return;
      setChatError(null);
      setState((p) => ({
        ...p,
        chatMessages: [
          ...p.chatMessages,
          { id: `u-${Date.now()}`, role: 'user', content: prompt },
        ],
      }));
      setIsThinking(true);
      try {
        const res = await fetch('/api/loopbot', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            prompt,
            hostelId: state.hostelId,
            slotId: state.selectedSlot,
            mode: state.mcpMode,
            safeDemoMode: state.safeDemoMode,
          }),
        });
        if (!res.ok) {
          const errData = (await res.json().catch(() => ({}))) as { error?: string };
          throw new Error(errData.error || `LoopBot failed (HTTP ${res.status})`);
        }
        const data = (await res.json()) as {
          slotId: WaveSlotId;
          message: string;
          items: MenuItem[];
          logs: McpToolLog[];
          usedLlm?: boolean;
        };
        const msg: ChatMessage = {
          id: `b-${Date.now()}`,
          role: 'assistant',
          content: data.message,
          pipeline: (data.logs ?? []).map((l) => ({
            tool: l.tool,
            latencyMs: l.latencyMs,
            mode: l.mode,
          })),
          items: data.items,
          addedIds: [],
          usedLlm: data.usedLlm,
        };
        setState((p) => ({
          ...p,
          selectedSlot: data.slotId ?? p.selectedSlot,
          chatMessages: [...p.chatMessages, msg],
          mcpLogs: [...(data.logs ?? []).slice().reverse(), ...p.mcpLogs].slice(0, 30),
        }));
      } catch (err) {
        setChatError(err instanceof Error ? err.message : 'Unable to reach LoopBot.');
      } finally {
        setIsThinking(false);
      }
    },
    [isThinking, state.hostelId, state.selectedSlot, state.mcpMode, state.safeDemoMode]
  );

  const handleAdd = useCallback(
    async (item: MenuItem) => {
      if (addingId !== null) return;
      const nextSub =
        state.cart.reduce((s, c) => s + c.menuItem.price * c.qty, 0) + item.price;
      setAddingId(item.id);
      setOrderError(null);
      try {
        if (!validateMcpCartCap(nextSub).allowed) {
          await callMcp('update_food_cart', { itemId: item.id, hostelId: state.hostelId }, nextSub);
          showToast('Blocked by ₹1,000 MCP v1 cart cap');
          return;
        }

        await callMcp(
          'update_food_cart',
          {
            itemId: item.id,
            restaurantId: item.kitchenId,
            quantity: 1,
            hostelId: state.hostelId,
            reset: state.cart.length === 0,
          },
          nextSub
        );
        await callMcp('fetch_food_coupons', {
          hostelId: state.hostelId,
          foodSubtotal: nextSub,
        });
        const cartLog = await callMcp('get_food_cart', {
          hostelId: state.hostelId,
          foodSubtotal: nextSub,
        });
        const payLog = await callMcp('get_payment_options', {
          hostelId: state.hostelId,
          amount: nextSub,
        });

        const mcpSubtotal =
          typeof cartLog?.response?.foodSubtotal === 'number'
            ? (cartLog.response.foodSubtotal as number)
            : nextSub;

        const fetchedOptions = Array.isArray(payLog?.response?.options)
          ? (payLog!.response.options as PaymentOption[])
          : null;

        setState((p) => {
          const existingIdx = p.cart.findIndex((c) => c.menuItem.id === item.id);
          const nextCart =
            existingIdx >= 0
              ? p.cart.map((c, idx) => (idx === existingIdx ? { ...c, qty: c.qty + 1 } : c))
              : [...p.cart, { menuItem: item, qty: 1, slotId: p.selectedSlot }];
          return {
            ...p,
            cart: nextCart,
            mcpCartSubtotal: mcpSubtotal,
            paymentOptions:
              fetchedOptions && fetchedOptions.length > 0 ? fetchedOptions : p.paymentOptions,
            selectedPaymentId:
              fetchedOptions && fetchedOptions.length > 0
                ? fetchedOptions[0].id
                : p.selectedPaymentId,
            committedOrder: null,
          };
        });
        showToast(`Added ${item.name}`);
      } finally {
        setAddingId(null);
      }
    },
    [addingId, state.cart, state.hostelId, callMcp, showToast]
  );

  const handleRemoveItem = useCallback(
    async (index: number) => {
      const target = state.cart[index];
      if (!target) return;
      const nextCart = state.cart.filter((_, i) => i !== index);
      const nextSub = nextCart.reduce((s, c) => s + c.menuItem.price * c.qty, 0);
      await callMcp(
        'update_food_cart',
        {
          itemId: target.menuItem.id,
          restaurantId: target.menuItem.kitchenId,
          quantity: -target.qty,
          hostelId: state.hostelId,
        },
        nextSub
      );
      setState((p) => ({
        ...p,
        cart: nextCart,
        mcpCartSubtotal: nextCart.length > 0 ? nextSub : null,
      }));
      setOrderError(null);
      showToast(`Removed ${target.menuItem.name}`);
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
    showToast('Roommate joined — ₹0 delivery unlocked');
  };

  const handleCommit = async () => {
    if (state.cart.length === 0 || isPlacing) return;
    setIsPlacing(true);
    setOrderError(null);
    try {
      const localSub = state.cart.reduce((s, c) => s + c.menuItem.price * c.qty, 0);
      const subtotal =
        state.mcpCartSubtotal && state.mcpCartSubtotal > 0 ? state.mcpCartSubtotal : localSub;
      const pricing = calculateCheckoutComparison(subtotal);

      if (!validateMcpCartCap(subtotal).allowed) {
        setOrderError('Cart exceeds ₹1,000 MCP v1 cart cap.');
        return;
      }

      const log = await callMcp(
        'place_food_order',
        {
          hostelId: state.hostelId,
          slotId: state.selectedSlot,
          paymentId: state.selectedPaymentId,
          total: pricing.waveTotal,
        },
        subtotal
      );

      if (log && log.status >= 400) {
        setOrderError(log.error || 'Order call failed (not retried for safety).');
        return;
      }

      const hostel = HOSTELS.find((h) => h.id === state.hostelId) ?? HOSTELS[4];
      const slotMeta = WAVE_SLOTS[state.selectedSlot];
      const nextSize = Math.max(currentPool.orderCount + 1, 2);
      const payLabel =
        state.paymentOptions.find((o) => o.id === state.selectedPaymentId)?.label ?? 'UPI';

      const order: CommittedOrder = {
        batchId: `CL-${hostel.short}-${slotMeta.time.replace(/\D/g, '')}`,
        pickupCode: generatePickupCode(hostel.short),
        hostelId: state.hostelId,
        slotId: state.selectedSlot,
        slotLabel: slotMeta.time,
        items: state.cart,
        subtotal,
        total: pricing.waveTotal,
        soloTotal: pricing.soloTotal,
        savings: pricing.savings,
        savingsPercent: pricing.savingsPercent,
        paymentMethod: payLabel,
        consent: state.consent,
        stage: 'wave-locked',
        poolSizeAtCommit: nextSize,
        captainName: currentPool.captainName,
        gateLocation: currentPool.gateLocation,
        simulated: log?.mode !== 'live',
      };

      setState((p) => ({
        ...p,
        committedOrder: order,
        cart: [],
        mcpCartSubtotal: null,
        monthlySpent: p.monthlySpent + Math.round(pricing.waveTotal),
        wavePools: {
          ...p.wavePools,
          [p.hostelId]: {
            ...p.wavePools[p.hostelId],
            [p.selectedSlot]: {
              ...p.wavePools[p.hostelId][p.selectedSlot],
              orderCount: nextSize,
            },
          },
        },
      }));
      showToast(`Pickup code ${order.pickupCode} ready`);
    } catch (err) {
      setOrderError(err instanceof Error ? err.message : 'Unable to place wave order.');
    } finally {
      setIsPlacing(false);
    }
  };

  const nav: { id: ViewId; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: 'waves', label: 'Wave Hub', icon: <Flame className="w-[18px] h-[18px]" strokeWidth={1.75} /> },
    { id: 'loopbot', label: 'LoopBot', icon: <Sparkles className="w-[18px] h-[18px]" strokeWidth={1.75} /> },
    {
      id: 'pass',
      label: 'Checkout',
      icon: <QrCode className="w-[18px] h-[18px]" strokeWidth={1.75} />,
      badge: cartCount || (state.committedOrder ? 1 : undefined),
    },
  ];

  return (
    <div className="min-h-screen lg:h-screen lg:overflow-hidden flex flex-col lg:flex-row bg-[#EFECE7] text-[#161311]">
      {/* Main Studio Area: Entire 390px Mobile Frame Fits Inside Any Desktop Viewport */}
      <div
        className={`flex-1 flex flex-col items-center justify-center py-0 lg:py-4 px-0 lg:px-6 transition-all lg:h-screen ${
          inspectorOpen ? 'lg:w-[66%]' : 'w-full'
        }`}
      >
        <div className="w-full max-w-[390px] h-screen lg:h-[min(812px,calc(100vh-32px))] bg-[#F7F5F2] lg:rounded-[34px] lg:border lg:border-[#DDD7CD] lg:ring-[7px] lg:ring-[#161311] lg:phone-shadow flex flex-col overflow-hidden relative">
          {/* Calm, Clean App Header */}
          <header className="bg-[#FFFFFF]/95 backdrop-blur-md border-b border-[#E9E4DC] px-4 py-2.5 flex items-center justify-between gap-2 shrink-0 z-20">
            <button
              type="button"
              onClick={() => setView('waves')}
              className="flex items-center gap-2 min-w-0 group"
            >
              <span className="w-7 h-7 rounded-lg bg-[#FC8019] flex items-center justify-center shrink-0 shadow-[0_1px_2px_rgba(252,128,25,0.35)]">
                <Flame className="w-4 h-4 text-white" strokeWidth={2} />
              </span>
              <div className="text-left leading-none">
                <div className="text-[14px] font-bold tracking-tight text-[#161311]">
                  CampusLoop
                </div>
                <div className="text-[10px] font-medium text-[#6B645E] mt-0.5">
                  by Swiggy
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                if (window.innerWidth < 1024) setMobileInspectorOpen(true);
                else setInspectorOpen((o) => !o);
              }}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-[#F7F5F2] hover:bg-[#EFECE7] border border-[#E9E4DC] text-[11px] font-semibold text-[#161311] transition shrink-0"
              aria-label="Toggle MCP Inspector"
            >
              <Terminal className="w-3.5 h-3.5 text-[#6B645E]" strokeWidth={1.75} />
              <span>MCP</span>
              <span className="font-mono text-[10px] px-1.5 py-0.2 rounded-full bg-[#161311] text-white tabular-nums">
                {state.mcpLogs.length}
              </span>
            </button>
          </header>

          {/* Screen Viewport */}
          <main
            className={`flex-1 min-h-0 ${
              view === 'loopbot'
                ? 'overflow-hidden p-3 flex flex-col'
                : 'overflow-y-auto px-4 pt-3.5 pb-4'
            }`}
          >
            {view === 'waves' && (
              <WaveHubView
                studentName={state.studentName}
                hostelId={state.hostelId}
                monthlyBudget={state.monthlyBudget}
                monthlySpent={state.monthlySpent}
                budgetSource={state.budgetSource}
                selectedSlot={state.selectedSlot}
                wavePools={currentPools}
                showAlertBanner={state.showAlertBanner}
                onChangeHostel={(id) => {
                  if (id === state.hostelId) return;
                  const nextHostel = HOSTELS.find((h) => h.id === id) ?? HOSTELS[4];
                  const hadCart = state.cart.length > 0;
                  setChatError(null);
                  setOrderError(null);
                  setPendingPrompt(null);
                  setState((p) => ({
                    ...p,
                    hostelId: id,
                    cart: [],
                    mcpCartSubtotal: null,
                    committedOrder: null,
                    chatMessages: [buildWelcomeMessage(p.studentName, id)],
                  }));
                  if (hadCart) {
                    callMcp('update_food_cart', { hostelId: id, reset: true }, 0);
                  }
                  callMcp('get_addresses', { hostelId: id });
                  showToast(`Switched to ${nextHostel.name} — chat & cart refreshed`);
                }}
                onSelectSlot={(slot) => setState((p) => ({ ...p, selectedSlot: slot }))}
                onDismissAlert={() => setState((p) => ({ ...p, showAlertBanner: false }))}
                onAskLoopBot={(prefill, slot) => {
                  setState((p) => ({ ...p, selectedSlot: slot }));
                  setPendingPrompt(prefill);
                  setView('loopbot');
                }}
                onWhatsAppRescue={handleRescue}
                onManualBudgetUpdate={(spent, budget) => {
                  setState((p) => ({
                    ...p,
                    monthlySpent: spent,
                    monthlyBudget: budget,
                    budgetSource: { hydratedFromMcp: true, mode: 'manual' },
                  }));
                  showToast('Pocket-money meter updated');
                }}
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
                cartItemIds={state.cart.map((c) => c.menuItem.id)}
                errorMsg={chatError}
                pendingPrompt={pendingPrompt}
                onConsumePendingPrompt={() => setPendingPrompt(null)}
                onSend={handleSend}
                onAdd={handleAdd}
                onResetChat={() => {
                  setChatError(null);
                  setPendingPrompt(null);
                  setState((p) => ({
                    ...p,
                    chatMessages: [buildWelcomeMessage(p.studentName, p.hostelId)],
                  }));
                  showToast('LoopBot chat refreshed');
                }}
                onGoCheckout={() => setView('pass')}
                onDismissError={() => setChatError(null)}
              />
            )}

            {view === 'pass' && (
              <CheckoutView
                hostelId={state.hostelId}
                slotId={state.selectedSlot}
                pool={currentPool}
                cart={state.cart}
                mcpCartSubtotal={state.mcpCartSubtotal}
                mcpMode={state.mcpMode}
                effectiveLive={Boolean(
                  authStatus?.connected && !authStatus?.mockEnvFlag && state.mcpMode === 'live'
                )}
                paymentOptions={state.paymentOptions}
                selectedPaymentId={state.selectedPaymentId}
                consent={state.consent}
                safeDemoMode={state.safeDemoMode}
                committed={state.committedOrder}
                isPlacing={isPlacing}
                orderError={orderError}
                onSelectPayment={(id) => setState((p) => ({ ...p, selectedPaymentId: id }))}
                onChangeConsent={(c) => setState((p) => ({ ...p, consent: c }))}
                onToggleSafeDemoMode={() =>
                  setState((p) => ({ ...p, safeDemoMode: !p.safeDemoMode }))
                }
                onCommit={handleCommit}
                onRemoveItem={handleRemoveItem}
                onNextStage={() =>
                  setState((p) => {
                    if (!p.committedOrder) return p;
                    const i = STAGE_ORDER.indexOf(p.committedOrder.stage);
                    return {
                      ...p,
                      committedOrder: {
                        ...p.committedOrder,
                        stage: STAGE_ORDER[Math.min(STAGE_ORDER.length - 1, i + 1)],
                      },
                    };
                  })
                }
                onResetOrder={() =>
                  setState((p) => ({
                    ...p,
                    committedOrder: null,
                    cart: [],
                    mcpCartSubtotal: null,
                  }))
                }
                onGoLoopBot={() => setView('loopbot')}
              />
            )}
          </main>

          {/* Minimal Bottom Tab Bar — Always Pinned Inside Frame */}
          <nav className="shrink-0 z-20 bg-[#FFFFFF]/95 backdrop-blur-md border-t border-[#E9E4DC] px-4 py-2 grid grid-cols-3 gap-1">
            {nav.map((n) => {
              const active = view === n.id;
              return (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => setView(n.id)}
                  className={`flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl text-[11px] font-semibold transition relative ${
                    active ? 'text-[#FC8019]' : 'text-[#6B645E] hover:text-[#161311]'
                  }`}
                >
                  {n.icon}
                  <span>{n.label}</span>
                  {active && (
                    <span className="absolute -bottom-0.5 w-5 h-[2px] rounded-full bg-[#FC8019]" />
                  )}
                  {n.badge !== undefined && (
                    <span className="absolute top-0.5 right-5 min-w-[16px] h-4 px-1 rounded-full bg-[#FC8019] text-white text-[9.5px] font-bold flex items-center justify-center tabular-nums shadow-sm">
                      {n.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Subtle Toast */}
          {toast && (
            <div className="fixed lg:absolute bottom-[68px] left-1/2 -translate-x-1/2 z-40 rounded-full bg-[#161311] text-white px-4 py-1.5 text-[11.5px] font-medium shadow-lg whitespace-nowrap">
              {toast}
            </div>
          )}
        </div>
      </div>

      {/* Desktop Right-Side MCP Inspector Panel */}
      {inspectorOpen && (
        <div className="hidden lg:block lg:w-[34%] lg:max-w-[430px] lg:h-screen lg:sticky lg:top-0">
          <McpInspector
            logs={state.mcpLogs}
            mcpMode={state.mcpMode}
            authStatus={authStatus}
            safeDemoMode={state.safeDemoMode}
            onToggleMode={(mode: McpMode) => setState((p) => ({ ...p, mcpMode: mode }))}
            onToggleSafeDemoMode={() =>
              setState((p) => ({ ...p, safeDemoMode: !p.safeDemoMode }))
            }
            onDiscoverTools={discoverTools}
            onClear={() => setState((p) => ({ ...p, mcpLogs: [] }))}
            onClose={() => setInspectorOpen(false)}
          />
        </div>
      )}

      {/* Mobile Bottom-Sheet MCP Inspector */}
      {mobileInspectorOpen && (
        <div className="lg:hidden fixed inset-0 z-50 bg-[#161311]/55 backdrop-blur-[2px] flex flex-col justify-end">
          <div className="w-full max-w-[430px] mx-auto">
            <McpInspector
              isMobileSheet
              logs={state.mcpLogs}
              mcpMode={state.mcpMode}
              authStatus={authStatus}
              safeDemoMode={state.safeDemoMode}
              onToggleMode={(mode: McpMode) => setState((p) => ({ ...p, mcpMode: mode }))}
              onToggleSafeDemoMode={() =>
                setState((p) => ({ ...p, safeDemoMode: !p.safeDemoMode }))
              }
              onDiscoverTools={discoverTools}
              onClear={() => setState((p) => ({ ...p, mcpLogs: [] }))}
              onClose={() => setMobileInspectorOpen(false)}
            />
          </div>
        </div>
      )}
    </div>
  );
}
