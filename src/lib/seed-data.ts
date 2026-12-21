import type { AnchorKitchen, MenuItem, WavePoolState, WaveSlotId } from './types';

export const WAVE_SLOTS: Record<
  WaveSlotId,
  { id: WaveSlotId; title: string; time: string; cutoff: string; countdownMins: number; tag: string }
> = {
  'night-2245': {
    id: 'night-2245',
    title: 'Study-Sprint',
    time: '10:45 PM',
    cutoff: 'Cutoff 10:00 PM',
    countdownMins: 22,
    tag: 'Pre-Curfew Drop',
  },
  'morning-815': {
    id: 'morning-815',
    title: 'Morning Fuel',
    time: '8:15 AM',
    cutoff: 'Cutoff 7:30 AM',
    countdownMins: 54,
    tag: 'Pre-Class Drop',
  },
};

export const HOSTELS = [
  { id: 1, name: 'Hostel 1', short: 'H1', captains: ['Riya S.', 'Kabir M.'] },
  { id: 2, name: 'Hostel 2', short: 'H2', captains: ['Ananya P.', 'Rohan K.'] },
  { id: 3, name: 'Hostel 3', short: 'H3', captains: ['Vikram D.', 'Meera N.'] },
  { id: 4, name: 'Hostel 4', short: 'H4', captains: ['Sanya R.', 'Nikhil G.'] },
  { id: 5, name: 'Hostel 5', short: 'H5', captains: ['Ishaan V.', 'Tanvi L.'] },
  { id: 6, name: 'Hostel 6', short: 'H6', captains: ['Pranav J.', 'Diya K.'] },
  { id: 7, name: 'Hostel 7', short: 'H7', captains: ['Karan V.', 'Neha S.', 'Aditya R.'] },
  { id: 8, name: 'Hostel 8', short: 'H8', captains: ['Harsh P.', 'Shruti A.'] },
];

export const ANCHOR_KITCHENS: AnchorKitchen[] = [
  { id: 'roll-mafia', name: 'Roll Mafia Express', distanceKm: 1.1, rating: 4.5, sealCertified: true },
  { id: 'protein-bowl', name: 'Protein Bowl Co.', distanceKm: 1.4, rating: 4.6, sealCertified: true },
  { id: 'south-spice', name: 'South Spice Tiffins', distanceKm: 0.9, rating: 4.7, sealCertified: true },
];

