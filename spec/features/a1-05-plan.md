# Feature Plan: A1-05 — Env-Switchable LangChain Factory & AI Triage

1. Write failing Vitest tests in `tests/core/triage.test.ts` covering `LLM_PROVIDER=mock`, Roman Urdu solo-night battery panic (`HIGH` risk + `battery_jumpstart`), major-fault catch (`mechanical_tow` + `majorFaultDetected: true`), bike puncture, malformed LLM output fallback (`fallbackUsed: true`), and `>4000ms` timeout fallback (`fallbackUsed: true`).
2. Implement `core/llm.ts` using `@langchain/core` (`SimpleChatModel`, `RunnableLambda`, `BaseMessage`) + env switching (`mock`, `google`, `openai`, `anthropic`).
3. Implement `core/triage.ts` calling `withStructuredOutput(TriageResultSchema)` with `AbortController` timeout and deterministic major-fault/quick-tap handling.
4. Run `tests/core/triage.test.ts` and `tsc --noEmit`, update checklists, and merge to `main`.
