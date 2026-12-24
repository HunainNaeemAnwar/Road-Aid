/**
 * Road-Aid — Frozen Day 0 Shared Contracts (`core/contracts.ts`)
 *
 * SINGLE SOURCE OF TRUTH for both Agent 1 (Core & AI) and Agent 2 (API & Web UI).
 * Derived strictly from `spec/main-spec.md`.
 *
 * RULE: Neither agent may modify this file unilaterally after Day 0 lock.
 */

import { z } from 'zod';

// ============================================================================
// 1. Canonical Enums & Constants
// ============================================================================

export const JobStateSchema = z.enum([
  'NEW',
  'TRIAGED',
  'OFFERED',
  'ACCEPTED',
  'DONE',
  'ESCALATED',
]);
export type JobState = z.infer<typeof JobStateSchema>;

export const VehicleTypeSchema = z.enum(['bike', 'car']);
export type VehicleType = z.infer<typeof VehicleTypeSchema>;

export const ServiceTypeSchema = z.enum([
  'puncture',
  'battery_jumpstart',
  'safe_spot_push',
  'mechanical_tow',
]);
export type ServiceType = z.infer<typeof ServiceTypeSchema>;

export const RiskLevelSchema = z.enum(['LOW', 'MEDIUM', 'HIGH']);
export type RiskLevel = z.infer<typeof RiskLevelSchema>;

export const SafetyDirectiveSchema = z.enum([
  'STAY_IN_VEHICLE',
  'MOVE_TO_SAFE_SPOT',
]);
export type SafetyDirective = z.infer<typeof SafetyDirectiveSchema>;

export const DispatchActionSchema = z.enum(['accept', 'decline', 'timeout']);
export type DispatchAction = z.infer<typeof DispatchActionSchema>;

export const SafeSpotTypeSchema = z.enum([
  'petrol_pump',
  'police_checkpost',
  'atm_vestibule',
  'hospital',
]);
export type SafeSpotType = z.infer<typeof SafeSpotTypeSchema>;

export const ALLOWED_TRANSITIONS: Record<JobState, readonly JobState[]> = {
  NEW: ['TRIAGED'],
  TRIAGED: ['OFFERED', 'ESCALATED'],
  OFFERED: ['OFFERED', 'ACCEPTED', 'ESCALATED'],
  ACCEPTED: ['DONE'],
  DONE: [],
  ESCALATED: [],
} as const;

export const MAX_DISPATCH_HOPS = 3;
export const STAY_IN_VEHICLE_DISTANCE_METERS = 100;
export const DEFAULT_LLM_TIMEOUT_MS = 4000;
export const DEFAULT_DEMO_OFFER_TIMEOUT_SEC = 10;

// ============================================================================
// 2. Seed Data & Domain Entities
// ============================================================================

export const LandmarkSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  corridor: z.string().min(1),
  lat: z.number(),
  lng: z.number(),
});
export type Landmark = z.infer<typeof LandmarkSchema>;

export const SafeSpotSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  type: SafeSpotTypeSchema,
  corridor: z.string().min(1),
  lat: z.number(),
  lng: z.number(),
  lit24x7: z.boolean(),
});
export type SafeSpot = z.infer<typeof SafeSpotSchema>;

export const ShopSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  rider: z.string().min(1),
  phone: z.string().min(1),
  corridor: z.string().min(1),
  lat: z.number(),
  lng: z.number(),
  services: z.array(ServiceTypeSchema).min(1),
  staffCount: z.number().int().min(1),
  nightReady: z.boolean(),
  verifiedBadge: z.boolean(),
  rating: z.number().min(0).max(5),
  online: z.boolean(),
});
export type Shop = z.infer<typeof ShopSchema>;

export const EtaBandSchema = z.tuple([
  z.number().int().nonnegative(),
  z.number().int().nonnegative(),
]);
export type EtaBand = z.infer<typeof EtaBandSchema>;

export const ShopOfferSchema = z.object({
  shopId: z.string().min(1),
  shopName: z.string().min(1),
  riderName: z.string().min(1),
  verifiedBadge: z.boolean(),
  staffCount: z.number().int().min(2),
  rating: z.number().min(0).max(5),
  distanceKm: z.number().nonnegative(),
  etaBandMin: EtaBandSchema,
});
export type ShopOffer = z.infer<typeof ShopOfferSchema>;

// ============================================================================
// 3. RescueJob Core Schemas
// ============================================================================

export const QuickTapSchema = z.object({
  vehicle: VehicleTypeSchema,
  service: ServiceTypeSchema,
});
export type QuickTap = z.infer<typeof QuickTapSchema>;

export const JobInputSchema = z
  .object({
    text: z.string().trim().min(1).max(600).optional(),
    landmarkId: z.string().min(1),
    quickTap: QuickTapSchema.optional(),
  })
  .refine((v) => Boolean(v.text || v.quickTap), {
    message: 'Either text or quickTap must be provided.',
  });
export type JobInput = z.infer<typeof JobInputSchema>;

/**
 * Schema passed directly to LangChain `withStructuredOutput(...)`.
 * NOTE: LLM NEVER outputs price, OTP, ETA, distance, or shop phone.
 */
