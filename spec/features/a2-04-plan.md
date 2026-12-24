# Feature Plan: A2-04 — Mobile-First Single Screen UI

1. Write failing UI tests in `tests/web/RescueScreen.test.tsx` (`@vitest-environment jsdom`) covering intake, 4 quick-tap buttons, loading/fallback states, `STAY_IN_VEHICLE` safety card, locked Rs. 1,250 quote, 10s countdown, Judge Sim buttons (`Accept`, `Decline`, `Timeout`, `Mark Done`, `Reset Demo`), and `wa.me` link.
2. Implement `web/components/IntakeCard.tsx`, `web/components/TriageQuoteCard.tsx`, `web/components/RiderSimCard.tsx`, `web/RescueScreen.tsx`, and update `app/page.tsx`.
3. Run `tests/web/RescueScreen.test.tsx` and `tsc --noEmit`, update checklists, and merge to `main`.