export const MENU_CATALOG: MenuItem[] = [
  {
    id: 'rm-double-egg',
    kitchenId: 'roll-mafia',
    kitchenName: 'Roll Mafia Express',
    name: 'Spicy Double-Egg Chicken Roll',
    price: 190,
    soloTotal: 266,
    waveTotal: 196,
    veg: false,
    slots: ['night-2245'],
    proteinGrams: 28,
    badges: [
      { label: '28g Protein', tone: 'protein' },
      { label: 'Under ₹200', tone: 'budget' },
    ],
    tags: ['spicy', 'protein', 'roll', 'egg', 'chicken', 'night', '200'],
    hostelCount: 2,
  },
  {
    id: 'rm-paneer-wrap',
    kitchenId: 'roll-mafia',
    kitchenName: 'Roll Mafia Express',
    name: 'Smoky Paneer Tikka Wrap',
    price: 210,
    soloTotal: 286,
    waveTotal: 216,
    veg: true,
    slots: ['night-2245'],
    proteinGrams: 22,
    badges: [
      { label: 'Study Focus', tone: 'focus' },
      { label: 'Anchor Match', tone: 'anchor' },
    ],
    tags: ['spicy', 'paneer', 'veg', 'roll', 'wrap', 'protein', 'night'],
    hostelCount: 2,
  },
  {
    id: 'pb-paneer-bowl',
    kitchenId: 'protein-bowl',
    kitchenName: 'Protein Bowl Co.',
    name: 'Herb Paneer Quinoa Bowl',
    price: 179,
    soloTotal: 255,
    waveTotal: 185,
    veg: true,
    slots: ['night-2245', 'morning-815'],
    proteinGrams: 24,
    badges: [
      { label: '24g Protein', tone: 'protein' },
      { label: 'Under ₹180', tone: 'budget' },
    ],
    tags: ['veg', 'bowl', 'budget', '180', 'paneer', 'focus', 'protein'],
    hostelCount: 1,
  },
  {
    id: 'ss-pesarattu',
    kitchenId: 'south-spice',
    kitchenName: 'South Spice Tiffins',
    name: 'Moong Dal Pesarattu + Coffee',
    price: 145,
    soloTotal: 221,
    waveTotal: 151,
    veg: true,
    slots: ['morning-815'],
    proteinGrams: 17,
    badges: [
      { label: 'High Protein', tone: 'protein' },
      { label: 'Under ₹150', tone: 'budget' },
    ],
    tags: ['breakfast', 'morning', '9 am', 'class', 'dosa', 'coffee', 'veg'],
    hostelCount: 2,
  },
  {
    id: 'ss-idli-coffee',
    kitchenId: 'south-spice',
    kitchenName: 'South Spice Tiffins',
    name: 'Ghee Podi Idli + Filter Coffee',
    price: 135,
    soloTotal: 211,
    waveTotal: 141,
    veg: true,
    slots: ['morning-815'],
    proteinGrams: 12,
    badges: [
      { label: 'Quick Fuel', tone: 'focus' },
      { label: 'Anchor Match', tone: 'anchor' },
    ],
    tags: ['breakfast', 'morning', '9 am', 'idli', 'coffee', 'veg'],
    hostelCount: 2,
  },
];

export function createInitialWavePools(): Record<number, Record<WaveSlotId, WavePoolState>> {
  const counts: Record<number, { morning: number; night: number }> = {
    1: { morning: 3, night: 4 },
    2: { morning: 2, night: 3 },
    3: { morning: 4, night: 5 },
    4: { morning: 1, night: 2 },
    5: { morning: 3, night: 4 },
    6: { morning: 2, night: 1 },
    7: { morning: 3, night: 3 },
    8: { morning: 1, night: 2 },
  };
  const pools: Record<number, Record<WaveSlotId, WavePoolState>> = {};
  for (const h of HOSTELS) {
    const c = counts[h.id];
    pools[h.id] = {
      'morning-815': {
        hostelId: h.id,
        hostelName: h.name,
        slotId: 'morning-815',
        orderCount: c.morning,
        activeKitchenCounts: {
          'south-spice': Math.max(1, Math.ceil(c.morning * 0.65)),
          'protein-bowl': Math.max(0, c.morning - Math.ceil(c.morning * 0.65)),
        },
        captainClaimed: c.morning >= 4,
        captainName: c.morning >= 4 ? h.captains[0] : null,
      },
      'night-2245': {
        hostelId: h.id,
        hostelName: h.name,
        slotId: 'night-2245',
        orderCount: c.night,
        activeKitchenCounts: {
          'roll-mafia': Math.max(1, Math.ceil(c.night * 0.6)),
          'protein-bowl': Math.max(0, c.night - Math.ceil(c.night * 0.6)),
        },
        captainClaimed: c.night >= 4,
        captainName: c.night >= 4 ? h.captains[0] : null,
      },
    };
  }
  return pools;
}

export const SAMPLE_BAGS = [
  { bagId: 'BAG-101', studentName: 'Rohan K.', room: 'H7-314', summary: 'Double-Egg Roll', handedOff: true },
  { bagId: 'BAG-102', studentName: 'Ishika V.', room: 'H7-208', summary: 'Paneer Tikka Wrap', handedOff: true },
  { bagId: 'BAG-103', studentName: 'Tanmay J.', room: 'H7-419', summary: 'Herb Paneer Bowl', handedOff: false },
];
