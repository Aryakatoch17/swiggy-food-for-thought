import {
  buildCatalogById,
  fallbackMessage,
  parseStudentIntent,
  rankMenuItems,
} from './intent-parser';
import {
  getLlmModel,
  invokeSwiggyMcpTool,
  isLlmConfigured,
  isPlaceOrderTool,
  listSwiggyFoodTools,
} from './mcp-client';
import { MENU_CATALOG, WAVE_SLOTS } from './seed-data';
import type { McpMode, McpToolDescriptor, McpToolLog, MenuItem, WaveSlotId } from './types';

export interface LoopBotResult {
  slotId: WaveSlotId;
  message: string;
  items: MenuItem[];
  logs: McpToolLog[];
  usedLlm: boolean;
  discoveredToolsCount: number;
}

interface OpenAiToolCall {
  id: string;
  type: 'function';
  function: { name: string; arguments: string };
}

interface OpenAiMessage {
  role: 'system' | 'user' | 'assistant' | 'tool';
  content: string | null;
  tool_calls?: OpenAiToolCall[];
  tool_call_id?: string;
}

function findTool(tools: McpToolDescriptor[], match: (name: string, desc: string) => boolean) {
  return tools.find((t) => match(t.name.toLowerCase(), t.description.toLowerCase()));
}

/**
 * Normalize raw MCP search/menu response items into UI MenuItem cards when in live mode.
 * Falls back gracefully to fixture catalog matching when simulated.
 */
function extractMenuItemsFromLogs(logs: McpToolLog[], activeSlotId: WaveSlotId): MenuItem[] {
  const catalogMatchIds: string[] = [];
  const dynamicLiveItems: MenuItem[] = [];

  for (const log of logs) {
    const resp = log.response ?? {};
    const listCandidates = Array.isArray(resp.results)
      ? resp.results
      : Array.isArray(resp.items)
      ? resp.items
      : [];
    for (const raw of listCandidates) {
      if (!raw || typeof raw !== 'object') continue;
      const obj = raw as Record<string, unknown>;
      const id = String(obj.id ?? obj.itemId ?? '');
      if (id && MENU_CATALOG.some((m) => m.id === id)) {
        catalogMatchIds.push(id);
      } else if (log.mode === 'live' && obj.name) {
        const price = Number(obj.price ?? obj.defaultPrice ?? 199);
        const normalizedPrice = price > 1000 ? Math.round(price / 100) : Math.round(price);
        dynamicLiveItems.push({
          id: id || `live-${Math.random().toString(36).slice(2, 7)}`,
          kitchenId: String(obj.restaurantId ?? obj.kitchenId ?? 'live-kitchen'),
          kitchenName: String(obj.restaurantName ?? obj.kitchenName ?? 'Swiggy Partner Kitchen'),
          name: String(obj.name),
          description: obj.description ? String(obj.description) : undefined,
          price: normalizedPrice,
          soloTotal: Math.round(normalizedPrice + 58),
          waveTotal: Math.round(Math.max(0, normalizedPrice - 14)),
          veg: Boolean(obj.veg ?? obj.isVeg ?? false),
          rating: typeof obj.rating === 'number' ? obj.rating : 4.4,
          slots: [activeSlotId],
          proteinGrams: 18,
          badges: [
            { label: 'Pocket-money friendly', tone: 'budget' },
            { label: 'Sustained focus', tone: 'focus' },
          ],
          tags: [String(obj.name).toLowerCase()],
          hostelCount: 2,
          whyThisPick: `Why this pick: Live Swiggy Food MCP match within your wave budget.`,
        });
      }
    }
  }

  if (dynamicLiveItems.length > 0) return dynamicLiveItems;
  if (catalogMatchIds.length > 0) return buildCatalogById(Array.from(new Set(catalogMatchIds)));
  return MENU_CATALOG;
}

/**
 * OpenAI-compatible LLM tool-calling agent loop.
 * Uses runtime-discovered MCP `tools/list` schemas — ZERO hardcoded tool names.
 */
