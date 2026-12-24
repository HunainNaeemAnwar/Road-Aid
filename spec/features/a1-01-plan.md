# Feature Plan: A1-01 — Seed Data

1. Define failing Vitest suite `tests/core/data.test.ts` validating JSON file existence, Zod schema conformance (`LandmarkSchema`, `SafeSpotSchema`, `ShopSchema`), 6-SKU pricing table integrity, single-staff exclusion fixture, `mechanical_tow` coverage, and Karsaz Safe-Spot distance `>= 100m`.
2. Create `data/landmarks.json`, `data/safe_spots.json`, `data/shops.json`, and `data/pricing.json` with realistic Karachi coordinates (lat/lng) along Shahrah-e-Faisal, Clifton, and University Road.
3. Run `npx vitest run tests/core/data.test.ts && npx tsc --noEmit`.
4. Complete review checklist and merge to `main`.
