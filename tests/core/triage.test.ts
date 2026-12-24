import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TriageResultSchema } from '@/core/contracts';
import { createTriageChatModel } from '@/core/llm';
import { runTriage } from '@/core/triage';

describe('A1-05 Env-Switchable LangChain Factory & AI Triage', () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    process.env.LLM_PROVIDER = 'mock';
    delete process.env.LLM_API_KEY;
    process.env.LLM_TIMEOUT_MS = '4000';
  });

  afterEach(() => {
    process.env = { ...originalEnv };
    vi.useRealTimers();
  });

  it('parses solo-night Roman Urdu battery panic under LLM_PROVIDER=mock', async () => {
    const result = await runTriage({
      text: 'Raat ke 2 baje hain, akeli hun Karsaz par aur gari start nahi ho rahi, lights dim hain',
      landmarkId: 'lm-karsaz',
    });

    expect(result.fallbackUsed).toBe(false);
    expect(TriageResultSchema.parse(result.triage)).toBeTruthy();
    expect(result.triage.vehicle).toBe('car');
    expect(result.triage.service).toBe('battery_jumpstart');
    expect(result.triage.riskLevel).toBe('HIGH');
    expect(result.triage.majorFaultDetected).toBe(false);
  });

  it('catches non-battery major mechanical faults and routes to mechanical_tow', async () => {
    const brightLightsCrank = await runTriage({
      text: 'Headlights bright hain aur engine self le raha hai magar start nahi ho raha, fuel pump issue lagta hai',
      landmarkId: 'lm-karsaz',
    });

    expect(brightLightsCrank.fallbackUsed).toBe(false);
    expect(brightLightsCrank.triage.service).toBe('mechanical_tow');
    expect(brightLightsCrank.triage.majorFaultDetected).toBe(true);

    const overheating = await runTriage({
      text: 'Bonnet se dhuan nikal raha hai, engine overheat ho gaya hai',
      landmarkId: 'lm-nipa',
    });
    expect(overheating.triage.service).toBe('mechanical_tow');
    expect(overheating.triage.majorFaultDetected).toBe(true);
  });

  it('parses bike puncture in Roman Urdu', async () => {
    const result = await runTriage({
      text: 'Meri 70cc bike ka pichla tyre puncture ho gaya hai University Road par',
      landmarkId: 'lm-nipa',
    });

    expect(result.fallbackUsed).toBe(false);
    expect(result.triage.vehicle).toBe('bike');
    expect(result.triage.service).toBe('puncture');
  });

  it('falls back cleanly with fallbackUsed=true when LLM exceeds timeout', async () => {
    const slowModel = {
      withStructuredOutput: () => ({
        invoke: async () =>
          new Promise((resolve) => {
            setTimeout(() => {
              resolve({
                vehicle: 'car',
                service: 'puncture',
                riskLevel: 'LOW',
                riskFlags: [],
                reply: 'Late reply',
                confidence: 0.8,
                majorFaultDetected: false,
              });
            }, 300);
          }),
      }),
    };

    const result = await runTriage(
      {
        text: 'Gari band hai',
        landmarkId: 'lm-karsaz',
        quickTap: { vehicle: 'car', service: 'battery_jumpstart' },
      },
      { timeoutMs: 50, model: slowModel as never }
    );

    expect(result.fallbackUsed).toBe(true);
    expect(TriageResultSchema.parse(result.triage)).toBeTruthy();
    expect(result.triage.service).toBe('battery_jumpstart');
  });

  it('falls back cleanly with fallbackUsed=true when provider requires missing API key or returns invalid output', async () => {
    process.env.LLM_PROVIDER = 'openai';
    delete process.env.LLM_API_KEY;

    const model = createTriageChatModel();
    const missingKeyResult = await runTriage(
      {
        text: 'Car tyre flat at Clifton',
        landmarkId: 'lm-clifton',
      },
      { model }
    );

    expect(missingKeyResult.fallbackUsed).toBe(true);
    expect(TriageResultSchema.parse(missingKeyResult.triage)).toBeTruthy();

    const badOutputModel = {
      withStructuredOutput: () => ({
        invoke: async () => ({ invalid: true }),
      }),
    };

    const invalidResult = await runTriage(
      {
        text: 'Tyre puncture',
        landmarkId: 'lm-clifton',
      },
      { model: badOutputModel as never }
    );
    expect(invalidResult.fallbackUsed).toBe(true);
  });
});
