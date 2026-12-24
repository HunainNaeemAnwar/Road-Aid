import { describe, expect, it } from 'vitest';
import {
  ALLOWED_TRANSITIONS,
  DEFAULT_DEMO_OFFER_TIMEOUT_SEC,
  DEFAULT_LLM_TIMEOUT_MS,
  JobInputSchema,
  MAX_DISPATCH_HOPS,
  QuoteSchema,
  RescueJobSchema,
  STAY_IN_VEHICLE_DISTANCE_METERS,
  TriageResultSchema,
} from '@/core/contracts';

describe('Phase 0 Frozen Contracts', () => {
  it('enforces locked MVP constants and transition graph', () => {
    expect(MAX_DISPATCH_HOPS).toBe(3);
    expect(STAY_IN_VEHICLE_DISTANCE_METERS).toBe(100);
    expect(DEFAULT_LLM_TIMEOUT_MS).toBe(4000);
    expect(DEFAULT_DEMO_OFFER_TIMEOUT_SEC).toBe(10);
    expect(ALLOWED_TRANSITIONS.NEW).toEqual(['TRIAGED']);
    expect(ALLOWED_TRANSITIONS.OFFERED).toEqual([
      'OFFERED',
      'ACCEPTED',
      'ESCALATED',
    ]);
    expect(ALLOWED_TRANSITIONS.DONE).toEqual([]);
    expect(ALLOWED_TRANSITIONS.ESCALATED).toEqual([]);
  });

  it('requires either text or quickTap on JobInputSchema', () => {
    expect(
      JobInputSchema.safeParse({ landmarkId: 'lm-karsaz' }).success
    ).toBe(false);
    expect(
      JobInputSchema.safeParse({
        landmarkId: 'lm-karsaz',
        text: 'Karsaz par gari band ho gayi hai',
      }).success
    ).toBe(true);
    expect(
      JobInputSchema.safeParse({
        landmarkId: 'lm-karsaz',
        quickTap: { vehicle: 'car', service: 'battery_jumpstart' },
      }).success
    ).toBe(true);
  });

  it('validates TriageResultSchema, QuoteSchema default, and RescueJobSchema', () => {
    const triage = TriageResultSchema.parse({
      vehicle: 'car',
      service: 'battery_jumpstart',
      riskLevel: 'HIGH',
      riskFlags: ['late_night', 'solo_driver'],
      reply: 'Stay inside the locked car with hazard lights on.',
      confidence: 0.92,
      majorFaultDetected: false,
    });

    const quote = QuoteSchema.parse({
      serviceFee: 600,
      calloutFee: 400,
      safetyFee: 250,
      totalPkr: 1250,
      shopPayoutPkr: 1000,
      platformFeePkr: 250,
    });
    expect(quote.extraKmFee).toBe(0);

    const now = new Date().toISOString();
    const job = RescueJobSchema.parse({
      id: 'job-001',
      state: 'TRIAGED',
      createdAt: now,
      updatedAt: now,
      input: {
        landmarkId: 'lm-karsaz',
        text: 'Karsaz par battery dead hai',
      },
      triage,
      quote,
      dispatch: {
        triedShopIds: [],
        hopCount: 0,
      },
      events: [{ state: 'NEW', timestamp: now }],
    });

    expect(job.state).toBe('TRIAGED');
  });
});
