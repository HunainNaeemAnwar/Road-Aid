import { mockRescueService } from '@/api/mock-service';
import type { RescueService } from '@/core/contracts';

/**
 * Single service binding for all Next.js App Router API endpoints.
 * Phase 2 (`T2-1`) swaps this 1 line to `coreRescueService`.
 */
export const rescueService: RescueService = mockRescueService;
