import { NextRequest, NextResponse } from 'next/server';
import { runLoopBotTurn } from '@/lib/loopbot-agent';
import { WAVE_SLOT_ORDER } from '@/lib/seed-data';
import type { McpMode, WaveSlotId } from '@/lib/types';

export async function POST(req: NextRequest) {
  let body: {
    prompt?: string;
    hostelId?: number;
    slotId?: WaveSlotId;
    mode?: McpMode;
    safeDemoMode?: boolean;
  };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }
  try {
    const prompt = typeof body?.prompt === 'string' ? body.prompt.trim() : '';
    if (!prompt) {
      return NextResponse.json({ error: 'Please enter a food request.' }, { status: 400 });
    }
    const slotId: WaveSlotId =
      body.slotId && WAVE_SLOT_ORDER.includes(body.slotId) ? body.slotId : 'night-2245';
    const rawHostel = Number(body.hostelId ?? 5);
    const hostelId = Number.isInteger(rawHostel) && rawHostel >= 1 && rawHostel <= 8 ? rawHostel : 5;
    const result = await runLoopBotTurn({
      prompt,
      hostelId,
      slotId,
      mode: body.mode === 'live' ? 'live' : 'simulated',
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
