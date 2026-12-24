import crypto from 'node:crypto';
import {
  ALLOWED_TRANSITIONS,
  type JobInput,
  type JobState,
  type RescueJob,
} from '@/core/contracts';

declare global {
  // eslint-disable-next-line no-var
  var __roadaidStore: Map<string, RescueJob> | undefined;
}

export class JobNotFoundError extends Error {
  readonly code = 'NOT_FOUND' as const;
  constructor(jobId: string) {
    super(`Job "${jobId}" not found.`);
    this.name = 'JobNotFoundError';
  }
}

export class InvalidTransitionError extends Error {
  readonly code = 'INVALID_TRANSITION' as const;
  constructor(from: JobState, to: JobState) {
    super(`Illegal job state transition from "${from}" to "${to}".`);
    this.name = 'InvalidTransitionError';
  }
}

/**
 * Returns the process-wide singleton Map anchored on `globalThis.__roadaidStore`
 * so Next.js dev hot-reloads and separate App Router route bundles share state.
 */
export function getJobStore(): Map<string, RescueJob> {
  if (!globalThis.__roadaidStore) {
    globalThis.__roadaidStore = new Map<string, RescueJob>();
  }
  return globalThis.__roadaidStore;
}

export function createJob(input: JobInput): RescueJob {
  const now = new Date().toISOString();
  const id = `job-${crypto.randomUUID().slice(0, 8)}`;
  const job: RescueJob = {
    id,
    state: 'NEW',
    createdAt: now,
    updatedAt: now,
    input,
    dispatch: {
      triedShopIds: [],
      hopCount: 0,
    },
    events: [
      {
        state: 'NEW',
        timestamp: now,
        note: 'Job created',
      },
    ],
  };

  getJobStore().set(job.id, job);
  return job;
}

export function getJobById(jobId: string): RescueJob | undefined {
  return getJobStore().get(jobId);
}

export function requireJob(jobId: string): RescueJob {
  const job = getJobById(jobId);
  if (!job) {
    throw new JobNotFoundError(jobId);
  }
  return job;
}

export function saveJob(job: RescueJob): RescueJob {
  const updated: RescueJob = {
    ...job,
    updatedAt: new Date().toISOString(),
  };
  getJobStore().set(updated.id, updated);
  return updated;
}

export function transitionJob(
  job: RescueJob,
  nextState: JobState,
  note?: string
): RescueJob {
  const allowed = ALLOWED_TRANSITIONS[job.state];
  if (!allowed.includes(nextState)) {
    throw new InvalidTransitionError(job.state, nextState);
  }

  const now = new Date().toISOString();
  const updated: RescueJob = {
    ...job,
    state: nextState,
    updatedAt: now,
    events: [
      ...job.events,
      {
        state: nextState,
        timestamp: now,
        ...(note ? { note } : {}),
      },
    ],
  };

  getJobStore().set(updated.id, updated);
  return updated;
}

export function resetDemoStore(): void {
  getJobStore().clear();
}
