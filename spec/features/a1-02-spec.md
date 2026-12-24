# Feature Spec: A1-02 — State Machine & `globalThis` Store

> **Feature ID:** `A1-02` | **Branch:** `feat/a1-state-store` | **Owner:** Agent 1

## Objective
Implement deterministic job state management in `core/state.ts` anchored on `globalThis.__roadaidStore` so Next.js dev hot-reloads and separate App Router route bundles share one consistent in-memory store.

## Requirements
1. **Singleton Store:** `getJobStore()` uses `globalThis.__roadaidStore` (`Map<string, RescueJob>`).
2. **Job Lifecycle:** `createJob(input)`, `getJobById(id)`, `requireJob(id)`, `saveJob(job)`, and `resetDemoStore()`.
3. **Strict Transition Guard:** `transitionJob(job, nextState, note?)` enforces `ALLOWED_TRANSITIONS` from `core/contracts.ts`. Illegal transitions (e.g., `NEW → ACCEPTED`, `DONE → OFFERED`, `ESCALATED → OFFERED`) throw `InvalidTransitionError` (`code: 'INVALID_TRANSITION'`).
4. **Append-Only Audit Trail:** Every creation and state transition appends `{ state, timestamp, note }` to `events[]`.
5. **Typed Domain Errors:** Export `JobNotFoundError` (`code: 'NOT_FOUND'`) and `InvalidTransitionError` (`code: 'INVALID_TRANSITION'`).
