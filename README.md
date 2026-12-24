# RoadAid KHI

Minimal monorepo structure for the RoadAid KHI MVP.

## Folders
- `api/` — Backend endpoints (`/triage`, `/dispatch/*`, `/job/*`)
- `core/` — State machine, AI triage agent, cascade dispatch, pricing
- `data/` — Seed JSON (`shops.json`, `safe_spots.json`, `landmarks.json`, `pricing.json`)
- `web/` — Single mobile-first frontend screen
- `adapters/` — Future integrations (WhatsApp API, road ETA, JazzCash, DB)
