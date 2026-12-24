# Feature Plan: A1-02 — State Machine & `globalThis` Store

1. Write failing Vitest tests in `tests/core/state.test.ts` covering job creation, legal transition paths (`NEW → TRIAGED → OFFERED → OFFERED → ACCEPTED → DONE` and `OFFERED → ESCALATED`), illegal jump rejection, append-only `events[]`, `resetDemoStore()`, and `globalThis.__roadaidStore` persistence.
2. Implement `core/state.ts` with zero external dependencies beyond `core/contracts.ts` and Node crypto.
3. Run `npx vitest run tests/core/state.test.ts && npx tsc --noEmit`.
4. Update checklists and merge into `main`.
