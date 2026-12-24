import { beforeEach, describe, expect, it } from 'vitest';
import {
  createJob,
  getJobById,
  getJobStore,
  InvalidTransitionError,
  JobNotFoundError,
  requireJob,
  resetDemoStore,
  transitionJob,
} from '@/core/state';

describe('A1-02 State Machine & globalThis Store', () => {
  beforeEach(() => {
    resetDemoStore();
  });

  it('anchors the singleton Map on globalThis.__roadaidStore', () => {
    const store = getJobStore();
    expect(store).toBeInstanceOf(Map);
    expect(globalThis.__roadaidStore).toBe(store);

    const job = createJob({
      landmarkId: 'lm-karsaz',
      text: 'Karsaz par gari band hai',
    });

    expect(globalThis.__roadaidStore?.get(job.id)).toEqual(job);
    expect(getJobById(job.id)).toEqual(job);
  });

  it('allows legal transitions and appends audit events', () => {
    const created = createJob({
      landmarkId: 'lm-karsaz',
      quickTap: { vehicle: 'car', service: 'battery_jumpstart' },
    });
    expect(created.state).toBe('NEW');
    expect(created.events).toHaveLength(1);

    const triaged = transitionJob(created, 'TRIAGED', 'AI triage complete');
    const offered1 = transitionJob(triaged, 'OFFERED', 'Offered to shop-1');
    const offered2 = transitionJob(offered1, 'OFFERED', 'Cascaded to shop-2');
    const accepted = transitionJob(offered2, 'ACCEPTED', 'Accepted by shop-2');
    const done = transitionJob(accepted, 'DONE', 'Rescue completed');

    expect(done.state).toBe('DONE');
    expect(done.events.map((e) => e.state)).toEqual([
      'NEW',
      'TRIAGED',
      'OFFERED',
      'OFFERED',
      'ACCEPTED',
      'DONE',
    ]);
    expect(getJobById(done.id)?.state).toBe('DONE');
  });

  it('rejects illegal state jumps without mutating the stored job', () => {
    const job = createJob({
      landmarkId: 'lm-karsaz',
      text: 'Tyre puncture',
    });

    expect(() => transitionJob(job, 'ACCEPTED')).toThrow(
      InvalidTransitionError
    );
    expect(getJobById(job.id)?.state).toBe('NEW');

    const triaged = transitionJob(job, 'TRIAGED');
    const escalated = transitionJob(triaged, 'ESCALATED', 'No shops online');
    expect(() => transitionJob(escalated, 'OFFERED')).toThrow(
      InvalidTransitionError
    );
  });

  it('throws JobNotFoundError for unknown jobId and clears store on resetDemoStore', () => {
    expect(() => requireJob('missing-id')).toThrow(JobNotFoundError);

    const job = createJob({
      landmarkId: 'lm-clifton',
      quickTap: { vehicle: 'bike', service: 'puncture' },
    });
    expect(getJobStore().size).toBe(1);

    resetDemoStore();
    expect(getJobStore().size).toBe(0);
    expect(getJobById(job.id)).toBeUndefined();
  });
});
