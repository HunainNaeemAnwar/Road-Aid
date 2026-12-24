import { coreRescueService } from '@/core/service';
import type { RescueService } from '@/core/contracts';

/**
 * Single service binding for all Next.js App Router API endpoints.
 * Wired to the real coreRescueService (`core/service.ts`).
 */
export const rescueService: RescueService = coreRescueService;
