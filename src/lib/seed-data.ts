import foodFixture from '../../fixtures/food-mcp.json';
import { calculateCheckoutComparison } from './economics';
import type { AnchorKitchen, MenuItem, PaymentOption, WavePoolState, WaveSlotId } from './types';

export interface WaveSlotMeta {
  id: WaveSlotId;
  title: string;
  time: string;
  cutoffLabel: string;
  /** 24h hour & minute of T-45 min cutoff */
  cutoffHour: number;
  cutoffMinute: number;
  /** 24h hour & minute of scheduled wave drop */
  dropHour: number;
  dropMinute: number;
  tag: string;
  prefillPrompt: string;
}

export const WAVE_SLOT_ORDER: WaveSlotId[] = [
  'morning-815',
  'lunch-1300',
  'evening-1730',
  'night-2245',
];

export const WAVE_SLOTS: Record<WaveSlotId, WaveSlotMeta> = {
  'morning-815': {
    id: 'morning-815',
    title: 'Morning Fuel',
    time: '8:15 AM',
    cutoffLabel: 'Cutoff 7:30 AM',
    cutoffHour: 7,
    cutoffMinute: 30,
    dropHour: 8,
    dropMinute: 15,
    tag: 'Pre-Class Drop',
    prefillPrompt: 'High-protein South Indian breakfast under ₹160 for the 8:15 AM wave',
  },
  'lunch-1300': {
    id: 'lunch-1300',
    title: 'Lunch Rush',
    time: '1:00 PM',
    cutoffLabel: 'Cutoff 12:15 PM',
    cutoffHour: 12,
    cutoffMinute: 15,
    dropHour: 13,
    dropMinute: 0,
    tag: 'Midday Drop',
    prefillPrompt: 'High-protein rice bowl under ₹200 for the 1:00 PM wave',
  },
  'evening-1730': {
    id: 'evening-1730',
    title: 'Chai & Fuel',
    time: '5:30 PM',
    cutoffLabel: 'Cutoff 4:45 PM',
    cutoffHour: 16,
    cutoffMinute: 45,
    dropHour: 17,
    dropMinute: 30,
    tag: 'Post-Lab Drop',
    prefillPrompt: 'Spicy snack with chai under ₹160 for the 5:30 PM wave',
  },
  'night-2245': {
    id: 'night-2245',
    title: 'Study-Sprint',
    time: '10:45 PM',
    cutoffLabel: 'Cutoff 10:00 PM',
    cutoffHour: 22,
    cutoffMinute: 0,
    dropHour: 22,
    dropMinute: 45,
    tag: 'Pre-Curfew Drop',
    prefillPrompt: 'Spicy high-protein roll under ₹200 for the 10:45 PM wave',
  },
};

export const HOSTELS = [
  { id: 1, name: 'Hostel 1', short: 'H1', gateLocation: 'Hostel 1 Main Gate', captains: ['Riya S.', 'Kabir M.'] },
  { id: 2, name: 'Hostel 2', short: 'H2', gateLocation: 'Hostel 2 Main Gate', captains: ['Ananya P.', 'Rohan K.'] },
  { id: 3, name: 'Hostel 3', short: 'H3', gateLocation: 'Hostel 3 Main Gate', captains: ['Vikram D.', 'Meera N.'] },
  { id: 4, name: 'Hostel 4', short: 'H4', gateLocation: 'Hostel 4 Main Gate', captains: ['Sanya R.', 'Nikhil G.'] },
  { id: 5, name: 'Hostel 5', short: 'H5', gateLocation: 'Hostel 5 Main Gate', captains: ['Ishaan Verma', 'Tanvi L.'] },
  { id: 6, name: 'Hostel 6', short: 'H6', gateLocation: 'Hostel 6 Main Gate', captains: ['Pranav J.', 'Diya K.'] },
  { id: 7, name: 'Hostel 7', short: 'H7', gateLocation: 'Hostel 7 Main Gate', captains: ['Karan V.', 'Neha S.'] },
  { id: 8, name: 'Hostel 8', short: 'H8', gateLocation: 'Hostel 8 Main Gate', captains: ['Harsh P.', 'Shruti A.'] },
];

export const DEFAULT_HOSTEL_ID = 5;

