# Road-Aid — Umbrella Specification (`spec/main-spec.md`)

> **Status:** Active Source of Truth for MVP Execution (v2.1 Ground-Reality Edition)
>
> **Derives:** `spec/main-plan.md` → `spec/main-tasks.md` → per-feature specs, plans, tasks, tests & code
>
> **Goal:** Ship a polished, AI-powered, extensible MVP fast using **2 independent agents** with zero merge/blocking hiccups and zero unrealistic promises.

## 1. Product Summary (Locked Anchor)

* **Product:** Road-Aid — zero-app, AI-coordinated roadside rescue network (Karachi beachhead: Shahrah-e-Faisal, Clifton, University Road).

* **MVP Objective:** Prove one complete live loop in a single mobile web screen:

  `Roman Urdu/English panic input → AI Triage (with Major-Fault Catch) → Smart Safety Advice + Fixed Price → Auto-Cascade Dispatch (2+ staff shops, live timeout recovery) → Verified Rider Card + 4-Digit OTP + wa.me Family Alert`

* **Channel Lock:** **WhatsApp Business API / bot is NOT in MVP.** Only a plain 1-tap `wa.me` share link is used for Family Safety Alert.

* **Business Scope Lock:** MVP UI stays **100% B2C Pay-Per-Job** (simple, clean demo). B2B Corporate HR Retainers, Capped Fleet SLAs, Mehfooz Annual Pass, and Risk-Tiered Verification are deferred to Pilot/Scale behind clean `pricing.ts` and `adapters/` seams.

* **Asset & State Lock:** Zero owned fleet, zero DB yet (in-memory store anchored on `globalThis` behind a clean service interface).

## 2. Locked Tech Stack

| Layer | Technology | Confirm / Note | 
| ----- | ----- | ----- | 
| Runtime & Framework | **Node.js + Next.js (App Router) + TypeScript** | Single monorepo, 1 server, 1 URL | 
| Styling | **Tailwind CSS** | Ships with Next.js; mobile-first (`390px` base) | 
| Schema & Contracts | **Zod** | Single source of truth for types + runtime validation | 
| AI / Agent Layer | **LangChain.js** (`@langchain/core` + swappable provider) | Easy model switch via `.env` only | 
| Default LLM Strategy | **Cheapest structured-output model** + **`mock` mode** | Default to lowest-cost provider (e.g., Gemini Flash-Lite / `gpt-4o-mini`); `mock` runs offline with zero key | 
| Testing | **Vitest** (+ Testing Library for UI if needed) | Single fast test runner via `npm test` | 
| Package Manager | **npm** | Zero extra tooling setup | 

> **LLM Switching Rule:** Only `core/llm.ts` imports LangChain provider packages. Changing provider or model requires editing **only** `LLM_PROVIDER` and `LLM_MODEL` in `.env` — never feature code.

## 3. Repository Layout & Strict File Ownership

Keep the agreed 5 top-level folders. Next.js `app/` stays a **thin wrapper** only.

```
road-aid/
├── spec/
│   ├── main-spec.md          # This umbrella spec (Day 0 - Shared)
│   ├── main-plan.md          # Derived master plan
│   ├── main-tasks.md         # Derived master task list
│   └── features/             # Per-feature spec/plan/tasks docs
├── core/                     # AGENT 1 OWNS (except contracts.ts = frozen Day 0)
│   ├── contracts.ts          # Frozen Zod schemas + TS types + RescueService interface
│   ├── state.ts              # Canonical state enum + transition guards + globalThis store
│   ├── pricing.ts            # Deterministic itemized rate calculator
│   ├── dispatch.ts           # 2+ staff filter + weighted shop scoring + cascade hops
│   ├── llm.ts                # LangChain model factory (env-switchable + mock)
│   ├── triage.ts             # AI Triage agent (1 structured call + major-fault catch + 4s fallback)
│   └── service.ts            # Real RescueService implementation
├── data/                     # AGENT 1 OWNS
│   ├── shops.json            # 6–8 seeded Karachi workshops (deterministic order, 2+ staff)
│   ├── safe_spots.json       # 6 lit 24/7 petrol pumps / police checkposts
│   ├── landmarks.json        # 5 corridor presets (lat, lng)
│   └── pricing.json          # Synced bike & car itemized rates + mechanical_tow
├── api/                      # AGENT 2 OWNS
│   ├── handlers.ts           # Route logic calling injected RescueService
│   └── mock-service.ts       # Contract-compliant mock for independent dev/tests
├── web/                      # AGENT 2 OWNS
│   ├── RescueScreen.tsx      # Single mobile-first UI (3 stacked cards)
│   ├── components/           # IntakeCard, TriageQuoteCard, RiderSimCard
│   └── familyAlert.ts        # Plain wa.me pre-filled URL builder
├── adapters/                 # EMPTY NOW (reserved for Later: whatsapp, osrm, jazzcash, db)
├── app/                      # THIN NEXT.JS WRAPPER (AGENT 2 OWNS; wiring done at integration)
│   ├── page.tsx              # Renders <RescueScreen />
│   └── api/                  # Re-exports handlers from api/handlers.ts
└── tests/
    ├── core/                 # AGENT 1 OWNS (*.test.ts)
    ├── api/                  # AGENT 2 OWNS (*.test.ts)
    └── web/                  # AGENT 2 OWNS (*.test.ts)

```

