# Feature Spec: A1-01 — Seed Data (`data/*.json`)

> **Feature ID:** `A1-01` | **Branch:** `feat/a1-seed-data` | **Owner:** Agent 1

## Objective
Provide deterministic, schema-validated Karachi seed datasets in `data/` covering landmarks, 24/7 lit safe spots, workshops (with 2+ staff rule & `mechanical_tow` partner), and the synced 6-SKU pricing table.

## Requirements
1. **`data/landmarks.json`**: 5 Karachi corridor presets (`Shahrah-e-Faisal`, `Clifton`, `University Road`), including `Karsaz Flyover, Shahrah-e-Faisal` (`lm-karsaz`). Must validate against `LandmarkSchema`.
2. **`data/safe_spots.json`**: 6 lit 24/7 safe spots (`petrol_pump`, `police_checkpost`, `atm_vestibule`, `hospital`), including a PSO pump near Karsaz positioned >= 100m from `lm-karsaz` so high-risk Karsaz scenarios trigger `STAY_IN_VEHICLE`. Must validate against `SafeSpotSchema`.
3. **`data/shops.json`**: 7–8 Karachi workshops validating against `ShopSchema`:
   - At least 6 shops with `staffCount >= 2` and `online: true`.
   - At least 1 single-staff shop (`staffCount: 1`) to prove the `staffCount >= 2` filter excludes it.
   - At least 1 shop supporting `mechanical_tow` (`staffCount >= 2`, `online: true`).
   - Deterministic #1 and #2 candidates for Karsaz `battery_jumpstart` so demo cascade (`Shop #1 Timeout → Shop #2 Accept`) is 100% repeatable.
4. **`data/pricing.json`**: Exact 6 SKUs from `spec/main-spec.md` Section 6 (`bike.puncture` 700, `bike.safe_spot_push` 700, `car.safe_spot_push` 900, `car.puncture` 1250, `car.battery_jumpstart` 1250, `car.mechanical_tow` 600), plus `freeRadiusKm: 3` and `extraKmRatePkr: 50`.
