import {
  DEFAULT_DEMO_OFFER_TIMEOUT_SEC,
  TriageRequestSchema,
  type CompleteJobResponse,
  type DispatchAction,
  type DispatchNextResponse,
  type DispatchRespondResponse,
  type GetJobResponse,
  type RescueJob,
  type RescueService,
  type TriageRequest,
  type TriageResponse,
} from '@/core/contracts';
import { offerNextShop, respondToOffer } from '@/core/dispatch';
import {
  calculateQuote,
  computeSafetyInfo,
  getLandmarkById,
} from '@/core/pricing';
import {
  createJob,
  requireJob,
  resetDemoStore,
  saveJob,
  transitionJob,
} from '@/core/state';
import { runTriage } from '@/core/triage';

function buildCoreFamilyAlertUrl(job: RescueJob): string {
  const landmark = getLandmarkById(job.input.landmarkId);
  const shop = job.dispatch.currentShop;
  const eta = job.dispatch.etaBandMin
    ? `${job.dispatch.etaBandMin[0]}-${job.dispatch.etaBandMin[1]} min`
    : 'Pending';
  const otp = job.dispatch.otp ?? 'Pending';
  const shopLine = shop ? `${shop.shopName} (Rider: ${shop.riderName})` : 'Assigning partner';

  const message = [
    'Road-Aid KHI Family Safety Alert',
    `Location: ${landmark.name}`,
    `Partner: ${shopLine}`,
    `ETA: ${eta}`,
    `Verification OTP: ${otp}`,
    `Job ID: ${job.id}`,
  ].join('\n');

  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}

export function createCoreRescueService(): RescueService {
  return {
    async triage(input: TriageRequest): Promise<TriageResponse> {
      const parsedInput = TriageRequestSchema.parse(input);
      getLandmarkById(parsedInput.landmarkId);

      const job = createJob(parsedInput);
      const { triage, fallbackUsed } = await runTriage(parsedInput);
      const safety = computeSafetyInfo(
        parsedInput.landmarkId,
        triage.riskLevel
      );
      const quote = calculateQuote(triage.vehicle, triage.service, 0);

      const enriched = saveJob({
        ...job,
        triage,
        safety,
        quote,
      });

      const triagedJob = transitionJob(
        enriched,
        'TRIAGED',
        fallbackUsed
          ? `Triage fallback used (${triage.vehicle} / ${triage.service})`
          : `AI triaged (${triage.vehicle} / ${triage.service}, risk ${triage.riskLevel})`
      );

      return {
        job: triagedJob,
        fallbackUsed,
      };
    },

    async offerNext(jobId: string): Promise<DispatchNextResponse> {
      const job = requireJob(jobId);
      const updated = offerNextShop(job);
      const offerTimeoutSec =
        Number(process.env.DEMO_OFFER_TIMEOUT_SEC) ||
        DEFAULT_DEMO_OFFER_TIMEOUT_SEC;

      return {
        job: updated,
        offerTimeoutSec,
      };
    },

    async respondOffer(
      jobId: string,
      action: DispatchAction
    ): Promise<DispatchRespondResponse> {
      const job = requireJob(jobId);
      const updated = respondToOffer(job, action);
      return { job: updated };
    },

    async completeJob(jobId: string): Promise<CompleteJobResponse> {
      const job = requireJob(jobId);
      const updated = transitionJob(
        job,
        'DONE',
        'Rescue completed and closed'
      );
      return { job: updated };
    },

    async getJob(jobId: string): Promise<GetJobResponse> {
      const job = requireJob(jobId);
      return {
        job,
        familyAlertUrl: buildCoreFamilyAlertUrl(job),
      };
    },

    async resetDemo(): Promise<void> {
      resetDemoStore();
    },
  };
}

export const coreRescueService: RescueService = createCoreRescueService();
