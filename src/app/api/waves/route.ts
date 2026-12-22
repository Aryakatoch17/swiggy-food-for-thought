import { NextResponse } from 'next/server';
import {
  ANCHOR_KITCHENS,
  createInitialWavePools,
  DEFAULT_HOSTEL_ID,
  HOSTELS,
  PHASE2_COLAB_VOTE,
  PHASE2_SQUAD_XP,
  WAVE_SLOTS,
  WAVE_SLOT_ORDER,
} from '@/lib/seed-data';

export async function GET() {
  return NextResponse.json({
    defaultHostelId: DEFAULT_HOSTEL_ID,
    slotOrder: WAVE_SLOT_ORDER,
    slots: WAVE_SLOTS,
    hostels: HOSTELS,
    anchorKitchens: ANCHOR_KITCHENS,
    pools: createInitialWavePools(),
    phase2: {
      colabVote: PHASE2_COLAB_VOTE,
      squadXp: PHASE2_SQUAD_XP,
    },
  });
}
