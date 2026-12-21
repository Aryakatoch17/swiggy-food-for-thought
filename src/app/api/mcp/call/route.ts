import { NextRequest, NextResponse } from 'next/server';
import { invokeSwiggyMcpTool } from '@/lib/mcp-client';
import type { McpMode } from '@/lib/types';

export async function POST(req: NextRequest) {
  const body = (await req.json()) as {
    tool: string;
    args?: Record<string, unknown>;
    mode?: McpMode;
    safeDemoLock?: boolean;
    cartTotalInr?: number;
  };
  const log = await invokeSwiggyMcpTool({
    tool: body.tool,
    args: body.args,
    preferredMode: body.mode,
    safeDemoLock: body.safeDemoLock,
    cartTotalInr: body.cartTotalInr,
  });
  return NextResponse.json(log, { status: log.status === 422 ? 422 : 200 });
}