async function runLlmAgentLoop(params: {
  prompt: string;
  hostelId: number;
  slotId: WaveSlotId;
  tools: McpToolDescriptor[];
  mode: McpMode;
  safeDemoMode: boolean;
  logs: McpToolLog[];
}): Promise<{ message: string; items: MenuItem[] } | null> {
  const apiKey = process.env.LLM_API_KEY;
  const model = getLlmModel();
  const baseUrl = (process.env.LLM_BASE_URL || 'https://api.openai.com/v1').replace(/\/$/, '');
  if (!apiKey || !model) return null;

  // Never give the ordering agent any place-order tool during discovery/chat
  const safeTools = params.tools.filter((t) => !isPlaceOrderTool(t.name));
  const openAiTools = safeTools.slice(0, 12).map((t) => ({
    type: 'function' as const,
    function: {
      name: t.name,
      description: t.description || `Swiggy Food MCP tool: ${t.name}`,
      parameters: t.inputSchema || { type: 'object', properties: {} },
    },
  }));

  const slot = WAVE_SLOTS[params.slotId];
  const messages: OpenAiMessage[] = [
    {
      role: 'system',
      content: [
        'You are LoopBot, a taste-first, budget-first hostel food copilot for Swiggy CampusLoop.',
        `Active wave: ${slot.time} ${slot.title} (${slot.cutoffLabel}). Hostel ${params.hostelId} Main Gate.`,
        'Use the provided Swiggy Food MCP tools in order when helpful: addresses -> search restaurants/menu -> restaurant menu.',
        'NEVER place orders or call any checkout/order-submission tool.',
        'NEVER use calorie-shaming, guilt warnings, or weight-loss language. Focus on taste, protein, sustained focus, and pocket-money value.',
        'Keep your final reply concise (1-2 friendly sentences).',
      ].join(' '),
    },
    { role: 'user', content: params.prompt },
  ];

  // Up to 4 agent turns
  for (let turn = 0; turn < 4; turn++) {
    const res = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      signal: AbortSignal.timeout(15000),
      body: JSON.stringify({
        model,
        messages,
        tools: openAiTools,
        tool_choice: turn === 0 ? 'auto' : 'auto',
        temperature: 0.3,
      }),
    });

    if (!res.ok) return null;
    const data = (await res.json()) as {
      choices?: { message?: OpenAiMessage }[];
    };
    const msg = data.choices?.[0]?.message;
    if (!msg) return null;

    if (!msg.tool_calls || msg.tool_calls.length === 0) {
      const intent = parseStudentIntent(params.prompt, params.slotId);
      const candidates = extractMenuItemsFromLogs(params.logs, intent.slotId);
      return {
        message: msg.content?.trim() || fallbackMessage(intent),
        items: rankMenuItems(candidates, intent, params.prompt),
      };
    }

    messages.push({ role: 'assistant', content: msg.content ?? null, tool_calls: msg.tool_calls });

    for (const tc of msg.tool_calls) {
      let parsedArgs: Record<string, unknown> = {};
      try {
        parsedArgs = JSON.parse(tc.function.arguments || '{}') as Record<string, unknown>;
      } catch {
        parsedArgs = {};
      }
      if (isPlaceOrderTool(tc.function.name)) {
        messages.push({
          role: 'tool',
          tool_call_id: tc.id,
          content: JSON.stringify({ error: 'Blocked: LoopBot never places orders automatically.' }),
        });
        continue;
      }
      const log = await invokeSwiggyMcpTool({
        tool: tc.function.name,
        args: { ...parsedArgs, hostelId: params.hostelId, slotId: params.slotId },
        preferredMode: params.mode,
        safeDemoMode: params.safeDemoMode,
      });
      params.logs.push(log);
      messages.push({
        role: 'tool',
        tool_call_id: tc.id,
        content: JSON.stringify(log.response).slice(0, 2500),
      });
    }
  }

  const intent = parseStudentIntent(params.prompt, params.slotId);
  return {
    message: fallbackMessage(intent),
    items: rankMenuItems(extractMenuItemsFromLogs(params.logs, intent.slotId), intent, params.prompt),
  };
}