**Zero-Conflict Rule:** Agent 1 NEVER edits `api/`, `web/`, `app/`, `tests/api/`, or `tests/web/`. Agent 2 NEVER edits `core/` (except reading `contracts.ts`), `data/`, or `tests/core/`.

## 4. Mandatory Feature Progression (Strict TDD Flow)

Every feature MUST move through these 8 steps in exact order. No skipping.

```
feature branch
  → feature specs       (spec/features/<id>-spec.md)
  → feature plan        (spec/features/<id>-plan.md)
  → feature tasks       (spec/features/<id>-tasks.md)
  → feature tests (red) (failing Vitest specs committed BEFORE code)
  → code                (minimal code to pass — no unrequested extras)
  → feature tests green (npm test passes 100%, zero skipped tests)
  → final review        (checklist passed before merge to main)

```

### Git Branch & Commit Convention

* **Base branch:** `main` (always runnable & green)

* **Branches:**

  * `feat/a1-<short-name>` — Agent 1 features

  * `feat/a2-<short-name>` — Agent 2 features

  * `feat/int-<short-name>` — Final integration wiring

* **Commit prefixes (1:1 with progression):**

  `spec:` | `plan:` | `task:` | `test(red):` | `feat:` | `test(green):` | `review:`

## 5. Frozen Shared Contract (Day 0 — Independence Seam)

Locked **before** Agent 1 and Agent 2 branch. Neither agent may change `core/contracts.ts` unilaterally; any change requires updating the contract + notifying both agents first.

### Canonical State Enum (MVP)

`NEW` → `TRIAGED` → `OFFERED` → `ACCEPTED` → `DONE`

Branches: `OFFERED` → `OFFERED` (next shop on `decline`/`timeout`, max 3 hops) | `OFFERED` → `ESCALATED` (all shops exhausted) | `TRIAGED` → `ESCALATED` (optional fast-path if no `mechanical_tow` partner is online)

> *Future states reserved (do NOT build now):* `EN_ROUTE`, `ARRIVED_OTP`, `CHANGE_ORDER`

### Core Enums

* `VehicleType`: `'bike' | 'car'`

* `ServiceType`: `'puncture' | 'battery_jumpstart' | 'safe_spot_push' | 'mechanical_tow'`

* `RiskLevel`: `'LOW' | 'MEDIUM' | 'HIGH'`

* `SafetyDirective`: `'STAY_IN_VEHICLE' | 'MOVE_TO_SAFE_SPOT'`

* `DispatchAction`: `'accept' | 'decline' | 'timeout'`

### Key Fields on `RescueJob` (in `core/contracts.ts`)

* `id`, `state`, `createdAt`, `updatedAt`

* `input`: `{ text?: string; landmarkId: string; quickTap?: { vehicle: VehicleType; service: ServiceType } }`

* `triage`: `{ vehicle: VehicleType; service: ServiceType; riskLevel: RiskLevel; riskFlags: string[]; reply: string; confidence: number; majorFaultDetected: boolean }`

* `safety`: `{ directive: SafetyDirective; adviceText: string; nearestSafeSpot: SafeSpot; distanceMeters: number }`

* `quote`: `{ serviceFee: number; calloutFee: number; safetyFee: number; totalPkr: number; shopPayoutPkr: number; platformFeePkr: number }`

