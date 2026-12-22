import { NextRequest, NextResponse } from 'next/server';
import { invokeSwiggyMcpTool } from '@/lib/mcp-client';
import type { McpMode } from '@/lib/types';

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      tool?: string;
      args?: Record<string, unknown>;
      mode?: McpMode;
      safeDemoMode?: boolean;
      cartTotalInr?: number;
    };
    if (!body.tool || typeof body.tool !== 'string') {
      return NextResponse.json({ error: 'Missing MCP tool name.' }, { status: 400 });
    }
    const log = await invokeSwiggyMcpTool({
      tool: body.tool,
      args: body.args,
      preferredMode: body.mode,
      safeDemoMode: body.safeDemoMode,
      cartTotalInr: body.cartTotalInr,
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
