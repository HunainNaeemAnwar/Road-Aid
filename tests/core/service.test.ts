import { beforeEach, describe, expect, it } from 'vitest';
import {
  CompleteJobResponseSchema,
  DispatchNextResponseSchema,
  DispatchRespondResponseSchema,
  GetJobResponseSchema,
  TriageResponseSchema,
} from '@/core/contracts';
import { coreRescueService } from '@/core/service';

describe('A1-06 Real RescueService Integration', () => {
  beforeEach(async () => {
    process.env.LLM_PROVIDER = 'mock';
    await coreRescueService.resetDemo();
  });

  it('runs complete Karsaz jumpstart -> timeout cascade -> accept -> complete -> reset flow', async () => {
    const triaged = await coreRescueService.triage({
      landmarkId: 'lm-karsaz',
      text: 'Raat ke 2 baje akeli hun Karsaz par, gari start nahi ho rahi lights dim hain',
    });
    expect(TriageResponseSchema.parse(triaged)).toBeTruthy();
    expect(triaged.fallbackUsed).toBe(false);
    expect(triaged.job.state).toBe('TRIAGED');
    expect(triaged.job.triage?.service).toBe('battery_jumpstart');
    expect(triaged.job.triage?.riskLevel).toBe('HIGH');
    expect(triaged.job.safety?.directive).toBe('STAY_IN_VEHICLE');
    expect(triaged.job.quote?.totalPkr).toBe(1250);

    const hop1 = await coreRescueService.offerNext(triaged.job.id);
    expect(DispatchNextResponseSchema.parse(hop1)).toBeTruthy();
    expect(hop1.offerTimeoutSec).toBe(10);
    expect(hop1.job.state).toBe('OFFERED');
    expect(hop1.job.dispatch.currentShop?.shopId).toBe('shop-1');

    const hop2 = await coreRescueService.respondOffer(
      triaged.job.id,
      'timeout'
    );
    expect(DispatchRespondResponseSchema.parse(hop2)).toBeTruthy();
    expect(hop2.job.state).toBe('OFFERED');
    expect(hop2.job.dispatch.currentShop?.shopId).toBe('shop-2');
    expect(hop2.job.dispatch.hopCount).toBe(2);

    const accepted = await coreRescueService.respondOffer(
      triaged.job.id,
      'accept'
    );
    expect(accepted.job.state).toBe('ACCEPTED');
    expect(accepted.job.dispatch.otp).toMatch(/^\d{4}$/);

    const fetched = await coreRescueService.getJob(triaged.job.id);
    expect(GetJobResponseSchema.parse(fetched)).toBeTruthy();
    expect(fetched.familyAlertUrl).toContain('https://wa.me/?text=');
    expect(decodeURIComponent(fetched.familyAlertUrl)).toContain(
      accepted.job.dispatch.otp!
    );

    const completed = await coreRescueService.completeJob(triaged.job.id);
    expect(CompleteJobResponseSchema.parse(completed)).toBeTruthy();
    expect(completed.job.state).toBe('DONE');

    await coreRescueService.resetDemo();
    await expect(coreRescueService.getJob(triaged.job.id)).rejects.toThrow();
  });

  it('routes bright-lights cranking / fuel-pump failure to mechanical_tow at Rs. 600', async () => {
    const triaged = await coreRescueService.triage({
      landmarkId: 'lm-karsaz',
      text: 'Headlights bright hain aur self le rahi hai magar start nahi ho rahi, fuel pump lagta hai',
    });

    expect(triaged.job.triage?.service).toBe('mechanical_tow');
    expect(triaged.job.triage?.majorFaultDetected).toBe(true);
    expect(triaged.job.quote?.totalPkr).toBe(600);

    const offered = await coreRescueService.offerNext(triaged.job.id);
    expect(offered.job.dispatch.currentShop?.shopId).toBe('shop-3');
  });
});
