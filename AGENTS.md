# Road-Aid — Agent Instructions (`AGENTS.md`)

> Short operational guide for coding agents. Always follow `spec/main-spec.md` as the highest authority.

## Package Manager & Commands
- **Package Manager:** `npm` (`npm install`). Do not add unapproved packages without asking first.

| Task | Command |
| :--- | :--- |
| Dev server | `npm run dev` |
| Production build | `npm run build` |
| Typecheck | `npx tsc --noEmit` |
| Single test file | `npx vitest run path/to/file.test.ts` |
| Full test suite | `npm test` |

## External References (Read First — Do Not Scan Whole Repo)
| Need | File |
| :--- | :--- |
| Umbrella spec & guardrails | `spec/main-spec.md` |
| Master implementation plan | `spec/main-plan.md` |
| Atomic task checklist | `spec/main-tasks.md` |
| Frozen shared contract | `core/contracts.ts` |
| Folder overview | `README.md` |

## Mandatory Workflow (Strict 8-Step TDD & Branch-Per-Feature Cycle)
Every feature moves through these steps in exact order (no skipping):
`branch → spec → plan → tasks → test(red) → feat → test(green) → review → merge to main`

- **Clean `main` Rule:** Never implement features directly on `main`. `main` must always remain clean, green, and runnable.
- **Branch-Per-Feature Cycle (Strict Loop):**
  1. Start from an updated, clean `main` and create a new dedicated feature branch (`feat/a1-<name>`, `feat/a2-<name>`, or `feat/int-<name>`).
  2. Complete all TDD steps (`spec → plan → tasks → test(red) → feat → test(green) → review`) on that branch.
  3. After verification passes, merge the feature branch into `main` (and delete the merged feature branch).
  4. Repeat from the newly updated `main` for the next feature — never chain unmerged feature branches off each other.
- **Commit prefixes:** `spec:` | `plan:` | `task:` | `test(red):` | `feat:` | `test(green):` | `review:`
- **Parallel safety:** Run Agent 1 and Agent 2 in separate `git worktree`s (`../road-aid-a1`, `../road-aid-a2`) after Phase 0 locks `core/contracts.ts` on `main`.
- **Verification:** Run `npx tsc --noEmit` and `npm test` before marking any task done or merging into `main`. Keep `LLM_PROVIDER=mock` 100% green offline with zero skipped tests.

## Agent File Ownership (Zero-Conflict Boundary)
- **`core/contracts.ts` (Frozen Day 0):** Read-only for both agents; never edit unilaterally on feature branches.
- **Agent 1 (Core & AI) owns:** `data/`, `core/*`, `tests/core/`, `spec/features/a1-*`. Never edit `api/`, `web/`, `app/`, `tests/api/`, `tests/web/`.
- **Agent 2 (API & Web) owns:** `api/`, `web/`, `app/`, `tests/api/`, `tests/web/`, `spec/features/a2-*`. Never edit `core/`, `data/`, `tests/core/`.
- **`adapters/`:** Keep empty in MVP (reserved for Pilot/Scale integrations).

## Non-Negotiable Boundaries
- **Always:** Keep price, OTP, ETA bands (`[min, min+8]`), distance, and state transitions 100% deterministic in TypeScript (Zero LLM Math). Isolate all LangChain provider imports inside `core/llm.ts`. Anchor the in-memory job store on `globalThis.__roadaidStore`. Enforce `4000ms` LLM timeout fallback, `staffCount >= 2` filter, `mechanical_tow` catch, and `STAY_IN_VEHICLE` when `riskLevel === 'HIGH'` and `distanceMeters >= 100`.
- **Ask First:** Any change to `core/contracts.ts`, new npm dependencies, or architecture/scope changes.
- **Never:** Commit secrets or `.env` (only `.env.example`), remove failing tests, offer loose-bottle fuel delivery, or build out-of-scope features (WhatsApp Cloud API, Voice STT, DB/Prisma, B2B/Pass toggle, Risk-Tiered Hold UI, live maps).

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
