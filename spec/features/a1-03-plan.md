# Feature Plan: A1-03 — Deterministic Pricing & Smart Safety Rule

1. Write failing tests in `tests/core/pricing.test.ts` covering all 6 SKUs, extra-km fee beyond 3 km, Karsaz `HIGH` risk (`>=100m` → `STAY_IN_VEHICLE`), Nursery `<100m` (`MOVE_TO_SAFE_SPOT`), and `LOW` risk daytime (`MOVE_TO_SAFE_SPOT`).
2. Implement `core/pricing.ts` reading `data/pricing.json`, `data/landmarks.json`, and `data/safe_spots.json`.
3. Verify `tests/core/pricing.test.ts` and `tsc --noEmit` pass, update checklists, and merge to `main`.
