# Feature Plan: A2-02 — API Handlers & Thin Next.js Routes

1. Write failing handler tests in `tests/api/handlers.test.ts` covering all 6 routes and `400` / `404` / `409` error paths against `mockRescueService`.
2. Implement `api/handlers.ts`, `app/api/_service.ts`, and the 6 thin `app/api/**/route.ts` wrappers.
3. Run `tests/api/` and `tsc --noEmit`, update checklists, and merge to `main`.
