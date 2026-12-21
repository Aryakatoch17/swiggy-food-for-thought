export type ViewId = 'waves' | 'loopbot' | 'pass' | 'ops';

export type McpMode = 'simulated' | 'live';

export type WaveSlotId = 'morning-815' | 'night-2245';

export type FallbackConsent = 'auto-solo' | 'auto-cancel';

export type OrderStage =
  | 'wave-locked'
  | 'kitchen-prep'
  | 'rider-en-route'
  | 'gate-handoff';

export type HandoffMode = 'auto-fallback' | 'direct-gate' | 'wave-captain';

export interface FuelBadge {
  label: string;
  tone: 'protein' | 'focus' | 'budget' | 'anchor';
}

export interface AnchorKitchen {
  id: string;
  name: string;
  distanceKm: number;
  rating: number;
  sealCertified: boolean;
}

export interface MenuItem {
  id: string;
  kitchenId: string;
  kitchenName: string;
  name: string;
  price: number;
  soloTotal: number;
  waveTotal: number;
  veg: boolean;
  slots: WaveSlotId[];
  proteinGrams: number;
  badges: FuelBadge[];
  tags: string[];
  hostelCount: number;
}

export interface WavePoolState {
  hostelId: number;
  hostelName: string;
  slotId: WaveSlotId;
  orderCount: number;
  activeKitchenCounts: Record<string, number>;
  captainClaimed: boolean;
  captainName: string | null;
}

export interface CartItem {
  menuItem: MenuItem;
  qty: number;
  slotId: WaveSlotId;
}

export interface CommittedOrder {
  batchId: string;
  hostelId: number;
  slotId: WaveSlotId;
  slotLabel: string;
  pin: string;
  items: CartItem[];
  total: number;
  soloTotal: number;
  savings: number;
  splitWays: 1 | 2 | 3 | 4;
  consent: FallbackConsent;
  stage: OrderStage;
  handedOff: boolean;
  poolSizeAtCommit: number;
  captainName: string;
  bags: {
    bagId: string;
    studentName: string;
    room: string;
    summary: string;
    handedOff: boolean;
    isCurrentUser?: boolean;
  }[];
}

export interface McpToolLog {
  id: string;
  timestamp: string;
  tool: string;
  mode: McpMode;
  status: number;
  latencyMs: number;
  request: Record<string, unknown>;
  response: Record<string, unknown>;
  source: 'structuredContent' | 'content[0].text' | 'replay';
  note?: string;
  error?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  pipeline?: { tool: string; latencyMs: number }[];
  items?: MenuItem[];
  addedIds?: string[];
}

export interface McpAuthStatus {
  connected: boolean;
  endpoint: string;
  safeDemoLock: boolean;
}

export interface AppState {
  studentName: string;
  hostelId: number;
  monthlyBudget: number;
  monthlySpent: number;
  selectedSlot: WaveSlotId;
  mcpMode: McpMode;
  safeDemoLock: boolean;
  showAlertBanner: boolean;
  wavePools: Record<number, Record<WaveSlotId, WavePoolState>>;
  cart: CartItem[];
  consent: FallbackConsent;
  splitWays: 1 | 2 | 3 | 4;
  committedOrder: CommittedOrder | null;
  chatMessages: ChatMessage[];
  mcpLogs: McpToolLog[];
}
