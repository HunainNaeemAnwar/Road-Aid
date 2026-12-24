# Feature Tasks: A1-05 — Env-Switchable LangChain Factory & AI Triage

- [x] Write failing tests in `tests/core/triage.test.ts` (`test(red):`)
- [x] Implement `core/llm.ts` (env-switchable LangChain factory: `mock | google | openai | anthropic`) (`feat:`)
- [x] Implement `core/triage.ts` (structured Zod parsing, major-fault catch, 4s timeout fallback) (`feat:`)
- [x] Verify `tests/core/triage.test.ts` and `tsc --noEmit` pass (`test(green):`, `review:`)
