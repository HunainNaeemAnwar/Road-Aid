import { beforeEach, describe, expect, it } from 'vitest';
import { createHandlers } from '@/api/handlers';
import { mockRescueService } from '@/api/mock-service';
import { ApiErrorSchema, TriageResponseSchema } from '@/core/contracts';

function jsonReq(body: unknown): Request {
  return new Request('http://localhost/api/test', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

describe('A2-02 API Handlers', () => {
  const handlers = createHandlers(mockRescueService);

  beforeEach(async () => {
    await mockRescueService.resetDemo();
  });

  it('handles full 6-route rescue lifecycle cleanly', async () => {
    const triageRes = await handlers.triage(
      jsonReq({
        landmarkId: 'lm-karsaz',
        text: 'Karsaz par battery dead ho gayi hai',
      })
    );
    expect(triageRes.status).toBe(200);
    const triageBody = TriageResponseSchema.parse(await triageRes.json());
    const jobId = triageBody.job.id;

    const nextRes = await handlers.dispatchNext(jsonReq({ jobId }));
    expect(nextRes.status).toBe(200);
    const nextBody = await nextRes.json();
    expect(nextBody.job.state).toBe('OFFERED');
    expect(nextBody.offerTimeoutSec).toBe(10);

    const respondRes = await handlers.dispatchRespond(
      jsonReq({ jobId, action: 'accept' })
    );
    expect(respondRes.status).toBe(200);
    const respondBody = await respondRes.json();
    expect(respondBody.job.state).toBe('ACCEPTED');
    expect(respondBody.job.dispatch.otp).toMatch(/^\d{4}$/);

    const getRes = await handlers.getJob(
      new Request(`http://localhost/api/job/${jobId}`),
      jobId
    );
    expect(getRes.status).toBe(200);
    const getBody = await getRes.json();
    expect(getBody.familyAlertUrl).toContain('https://wa.me/?text=');

    const completeRes = await handlers.completeJob(jsonReq({ jobId }));
    expect(completeRes.status).toBe(200);
    const completeBody = await completeRes.json();
    expect(completeBody.job.state).toBe('DONE');

    const resetRes = await handlers.resetDemo();
    expect(resetRes.status).toBe(200);
    expect(await resetRes.json()).toEqual({ ok: true });
  });

  it('returns 400 VALIDATION_ERROR on invalid body or malformed JSON', async () => {
    const badSchemaRes = await handlers.triage(
      jsonReq({ landmarkId: 'lm-karsaz' })
    );
    expect(badSchemaRes.status).toBe(400);
    expect(ApiErrorSchema.parse(await badSchemaRes.json()).code).toBe(
      'VALIDATION_ERROR'
    );

    const badJsonRes = await handlers.triage(
      new Request('http://localhost/api/triage', {
        method: 'POST',
        body: '{not-json',
      })
    );
    expect(badJsonRes.status).toBe(400);
  });

  it('returns 404 NOT_FOUND for unknown job and 409 INVALID_TRANSITION for illegal state jumps', async () => {
    const notFoundRes = await handlers.getJob(
      new Request('http://localhost/api/job/missing'),
      'missing'
    );
    expect(notFoundRes.status).toBe(404);
    expect(ApiErrorSchema.parse(await notFoundRes.json()).code).toBe(
      'NOT_FOUND'
    );

    const triageRes = await handlers.triage(
      jsonReq({
        landmarkId: 'lm-karsaz',
        quickTap: { vehicle: 'car', service: 'puncture' },
      })
    );
    const { job } = await triageRes.json();

    const conflictRes = await handlers.completeJob(jsonReq({ jobId: job.id }));
    expect(conflictRes.status).toBe(409);
    expect(ApiErrorSchema.parse(await conflictRes.json()).code).toBe(
      'INVALID_TRANSITION'
    );
  });
});
