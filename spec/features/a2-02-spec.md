# Feature Spec: A2-02 — API Handlers & Thin Next.js Routes

> **Feature ID:** `A2-02` | **Branch:** `feat/a2-api-routes` | **Owner:** Agent 2

## Objective
Implement `api/handlers.ts` (`createHandlers(service: RescueService)`) with Zod request validation and structured HTTP error responses (`400`/`404`/`409`), plus thin Next.js App Router wrappers under `app/api/` bound via `app/api/_service.ts`.

## Requirements
1. **6 Route Handlers:** `triage`, `dispatchNext`, `dispatchRespond`, `completeJob`, `getJob`, `resetDemo`.
2. **Error Mapping (`ApiErrorSchema`):**
   - `400 VALIDATION_ERROR`: Invalid JSON or Zod validation failure.
   - `404 NOT_FOUND`: Unknown `jobId`.
   - `409 INVALID_TRANSITION`: Illegal job state transition (e.g., completing an `OFFERED` job before `ACCEPTED`).
3. **1-Line Swap Seam (`app/api/_service.ts`):** Initially exports `mockRescueService`; swapped to `coreRescueService` in Phase 2.
4. **Next.js Route Files:** `app/api/triage/route.ts`, `app/api/dispatch/next/route.ts`, `app/api/dispatch/respond/route.ts`, `app/api/job/complete/route.ts`, `app/api/job/[id]/route.ts`, `app/api/demo/reset/route.ts`.
