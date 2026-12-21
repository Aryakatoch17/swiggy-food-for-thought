import { NextResponse } from 'next/server';
import { ANCHOR_KITCHENS, HOSTELS, WAVE_SLOTS, createInitialWavePools } from '@/lib/seed-data';

export async function GET() {
  return NextResponse.json({
    slots: WAVE_SLOTS,
    hostels: HOSTELS,
    anchorKitchens: ANCHOR_KITCHENS,
    pools: createInitialWavePools(),
  });
}
