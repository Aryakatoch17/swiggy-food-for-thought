import crypto from 'crypto';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { validateMcpCartCap } from './economics';
import { buildSimulatedMcpResponse, MOCK_FOOD_TOOLS } from './mcp-replay';
import type { McpMode, McpToolDescriptor, McpToolLog } from './types';

export const FOOD_MCP_SERVER_PATH = '/food' as const;
const DEFAULT_SWIGGY_FOOD_MCP_URL = 'https://mcp.swiggy.com/food';
const MAX_TRUNCATED_CHARS = 480;

interface StoredSession {
  accessToken: string;
  refreshToken?: string;
  expiresAt: string;
  clientId?: string;
  tokenEndpoint?: string;
  authorizationEndpoint?: string;
}

interface PkceEntry {
  verifier: string;
  clientId: string;
  tokenEndpoint: string;
  createdAt: number;
}

const g = globalThis as unknown as {
  __clFoodSession?: StoredSession | null;
  __clFoodPkce?: Map<string, PkceEntry>;
  __clDiscoveredTools?: { tools: McpToolDescriptor[]; mode: McpMode; fetchedAt: number } | null;
};

export function getSwiggyFoodMcpUrl(): string {
  return process.env.SWIGGY_MCP_URL || DEFAULT_SWIGGY_FOOD_MCP_URL;
}

export function isMockEnvEnabled(): boolean {
  const val = process.env.USE_MOCK_MCP;
  if (val === undefined || val === '') return true;
  return val.toLowerCase() === 'true' || val === '1';
}

export function isLlmConfigured(): boolean {
  return Boolean(process.env.LLM_API_KEY && process.env.LLM_API_KEY.trim().length > 0);
}

export function getLlmModel(): string | null {
  if (!isLlmConfigured()) return null;
  return process.env.LLM_MODEL || 'gpt-4o-mini';
}

const PKCE_TTL_MS = 10 * 60 * 1000;

export function getOAuthSession(): StoredSession | null {
  const s = g.__clFoodSession ?? null;
  if (!s) return null;
  const expiresMs = Date.parse(s.expiresAt);
  if (Number.isFinite(expiresMs) && Date.now() >= expiresMs) {
    g.__clFoodSession = null;
    g.__clDiscoveredTools = null;
    return null;
  }
  return s;
}

export function setOAuthSession(session: StoredSession | null) {
  g.__clFoodSession = session;
  g.__clDiscoveredTools = null;
}

export function resolveEffectiveMode(preferredMode?: McpMode): McpMode {
  if (isMockEnvEnabled()) return 'simulated';
  if (preferredMode === 'simulated') return 'simulated';
  return 'live';
}

/**
 * Truncate JSON response cleanly for the MCP Inspector drawer.
 */
export function truncateJson(payload: unknown, maxChars = MAX_TRUNCATED_CHARS): string {
  try {
    const raw = JSON.stringify(payload, null, 2);
    if (raw.length <= maxChars) return raw;
    return `${raw.slice(0, maxChars)}\n… (truncated, ${raw.length} chars total)`;
  } catch {
    return String(payload).slice(0, maxChars);
  }
}

/**
 * Discover OAuth 2.1 authorization server metadata from Swiggy MCP
 * (`/.well-known/oauth-protected-resource` → `/.well-known/oauth-authorization-server`).
 * Falls back cleanly to env vars / documented defaults.
 */
