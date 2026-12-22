export type ViewId = 'waves' | 'loopbot' | 'pass';

export type McpMode = 'simulated' | 'live';

export type WaveSlotId = 'morning-815' | 'lunch-1300' | 'evening-1730' | 'night-2245';

export type FallbackConsent = 'auto-solo' | 'auto-cancel';

export type OrderStage =
  | 'wave-locked'
  | 'kitchen-prep'
  | 'rider-en-route'
  | 'captain-handoff';

export interface FuelBadge {
  label: string;
  tone: 'protein' | 'focus' | 'budget';
}

export interface AnchorKitchen {
  id: string;
  name: string;
  cuisine?: string;
  distanceKm: number;
  rating: number;
  sealCertified: boolean;
}

export interface MenuItem {
  id: string;
  kitchenId: string;
  kitchenName: string;
  name: string;
  description?: string;
  price: number;
  soloTotal: number;
  waveTotal: number;
  veg: boolean;
  spicyLevel?: 'mild' | 'medium' | 'high';
  rating?: number;
  slots: WaveSlotId[];
  proteinGrams: number;
  badges: FuelBadge[];
  tags: string[];
  hostelCount: number;
  whyThisPick?: string;
}

export interface PaymentOption {
  id: string;
  label: string;
  type: 'UPI' | 'WALLET' | 'CARD' | 'COD';
  subtitle?: string;
}

export interface WavePoolState {
  hostelId: number;
  hostelName: string;
  slotId: WaveSlotId;
  orderCount: number;
  activeKitchenCounts: Record<string, number>;
  captainName: string;
  gateLocation: string;
}

export interface CartItem {
  menuItem: MenuItem;
  qty: number;
  slotId: WaveSlotId;
}

export interface CommittedOrder {
  batchId: string;
  pickupCode: string;
  hostelId: number;
  slotId: WaveSlotId;
  slotLabel: string;
  items: CartItem[];
  subtotal: number;
  total: number;
  soloTotal: number;
  savings: number;
  savingsPercent: number;
  paymentMethod: string;
  consent: FallbackConsent;
  stage: OrderStage;
  poolSizeAtCommit: number;
  captainName: string;
  gateLocation: string;
  simulated: boolean;
}

export interface McpToolDescriptor {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
}

export interface McpToolLog {
  id: string;
  timestamp: string;
  server: '/food';
  tool: string;
  mode: McpMode;
  status: number;
  latencyMs: number;
  args: Record<string, unknown>;
  request: Record<string, unknown>;
  response: Record<string, unknown>;
  truncatedResponse: string;
  source: 'structuredContent' | 'content[0].text' | 'fixture';
  note?: string;
  error?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  pipeline?: { tool: string; latencyMs: number; mode: McpMode }[];
  items?: MenuItem[];
  addedIds?: string[];
  error?: string;
  usedLlm?: boolean;
}

export interface McpAuthStatus {
  connected: boolean;
  endpoint: string;
  mockEnvFlag: boolean;
  llmConfigured: boolean;
  llmModel: string | null;
  safeDemoMode: boolean;
}

export interface BudgetSource {
  hydratedFromMcp: boolean;
  mode: McpMode | 'manual';
  ordersCount?: number;
}

export interface AppState {
  studentName: string;
  hostelId: number;
  monthlyBudget: number;
  monthlySpent: number;
  budgetSource: BudgetSource;
  selectedSlot: WaveSlotId;
  mcpMode: McpMode;
  safeDemoMode: boolean;
  showAlertBanner: boolean;
  wavePools: Record<number, Record<WaveSlotId, WavePoolState>>;
  cart: CartItem[];
  mcpCartSubtotal: number | null;
  paymentOptions: PaymentOption[];
  selectedPaymentId: string;
  consent: FallbackConsent;
  committedOrder: CommittedOrder | null;
  chatMessages: ChatMessage[];
  mcpLogs: McpToolLog[];
}