* `dispatch`: `{ currentShop?: ShopOffer; triedShopIds: string[]; hopCount: number; etaBandMin?: [number, number]; otp?: string }`

* `events`: `Array<{ state: JobState; timestamp: string; note?: string }>` (append-only audit trace)

### API Endpoints (5 Endpoints + Reset)

| Method & Path | Input | Output | 
| ----- | ----- | ----- | 
| `POST /api/triage` | `{ text?: string; landmarkId: string; quickTap?: { vehicle: VehicleType; service: ServiceType } }` | `{ job: RescueJob; fallbackUsed: boolean }` | 
| `POST /api/dispatch/next` | `{ jobId: string }` | `{ job: RescueJob; offerTimeoutSec: number }` | 
| `POST /api/dispatch/respond` | `{ jobId: string; action: DispatchAction }` | `{ job: RescueJob }` | 
| `POST /api/job/complete` | `{ jobId: string }` | `{ job: RescueJob }` | 
| `GET /api/job/[id]` | URL param `id` | `{ job: RescueJob; familyAlertUrl: string }` | 
| `POST /api/demo/reset` | `{}` | `{ ok: true }` | 

### Injectable Interface (`RescueService` in `core/contracts.ts`)

* `triage(input)` → `Promise<{ job: RescueJob; fallbackUsed: boolean }>`

* `offerNext(jobId)` → `Promise<{ job: RescueJob; offerTimeoutSec: number }>`

* `respondOffer(jobId, action)` → `Promise<{ job: RescueJob }>`

* `completeJob(jobId)` → `Promise<{ job: RescueJob }>`

* `getJob(jobId)` → `Promise<{ job: RescueJob; familyAlertUrl: string }>`

* `resetDemo()` → `Promise<void>`

> `api/handlers.ts` accepts any `RescueService`. Agent 2 develops against `api/mock-service.ts`. Integration swaps **1 line** to inject `core/service.ts`.

## 6. Synced Deterministic Pricing & Dispatch Rules (Agent 1 Spec)

### Locked `data/pricing.json` Table (PKR — Zero Contradictions)

| Vehicle | Service | Service Fee | Callout Fee | Safety Fee | Total (Customer Pays) | Shop Payout | 
| ----- | ----- | ----- | ----- | ----- | ----- | ----- | 
| `bike` | `puncture` | 250 | 250 | 200 | **Rs. 700** | Rs. 500 (71%) | 
| `bike` | `safe_spot_push` | 300 | 250 | 150 | **Rs. 700** | Rs. 550 (79%) | 
| `car` | `safe_spot_push` | 450 | 250 | 200 | **Rs. 900** | Rs. 700 (78%) | 
| `car` | `puncture` | 600 | 400 | 250 | **Rs. 1,250** | Rs. 1,000 (80%) | 
| `car` | `battery_jumpstart` | 600 | 400 | 250 | **Rs. 1,250** | Rs. 1,000 (80%) | 
| `car` | `mechanical_tow` | 600 | 0 | 0 | **Rs. 600** *(Senior Mechanic Visit; Tow quoted separately)* | Rs. 500 | 

* Extra distance rule: `+ Rs. 50/km` beyond `3 km` (deterministic in `core/pricing.ts`).

### Deterministic Shop Filtering & Scoring (`core/dispatch.ts`)

* **Hard Filters BEFORE scoring:**

  1. `shop.services.includes(job.triage.service)`

  2. `shop.online === true`

  3. `shop.staffCount >= 2` (enforces 2+ staff rule so 1-person shops never ghost at 2 AM)

  4. `!job.dispatch.triedShopIds.includes(shop.id)`

* **MVP Scoring Formula (3-Factor):**

  `Score = 0.50 * (1 / etaNorm) + 0.30 * (shop.nightReady ? 1 : 0) + 0.20 * (shop.rating / 5)`

  *(Pilot Phase upgrades this to 5-factor by adding `KYC_Tier` and `WalletHealth` inside `dispatch.ts` without changing contracts.)*

* **Honest ETA Band Formula:**

  `roadKm = haversineKm * 1.8` → `minEta = Math.max(8, Math.round((roadKm / 22) * 60))` → `etaBandMin = [minEta, minEta + 8]`.

## 7. Independent 2-Agent Work Division

