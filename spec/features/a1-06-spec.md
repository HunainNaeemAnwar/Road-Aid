# Feature Spec: A1-06 — Real `RescueService` Wiring

> **Feature ID:** `A1-06` | **Branch:** `feat/a1-service-wiring` | **Owner:** Agent 1

## Objective
Compose `core/state.ts`, `core/pricing.ts`, `core/dispatch.ts`, and `core/triage.ts` inside `core/service.ts` to implement the frozen `RescueService` interface (`core/contracts.ts`).

## Requirements
1. Export `coreRescueService: RescueService` and `createCoreRescueService(): RescueService`.
2. `triage(input)` validates request + landmark, creates job in `globalThis` store, executes `runTriage`, computes Smart Safety directive + initial quote, and transitions `NEW → TRIAGED`.
3. `offerNext(jobId)` executes `offerNextShop` and returns `{ job, offerTimeoutSec }` (from `DEMO_OFFER_TIMEOUT_SEC` or `10`).
4. `respondOffer(jobId, action)` executes `respondToOffer` (`accept` issues 4-digit OTP; `decline`/`timeout` auto-cascades or escalates).
5. `completeJob(jobId)` enforces `ACCEPTED → DONE`.
6. `getJob(jobId)` returns `{ job, familyAlertUrl }` with a valid `https://wa.me/?text=...` link.
7. `resetDemo()` clears `globalThis.__roadaidStore`.