export const TriageResultSchema = z.object({
  vehicle: VehicleTypeSchema,
  service: ServiceTypeSchema,
  riskLevel: RiskLevelSchema,
  riskFlags: z.array(z.string()),
  reply: z.string().min(1),
  confidence: z.number().min(0).max(1),
  majorFaultDetected: z.boolean(),
});
export type TriageResult = z.infer<typeof TriageResultSchema>;

export const SafetyInfoSchema = z.object({
  directive: SafetyDirectiveSchema,
  adviceText: z.string().min(1),
  nearestSafeSpot: SafeSpotSchema,
  distanceMeters: z.number().nonnegative(),
});
export type SafetyInfo = z.infer<typeof SafetyInfoSchema>;

export const QuoteSchema = z.object({
  serviceFee: z.number().nonnegative(),
  calloutFee: z.number().nonnegative(),
  safetyFee: z.number().nonnegative(),
  extraKmFee: z.number().nonnegative().default(0),
  totalPkr: z.number().nonnegative(),
  shopPayoutPkr: z.number().nonnegative(),
  platformFeePkr: z.number().nonnegative(),
});
export type Quote = z.infer<typeof QuoteSchema>;

export const DispatchInfoSchema = z.object({
  currentShop: ShopOfferSchema.optional(),
  triedShopIds: z.array(z.string()),
  hopCount: z.number().int().min(0).max(MAX_DISPATCH_HOPS),
  etaBandMin: EtaBandSchema.optional(),
  otp: z
    .string()
    .regex(/^\d{4}$/, 'OTP must be 4 digits')
    .optional(),
});
export type DispatchInfo = z.infer<typeof DispatchInfoSchema>;

export const JobEventSchema = z.object({
  state: JobStateSchema,
  timestamp: z.string().datetime(),
  note: z.string().optional(),
});
export type JobEvent = z.infer<typeof JobEventSchema>;

export const RescueJobSchema = z.object({
  id: z.string().min(1),
  state: JobStateSchema,
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
  input: JobInputSchema,
  triage: TriageResultSchema.optional(),
  safety: SafetyInfoSchema.optional(),
  quote: QuoteSchema.optional(),
  dispatch: DispatchInfoSchema,
  events: z.array(JobEventSchema),
});
export type RescueJob = z.infer<typeof RescueJobSchema>;

// ============================================================================
// 4. API Request & Response Contracts (5 Endpoints + Reset)
// ============================================================================

export const TriageRequestSchema = JobInputSchema;
export type TriageRequest = z.infer<typeof TriageRequestSchema>;

export const TriageResponseSchema = z.object({
  job: RescueJobSchema,
  fallbackUsed: z.boolean(),
});
export type TriageResponse = z.infer<typeof TriageResponseSchema>;

export const DispatchNextRequestSchema = z.object({
  jobId: z.string().min(1),
});
export type DispatchNextRequest = z.infer<typeof DispatchNextRequestSchema>;

export const DispatchNextResponseSchema = z.object({
  job: RescueJobSchema,
  offerTimeoutSec: z.number().int().positive(),
});
export type DispatchNextResponse = z.infer<typeof DispatchNextResponseSchema>;

export const DispatchRespondRequestSchema = z.object({
  jobId: z.string().min(1),
  action: DispatchActionSchema,
});
export type DispatchRespondRequest = z.infer<
  typeof DispatchRespondRequestSchema
>;

export const DispatchRespondResponseSchema = z.object({
  job: RescueJobSchema,
});
export type DispatchRespondResponse = z.infer<
  typeof DispatchRespondResponseSchema
>;

export const CompleteJobRequestSchema = z.object({
  jobId: z.string().min(1),
});
export type CompleteJobRequest = z.infer<typeof CompleteJobRequestSchema>;

export const CompleteJobResponseSchema = z.object({
  job: RescueJobSchema,
});
export type CompleteJobResponse = z.infer<typeof CompleteJobResponseSchema>;

export const GetJobResponseSchema = z.object({
  job: RescueJobSchema,
  familyAlertUrl: z.string().url(),
});
export type GetJobResponse = z.infer<typeof GetJobResponseSchema>;

export const ResetDemoResponseSchema = z.object({
  ok: z.literal(true),
});
export type ResetDemoResponse = z.infer<typeof ResetDemoResponseSchema>;

export const ApiErrorSchema = z.object({
  error: z.string().min(1),
  code: z.enum([
    'VALIDATION_ERROR',
    'NOT_FOUND',
    'INVALID_TRANSITION',
    'INTERNAL_ERROR',
  ]),
});
export type ApiError = z.infer<typeof ApiErrorSchema>;

// ============================================================================
// 5. Injectable Service Interface (Independence Seam)
// ============================================================================

/**
 * `api/handlers.ts` accepts any implementation of `RescueService`.
 * - Agent 2 develops against `api/mock-service.ts`.
 * - Agent 1 implements `core/service.ts`.
 * - Integration swaps 1 line to inject `core/service.ts`.
 */
export interface RescueService {
  triage(input: TriageRequest): Promise<TriageResponse>;
  offerNext(jobId: string): Promise<DispatchNextResponse>;
  respondOffer(
    jobId: string,
    action: DispatchAction
  ): Promise<DispatchRespondResponse>;
  completeJob(jobId: string): Promise<CompleteJobResponse>;
  getJob(jobId: string): Promise<GetJobResponse>;
  resetDemo(): Promise<void>;
}