async function discoverOAuthMetadata(): Promise<{
  authorizationEndpoint: string;
  tokenEndpoint: string;
  registrationEndpoint?: string;
  scopesSupported?: string[];
}> {
  const mcpUrl = new URL(getSwiggyFoodMcpUrl());
  const origin = mcpUrl.origin;

  const fallbackAuth =
    process.env.SWIGGY_OAUTH_AUTHORIZE_URL || `${origin}/auth/authorize`;
  const fallbackToken =
    process.env.SWIGGY_OAUTH_TOKEN_URL || `${origin}/auth/token`;
  const fallbackReg = `${origin}/auth/register`;

  // Try RFC 8414 origin-level metadata FIRST (Swiggy serves it at `/.well-known/oauth-authorization-server`),
  // then fall back to protected-resource authorization_servers URLs if needed.
  const candidateUrls: string[] = [`${origin}/.well-known/oauth-authorization-server`];

  try {
    const prRes = await fetch(`${origin}/.well-known/oauth-protected-resource`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(8000),
    });
    if (prRes.ok) {
      const pr = (await prRes.json()) as { authorization_servers?: string[] };
      if (Array.isArray(pr.authorization_servers)) {
        for (const asUrl of pr.authorization_servers) {
          try {
            const parsed = new URL(asUrl);
            const rootMeta = `${parsed.origin}/.well-known/oauth-authorization-server`;
            if (!candidateUrls.includes(rootMeta)) candidateUrls.push(rootMeta);
          } catch {
            // ignore malformed URL
          }
        }
      }
    }
  } catch {
    // ignore protected-resource fetch errors
  }

  for (const metaUrl of candidateUrls) {
    try {
      const asRes = await fetch(metaUrl, {
        cache: 'no-store',
        signal: AbortSignal.timeout(8000),
      });
      if (asRes.ok) {
        const meta = (await asRes.json()) as {
          authorization_endpoint?: string;
          token_endpoint?: string;
          registration_endpoint?: string;
          scopes_supported?: string[];
        };
        return {
          authorizationEndpoint: meta.authorization_endpoint || fallbackAuth,
          tokenEndpoint: meta.token_endpoint || fallbackToken,
          registrationEndpoint: meta.registration_endpoint || fallbackReg,
          scopesSupported: meta.scopes_supported,
        };
      }
    } catch {
      // try next candidate
    }
  }

  return {
    authorizationEndpoint: fallbackAuth,
    tokenEndpoint: fallbackToken,
    registrationEndpoint: fallbackReg,
    scopesSupported: ['mcp:tools', 'mcp:resources', 'mcp:prompts'],
  };
}

export async function buildOAuthAuthorizeUrl(origin: string): Promise<string> {
  const meta = await discoverOAuthMetadata();
  const redirectUri = `${origin}/api/mcp/auth/callback`;
  let clientId = process.env.SWIGGY_OAUTH_CLIENT_ID || '';

  // Attempt Dynamic Client Registration (RFC 7591) if no static client ID is set
  if (!clientId && meta.registrationEndpoint) {
    try {
      const regRes = await fetch(meta.registrationEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(8000),
        body: JSON.stringify({
          client_name: 'Swiggy CampusLoop Demo',
          redirect_uris: [redirectUri],
          grant_types: ['authorization_code', 'refresh_token'],
          response_types: ['code'],
          token_endpoint_auth_method: 'none',
        }),
      });
      if (regRes.ok) {
        const reg = (await regRes.json()) as { client_id?: string };
        if (reg.client_id) clientId = reg.client_id;
      }
    } catch {
      // Fallback below
    }
  }

  if (!clientId) {
    clientId = 'swiggy-mcp';
  }

  const verifier = crypto.randomBytes(32).toString('base64url');
  const challenge = crypto.createHash('sha256').update(verifier).digest('base64url');
  const state = crypto.randomBytes(16).toString('hex');

  if (!g.__clFoodPkce) g.__clFoodPkce = new Map();
  // Prune expired PKCE entries (> 10 minutes old)
  const now = Date.now();
  for (const [k, v] of g.__clFoodPkce.entries()) {
    if (now - v.createdAt > PKCE_TTL_MS) g.__clFoodPkce.delete(k);
  }
  g.__clFoodPkce.set(state, {
    verifier,
    clientId,
    tokenEndpoint: meta.tokenEndpoint,
    createdAt: now,
  });

  const defaultScope = meta.scopesSupported?.length
    ? meta.scopesSupported.join(' ')
    : 'mcp:tools mcp:resources mcp:prompts';

  const url = new URL(meta.authorizationEndpoint);
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('client_id', clientId);
  url.searchParams.set('redirect_uri', redirectUri);
  url.searchParams.set('scope', process.env.SWIGGY_OAUTH_SCOPE || defaultScope);
  url.searchParams.set('state', state);
  url.searchParams.set('code_challenge', challenge);
  url.searchParams.set('code_challenge_method', 'S256');
  return url.toString();
}

