# Feature Spec: A1-04 — 2+ Staff Weighted Cascade Dispatch

> **Feature ID:** `A1-04` | **Branch:** `feat/a1-cascade-dispatch` | **Owner:** Agent 1

## Objective
Implement deterministic shop filtering, 3-factor weighted scoring, honest ETA band calculation, 4-digit OTP issuance, and max-3-hop auto-cascade dispatch in `core/dispatch.ts`.

## Requirements
1. **Hard Filters Before Scoring:**
   - `shop.services.includes(service)`
   - `shop.online === true`
   - `shop.staffCount >= 2` (single-staff shops excluded)
   - `!triedShopIds.includes(shop.id)`
2. **Honest ETA Band Formula:**
   - `roadKm = haversineKm * 1.8`
   - `minEta = Math.max(8, Math.round((roadKm / 22) * 60))`
   - `etaBandMin = [minEta, minEta + 8]`
3. **3-Factor Scoring Formula:**
   - `score = 0.50 * (1 / etaNorm) + 0.30 * (shop.nightReady ? 1 : 0) + 0.20 * (shop.rating / 5)` where `etaNorm = rawEta / minRawEta` across eligible candidates.
4. **Cascade & OTP Lifecycle:**
   - `offerNextShop(job)` transitions `TRIAGED | OFFERED → OFFERED` (incrementing `hopCount`, recording `triedShopIds`, setting `currentShop` & `etaBandMin`), or `ESCALATED` when `hopCount >= 3` or no eligible shops remain.
   - `respondToOffer(job, 'accept')` generates a 4-digit OTP (`/^\d{4}$/`) and transitions `OFFERED → ACCEPTED`.
   - `respondToOffer(job, 'decline' | 'timeout')` auto-cascades to the next ranked shop or transitions to `ESCALATED` after max 3 hops.
