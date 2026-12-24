import {
  ALLOWED_TRANSITIONS,
  DEFAULT_DEMO_OFFER_TIMEOUT_SEC,
  MAX_DISPATCH_HOPS,
  TriageRequestSchema,
  type CompleteJobResponse,
  type DispatchAction,
  type DispatchNextResponse,
  type DispatchRespondResponse,
  type GetJobResponse,
  type Quote,
  type RescueJob,
  type RescueService,
  type SafeSpot,
  type ServiceType,
  type ShopOffer,
  type TriageRequest,
  type TriageResponse,
  type VehicleType,
} from '@/core/contracts';

declare global {
  // eslint-disable-next-line no-var
  var __roadaidMockStore: Map<string, RescueJob> | undefined;
}

class MockServiceError extends Error {
  constructor(
    readonly code: 'NOT_FOUND' | 'INVALID_TRANSITION' | 'VALIDATION_ERROR',
    message: string
  ) {
    super(message);
    this.name = 'MockServiceError';
  }
}

const MOCK_SAFE_SPOT: SafeSpot = {
  id: 'ss-pso-karsaz',
  name: 'PSO Station Karsaz (Lit 24/7)',
  type: 'petrol_pump',
  corridor: 'Shahrah-e-Faisal',
  lat: 24.8748,
  lng: 67.084,
  lit24x7: true,
};

const MOCK_SHOPS: ShopOffer[] = [
  {
    shopId: 'shop-1',
    shopName: 'Bismillah Auto & Battery Rescue',
    riderName: 'Tariq Mehmood',
    verifiedBadge: true,
    staffCount: 3,
    rating: 4.9,
    distanceKm: 0.38,
    etaBandMin: [8, 16],
  },
  {
    shopId: 'shop-2',
    shopName: 'Al-Madina 24/7 Tyre & Jumpstart',
    riderName: 'Kamran Khan',
    verifiedBadge: true,
    staffCount: 2,
    rating: 4.7,
    distanceKm: 1.43,
    etaBandMin: [8, 16],
  },
  {
    shopId: 'shop-3',
    shopName: 'Karachi Recovery & Mechanical Hub',
    riderName: 'Ustad Salman',
    verifiedBadge: true,
    staffCount: 4,
    rating: 4.8,
    distanceKm: 1.49,
    etaBandMin: [8, 16],
  },
];

const MOCK_PRICING: Record<string, Quote> = {
  'bike.puncture': {
    serviceFee: 250,
    calloutFee: 250,
    safetyFee: 200,
    extraKmFee: 0,
    totalPkr: 700,
    shopPayoutPkr: 500,
    platformFeePkr: 200,
  },
  'bike.safe_spot_push': {
    serviceFee: 300,
    calloutFee: 250,
    safetyFee: 150,
    extraKmFee: 0,
    totalPkr: 700,
    shopPayoutPkr: 550,
    platformFeePkr: 150,
  },
  'car.safe_spot_push': {
    serviceFee: 450,
    calloutFee: 250,
    safetyFee: 200,
    extraKmFee: 0,
    totalPkr: 900,
    shopPayoutPkr: 700,
    platformFeePkr: 200,
  },
  'car.puncture': {
    serviceFee: 600,
    calloutFee: 400,
    safetyFee: 250,
    extraKmFee: 0,
    totalPkr: 1250,
    shopPayoutPkr: 1000,
    platformFeePkr: 250,
  },
  'car.battery_jumpstart': {
    serviceFee: 600,
    calloutFee: 400,
    safetyFee: 250,
    extraKmFee: 0,
    totalPkr: 1250,
    shopPayoutPkr: 1000,
    platformFeePkr: 250,
  },
  'car.mechanical_tow': {
    serviceFee: 600,
    calloutFee: 0,
    safetyFee: 0,
    extraKmFee: 0,
    totalPkr: 600,
    shopPayoutPkr: 500,
    platformFeePkr: 100,
  },
};

function getMockStore(): Map<string, RescueJob> {
  if (!globalThis.__roadaidMockStore) {
    globalThis.__roadaidMockStore = new Map<string, RescueJob>();
  }
  return globalThis.__roadaidMockStore;
}

function getRequiredJob(jobId: string): RescueJob {
  const job = getMockStore().get(jobId);
  if (!job) {
    throw new MockServiceError('NOT_FOUND', `Job "${jobId}" not found.`);
  }
  return job;
}

