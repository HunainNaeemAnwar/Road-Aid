import { ZodError } from 'zod';
import {
  CompleteJobRequestSchema,
  DispatchNextRequestSchema,
  DispatchRespondRequestSchema,
  TriageRequestSchema,
  type ApiError,
  type RescueService,
} from '@/core/contracts';

class InvalidJsonBodyError extends Error {
  readonly code = 'VALIDATION_ERROR' as const;
  constructor() {
    super('Invalid JSON request body.');
    this.name = 'InvalidJsonBodyError';
  }
}

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

async function parseJsonBody(req: Request): Promise<unknown> {
  try {
    return await req.json();
  } catch {
    throw new InvalidJsonBodyError();
  }
}

function handleApiError(err: unknown): Response {
  if (err instanceof ZodError) {
    const body: ApiError = {
      error: err.issues[0]?.message || 'Validation failed.',
      code: 'VALIDATION_ERROR',
    };
    return jsonResponse(body, 400);
  }

  if (err && typeof err === 'object' && 'code' in err) {
    const coded = err as { code?: string; message?: string };
    const message = coded.message || 'Request failed.';
    if (coded.code === 'VALIDATION_ERROR') {
      return jsonResponse({ error: message, code: 'VALIDATION_ERROR' }, 400);
    }
    if (coded.code === 'NOT_FOUND') {
      return jsonResponse({ error: message, code: 'NOT_FOUND' }, 404);
    }
    if (coded.code === 'INVALID_TRANSITION') {
      return jsonResponse({ error: message, code: 'INVALID_TRANSITION' }, 409);
    }
  }

  const message =
    err instanceof Error ? err.message : 'Unexpected server error.';
  return jsonResponse({ error: message, code: 'INTERNAL_ERROR' }, 500);
}

export function createHandlers(service: RescueService) {
  return {
    async triage(req: Request): Promise<Response> {
      try {
        const raw = await parseJsonBody(req);
        const input = TriageRequestSchema.parse(raw);
        const result = await service.triage(input);
        return jsonResponse(result, 200);
      } catch (err) {
        return handleApiError(err);
      }
    },

    async dispatchNext(req: Request): Promise<Response> {
      try {
        const raw = await parseJsonBody(req);
        const { jobId } = DispatchNextRequestSchema.parse(raw);
        const result = await service.offerNext(jobId);
        return jsonResponse(result, 200);
      } catch (err) {
        return handleApiError(err);
      }
    },

    async dispatchRespond(req: Request): Promise<Response> {
      try {
        const raw = await parseJsonBody(req);
        const { jobId, action } = DispatchRespondRequestSchema.parse(raw);
        const result = await service.respondOffer(jobId, action);
        return jsonResponse(result, 200);
      } catch (err) {
        return handleApiError(err);
      }
    },

    async completeJob(req: Request): Promise<Response> {
      try {
        const raw = await parseJsonBody(req);
        const { jobId } = CompleteJobRequestSchema.parse(raw);
        const result = await service.completeJob(jobId);
        return jsonResponse(result, 200);
      } catch (err) {
        return handleApiError(err);
      }
    },

    async getJob(_req: Request, jobId: string): Promise<Response> {
      try {
        if (!jobId || !jobId.trim()) {
          return jsonResponse(
            { error: 'jobId is required.', code: 'VALIDATION_ERROR' },
            400
          );
        }
        const result = await service.getJob(jobId);
        return jsonResponse(result, 200);
      } catch (err) {
        return handleApiError(err);
      }
    },

    async resetDemo(): Promise<Response> {
      try {
        await service.resetDemo();
        return jsonResponse({ ok: true }, 200);
      } catch (err) {
        return handleApiError(err);
      }
    },
  };
}
