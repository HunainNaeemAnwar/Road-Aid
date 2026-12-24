# Feature Spec: A2-04 — Mobile-First Single Screen UI

> **Feature ID:** `A2-04` | **Branch:** `feat/a2-mobile-ui` | **Owner:** Agent 2

## Objective
Build the single mobile-first (`390px` base, centered phone container on desktop) Rescue UI with 3 stacked cards (`IntakeCard`, `TriageQuoteCard`, `RiderSimCard`), live 10s countdown auto-cascade, Judge Sim controls, and `wa.me` Family Safety Alert link.

## Requirements
1. **Card 1 (`IntakeCard.tsx`):** Roman Urdu/English textarea, 5-landmark selector, vehicle toggle (`car`/`bike`), 4 quick-tap service buttons (`Puncture`, `Jumpstart`, `Safe-Spot`, `Mechanical/Tow`), loading state, and inline fallback/error banner.
2. **Card 2 (`TriageQuoteCard.tsx`):** Triage summary (`majorFaultDetected` badge for `mechanical_tow`), Smart Safety banner (`STAY_IN_VEHICLE` vs `MOVE_TO_SAFE_SPOT`), locked itemized PKR breakdown, and `Dispatch Verified Partner` CTA.
3. **Card 3 (`RiderSimCard.tsx`):** Verified 2+ staff partner card, live `OFFERED • 10s` countdown (auto-triggers `timeout` at `0s`), Judge Sim buttons (`Accept`, `Decline`, `Timeout`, `Mark Done`, `Reset Demo`), 4-digit OTP display on `ACCEPTED`, and 1-tap `Share Family Safety Alert` (`https://wa.me/?text=...`).
4. **Shell (`RescueScreen.tsx` & `app/page.tsx`):** `max-w-[390px]` centered mobile frame, zero out-of-scope toggles (no B2B/Pass, no WA API, no live maps).
