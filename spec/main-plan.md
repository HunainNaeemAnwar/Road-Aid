# Road-Aid — Master Implementation Plan (`spec/main-plan.md`)

> **Status:** Active Execution Plan (Derived 1:1 from `spec/main-spec.md`)  
> **Derives:** `spec/main-tasks.md` → per-feature `spec/features/<id>-{spec,plan,tasks}.md`  
> **Target:** Ship a verified, demo-ready **Road-Aid** MVP in 3 hours using **2 independent agents** running in parallel with zero merge conflicts.

---

## 1. Execution Strategy & Parallel Architecture

The build is split into **three gated phases**. Phase 0 freezes the shared contract on `main` so Agent 1 (Core & AI) and Agent 2 (API & Web UI) work 100% independently in Phase 1 without ever touching each other's files.

```text
[Phase 0: Day 0 Contract Lock]  ── main (frozen core/contracts.ts + scaffold)
         │
         ├──────────────────────────────────────────┐
         ▼                                          ▼
[Phase 1A: Agent 1 — Core & AI]          [Phase 1B: Agent 2 — API & Web UI]
  A1-01 Seed Data (data/*.json)            A2-01 Mock Service (api/mock-service.ts)
  A1-02 State Machine + globalThis         A2-02 API Handlers + app/api/* routes
  A1-03 Pricing + Smart Safety Rule        A2-03 Family Alert wa.me URL Builder
  A1-04 2+ Staff Cascade Dispatch          A2-04 Mobile UI + 10s Timer + Judge Sim
  A1-05 LangChain Factory + AI Triage
  A1-06 Real RescueService Wiring
         │                                          │
         └────────────────────┬─────────────────────┘
                              ▼
             [Phase 2: Integration (< 15 min)]
               Merge A1 + A2 → Swap 1 line to core/service.ts
               → Full Verification Gate → 60-Sec Demo → Tag v0.1-mvp
```

---

## 2. Phase 0 — Day 0 Bootstrap & Frozen Contract (`[CONTRACT]`)

**Goal:** Establish a green, runnable Next.js + TypeScript + Vitest baseline and lock `core/contracts.ts` before any feature branch is created.

| Step | Files Touched | Deliverable |
| :--- | :--- | :--- |
| **0.1 Repo & Tooling** | `package.json`, `tsconfig.json`, `vitest.config.ts`, `.env.example`, `adapters/.gitkeep` | Next.js (App Router), Tailwind CSS, Zod, `@langchain/core`, Vitest configured; `npm run dev`, `npm test`, `npx tsc --noEmit` work out of the box. |
| **0.2 Frozen Contracts** | `core/contracts.ts` | Zod schemas + exported TS types for `VehicleType`, `ServiceType` (incl. `mechanical_tow`), `RiskLevel`, `SafetyDirective` (`STAY_IN_VEHICLE \| MOVE_TO_SAFE_SPOT`), `DispatchAction`, `JobState`, `SafeSpot`, `ShopOffer`, `RescueJob`, API payloads, and injectable `RescueService` interface. |

**Phase 0 Exit Gate:**
- `npx tsc --noEmit` exits `0`.
- `npm test` runs and exits `0`.
- `core/contracts.ts` is committed to `main` and frozen.

---

## 3. Phase 1A — Agent 1 Feature Sequence (`[A1]` — Core Domain & AI)

**Owned Paths:** `data/`, `core/*` (except unilateral changes to `contracts.ts`), `tests/core/`.  
**Progression:** Every feature follows the strict 8-step TDD flow (`branch → spec → plan → tasks → test(red) → feat → test(green) → review`).

