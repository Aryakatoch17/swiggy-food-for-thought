import { NextRequest, NextResponse } from 'next/server';
import { runLoopBotTurn } from '@/lib/loopbot-agent';
import type { McpMode, WaveSlotId } from '@/lib/types';

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      prompt?: string;
      hostelId?: number;
      slotId?: WaveSlotId;
      mode?: McpMode;
      safeDemoMode?: boolean;
    };
    const prompt = (body.prompt ?? '').trim();
    if (!prompt) {
      return NextResponse.json({ error: 'Please enter a food request.' }, { status: 400 });
    }
    const result = await runLoopBotTurn({
      prompt,
      hostelId: Number(body.hostelId ?? 5),
      slotId: body.slotId ?? 'night-2245',
      mode: body.mode ?? 'simulated',
      safeDemoMode: body.safeDemoMode !== false,
    });
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'LoopBot request failed.' },
      { status: 500 }
    );
  }
}
