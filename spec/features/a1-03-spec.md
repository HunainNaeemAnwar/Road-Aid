# Feature Spec: A1-03 — Deterministic Pricing & Smart Safety Rule

> **Feature ID:** `A1-03` | **Branch:** `feat/a1-pricing-safety` | **Owner:** Agent 1

## Objective
Implement deterministic itemized quote calculation (`core/pricing.ts`) from `data/pricing.json` and the Smart Stay-In-Car Safety rule from `data/safe_spots.json` and `data/landmarks.json`.

## Requirements
1. **6-SKU Deterministic Pricing:** `calculateQuote(vehicle, service, distanceKm?)` reads `data/pricing.json` and returns `Quote` (`serviceFee`, `calloutFee`, `safetyFee`, `extraKmFee`, `totalPkr`, `shopPayoutPkr`, `platformFeePkr`).
2. **Extra Distance Rule:** Distance `<= 3 km` adds `0`; beyond `3 km` adds `Math.ceil(distanceKm - 3) * 50` PKR to `extraKmFee`, `totalPkr`, and `shopPayoutPkr`.
3. **Smart Safety Rule:** `computeSafetyInfo(landmarkId, riskLevel)` finds nearest `lit24x7` `SafeSpot`:
   - `riskLevel === 'HIGH' && distanceMeters >= 100` → `STAY_IN_VEHICLE` (lock doors + hazards ON).
   - Otherwise (`distanceMeters < 100` or `LOW`/`MEDIUM` risk) → `MOVE_TO_SAFE_SPOT`.
4. **Shared Haversine Helper:** Export `haversineKm` / `haversineMeters` and `getLandmarkById` cleanly for `core/dispatch.ts` reuse.