| Dimension | Agent 1 — Core Domain & AI | Agent 2 — API, Web UI & Demo UX | 
| ----- | ----- | ----- | 
| **Owns** | `data/`, `core/*` (except frozen contract changes), `tests/core/` | `api/`, `web/`, `app/`, `tests/api/`, `tests/web/` | 
| **Depends On** | Only `core/contracts.ts` (Day 0) | Only `core/contracts.ts` + own `api/mock-service.ts` (Day 0) | 
| **Blocked By Other Agent?** | **NO** | **NO** | 
| **Delivers** | Seeded JSON, `globalThis` state machine, synced pricing engine, 2+ staff weighted cascade dispatch, LangChain env-switchable `llm.ts` (`mock` + cheapest live provider), `triage.ts` (with major-fault catch + Smart Stay-In-Car safety rule + 4s fallback), real `service.ts` | API handlers, Next.js `app/api/*` & `app/page.tsx`, single mobile-first UI (3 stacked cards), 10s countdown UI, `Accept`/`Decline`/`Timeout`/`Mark Done`/`Reset Demo` controls, `wa.me` Family Alert link | 
| **Test Proof (Independent)** | All unit tests in `tests/core/` green using `LLM_PROVIDER=mock` | All handler/UI tests in `tests/api/` & `tests/web/` green using `mock-service.ts` | 

### Integration Step (`feat/int-wire-core`) — Target < 15 Min

1. Merge `feat/a1-*` and `feat/a2-*` into `main` (zero overlapping files).

2. Swap default service binding in `app/api/*` from `mock-service.ts` to `core/service.ts`.

3. Run `npm test` + `npx tsc --noEmit` + 1 manual 60-second end-to-end live demo walkthrough (both `mock` mode and cheapest live LLM key).

4. Tag `v0.1-mvp`.

## 8. MVP Scope Lock

### In Scope (6 Items Only)

1. **Single Mobile Web Screen** — text box (Roman Urdu/English), quick-tap buttons (`Puncture`, `Jumpstart`, `Safe-Spot`, `Mechanical/Tow`), dropdown of 5 Karachi landmarks.

2. **AI Triage Agent (LangChain, 1 Structured Call)** — parses text into `{ vehicle, service, riskLevel, majorFaultDetected, reply }`; catches non-battery mechanical faults (`bright lights + cranking / overheating / fuel pump` → `mechanical_tow`); falls back to quick-tap on timeout (`>4s`) or invalid output.

3. **Auto-Cascade Dispatch + Sim Controls** — 2+ staff filter + 3-factor weighted score from 6–8 seeded shops; 10s demo timer; `Accept` / `Decline` / `Timeout` buttons auto-cascade to Shop #2/#3 (max 3 hops) or `ESCALATED`.

4. **Fixed Price + Smart Safety Card** — locked itemized breakdown from `data/pricing.json` + nearest lit 24/7 Safe-Spot + **Stay-In-Car Safety Directive** when `riskLevel === 'HIGH'` and Safe-Spot is `>= 100m` away.

5. **Verified Rider Card + 4-Digit OTP + `wa.me` Alert** — shop, rider, mock verified badge, honest ETA band (`[min, min+8]`), OTP, and plain pre-filled `wa.me` link.

6. **In-Memory State (`globalThis`) + Modular Files** — valid state transitions only; clean separation ready for future `adapters/`.

### Out of Scope (Do NOT Build in MVP — Deferred to Pilot/Scale)

* WhatsApp Business Cloud API / webhooks / bot

* Audio/voice-note upload or Whisper STT

* Interactive draggable map or live GPS tracking

* Photo upload / Fair-Quote Vision AI

* Watchdog post-OTP *"I'm Safe"* timer flow

* Risk-Tiered Verification UI (Phone OTP / Rs. 200 refundable hold for dark alleys)

* JazzCash/EasyPaisa SDK, escrow, or Partner Rolling Reserve wallet UI (Pilot: first 3 jobs 0% fee → Rs. 1,500 rolling reserve)

* B2B Corporate HR Retainers, Capped Delivery Fleet SLAs, Mehfooz Annual Pass billing, or Plan Toggle in UI

* Database / Prisma / migrations (in-memory only)

* Real KYC/police checks, masked phone relay, sealed-can fuel delivery, native mobile apps

## 9. Non-Negotiable Technical, AI & Safety Guardrails

1. **Zero LLM Math:** Never let the LLM compute price, OTP, ETA, distance, or state transitions. Those stay 100% deterministic in TypeScript.