| Feature ID | Branch | Files Owned | Core Responsibilities & Rules |
| :--- | :--- | :--- | :--- |
| **A1-01** | `feat/a1-seed-data` | `data/shops.json`, `data/safe_spots.json`, `data/landmarks.json`, `data/pricing.json`, `tests/core/data.test.ts` | Seed 6–8 Karachi shops (2+ staff, deterministic Karsaz #1 winner, at least 1 `mechanical_tow` partner, plus 1 single-staff shop to prove filter exclusion), 6 lit 24/7 Safe-Spots, 5 corridor landmarks, and synced 6-SKU `pricing.json`. |
| **A1-02** | `feat/a1-state-store` | `core/state.ts`, `tests/core/state.test.ts` | Canonical state enum (`NEW → TRIAGED → OFFERED → ACCEPTED → DONE / ESCALATED`), strict transition guard (throws on illegal jumps), append-only `events[]` trace, `resetDemo()`, and **`globalThis.__roadaidStore` singleton Map** so Next.js dev hot-reloads never drop state. |
| **A1-03** | `feat/a1-pricing-safety` | `core/pricing.ts`, `tests/core/pricing.test.ts` | Pure deterministic calculator reading `data/pricing.json` (+ Rs. 50/km beyond 3 km; returns `totalPkr`, `shopPayoutPkr`, `platformFeePkr`). Includes Smart Safety helper: returns nearest lit 24/7 `safeSpot`, sets `STAY_IN_VEHICLE` when `riskLevel === 'HIGH'` and `distanceMeters >= 100`, else `MOVE_TO_SAFE_SPOT`. |
| **A1-04** | `feat/a1-cascade-dispatch` | `core/dispatch.ts`, `tests/core/dispatch.test.ts` | Hard filters (`service`, `online`, `staffCount >= 2`, `!triedShopIds`), 3-factor scoring (`0.50 * (1/etaNorm) + 0.30 * nightReady + 0.20 * (rating/5)`), honest ETA band (`haversineKm * 1.8 / 22 km/h → [min, min+8]`), 4-digit OTP on `accept`, auto-cascade on `decline`/`timeout` (max 3 hops → `ESCALATED`). |
| **A1-05** | `feat/a1-llm-triage` | `core/llm.ts`, `core/triage.ts`, `tests/core/triage.test.ts` | Env-switchable LangChain factory (`mock \| google \| openai \| anthropic` — provider imports isolated strictly in `core/llm.ts`). Single structured Zod-validated triage call parsing Roman Urdu/English panic text, catching non-battery mechanical faults (`bright lights + cranking / overheating / fuel pump` → `mechanical_tow`), and enforcing a hard `4000ms` timeout fallback (`fallbackUsed: true`). |
| **A1-06** | `feat/a1-service-wiring` | `core/service.ts`, `tests/core/service.test.ts` | Implements `RescueService` by composing `state`, `pricing`, `dispatch`, and `triage`. End-to-end core integration tests running cleanly under `LLM_PROVIDER=mock`. |

**Phase 1A Exit Gate:**
- All tests in `tests/core/*.test.ts` pass 100% under `LLM_PROVIDER=mock` (0 skipped).
- Zero edits outside `data/`, `core/`, `tests/core/`, and `spec/features/a1-*`.

---

## 4. Phase 1B — Agent 2 Feature Sequence (`[A2]` — API, Web UI & Demo UX)

**Owned Paths:** `api/`, `web/`, `app/`, `tests/api/`, `tests/web/`.  
**Independence:** Runs in parallel with Agent 1 using `api/mock-service.ts`.

| Feature ID | Branch | Files Owned | Core Responsibilities & Rules |
| :--- | :--- | :--- | :--- |
| **A2-01** | `feat/a2-mock-service` | `api/mock-service.ts`, `tests/api/mock-service.test.ts` | Contract-compliant mock implementing `RescueService` with deterministic demo fixtures: Karsaz night jumpstart (`STAY_IN_VEHICLE`), Shop #1 timeout → Shop #2 cascade, `mechanical_tow` major-fault path, and `resetDemo()`. |
| **A2-02** | `feat/a2-api-routes` | `api/handlers.ts`, `app/api/triage/route.ts`, `app/api/dispatch/next/route.ts`, `app/api/dispatch/respond/route.ts`, `app/api/job/complete/route.ts`, `app/api/job/[id]/route.ts`, `app/api/demo/reset/route.ts`, `tests/api/handlers.test.ts` | Pure handler factory `createHandlers(service: RescueService)` with Zod input validation and clean `400`/`404`/`409` error responses. Thin Next.js route files export handlers wired to `mock-service.ts` (1-line swap at integration). |
| **A2-03** | `feat/a2-family-alert` | `web/familyAlert.ts`, `tests/web/familyAlert.test.ts` | Builds plain pre-filled `https://wa.me/?text=...` URL containing landmark, shop name, rider name, ETA band, and 4-digit OTP. Zero WhatsApp API dependency. |
| **A2-04** | `feat/a2-mobile-ui` | `web/RescueScreen.tsx`, `web/components/IntakeCard.tsx`, `web/components/TriageQuoteCard.tsx`, `web/components/RiderSimCard.tsx`, `app/page.tsx`, `tests/web/RescueScreen.test.tsx` | Mobile-first (`390px` base, centered phone container on desktop) single-screen UI with 3 stacked cards: (1) Roman Urdu text box + 5-landmark dropdown + 4 quick-tap buttons (`Puncture`, `Jumpstart`, `Safe-Spot`, `Mechanical/Tow`), (2) Triage summary + Smart Safety banner (`STAY_IN_VEHICLE` vs `MOVE_TO_SAFE_SPOT`) + locked itemized quote, (3) Verified Rider Card + live `OFFERED • 08s` countdown + Judge Sim controls (`Accept`, `Decline`, `Timeout`, `Mark Done`, `Reset Demo`) + 1-tap Family Alert button. |

**Phase 1B Exit Gate:**
- All tests in `tests/api/*.test.ts` and `tests/web/*.test.tsx` pass 100% against `mock-service.ts`.
- Mobile layout verified cleanly at `390px` width with zero silent clicks or unhandled states.

---

## 5. Phase 2 — Integration & Demo Hardening (`[INT]` — Target `< 15 Min`)

**Branch:** `feat/int-wire-core`

1. **Merge Both Tracks:** Merge all reviewed `feat/a1-*` and `feat/a2-*` PRs into `main` (zero conflicting paths).
2. **1-Line Service Swap:** Update the single service binding in `api/handlers.ts` (or `app/api/_service.ts`) from `api/mock-service.ts` to `core/service.ts`.
3. **Full Automated Gate:**
   - `npm test` (core + api + web all green, 0 skipped)
   - `npx tsc --noEmit` (0 type errors)
   - `npm run build` (clean production Next.js build)
4. **Live Cross-Route State Check (`npm run dev`):** Run `POST /api/triage` → `POST /api/dispatch/next` → `POST /api/dispatch/respond` in browser to confirm `globalThis.__roadaidStore` persists across hot-reloaded App Router handlers.
5. **Dual-Mode Smoke Test:** Verify 60-second demo works in both `LLM_PROVIDER=mock` (offline safety net) and with live cheapest LLM key in `.env`.
6. **Release Tag:** Commit review checklist and tag `v0.1-mvp`.

---

## 6. Key Risks & Concrete Mitigations

| Risk | Likelihood | Impact | Mitigation Built Into Plan |
| :--- | :---: | :---: | :--- |
| **Next.js dev mode drops in-memory `Map` between routes** | High | High | Mandate `globalThis.__roadaidStore` singleton in `A1-02` and verify live in Phase 2 Step 4. |
| **Live LLM API fails, rate-limits, or exceeds 4s mid-demo** | Medium | High | `core/triage.ts` enforces a `4000ms` `AbortController` timeout returning `fallbackUsed: true` + instant quick-tap UI; `LLM_PROVIDER=mock` works 100% offline. |
| **Non-deterministic shop ranking breaks live demo script** | Medium | Medium | Seed `data/shops.json` in `A1-01` with verified coordinates/scores so Shop #1 deterministically wins Karsaz Jumpstart and Shop #2 wins cascade hop #2. |
| **Contract drift between Agent 1 and Agent 2** | Low | High | `core/contracts.ts` is frozen in Phase 0; neither agent edits it unilaterally. |
| **Scope creep (B2B toggle, WA API, DB, Voice STT)** | Medium | High | Explicit out-of-scope gate checked on every feature's final review before merging to `main`. |

---

## 7. 60-Second Hackathon Demo Verification Script

Run this exact click sequence after Phase 2 integration to confirm MVP readiness:

1. **0:00–0:12 (Intake):** Select `Karsaz Flyover, Shahrah-e-Faisal` and paste solo-night Roman Urdu battery panic text.
2. **0:12–0:24 (Triage + Safety):** Confirm `HIGH` risk, `battery_jumpstart`, `STAY_IN_VEHICLE` safety banner (with nearest lit PSO pump info), and locked **Rs. 1,250** itemized quote.
3. **0:24–0:38 (Live Failure Recovery):** Let/click **Timeout** on Shop #1 → confirm live auto-cascade to Shop #2 (`OFFERED • 10s`).
4. **0:38–0:50 (Accept + Trust):** Click **Accept** on Shop #2 → confirm Verified Rider Card, honest ETA band (`[min, min+8]`), and 4-digit OTP.
5. **0:50–1:00 (Close + Reset):** Tap **Share Family Safety Alert** (`wa.me` pre-filled link), click **Mark Done**, then tap **Reset Demo** to verify clean replay.
6. **Bonus Edge Check (10s):** Paste a bright-lights / fuel-pump symptom text → confirm AI routes to `mechanical_tow` (Rs. 600 Senior Mechanic visit) without wasting a bike puncture rider.
