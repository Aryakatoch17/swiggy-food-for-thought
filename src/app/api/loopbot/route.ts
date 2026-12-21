import { NextRequest, NextResponse } from 'next/server';
import { parseStudentIntent } from '@/lib/intent-parser';
import { invokeSwiggyMcpTool } from '@/lib/mcp-client';
import type { McpMode, WaveSlotId } from '@/lib/types';

export async function POST(req: NextRequest) {
  const body = (await req.json()) as {
    prompt: string;
    hostelId?: number;
    slotId?: WaveSlotId;
    mode?: McpMode;
    safeDemoLock?: boolean;
  };
  const hostelId = Number(body.hostelId ?? 7);
  const intent = parseStudentIntent(body.prompt || '', body.slotId ?? 'night-2245');

  const s1 = await invokeSwiggyMcpTool({ tool: 'get_addresses', args: { hostelId }, preferredMode: body.mode, safeDemoLock: body.safeDemoLock });
  const s2 = await invokeSwiggyMcpTool({ tool: 'search_menu', args: { query: intent.query, maxPrice: intent.maxPrice, slotId: intent.slotId, hostelId }, preferredMode: body.mode, safeDemoLock: body.safeDemoLock });
  const s3 = await invokeSwiggyMcpTool({ tool: 'get_restaurant_menu', args: { restaurantId: intent.items[0]?.kitchenId ?? 'roll-mafia' }, preferredMode: body.mode, safeDemoLock: body.safeDemoLock });

  return NextResponse.json({
    slotId: intent.slotId,
    message: intent.message,
    items: intent.items,
    logs: [s1, s2, s3],
  });
}
