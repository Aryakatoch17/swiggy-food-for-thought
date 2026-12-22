import { NextRequest, NextResponse } from 'next/server';
import { invokeSwiggyMcpTool } from '@/lib/mcp-client';
import type { McpMode } from '@/lib/types';

export async function POST(req: NextRequest) {
  let body: {
    tool?: string;
    args?: Record<string, unknown>;
    mode?: McpMode;
    safeDemoMode?: boolean;
    cartTotalInr?: number;
  };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }
  try {
    if (!body?.tool || typeof body.tool !== 'string' || !body.tool.trim()) {
      return NextResponse.json({ error: 'Missing MCP tool name.' }, { status: 400 });
    }
    const log = await invokeSwiggyMcpTool({
      tool: body.tool.trim(),
      args: body.args && typeof body.args === 'object' ? body.args : {},
      preferredMode: body.mode,
      safeDemoMode: body.safeDemoMode,
      cartTotalInr:
        typeof body.cartTotalInr === 'number' && Number.isFinite(body.cartTotalInr)
          ? body.cartTotalInr
          : undefined,
    });
    const httpStatus = log.status === 422 ? 422 : log.status >= 500 ? log.status : 200;
    return NextResponse.json(log, { status: httpStatus });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'MCP invocation failed.' },
      { status: 500 }
    );
  }
}
