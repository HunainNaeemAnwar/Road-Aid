# Road-Aid — Master Task List (`spec/main-tasks.md`)

> **Status:** Active Execution Checklist (Derived 1:1 from `spec/main-spec.md` & `spec/main-plan.md`)  
> **Owner Tags:** `[CONTRACT]` Day 0 Shared Lock | `[A1]` Agent 1 (Core & AI) | `[A2]` Agent 2 (API & Web UI) | `[INT]` Final Integration  
> **Rule:** Every feature (`A1-*`, `A2-*`) MUST follow the 8-step TDD progression (`branch → spec → plan → tasks → test(red) → feat → test(green) → review`). Tick a box ONLY after its verification command passes.

---

## Phase 0 — Day 0 Bootstrap & Frozen Contract (`[CONTRACT]`)

> **Run FIRST on `main` by 1 agent before Agent 1 and Agent 2 branch.**

- [x] **[CONTRACT] T0-1: Scaffold Repo & Tooling**
  - **Files:** `package.json`, `tsconfig.json`, `vitest.config.ts`, `.env.example`, `adapters/.gitkeep`, `spec/features/.gitkeep`
  - **Acceptance:** Next.js (App Router + TypeScript + Tailwind CSS), `zod`, `@langchain/core`, and `vitest` installed; `.env.example` contains `LLM_PROVIDER=mock`, `LLM_MODEL=`, `LLM_API_KEY=`, `LLM_TIMEOUT_MS=4000`, `DEMO_OFFER_TIMEOUT_SEC=10`.
  - **Verify:** `npx tsc --noEmit && npm test` exits `0`.

- [x] **[CONTRACT] T0-2: Lock Frozen Shared Contract (`core/contracts.ts`)**
  - **Files:** `core/contracts.ts`
  - **Acceptance:** Exports Zod schemas + TS types for `VehicleType`, `ServiceType` (`puncture | battery_jumpstart | safe_spot_push | mechanical_tow`), `RiskLevel`, `SafetyDirective` (`STAY_IN_VEHICLE | MOVE_TO_SAFE_SPOT`), `DispatchAction`, `JobState`, `SafeSpot`, `ShopOffer`, `RescueJob`, API request/response schemas, and `RescueService` interface (`triage`, `offerNext`, `respondOffer`, `completeJob`, `getJob`, `resetDemo`).
  - **Verify:** `npx tsc --noEmit` exits `0`; committed to `main` and frozen.

- [ ] **[CONTRACT] T0-3: Parallel Worktree Setup (Optional if Running Both Agents Simultaneously)**
  - **Command:** `git worktree add ../road-aid-a1 main` and `git worktree add ../road-aid-a2 main`
  - **Acceptance:** Agent 1 works inside `../road-aid-a1`, Agent 2 works inside `../road-aid-a2`; zero branch switching collisions.

---

## Phase 1A — Agent 1 Parallel Track (`[A1]` — Core Domain & AI)

> **Owned Paths:** `data/`, `core/*` (read-only `contracts.ts`), `tests/core/`, `spec/features/a1-*`.  
> **NEVER edit:** `api/`, `web/`, `app/`, `tests/api/`, `tests/web/`.