2. **Schema-Validated AI Output:** Always parse LangChain responses through Zod (`withStructuredOutput` + explicit safe parse).

3. **4-Second AI Timeout Fallback:** If LLM call exceeds `4000ms`, errors, or lacks an API key → return `fallbackUsed: true` and show quick-tap buttons cleanly (never crash or hang).

4. **Smart Stay-In-Car Safety Rule:** Always attach nearest lit 24/7 `safeSpot`, **but** if `riskLevel === 'HIGH'` (solo/late-night) and `distanceMeters >= 100`, set `directive = 'STAY_IN_VEHICLE'` (advise locking doors + hazard lights ON instead of walking in the dark). Only set `'MOVE_TO_SAFE_SPOT'` if `< 100m` (clear line of sight) or low-risk daytime.

5. **Major-Fault Catch (No Wasted Bike Dispatch):** If user describes engine overheating, fuel pump failure, or bright headlights while car won't start, route to `mechanical_tow` (senior mechanic/tow) instead of dispatching a bike jumper rider.

6. **Next.js `globalThis` State Anchor:** Store the in-memory job `Map` on `globalThis` in `core/state.ts` so Next.js dev hot-reloads and separate route bundles share one consistent store across `/api/triage`, `/api/dispatch/*`, and `/api/job/[id]`.

7. **Honest ETA Bands & No Loose Fuel:** Use `Haversine_km * 1.8 / 22 km/h` → `[min, min+8] min`, never hard `"15 min"`. Never offer loose-bottle petrol delivery.

8. **Secrets Safety:** No API keys in code or git. Only commit `.env.example`.

## 10. Polished MVP Quality Bar (Fast, Zero Wander)

* **Mobile-First:** Cleanly usable at `390px` width (and centered phone-like container on desktop projector during demos).

* **Zero Silent Actions:** Show clear loading state during triage, live countdown (`OFFERED • 08s`) during dispatch, and visible inline errors/fallback notices.

* **Deterministic Demo Seed:** Shop #1 in `data/shops.json` always wins Karsaz Jumpstart scoring first so judges reliably see **Shop #1 Timeout → Shop #2 Auto-Cascade**. Include at least 1 shop supporting `mechanical_tow` for testing the major-fault path.

* **Reset Demo Button:** 1 tap restores clean initial state for repeat judge runs.

* **Zero Unapproved Deps:** Add packages only if strictly required for stack above.

* **Single Commands:** `npm run dev` starts everything; `npm test` runs all unit + API + UI tests.

## 11. Final Review Checklist (Gate Before Merge to `main`)

* \[ \] Followed full progression (`branch → specs → plan → tasks → tests(red) → code → tests(green) → review`)

* \[ \] All tests pass via `npm test` (0 failures, 0 `.skip`)

* \[ \] `npx tsc --noEmit` passes with zero errors

* \[ \] Only files owned by the assigned agent were touched (no cross-boundary edits)

* \[ \] `core/contracts.ts` matches frozen Day 0 spec

* \[ \] `core/state.ts` uses `globalThis` singleton store (verified across API routes in `npm run dev`)

* \[ \] Out-of-scope features (B2B toggle, Risk-Tiered Hold, WA API, DB) were NOT added

* \[ \] Works cleanly with `LLM_PROVIDER=mock` (no key required)

* \[ \] No secrets committed; `.env.example` stays up to date

## 12. Environment Variables (`.env.example`)

```
LLM_PROVIDER=mock            # mock | google | openai | anthropic
LLM_MODEL=                   # e.g., cheapest Flash-Lite / mini model for chosen provider
LLM_API_KEY=                 # blank allowed when LLM_PROVIDER=mock
LLM_TIMEOUT_MS=4000          # hard fallback threshold
DEMO_OFFER_TIMEOUT_SEC=10    # 10s demo timer (60s live later)

```

## 13. Derivation Rule for Downstream Docs

* **`spec/main-plan.md`** derives: Day 0 contract lock → Agent 1 feature sequence (parallel) + Agent 2 feature sequence (parallel) → Integration & Demo rehearsal.

* **`spec/main-tasks.md`** breaks every feature into atomic checkboxes enforcing the 8-step progression with explicit owner tag (`[CONTRACT]`, `[A1]`, `[A2]`, `[INT]`).