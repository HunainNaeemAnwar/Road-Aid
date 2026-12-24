# Feature Plan: A1-06 — Real `RescueService` Wiring

1. Write failing end-to-end core integration tests in `tests/core/service.test.ts` covering Karsaz solo-night jumpstart (`STAY_IN_VEHICLE`, Rs. 1,250), Shop #1 timeout → Shop #2 cascade, accept with OTP, `getJob` + `familyAlertUrl`, `completeJob`, `resetDemo()`, and the `mechanical_tow` major-fault path (Rs. 600).
2. Implement `core/service.ts`.
3. Run `npm test` and `tsc --noEmit` under `LLM_PROVIDER=mock`, update checklists, and merge to `main`.
