# Road-Aid KHI

**Zero-app, AI-coordinated roadside rescue network for Karachi** (Shahrah-e-Faisal, Clifton, and University Road beachhead).

Road-Aid turns panicked Roman Urdu or English breakdown messages into structured safety guidance, a locked PKR quote, and an automated 2+ staff workshop dispatch with live timeout recovery, 4-digit OTP verification, and a 1-tap `wa.me` Family Safety Alert.

---

## Core Loop & Technical Guardrails

1. **Panic Intake & AI Triage (`core/triage.ts`, `core/llm.ts`)**
   - Parses Roman Urdu, Urdu-English mix, or English panic descriptions via an env-switchable `@langchain/core` chat model (`mock` | `google` | `openai` | `anthropic`) validated with Zod (`TriageResultSchema`).
   - **Major-Fault Catch:** Detects non-battery mechanical failures (bright headlights + cranking, overheating/smoke, fuel pump failure) and routes directly to `mechanical_tow` (Senior Mechanic / Tow Visit) instead of dispatching a basic bike rider.
   - **4-Second Hard Timeout Fallback:** Uses `AbortController` (`LLM_TIMEOUT_MS=4000`) and falls back seamlessly to deterministic keyword + quick-tap triage (`fallbackUsed: true`) without crashing or hanging.
2. **Deterministic Pricing & Smart Safety (`core/pricing.ts`)**
   - **Zero LLM Math:** All prices, distances, ETA bands, OTPs, and state transitions run deterministically in TypeScript.
   - **Smart Stay-In-Car Safety Directive:** Attaches the nearest lit 24/7 Safe-Spot (`data/safe_spots.json`), and sets `STAY_IN_VEHICLE` (lock doors + hazard lights ON) whenever `riskLevel === 'HIGH'` and the Safe-Spot is `>= 100m` away; otherwise `MOVE_TO_SAFE_SPOT`.
3. **2+ Staff Weighted Cascade Dispatch (`core/dispatch.ts`)**
   - Hard-filters out single-staff stalls (`staffCount >= 2`), offline shops, incompatible services, and already-tried partners.
   - Ranks eligible shops using 3-factor weighted scoring (`0.50 * (1/etaNorm) + 0.30 * nightReady + 0.20 * (rating/5)`).
   - Computes honest ETA bands (`haversineKm * 1.8 / 22 km/h -> [min, min+8]` min, floor 8 min).
   - Auto-cascades to Shop #2 / #3 on `decline` or `timeout` (max 3 hops before `ESCALATED`), and issues a 4-digit arrival OTP on `accept`.
4. **In-Memory State Store (`core/state.ts`)**
   - Enforces `ALLOWED_TRANSITIONS` (`NEW -> TRIAGED -> OFFERED -> ACCEPTED -> DONE | ESCALATED`) with an append-only `events[]` audit log anchored on `globalThis.__roadaidStore`.

---

## Quick Start

```bash
npm install
cp .env.example .env   # optional; defaults to offline LLM_PROVIDER=mock
npm run dev            # open http://localhost:3000
```

### Commands

| Task | Command |
| :--- | :--- |
| Development server | `npm run dev` |
| Production build | `npm run build` |
| Production server | `npm run start` |
| Typecheck | `npx tsc --noEmit` |
| Full test suite | `npm test` |

### Environment Variables (`.env.example`)

```env
LLM_PROVIDER=mock            # mock | google | openai | anthropic
LLM_MODEL=                   # optional override (defaults to flash-lite / gpt-4o-mini / haiku)
LLM_API_KEY=                 # blank allowed when LLM_PROVIDER=mock
LLM_TIMEOUT_MS=4000          # hard AI timeout fallback threshold
DEMO_OFFER_TIMEOUT_SEC=10    # demo countdown duration in seconds
```

---

## 60-Second Demo Walkthrough

