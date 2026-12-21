import crypto from 'crypto';
import { validateMcpCartCap } from './economics';
import { buildSimulatedMcpResponse } from './mcp-replay';
import type { McpMode, McpToolLog } from './types';

const DEFAULT_SWIGGY_MCP_URL = 'https://mcp.swiggy.com/food';

interface StoredSession {
  accessToken: string;
  expiresAt: string;
}

const g = globalThis as unknown as {
  __clSession?: StoredSession | null;
  __clPkce?: Map<string, string>;
};

export function getSwiggyMcpUrl() {
  return process.env.SWIGGY_MCP_URL || DEFAULT_SWIGGY_MCP_URL;
}

export function getOAuthSession() {
  return g.__clSession ?? null;
}

export function setOAuthSession(session: StoredSession | null) {
  g.__clSession = session;
}

export function buildOAuthAuthorizeUrl(origin: string) {
  const verifier = crypto.randomBytes(32).toString('base64url');
  const challenge = crypto.createHash('sha256').update(verifier).digest('base64url');
  const state = crypto.randomBytes(12).toString('hex');
  if (!g.__clPkce) g.__clPkce = new Map();
  g.__clPkce.set(state, verifier);

  const url = new URL(process.env.SWIGGY_OAUTH_AUTHORIZE_URL || 'https://mcp.swiggy.com/oauth/authorize');
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('client_id', process.env.SWIGGY_OAUTH_CLIENT_ID || 'campusloop-waves-demo');
  url.searchParams.set('redirect_uri', `${origin}/api/mcp/auth/callback`);
  url.searchParams.set('scope', 'food:read food:cart food:orders');
  url.searchParams.set('state', state);
  url.searchParams.set('code_challenge', challenge);
  url.searchParams.set('code_challenge_method', 'S256');
  return url.toString();
}

export function consumePkceVerifier(state: string) {
  const v = g.__clPkce?.get(state) ?? null;
  if (v) g.__clPkce?.delete(state);
  return v;
}

export function parseMcpToolResult(result: Record<string, unknown>): {
  payload: Record<string, unknown>;
  source: 'structuredContent' | 'content[0].text';
} {
  if (result && typeof result.structuredContent === 'object' && result.structuredContent !== null) {
    return { payload: result.structuredContent as Record<string, unknown>, source: 'structuredContent' };
  }
  const content = Array.isArray(result?.content) ? result.content : [];
  const text = content[0] && typeof content[0] === 'object' && 'text' in content[0]
    ? String((content[0] as { text?: unknown }).text ?? '')
    : '';
  if (text) {
    try {
      return { payload: JSON.parse(text), source: 'content[0].text' };
    } catch {
      return { payload: { text }, source: 'content[0].text' };
    }
  }
  return { payload: result ?? {}, source: 'structuredContent' };
}

export async function invokeSwiggyMcpTool(opts: {
  tool: string;
  args?: Record<string, unknown>;
  preferredMode?: McpMode;
  safeDemoLock?: boolean;
  cartTotalInr?: number;
}): Promise<McpToolLog> {
  const started = Date.now();
  const id = `mcp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const args = opts.args ?? {};
  const mode: McpMode = opts.preferredMode === 'live' ? 'live' : 'simulated';

  if (opts.tool === 'place_food_order' && opts.safeDemoLock !== false) {
    const sim = buildSimulatedMcpResponse('place_food_order', args);
    return {
      id,
      timestamp: new Date().toISOString(),
      tool: opts.tool,
      mode: 'simulated',
      status: 200,
      latencyMs: 14,
      request: { jsonrpc: '2.0', method: 'tools/call', params: { name: opts.tool, arguments: args } },
      response: sim.structuredContent,
      source: 'replay',
      note: 'Safe-Demo Lock blocked live order.',
    };
  }

  if ((opts.tool === 'update_food_cart' || opts.tool === 'place_food_order') && typeof opts.cartTotalInr === 'number') {
    const check = validateMcpCartCap(opts.cartTotalInr);
    if (!check.allowed) {
      return {
        id,
        timestamp: new Date().toISOString(),
        tool: opts.tool,
        mode,
        status: 422,
        latencyMs: 9,
        request: { jsonrpc: '2.0', method: 'tools/call', params: { name: opts.tool, arguments: args } },
        response: { error: 'MCP_CART_CAP_EXCEEDED', ...check },
        source: 'replay',
        error: check.reason,
      };
    }
  }

  const session = getOAuthSession();
  const rpcBody = { jsonrpc: '2.0', id, method: 'tools/call', params: { name: opts.tool, arguments: args } };

  if (mode === 'live' && session?.accessToken) {
    try {
      const res = await fetch(getSwiggyMcpUrl(), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json, text/event-stream',
          Authorization: `Bearer ${session.accessToken}`,
        },
        body: JSON.stringify(rpcBody),
      });
      if (res.ok) {
        const json = (await res.json()) as Record<string, unknown>;
        const parsed = parseMcpToolResult((json.result as Record<string, unknown>) ?? json);
        return {
          id,
          timestamp: new Date().toISOString(),
          tool: opts.tool,
          mode: 'live',
          status: res.status,
          latencyMs: Math.max(12, Date.now() - started),
          request: rpcBody,
          response: parsed.payload,
          source: parsed.source,
        };
      }
    } catch {
      // Auto-fallback to replay below
    }
  }

  const sim = buildSimulatedMcpResponse(opts.tool, args);
  return {
    id,
    timestamp: new Date().toISOString(),
    tool: opts.tool,
    mode: 'simulated',
    status: 200,
    latencyMs: 36 + Math.floor(Math.random() * 64),
    request: rpcBody,
    response: sim.structuredContent,
    source: 'replay',
    note: mode === 'live' ? 'Auto-fallback (no OAuth token).' : undefined,
  };
}