export function consumePkceEntry(state: string): PkceEntry | null {
  const entry = g.__clFoodPkce?.get(state) ?? null;
  if (entry) g.__clFoodPkce?.delete(state);
  if (entry && Date.now() - entry.createdAt > PKCE_TTL_MS) return null;
  return entry;
}

/**
 * Parse MCP CallToolResult strictly per spec:
 * 1) Read from `structuredContent` if present
 * 2) Otherwise parse JSON from `content[0].text`
 */
export function parseMcpToolResult(result: Record<string, unknown>): {
  payload: Record<string, unknown>;
  source: 'structuredContent' | 'content[0].text';
} {
  if (
    result &&
    typeof result.structuredContent === 'object' &&
    result.structuredContent !== null &&
    !Array.isArray(result.structuredContent)
  ) {
    return {
      payload: result.structuredContent as Record<string, unknown>,
      source: 'structuredContent',
    };
  }
  const content = Array.isArray(result?.content) ? result.content : [];
  const first = content[0];
  const text =
    first && typeof first === 'object' && 'text' in first
      ? String((first as { text?: unknown }).text ?? '')
      : '';
  if (text) {
    try {
      const parsed = JSON.parse(text);
      return {
        payload:
          typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)
            ? (parsed as Record<string, unknown>)
            : { value: parsed },
        source: 'content[0].text',
      };
    } catch {
      return { payload: { text }, source: 'content[0].text' };
    }
  }
  return { payload: result ?? {}, source: 'structuredContent' };
}

/**
 * Connect a fresh @modelcontextprotocol/sdk Client over Streamable HTTP
 * to the /food MCP server. Never retries order/checkout operations.
 */
