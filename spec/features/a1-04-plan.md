# Feature Plan: A1-04 — 2+ Staff Weighted Cascade Dispatch

1. Write failing Vitest tests in `tests/core/dispatch.test.ts` covering single-staff exclusion (`shop-7`), deterministic Karsaz #1 (`shop-1`) → #2 (`shop-2`) → #3 (`shop-3`) cascade, honest `[min, min+8]` ETA band, 4-digit OTP on `accept`, and `ESCALATED` after 3 failed hops or 0 eligible shops.
2. Implement `core/dispatch.ts` reusing `core/state.ts` and `core/pricing.ts`.
3. Verify `tests/core/dispatch.test.ts` and `tsc --noEmit` pass, update checklists, and merge to `main`.