1. Select **`Karsaz Flyover, Shahrah-e-Faisal`** and enter solo-night Roman Urdu panic text (e.g., `"Raat ke 2 baje akeli hun Karsaz par, gari start nahi ho rahi lights dim hain"`), then click **Request rescue**.
2. Verify **`High risk`**, **`Stay in vehicle`** banner (nearest lit 24/7 PSO station `>= 100m` away), and locked **Rs. 1,250** quote.
3. Click **Dispatch Verified Partner** to offer Shop #1 (`Bismillah Auto & Battery Rescue`, `Offered • 10s` countdown).
4. Click **Timeout** (or let the 10s timer expire) to watch live auto-cascade to Shop #2 (`Al-Madina 24/7 Tyre & Jumpstart`).
5. Click **Accept** to reveal the 4-digit OTP and **Share Family Safety Alert** (`https://wa.me/?text=...`), then click **Mark done** and **Reset demo**.
6. Test the **Major-Fault Catch** with `"Headlights bright hain aur self le rahi hai magar start nahi ho rahi, fuel pump issue"` to route to **`mechanical_tow`** (**Rs. 600** Senior Mechanic Visit).

---

## API Endpoints

| Method & Path | Request Body / Params | Response |
| :--- | :--- | :--- |
| `POST /api/triage` | `{ landmarkId, text?, quickTap? }` | `{ job, fallbackUsed }` |
| `POST /api/dispatch/next` | `{ jobId }` | `{ job, offerTimeoutSec }` |
| `POST /api/dispatch/respond` | `{ jobId, action: 'accept' \| 'decline' \| 'timeout' }` | `{ job }` |
| `POST /api/job/complete` | `{ jobId }` | `{ job }` |
| `GET /api/job/[id]` | URL param `id` | `{ job, familyAlertUrl }` |
| `POST /api/demo/reset` | `{}` | `{ ok: true }` |

---

## Deterministic Pricing Table (`data/pricing.json`)

| Vehicle | Service | Service Fee | Callout Fee | Safety Fee | Customer Total | Shop Payout |
| :--- | :--- | ---: | ---: | ---: | ---: | ---: |
| `bike` | `puncture` | Rs. 250 | Rs. 250 | Rs. 200 | **Rs. 700** | Rs. 500 |
| `bike` | `safe_spot_push` | Rs. 300 | Rs. 250 | Rs. 150 | **Rs. 700** | Rs. 550 |
| `car` | `safe_spot_push` | Rs. 450 | Rs. 250 | Rs. 200 | **Rs. 900** | Rs. 700 |
| `car` | `puncture` | Rs. 600 | Rs. 400 | Rs. 250 | **Rs. 1,250** | Rs. 1,000 |
| `car` | `battery_jumpstart` | Rs. 600 | Rs. 400 | Rs. 250 | **Rs. 1,250** | Rs. 1,000 |
| `car` | `mechanical_tow` | Rs. 600 | Rs. 0 | Rs. 0 | **Rs. 600** *(Senior Mechanic Visit)* | Rs. 500 |

*Extra distance beyond `3 km` adds `+Rs. 50/km` deterministically.*

---

## Repository Structure

```text
road-aid/
├── core/               # Domain logic & AI triage (contracts.ts, state.ts, pricing.ts, dispatch.ts, llm.ts, triage.ts, service.ts)
├── data/               # Karachi seed JSON (shops.json, safe_spots.json, landmarks.json, pricing.json)
├── api/                # Route handlers (handlers.ts) & independent mock (mock-service.ts)
├── web/                # Wayfind mobile-first UI (RescueScreen.tsx, familyAlert.ts, components/)
├── app/                # Next.js App Router shell, tokens/base CSS & /api/* wrappers
├── adapters/           # Reserved for Pilot/Scale integrations (WhatsApp Cloud API, OSRM, JazzCash, Postgres)
├── spec/               # Umbrella specs, master plan/tasks, and per-feature TDD specs
└── tests/              # Vitest suite (contracts, core/, api/, web/)
```