export const ANCHOR_KITCHENS: AnchorKitchen[] = foodFixture.restaurants.map((r) => ({
  id: r.id,
  name: r.name,
  cuisine: r.cuisine,
  distanceKm: r.distanceKm,
  rating: r.rating,
  sealCertified: r.swiggySeal,
}));

export const MENU_CATALOG: MenuItem[] = foodFixture.menuItems.map((m) => {
  const cmp = calculateCheckoutComparison(m.price);
  return {
    id: m.id,
    kitchenId: m.kitchenId,
    kitchenName: m.kitchenName,
    name: m.name,
    description: m.description,
    price: m.price,
    soloTotal: Math.round(cmp.soloTotal),
    waveTotal: Math.round(cmp.waveTotal),
    veg: m.veg,
    spicyLevel: m.spicyLevel as 'mild' | 'medium' | 'high',
    rating: m.rating,
    slots: m.slots as WaveSlotId[],
    proteinGrams: m.proteinGrams,
    badges: m.badges as MenuItem['badges'],
    tags: m.tags,
    hostelCount: m.hostelCount,
  };
});

export const MOCK_PAYMENT_OPTIONS: PaymentOption[] = foodFixture.paymentOptions as PaymentOption[];

export function createInitialWavePools(): Record<number, Record<WaveSlotId, WavePoolState>> {
  const counts: Record<number, Record<WaveSlotId, number>> = {
    1: { 'morning-815': 3, 'lunch-1300': 2, 'evening-1730': 2, 'night-2245': 4 },
    2: { 'morning-815': 2, 'lunch-1300': 3, 'evening-1730': 1, 'night-2245': 3 },
    3: { 'morning-815': 4, 'lunch-1300': 2, 'evening-1730': 3, 'night-2245': 5 },
    4: { 'morning-815': 1, 'lunch-1300': 2, 'evening-1730': 1, 'night-2245': 2 },
    5: { 'morning-815': 3, 'lunch-1300': 1, 'evening-1730': 2, 'night-2245': 3 },
    6: { 'morning-815': 2, 'lunch-1300': 2, 'evening-1730': 1, 'night-2245': 1 },
    7: { 'morning-815': 3, 'lunch-1300': 3, 'evening-1730': 2, 'night-2245': 3 },
    8: { 'morning-815': 1, 'lunch-1300': 2, 'evening-1730': 2, 'night-2245': 2 },
  };
  const pools: Record<number, Record<WaveSlotId, WavePoolState>> = {};
  for (const h of HOSTELS) {
    pools[h.id] = {} as Record<WaveSlotId, WavePoolState>;
    for (const slotId of WAVE_SLOT_ORDER) {
      const orderCount = counts[h.id][slotId];
      pools[h.id][slotId] = {
        hostelId: h.id,
        hostelName: h.name,
        slotId,
        orderCount,
        activeKitchenCounts: {
          'roll-mafia': Math.max(0, Math.ceil(orderCount * 0.5)),
          'protein-bowl': Math.max(0, Math.floor(orderCount * 0.5)),
        },
        captainName: h.captains[0],
        gateLocation: h.gateLocation,
      };
    }
  }
  return pools;
}

/** Small Phase 2 static mock cards (clearly labelled "Phase 2" in UI) */
export const PHASE2_COLAB_VOTE = {
  title: 'Campus Co-Lab Vote',
  phaseLabel: 'Phase 2',
  prompt: 'Next hostel pop-up menu?',
  options: [
    { id: 'momos', label: 'Darjeeling Momos', votes: 64 },
    { id: 'shawarma', label: 'Shawarma Club', votes: 51 },
  ],
};

export const PHASE2_SQUAD_XP = {
  title: 'Squad XP',
  phaseLabel: 'Phase 2',
  squadName: 'H5 Third Floor',
  xp: 420,
  nextGoal: 500,
  streak: '4-wave streak · unlocks free chai',
};

export function generatePickupCode(hostelShort: string, seed?: string): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  if (seed && seed.length >= 3) {
    for (let i = 0; i < 3; i++) {
      suffix += chars[seed.charCodeAt(i % seed.length) % chars.length];
    }
  } else {
    for (let i = 0; i < 3; i++) {
      suffix += chars[Math.floor(Math.random() * chars.length)];
    }
  }
  return `CL${hostelShort.replace(/\D/g, '') || '5'}-${suffix}`;
}