async function withLiveFoodMcpClient<T>(
  accessToken: string,
  fn: (client: Client) => Promise<T>
): Promise<T> {
  const client = new Client(
    { name: 'swiggy-campusloop', version: '2.0.0' },
    { capabilities: {} }
  );
  const transport = new StreamableHTTPClientTransport(new URL(getSwiggyFoodMcpUrl()), {
    requestInit: {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
  });
  try {
    await client.connect(transport);
    return await fn(client);
  } finally {
    await client.close().catch(() => {});
  }
}

export function isPlaceOrderTool(toolName: string): boolean {
  const lower = toolName.toLowerCase();
  return (
    lower.includes('place') && lower.includes('order')
  ) || lower === 'checkout_order' || lower === 'submit_order';
}

export function isCartMutationTool(toolName: string): boolean {
  const lower = toolName.toLowerCase();
  return lower.includes('update') && lower.includes('cart');
}

/**
 * Discover available tools at runtime via MCP `tools/list`.
 * In mock mode (USE_MOCK_MCP=true or no OAuth session), returns the fixture
 * tool list behind the exact same interface so the agent loop stays identical.
 */
export async function listSwiggyFoodTools(opts?: {
  preferredMode?: McpMode;
  forceRefresh?: boolean;
}): Promise<{
  tools: McpToolDescriptor[];
  mode: McpMode;
  log: McpToolLog;
}> {
  const started = Date.now();
  const id = `mcp-list-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const effectiveMode = resolveEffectiveMode(opts?.preferredMode);
  const session = getOAuthSession();

  if (effectiveMode === 'live' && session?.accessToken) {
    try {
      const liveTools = await withLiveFoodMcpClient(session.accessToken, async (client) => {
        const res = await client.listTools();
        return (res.tools ?? []).map((t) => ({
          name: t.name,
          description: t.description ?? '',
          inputSchema: (t.inputSchema as Record<string, unknown>) ?? { type: 'object', properties: {} },
        }));
      });
      g.__clDiscoveredTools = { tools: liveTools, mode: 'live', fetchedAt: Date.now() };
      const payload = { count: liveTools.length, tools: liveTools.map((t) => t.name) };
      return {
        tools: liveTools,
        mode: 'live',
        log: {
          id,
          timestamp: new Date().toISOString(),
          server: FOOD_MCP_SERVER_PATH,
          tool: 'tools/list',
          mode: 'live',
          status: 200,
          latencyMs: Math.max(12, Date.now() - started),
          args: {},
          request: { jsonrpc: '2.0', method: 'tools/list', params: {} },
          response: payload,
          truncatedResponse: truncateJson(payload),
          source: 'structuredContent',
        },
      };
    } catch (err) {
      const payload = {
        count: MOCK_FOOD_TOOLS.length,
        tools: MOCK_FOOD_TOOLS.map((t) => t.name),
        fallbackReason: err instanceof Error ? err.message : 'Live tools/list failed',
      };
      return {
        tools: MOCK_FOOD_TOOLS,
        mode: 'simulated',
        log: {
          id,
          timestamp: new Date().toISOString(),
          server: FOOD_MCP_SERVER_PATH,
          tool: 'tools/list',
          mode: 'simulated',
          status: 200,
          latencyMs: Math.max(8, Date.now() - started),
          args: {},
          request: { jsonrpc: '2.0', method: 'tools/list', params: {} },
          response: payload,
          truncatedResponse: truncateJson(payload),
          source: 'fixture',
          note: 'Live tools/list failed — honestly showing SIMULATED fixture tools.',
          error: err instanceof Error ? err.message : 'Live MCP unreachable',
        },
      };
    }
  }

  const payload = {
    count: MOCK_FOOD_TOOLS.length,
    tools: MOCK_FOOD_TOOLS.map((t) => t.name),
  };
  return {
    tools: MOCK_FOOD_TOOLS,
    mode: 'simulated',
    log: {
      id,
      timestamp: new Date().toISOString(),
      server: FOOD_MCP_SERVER_PATH,
      tool: 'tools/list',
      mode: 'simulated',
      status: 200,
      latencyMs: 18 + Math.floor(Math.random() * 24),
      args: {},
      request: { jsonrpc: '2.0', method: 'tools/list', params: {} },
      response: payload,
      truncatedResponse: truncateJson(payload),
      source: 'fixture',
      note:
        effectiveMode === 'live'
          ? 'No OAuth session connected — running SIMULATED fixtures.'
          : 'USE_MOCK_MCP enabled — running SIMULATED fixtures.',
    },
  };
}

/**
 * Invoke a Swiggy /food MCP tool (either live via @modelcontextprotocol/sdk
 * StreamableHTTPClientTransport or via /fixtures mock adapter).
 *
 * Safety invariants:
 * - When `safeDemoMode !== false`, NEVER calls any place-order tool.
 * - Enforces ₹1,000 MCP v1 cart cap on cart mutation / place-order calls.
 * - NEVER retries or auto-repeats any order/checkout call.
 */
export async function invokeSwiggyMcpTool(opts: {
  tool: string;
  args?: Record<string, unknown>;
  preferredMode?: McpMode;
  safeDemoMode?: boolean;
  cartTotalInr?: number;
}): Promise<McpToolLog> {
  const started = Date.now();
  const id = `mcp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const args = opts.args ?? {};
  const rpcBody = {
    jsonrpc: '2.0',
    id,
    method: 'tools/call',
    params: { name: opts.tool, arguments: args },
  };
  const effectiveMode = resolveEffectiveMode(opts.preferredMode);

  // Hard Safety Gate: never call a real place-order tool when Safe Demo Mode is ON
  if (isPlaceOrderTool(opts.tool) && opts.safeDemoMode !== false) {
    const sim = buildSimulatedMcpResponse('place_food_order', args);
    return {
      id,
      timestamp: new Date().toISOString(),
      server: FOOD_MCP_SERVER_PATH,
      tool: opts.tool,
      mode: 'simulated',
      status: 200,
      latencyMs: 14,
      args,
      request: rpcBody,
      response: sim.structuredContent,
      truncatedResponse: truncateJson(sim.structuredContent),
      source: 'fixture',
      note: 'Safe Demo Mode ON — live place-order call blocked; simulated success returned.',
    };
  }

  // Enforce ₹1,000 MCP cart cap
  if (
    (isCartMutationTool(opts.tool) || isPlaceOrderTool(opts.tool)) &&
    typeof opts.cartTotalInr === 'number'
  ) {
    const check = validateMcpCartCap(opts.cartTotalInr);
    if (!check.allowed) {
      const errPayload = { error: 'MCP_CART_CAP_EXCEEDED', ...check };
      return {
        id,
        timestamp: new Date().toISOString(),
        server: FOOD_MCP_SERVER_PATH,
        tool: opts.tool,
        mode: effectiveMode,
        status: 422,
        latencyMs: 6,
        args,
        request: rpcBody,
        response: errPayload,
        truncatedResponse: truncateJson(errPayload),
        source: 'fixture',
        error: check.reason,
      };
    }
  }

  const session = getOAuthSession();

  // Live MCP execution (single attempt — NEVER retry order/checkout calls)
  if (effectiveMode === 'live' && session?.accessToken) {
    try {
      const rawResult = await withLiveFoodMcpClient(session.accessToken, async (client) => {
        return (await client.callTool({
          name: opts.tool,
          arguments: args,
        })) as Record<string, unknown>;
      });
      const parsed = parseMcpToolResult(rawResult);
      const isErr = Boolean(rawResult?.isError);
      return {
        id,
        timestamp: new Date().toISOString(),
        server: FOOD_MCP_SERVER_PATH,
        tool: opts.tool,
        mode: 'live',
        status: isErr ? 500 : 200,
        latencyMs: Math.max(12, Date.now() - started),
        args,
        request: rpcBody,
        response: parsed.payload,
        truncatedResponse: truncateJson(parsed.payload),
        source: parsed.source,
        error: isErr ? String(parsed.payload.text ?? parsed.payload.error ?? 'MCP tool returned error') : undefined,
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Live MCP call failed';
      // NEVER silently retry or fake success on a live place-order call
      if (isPlaceOrderTool(opts.tool)) {
        const errPayload = { error: 'LIVE_ORDER_CALL_FAILED', message: msg, retried: false };
        return {
          id,
          timestamp: new Date().toISOString(),
          server: FOOD_MCP_SERVER_PATH,
          tool: opts.tool,
          mode: 'live',
          status: 502,
          latencyMs: Math.max(12, Date.now() - started),
          args,
          request: rpcBody,
          response: errPayload,
          truncatedResponse: truncateJson(errPayload),
          source: 'structuredContent',
          error: `${msg} (not retried for safety)`,
        };
      }
      // For read/discovery calls, fall back honestly with SIMULATED badge and visible error note
      const sim = buildSimulatedMcpResponse(opts.tool, args);
      return {
        id,
        timestamp: new Date().toISOString(),
        server: FOOD_MCP_SERVER_PATH,
        tool: opts.tool,
        mode: 'simulated',
        status: 200,
        latencyMs: Math.max(12, Date.now() - started),
        args,
        request: rpcBody,
        response: sim.structuredContent,
        truncatedResponse: truncateJson(sim.structuredContent),
        source: 'fixture',
        note: `Live call failed (${msg}) — showing SIMULATED fixture fallback.`,
      };
    }
  }

  // Mock / Fixture adapter path
  const sim = buildSimulatedMcpResponse(opts.tool, args);
  return {
    id,
    timestamp: new Date().toISOString(),
    server: FOOD_MCP_SERVER_PATH,
    tool: opts.tool,
    mode: 'simulated',
    status: 200,
    latencyMs: 28 + Math.floor(Math.random() * 52),
    args,
    request: rpcBody,
    response: sim.structuredContent,
    truncatedResponse: truncateJson(sim.structuredContent),
    source: 'fixture',
    note:
      effectiveMode === 'live'
        ? 'No OAuth token connected — SIMULATED fixture used.'
        : 'USE_MOCK_MCP=true — SIMULATED fixture used.',
  };
}
