# Feature Spec: A2-01 — Contract-Compliant Mock Service

> **Feature ID:** `A2-01` | **Branch:** `feat/a2-mock-service` | **Owner:** Agent 2

## Objective
Implement `api/mock-service.ts` conforming strictly to `RescueService` from `core/contracts.ts` so Agent 2 API handlers and UI can be developed and tested independently of `core/`.

## Requirements
1. Implement `mockRescueService: RescueService` and `createMockRescueService(): RescueService`.
2. Deterministic demo fixtures:
   - Karsaz night jumpstart (`HIGH` risk, `STAY_IN_VEHICLE`, nearest PSO pump `>= 100m`, Rs. 1,250 locked quote).
   - Shop #1 (`Bismillah Auto & Battery Rescue`) → timeout/decline auto-cascade to Shop #2 (`Al-Madina 24/7 Tyre & Jumpstart`) → Hop #3 (`Karachi Recovery & Mechanical Hub`) → `ESCALATED` after 3 hops.
   - `mechanical_tow` fixture (bright lights / overheating / fuel pump → Rs. 600 Senior Mechanic Visit).
3. Valid state transitions (`ALLOWED_TRANSITIONS`) with typed `NOT_FOUND` and `INVALID_TRANSITION` errors.
4. `resetDemo()` clears mock job state cleanly.