### Feature A1-01: Seed Data (`feat/a1-seed-data`)
- [x] **[A1] A1-01.1** Create branch `feat/a1-seed-data` and write `spec/features/a1-01-{spec,plan,tasks}.md` (`spec:`, `plan:`, `task:`)
- [x] **[A1] A1-01.2** Write failing Vitest schema & seed validation tests in `tests/core/data.test.ts` (`test(red):`)
- [x] **[A1] A1-01.3** Create `data/shops.json` (6–8 Karachi shops: 2+ staff, deterministic Karsaz #1 winner, >=1 `mechanical_tow` shop, + 1 single-staff shop for filter test), `data/safe_spots.json` (6 lit 24/7 pumps/posts), `data/landmarks.json` (5 corridor presets), and synced 6-SKU `data/pricing.json` (`feat:`)
- [x] **[A1] A1-01.4** Verify `npm test -- tests/core/data.test.ts` + `npx tsc --noEmit` green, complete review checklist, merge to `main` (`test(green):`, `review:`)

### Feature A1-02: State Machine & `globalThis` Store (`feat/a1-state-store`)
- [x] **[A1] A1-02.1** Create branch `feat/a1-state-store` and write `spec/features/a1-02-{spec,plan,tasks}.md`
- [x] **[A1] A1-02.2** Write failing tests in `tests/core/state.test.ts` covering legal transitions, illegal-jump rejection, append-only `events[]`, `resetDemo()`, and `globalThis.__roadaidStore` persistence (`test(red):`)
- [x] **[A1] A1-02.3** Implement `core/state.ts` using `globalThis.__roadaidStore` singleton `Map` (`feat:`)
- [x] **[A1] A1-02.4** Verify `npm test -- tests/core/state.test.ts` + `npx tsc --noEmit` green, review, merge to `main`

### Feature A1-03: Deterministic Pricing & Smart Safety Rule (`feat/a1-pricing-safety`)
- [x] **[A1] A1-03.1** Create branch `feat/a1-pricing-safety` and write `spec/features/a1-03-{spec,plan,tasks}.md`
- [x] **[A1] A1-03.2** Write failing tests in `tests/core/pricing.test.ts` covering all 6 SKUs (`bike.puncture` 700, `bike.safe_spot_push` 700, `car.safe_spot_push` 900, `car.puncture` 1250, `car.battery_jumpstart` 1250, `car.mechanical_tow` 600), `+Rs. 50/km` beyond 3 km, and Smart Safety (`HIGH` + `>=100m` → `STAY_IN_VEHICLE`; `<100m` or low-risk → `MOVE_TO_SAFE_SPOT`) (`test(red):`)
- [x] **[A1] A1-03.3** Implement `core/pricing.ts` reading `data/pricing.json` and `data/safe_spots.json` (`feat:`)
- [x] **[A1] A1-03.4** Verify `npm test -- tests/core/pricing.test.ts` + `npx tsc --noEmit` green, review, merge to `main`

### Feature A1-04: 2+ Staff Weighted Cascade Dispatch (`feat/a1-cascade-dispatch`)
- [x] **[A1] A1-04.1** Create branch `feat/a1-cascade-dispatch` and write `spec/features/a1-04-{spec,plan,tasks}.md`
- [x] **[A1] A1-04.2** Write failing tests in `tests/core/dispatch.test.ts` covering `staffCount >= 2` hard filter, 3-factor scoring, honest ETA band (`[min, min+8]`), 4-digit OTP on `accept`, auto-cascade on `decline`/`timeout`, and `ESCALATED` after max 3 hops (`test(red):`)
- [x] **[A1] A1-04.3** Implement `core/dispatch.ts` (`feat:`)
- [x] **[A1] A1-04.4** Verify `npm test -- tests/core/dispatch.test.ts` + `npx tsc --noEmit` green, review, merge to `main`

### Feature A1-05: Env-Switchable LangChain Factory & AI Triage (`feat/a1-llm-triage`)
- [x] **[A1] A1-05.1** Create branch `feat/a1-llm-triage` and write `spec/features/a1-05-{spec,plan,tasks}.md`
- [x] **[A1] A1-05.2** Write failing tests in `tests/core/triage.test.ts` covering `LLM_PROVIDER=mock`, Roman Urdu panic parsing, `mechanical_tow` major-fault catch (bright lights + cranking / overheating / fuel pump), Zod validation, and `>4000ms` timeout returning `fallbackUsed: true` (`test(red):`)
- [x] **[A1] A1-05.3** Implement `core/llm.ts` (sole file importing LangChain providers) and `core/triage.ts` (`feat:`)
- [x] **[A1] A1-05.4** Verify `npm test -- tests/core/triage.test.ts` + `npx tsc --noEmit` green, review, merge to `main`

### Feature A1-06: Real `RescueService` Wiring (`feat/a1-service-wiring`)
- [x] **[A1] A1-06.1** Create branch `feat/a1-service-wiring` and write `spec/features/a1-06-{spec,plan,tasks}.md`
- [x] **[A1] A1-06.2** Write failing end-to-end core flow tests in `tests/core/service.test.ts` (Karsaz Jumpstart + Timeout Cascade + Accept + Complete + Reset + `mechanical_tow` path) (`test(red):`)
- [x] **[A1] A1-06.3** Implement `core/service.ts` conforming strictly to `RescueService` (`feat:`)
- [x] **[A1] A1-06.4** Verify `npm test -- tests/core/` + `npx tsc --noEmit` 100% green under `LLM_PROVIDER=mock`, review, merge to `main`

---

## Phase 1B — Agent 2 Parallel Track (`[A2]` — API, Web UI & Demo UX)

> **Owned Paths:** `api/`, `web/`, `app/`, `tests/api/`, `tests/web/`, `spec/features/a2-*`.  
> **NEVER edit:** `core/`, `data/`, `tests/core/`.

### Feature A2-01: Contract-Compliant Mock Service (`feat/a2-mock-service`)
- [x] **[A2] A2-01.1** Create branch `feat/a2-mock-service` and write `spec/features/a2-01-{spec,plan,tasks}.md`
- [x] **[A2] A2-01.2** Write failing tests in `tests/api/mock-service.test.ts` validating `RescueService` contract compliance, Shop #1 timeout → Shop #2 cascade, `STAY_IN_VEHICLE` banner data, `mechanical_tow` fixture, and `resetDemo()` (`test(red):`)
- [x] **[A2] A2-01.3** Implement `api/mock-service.ts` (`feat:`)
- [x] **[A2] A2-01.4** Verify `npm test -- tests/api/mock-service.test.ts` + `npx tsc --noEmit` green, review, merge to `main`

### Feature A2-02: API Handlers & Thin Next.js Routes (`feat/a2-api-routes`)
- [x] **[A2] A2-02.1** Create branch `feat/a2-api-routes` and write `spec/features/a2-02-{spec,plan,tasks}.md`
- [x] **[A2] A2-02.2** Write failing handler tests in `tests/api/handlers.test.ts` covering all 6 routes (`triage`, `dispatch/next`, `dispatch/respond`, `job/complete`, `job/[id]`, `demo/reset`) + Zod `400`/`404`/`409` error paths (`test(red):`)
- [x] **[A2] A2-02.3** Implement `api/handlers.ts` (`createHandlers(service)`) + thin Next.js wrappers in `app/api/**` wired to `api/mock-service.ts` (`feat:`)
- [x] **[A2] A2-02.4** Verify `npm test -- tests/api/` + `npx tsc --noEmit` green, review, merge to `main`

### Feature A2-03: Family Safety Alert Builder (`feat/a2-family-alert`)
- [x] **[A2] A2-03.1** Create branch `feat/a2-family-alert` and write `spec/features/a2-03-{spec,plan,tasks}.md`
- [x] **[A2] A2-03.2** Write failing tests in `tests/web/familyAlert.test.ts` verifying encoded `https://wa.me/?text=...` output with landmark, shop, rider, ETA band, and 4-digit OTP (`test(red):`)
- [x] **[A2] A2-03.3** Implement `web/familyAlert.ts` (`feat:`)
- [x] **[A2] A2-03.4** Verify `npm test -- tests/web/familyAlert.test.ts` + `npx tsc --noEmit` green, review, merge to `main`

### Feature A2-04: Mobile-First Single Screen UI (`feat/a2-mobile-ui`)
- [x] **[A2] A2-04.1** Create branch `feat/a2-mobile-ui` and write `spec/features/a2-04-{spec,plan,tasks}.md`
- [x] **[A2] A2-04.2** Write failing UI tests in `tests/web/RescueScreen.test.tsx` covering intake + 4 quick-tap buttons, loading/fallback states, `STAY_IN_VEHICLE` safety card, locked quote display, 10s countdown, Judge Sim buttons (`Accept`, `Decline`, `Timeout`, `Mark Done`, `Reset Demo`), and `wa.me` link (`test(red):`)
- [x] **[A2] A2-04.3** Implement `web/components/IntakeCard.tsx`, `TriageQuoteCard.tsx`, `RiderSimCard.tsx`, `web/RescueScreen.tsx`, and `app/page.tsx` (`390px` mobile-first, centered phone frame on desktop) (`feat:`)
- [x] **[A2] A2-04.4** Verify `npm test -- tests/web/` + `npx tsc --noEmit` green, review, merge to `main`

---

## Phase 2 — Final Integration & Release Gate (`[INT]` — Target `< 15 Min`)

> **Branch:** `feat/int-wire-core` (after all `[A1]` and `[A2]` branches are merged to `main`).

- [x] **[INT] T2-1: 1-Line Service Swap**
  - **Files:** `app/api/_service.ts` (or single service binding in `app/api/*`)
  - **Acceptance:** Default injected service swapped from `api/mock-service.ts` to `core/service.ts` with zero other code changes.

- [x] **[INT] T2-2: Full Automated Verification Gate**
  - **Verify:**
    - `npm test` (all `tests/core`, `tests/api`, `tests/web` pass; 0 failures, 0 `.skip`)
    - `npx tsc --noEmit` (0 errors)
    - `npm run build` (clean Next.js production build)

- [ ] **[INT] T2-3: Live `npm run dev` Cross-Route & Dual-Mode Smoke Check**
  - **Acceptance:** Run complete 60-second demo script in browser under `LLM_PROVIDER=mock` *(verified via live `next dev` cross-route smoke test)* AND with live cheapest LLM key in `.env` *(pending user `.env` key)*:
    1. Karsaz solo-night jumpstart → `HIGH` risk + `STAY_IN_VEHICLE` + locked Rs. 1,250.
    2. Shop #1 **Timeout** → live auto-cascade to Shop #2.
    3. Shop #2 **Accept** → Verified Rider Card + `[min, min+8]` ETA + 4-digit OTP + working `wa.me` Family Alert.
    4. **Mark Done** → **Reset Demo** cleanly resets state.
    5. Bright-lights / fuel-pump text → routes to `mechanical_tow` (Rs. 600 Senior Mechanic visit).

- [ ] **[INT] T2-4: Final Review & Release Tag**
  - **Acceptance:** Section 11 Final Review Checklist in `spec/main-spec.md` verified; no secrets committed; merge to `main` and run `git tag v0.1-mvp`.