function detectMockService(
  text: string,
  quickTap?: { vehicle: VehicleType; service: ServiceType }
): { vehicle: VehicleType; service: ServiceType; majorFaultDetected: boolean } {
  const lower = text.toLowerCase();
  const vehicle: VehicleType =
    quickTap?.vehicle ?? (/\bbike\b/i.test(lower) ? 'bike' : 'car');

  const majorFaultDetected =
    /\b(overheat|fuel\s*pump|dhuan|smoke)\b/i.test(lower) ||
    (/\b(bright|tez)\b/i.test(lower) && /\b(crank|self|start)\b/i.test(lower));

  if (majorFaultDetected) {
    return { vehicle, service: 'mechanical_tow', majorFaultDetected: true };
  }
  if (quickTap?.service) {
    return {
      vehicle,
      service: quickTap.service,
      majorFaultDetected: quickTap.service === 'mechanical_tow',
    };
  }
  if (/\b(puncture|tyre|tire|flat)\b/i.test(lower)) {
    return { vehicle, service: 'puncture', majorFaultDetected: false };
  }
  if (/\b(push|safe\s*spot|dhakka)\b/i.test(lower)) {
    return { vehicle, service: 'safe_spot_push', majorFaultDetected: false };
  }
  return { vehicle, service: 'battery_jumpstart', majorFaultDetected: false };
}

