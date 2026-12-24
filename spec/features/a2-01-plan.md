# Feature Plan: A2-01 — Contract-Compliant Mock Service

1. Write failing Vitest tests in `tests/api/mock-service.test.ts` verifying `RescueService` schema compliance, Shop #1 → Shop #2 timeout cascade, `STAY_IN_VEHICLE` banner data, `mechanical_tow` fixture, and `resetDemo()`.
2. Implement `api/mock-service.ts` importing only `core/contracts.ts`.
3. Run `tests/api/mock-service.test.ts` and `tsc --noEmit`, update checklists, and merge to `main`.
