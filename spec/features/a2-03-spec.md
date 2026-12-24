# Feature Spec: A2-03 — Family Safety Alert Builder

> **Feature ID:** `A2-03` | **Branch:** `feat/a2-family-alert` | **Owner:** Agent 2

## Objective
Implement `web/familyAlert.ts` to construct a plain, pre-filled `https://wa.me/?text=...` Family Safety Alert URL with zero WhatsApp Cloud API dependency.

## Requirements
1. Export `buildFamilyAlertUrl(job: RescueJob, landmarkLabel?: string): string`.
2. Encoded message text includes:
   - Landmark name/label
   - Assigned partner shop name and rider name
   - Honest ETA band (`[min]-[max] min`)
   - 4-digit verification OTP (or `Pending` if not yet accepted)
3. URL strictly starts with `https://wa.me/?text=`.