export function createMockRescueService(): RescueService {
  let seq = 0;

  return {
    async triage(input: TriageRequest): Promise<TriageResponse> {
      const parsed = TriageRequestSchema.parse(input);
      const rawText = parsed.text ?? '';
      const { vehicle, service, majorFaultDetected } = detectMockService(
        rawText,
        parsed.quickTap
      );
      const isHighRisk =
        /\b(raat|night|akel[ai]|solo|2\s*baje|karsaz)\b/i.test(rawText) ||
        parsed.landmarkId === 'lm-karsaz';

      const now = new Date().toISOString();
      seq += 1;
      const jobId = `mock-job-${seq}`;
      const quote =
        MOCK_PRICING[`${vehicle}.${service}`] ??
        MOCK_PRICING['car.battery_jumpstart'];

      const job: RescueJob = {
        id: jobId,
        state: 'TRIAGED',
        createdAt: now,
        updatedAt: now,
        input: parsed,
        triage: {
          vehicle,
          service,
          riskLevel: isHighRisk ? 'HIGH' : 'LOW',
          riskFlags: isHighRisk ? ['late_night', 'solo_driver'] : [],
          reply: majorFaultDetected
            ? 'Major mechanical fault detected. Routing Senior Mechanic / Tow unit.'
            : 'Mock triage complete. Follow safety directive while partner is dispatched.',
          confidence: 0.92,
          majorFaultDetected,
        },
        safety: {
          directive: isHighRisk ? 'STAY_IN_VEHICLE' : 'MOVE_TO_SAFE_SPOT',
          adviceText: isHighRisk
            ? 'Lock doors, turn hazard lights ON, and stay inside your car until your verified rider arrives.'
            : 'Move to the nearest lit 24/7 Safe-Spot and wait for your verified rider.',
          nearestSafeSpot: MOCK_SAFE_SPOT,
          distanceMeters: 350,
        },
        quote,
        dispatch: {
          triedShopIds: [],
          hopCount: 0,
        },
        events: [
          { state: 'NEW', timestamp: now, note: 'Mock job created' },
          { state: 'TRIAGED', timestamp: now, note: 'Mock triage complete' },
        ],
      };

      getMockStore().set(jobId, job);
      return { job, fallbackUsed: false };
    },

    async offerNext(jobId: string): Promise<DispatchNextResponse> {
      const job = getRequiredJob(jobId);
      if (!ALLOWED_TRANSITIONS[job.state].includes('OFFERED')) {
        throw new MockServiceError(
          'INVALID_TRANSITION',
          `Cannot offer shop in state "${job.state}".`
        );
      }

      const now = new Date().toISOString();
      if (job.dispatch.hopCount >= MAX_DISPATCH_HOPS) {
        const escalated: RescueJob = {
          ...job,
          state: 'ESCALATED',
          updatedAt: now,
          dispatch: {
            ...job.dispatch,
            currentShop: undefined,
            etaBandMin: undefined,
          },
          events: [
            ...job.events,
            { state: 'ESCALATED', timestamp: now, note: 'Max hops reached' },
          ],
        };
        getMockStore().set(jobId, escalated);
        return { job: escalated, offerTimeoutSec: DEFAULT_DEMO_OFFER_TIMEOUT_SEC };
      }

      const candidatePool =
        job.triage?.service === 'mechanical_tow'
          ? [MOCK_SHOPS[2]]
          : MOCK_SHOPS;
      const nextShop = candidatePool.find(
        (shop) => !job.dispatch.triedShopIds.includes(shop.shopId)
      );

      if (!nextShop) {
        const escalated: RescueJob = {
          ...job,
          state: 'ESCALATED',
          updatedAt: now,
          dispatch: { ...job.dispatch, currentShop: undefined },
          events: [
            ...job.events,
            { state: 'ESCALATED', timestamp: now, note: 'No shops remaining' },
          ],
        };
        getMockStore().set(jobId, escalated);
        return { job: escalated, offerTimeoutSec: DEFAULT_DEMO_OFFER_TIMEOUT_SEC };
      }

      const nextHop = job.dispatch.hopCount + 1;
      const offered: RescueJob = {
        ...job,
        state: 'OFFERED',
        updatedAt: now,
        dispatch: {
          ...job.dispatch,
          currentShop: nextShop,
          triedShopIds: [...job.dispatch.triedShopIds, nextShop.shopId],
          hopCount: nextHop,
          etaBandMin: nextShop.etaBandMin,
        },
        events: [
          ...job.events,
          {
            state: 'OFFERED',
            timestamp: now,
            note: `Offered to ${nextShop.shopName} (hop ${nextHop})`,
          },
        ],
      };

      getMockStore().set(jobId, offered);
      return { job: offered, offerTimeoutSec: DEFAULT_DEMO_OFFER_TIMEOUT_SEC };
    },

    async respondOffer(
      jobId: string,
      action: DispatchAction
    ): Promise<DispatchRespondResponse> {
      const job = getRequiredJob(jobId);
      if (job.state !== 'OFFERED' || !job.dispatch.currentShop) {
        throw new MockServiceError(
          'INVALID_TRANSITION',
          `Cannot respond to offer in state "${job.state}".`
        );
      }

      const now = new Date().toISOString();
      if (action === 'accept') {
        const accepted: RescueJob = {
          ...job,
          state: 'ACCEPTED',
          updatedAt: now,
          dispatch: {
            ...job.dispatch,
            otp: '4829',
          },
          events: [
            ...job.events,
            { state: 'ACCEPTED', timestamp: now, note: 'Accepted (OTP 4829)' },
          ],
        };
        getMockStore().set(jobId, accepted);
        return { job: accepted };
      }

      const { job: cascaded } = await this.offerNext(jobId);
      return { job: cascaded };
    },

    async completeJob(jobId: string): Promise<CompleteJobResponse> {
      const job = getRequiredJob(jobId);
      if (!ALLOWED_TRANSITIONS[job.state].includes('DONE')) {
        throw new MockServiceError(
          'INVALID_TRANSITION',
          `Cannot complete job in state "${job.state}".`
        );
      }
      const now = new Date().toISOString();
      const done: RescueJob = {
        ...job,
        state: 'DONE',
        updatedAt: now,
        events: [
          ...job.events,
          { state: 'DONE', timestamp: now, note: 'Completed' },
        ],
      };
      getMockStore().set(jobId, done);
      return { job: done };
    },

    async getJob(jobId: string): Promise<GetJobResponse> {
      const job = getRequiredJob(jobId);
      const shop = job.dispatch.currentShop;
      const eta = job.dispatch.etaBandMin
        ? `${job.dispatch.etaBandMin[0]}-${job.dispatch.etaBandMin[1]} min`
        : 'Pending';
      const text = `Road-Aid KHI Alert: ${job.input.landmarkId} | ${shop?.shopName ?? 'Pending'} (${shop?.riderName ?? 'Pending'}) | ETA ${eta} | OTP ${job.dispatch.otp ?? 'Pending'}`;
      return {
        job,
        familyAlertUrl: `https://wa.me/?text=${encodeURIComponent(text)}`,
      };
    },

    async resetDemo(): Promise<void> {
      getMockStore().clear();
    },
  };
}

export const mockRescueService: RescueService = createMockRescueService();
