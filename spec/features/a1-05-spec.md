# Feature Spec: A1-05 — Env-Switchable LangChain Factory & AI Triage

> **Feature ID:** `A1-05` | **Branch:** `feat/a1-llm-triage` | **Owner:** Agent 1

## Objective
Implement an env-switchable LangChain chat model factory (`core/llm.ts`) and structured AI triage module (`core/triage.ts`) that parses Roman Urdu/English roadside panic inputs, enforces major-fault catch (`mechanical_tow`), validates via Zod, and falls back cleanly within `4000ms`.

## Requirements
1. **LangChain Isolation (`core/llm.ts`):** Sole file importing `@langchain/core` provider/model adapters. Supports `LLM_PROVIDER` (`mock | google | openai | anthropic`), `LLM_MODEL`, and `LLM_API_KEY`.
2. **Offline `mock` Mode:** Works with zero API keys; parses Roman Urdu/English panic descriptions into `TriageResultSchema`.
3. **Major-Fault Catch:** Detects bright headlights + cranking (`self`/`crank` + `bright`/`tez`), engine overheating (`overheat`/`garam`/`dhuan`/`smoke`), or fuel pump failure (`fuel pump`) and routes to `mechanical_tow` with `majorFaultDetected: true`.
4. **Hard `4000ms` Timeout Fallback:** Enforces `AbortController` timeout (`LLM_TIMEOUT_MS`, default `4000`). On timeout, missing key, or invalid Zod output, returns a safe fallback `TriageResult` with `fallbackUsed: true`.
5. **Zero LLM Math:** LLM never computes price, OTP, ETA, distance, or shop phone.
