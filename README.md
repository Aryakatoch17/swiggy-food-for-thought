# Swiggy CampusLoop

Mobile-first hostel **Drop Waves** prototype (`390px` frame) powered by **LoopBot** and **Swiggy Food MCP** (`/food`).

## Scope

- **Wave Hub** — `"Hostel 5 - Verified Student"` badge, 4 scheduled waves (`8:15 AM`, `1:00 PM`, `5:30 PM`, `10:45 PM`) with live T-45 min cutoff countdowns, simulated pool progress bar (`1 order = standard fee`, `2+ orders = ₹0 delivery + ₹6 pooled fee`), proactive mess-closing nudge banner, monthly pocket-money meter (hydrated via MCP order history with manual-entry fallback), and two small `"Phase 2"` static mock cards (**Campus Co-Lab Vote** & **Squad XP**).
- **LoopBot** — Taste-first, budget-first ordering assistant that discovers tools at runtime via MCP `tools/list` (zero hardcoded tool names in the LLM loop), ranks results with positive **Fuel Badges**, and prints an explainable **Why this pick** line per dish.
- **Wave Checkout + Wave Captain Pickup Code** — Real MCP cart subtotal, **Solo vs Wave** comparison (`₹` & `%` saved), modeled **Per-trip economics** panel (orders/trip, rider cost solo vs batched, break-even = 2 orders), MCP payment options, **Safe Demo Mode** toggle (ON by default; explicit irreversible confirm modal when OFF), `₹1,000` cart cap, and **Wave Captain Pickup Code** (short code + QR + mock captain name + gate location).
- **MCP Inspector Drawer** — Right-side panel on desktop and slide-up bottom sheet on mobile showing server (`/food`), tool name, args, response time, truncated JSON response, and per-entry **`LIVE`** or **`SIMULATED`** badge.

> **Out of scope for this build:** Live Dineout, Scenes, and Instamart MCP calls are excluded so the demo focuses strictly on `/food`.

---

## Setup

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open **http://localhost:3000**.

### Environment Variables (`.env.local`)

| Variable | Default | Description |
|---|---|---|
| `USE_MOCK_MCP` | `true` | Swaps the `/food` MCP client for fixtures in `fixtures/food-mcp.json`. Inspector badges every call **`SIMULATED`**. |
| `LLM_API_KEY` | *(empty)* | OpenAI-compatible API key for LoopBot’s agent loop. Leave blank to run the deterministic fallback over discovered `tools/list` tools. |
| `LLM_MODEL` | `gpt-4o-mini` | Model name sent to the Chat Completions endpoint. |
| `LLM_BASE_URL` | `https://api.openai.com/v1` | Optional override (e.g. Gemini OpenAI-compatible endpoint, Groq, OpenRouter). |
| `SWIGGY_MCP_URL` | `https://mcp.swiggy.com/food` | Swiggy Food MCP Streamable HTTP endpoint. |
| `SWIGGY_OAUTH_CLIENT_ID` | *(optional)* | Static OAuth 2.1 client ID; omitted values attempt RFC 7591 dynamic client registration. |

Never commit `.env.local` or hardcode secrets.

---

## Toggling Mock Mode vs Live Swiggy Food MCP

### Mock Mode (default — zero risk for demo recording)
Set in `.env.local`:
```env
USE_MOCK_MCP=true
```
Fixtures live in [`fixtures/food-mcp.json`](fixtures/food-mcp.json) and sit behind the same `listSwiggyFoodTools()` / `invokeSwiggyMcpTool()` interface as the live SDK client. Every entry in the Inspector is honestly badged **`SIMULATED`**.

### Live Mode (OAuth 2.1 + PKCE on `http://localhost:3000`)
1. Set `USE_MOCK_MCP=false` (and optionally `LLM_API_KEY` / `LLM_MODEL`) in `.env.local`.
2. Restart `npm run dev`.
3. Open the **MCP Inspector** (`MCP` button on mobile, right panel on desktop).
4. Click **Connect OAuth** (`/api/mcp/auth/start`).
   - Discovers `/.well-known/oauth-protected-resource` → `/.well-known/oauth-authorization-server`.
   - Redirects with PKCE (`S256`) and callback `http://localhost:3000/api/mcp/auth/callback`.
5. After sign-in returns `/?oauth=connected`, switch the Inspector toggle to **Live `/food`**.
6. Keep **Safe Demo Mode ON** during demos so `place_food_order` is never executed against your real account.

---

## Scripted Demo Path

1. **Wave Hub** — Point out `"Hostel 5 - Verified Student"`, the 4 daily Drop Waves with live T-45 min countdowns, the simulated pool meter, the pocket-money meter, and the two `"Phase 2"` mock cards.
2. **Nudge → LoopBot** — Tap `"Mess closes 9 PM - 10:45 wave open, 30 min left"`. LoopBot runs `tools/list`, discovers addresses/search/menu tools, and returns ranked cards with positive **Fuel Badges** and **Why this pick** lines.
3. **Add to Cart** — Tap **`+ Add`** on a roll/bowl. Inspector logs cart update, coupons, cart subtotal, and payment options in real time.
4. **Wave Checkout** — Open **Checkout**, highlight **Solo vs Wave** savings (`₹` and `%`, labeled `modeled`), the **Per-trip economics** panel (`break-even = 2 orders`), payment options from MCP, and **Safe Demo Mode ON**.
5. **Wave Captain Pickup Code** — Tap **`Simulate Wave Order`** to reveal the QR code, short pickup code (e.g. `CL5-K7M`), mock Wave Captain name, Hostel 5 Main Gate location, and 4-stage wave tracker.

## Tests & Build

```bash
npm test
npm run build
```

All modeled fee, solo overhead, and per-trip economics constants live in [`src/lib/economics.ts`](src/lib/economics.ts).