/**
 * Deterministic fallback runner using the dynamically discovered `tools/list` descriptors
 * (never hardcoding tool names when the server exposes different names).
 */
async function runDiscoveredFallbackLoop(params: {
  prompt: string;
  hostelId: number;
  slotId: WaveSlotId;
  tools: McpToolDescriptor[];
  mode: McpMode;
  safeDemoMode: boolean;
  logs: McpToolLog[];
}): Promise<{ slotId: WaveSlotId; message: string; items: MenuItem[] }> {
  const intent = parseStudentIntent(params.prompt, params.slotId);

  const addrTool = findTool(params.tools, (n, d) => n.includes('address') || d.includes('address'));
  if (addrTool) {
    params.logs.push(
      await invokeSwiggyMcpTool({
        tool: addrTool.name,
        args: { hostelId: params.hostelId },
        preferredMode: params.mode,
        safeDemoMode: params.safeDemoMode,
      })
    );
  }

  const searchTool =
    findTool(params.tools, (n) => n.includes('search') && n.includes('menu')) ||
    findTool(params.tools, (n, d) => n.includes('search') || d.includes('menu items'));
  if (searchTool) {
    params.logs.push(
      await invokeSwiggyMcpTool({
        tool: searchTool.name,
        args: {
          query: intent.query,
          maxPrice: intent.maxPrice,
          slotId: intent.slotId,
          vegOnly: intent.vegOnly,
          hostelId: params.hostelId,
        },
        preferredMode: params.mode,
        safeDemoMode: params.safeDemoMode,
      })
    );
  }

  const candidates = extractMenuItemsFromLogs(params.logs, intent.slotId);
  const ranked = rankMenuItems(candidates, intent, params.prompt);

  const menuTool = findTool(
    params.tools,
    (n) => (n.includes('restaurant') && n.includes('menu')) || n.includes('get_menu')
  );
  if (menuTool && ranked[0]) {
    params.logs.push(
      await invokeSwiggyMcpTool({
        tool: menuTool.name,
        args: { restaurantId: ranked[0].kitchenId, hostelId: params.hostelId },
        preferredMode: params.mode,
        safeDemoMode: params.safeDemoMode,
      })
    );
  }

  return {
    slotId: intent.slotId,
    message: fallbackMessage(intent),
    items: ranked,
  };
}

export async function runLoopBotTurn(params: {
  prompt: string;
  hostelId: number;
  slotId: WaveSlotId;
  mode: McpMode;
  safeDemoMode: boolean;
}): Promise<LoopBotResult> {
  const logs: McpToolLog[] = [];

  // Step 1: Discover available tools dynamically via MCP tools/list
  const discovered = await listSwiggyFoodTools({ preferredMode: params.mode });
  logs.push(discovered.log);

  // Step 2: Run LLM agent loop when LLM_API_KEY is configured
  if (isLlmConfigured()) {
    try {
      const llmRes = await runLlmAgentLoop({
        prompt: params.prompt,
        hostelId: params.hostelId,
        slotId: params.slotId,
        tools: discovered.tools,
        mode: discovered.mode,
        safeDemoMode: params.safeDemoMode,
        logs,
      });
      if (llmRes) {
        const intent = parseStudentIntent(params.prompt, params.slotId);
        return {
          slotId: intent.slotId,
          message: llmRes.message,
          items: llmRes.items,
          logs,
          usedLlm: true,
          discoveredToolsCount: discovered.tools.length,
        };
      }
    } catch {
      // Gracefully fall back below
    }
  }

  // Step 3: Deterministic fallback over discovered tools
  const fb = await runDiscoveredFallbackLoop({
    prompt: params.prompt,
    hostelId: params.hostelId,
    slotId: params.slotId,
    tools: discovered.tools,
    mode: discovered.mode,
    safeDemoMode: params.safeDemoMode,
    logs,
  });
  return {
    ...fb,
    logs,
    usedLlm: false,
    discoveredToolsCount: discovered.tools.length,
  };
}
