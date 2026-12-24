import { beforeEach, describe, expect, it } from 'vitest';
import {
  CompleteJobResponseSchema,
  DispatchNextResponseSchema,
  DispatchRespondResponseSchema,
  GetJobResponseSchema,
  TriageResponseSchema,
} from '@/core/contracts';
import { mockRescueService } from '@/api/mock-service';

describe('A2-01 Contract-Compliant Mock Service', () => {
  beforeEach(async () => {
    await mockRescueService.resetDemo();
  });

  it('produces STAY_IN_VEHICLE, Rs. 1250 quote, and Shop #1 -> Shop #2 cascade', async () => {
    const triaged = await mockRescueService.triage({
      landmarkId: 'lm-karsaz',
      text: 'Raat ke 2 baje akeli hun Karsaz par battery dead hai',
    });
    expect(TriageResponseSchema.parse(triaged)).toBeTruthy();
    expect(triaged.job.safety?.directive).toBe('STAY_IN_VEHICLE');
    expect(triaged.job.quote?.totalPkr).toBe(1250);

    const hop1 = await mockRescueService.offerNext(triaged.job.id);
    expect(DispatchNextResponseSchema.parse(hop1)).toBeTruthy();
    expect(hop1.job.dispatch.currentShop?.shopId).toBe('shop-1');

    const hop2 = await mockRescueService.respondOffer(
      triaged.job.id,
      'timeout'
    );
    expect(DispatchRespondResponseSchema.parse(hop2)).toBeTruthy();
    expect(hop2.job.dispatch.currentShop?.shopId).toBe('shop-2');
    expect(hop2.job.dispatch.hopCount).toBe(2);

    const accepted = await mockRescueService.respondOffer(
      triaged.job.id,
      'accept'
    );
    expect(accepted.job.state).toBe('ACCEPTED');
    expect(accepted.job.dispatch.otp).toMatch(/^\d{4}$/);

    const fetched = await mockRescueService.getJob(triaged.job.id);
    expect(GetJobResponseSchema.parse(fetched)).toBeTruthy();

    const completed = await mockRescueService.completeJob(triaged.job.id);
    expect(CompleteJobResponseSchema.parse(completed)).toBeTruthy();
    expect(completed.job.state).toBe('DONE');
  });

  it('supports mechanical_tow fixture and resetDemo()', async () => {
    const triaged = await mockRescueService.triage({
      landmarkId: 'lm-karsaz',
      text: 'Bright headlights and engine cranking but fuel pump failed',
    });
    expect(triaged.job.triage?.service).toBe('mechanical_tow');
    expect(triaged.job.triage?.majorFaultDetected).toBe(true);
    expect(triaged.job.quote?.totalPkr).toBe(600);

    await mockRescueService.resetDemo();
    await expect(mockRescueService.getJob(triaged.job.id)).rejects.toThrow();
  });
});
