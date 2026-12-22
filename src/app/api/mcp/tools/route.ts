import { NextRequest, NextResponse } from 'next/server';
import { listSwiggyFoodTools } from '@/lib/mcp-client';
import type { McpMode } from '@/lib/types';

export async function GET(req: NextRequest) {
  try {
    const modeParam = req.nextUrl.searchParams.get('mode');
    const preferredMode: McpMode | undefined =
      modeParam === 'live' || modeParam === 'simulated' ? modeParam : undefined;
    const result = await listSwiggyFoodTools({ preferredMode });
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to list MCP tools.' },
      { status: 500 }
    );
  }
}
