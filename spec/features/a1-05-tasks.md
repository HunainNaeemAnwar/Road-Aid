# Feature Tasks: A1-05 — Env-Switchable LangChain Factory & AI Triage

- [ ] Write failing tests in `tests/core/triage.test.ts` (`test(red):`)
- [ ] Implement `core/llm.ts` (env-switchable LangChain factory: `mock | google | openai | anthropic`) (`feat:`)
- [ ] Implement `core/triage.ts` (structured Zod parsing, major-fault catch, 4s timeout fallback) (`feat:`)
- [ ] Verify `tests/core/triage.test.ts` and `tsc --noEmit` pass (`test(green):`, `review:`)
