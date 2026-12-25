'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  DispatchAction,
  RescueJob,
  ServiceType,
  VehicleType,
} from '@/core/contracts';
import {
  IntakeCard,
  KARACHI_LANDMARKS,
} from '@/web/components/IntakeCard';
import { RiderSimCard } from '@/web/components/RiderSimCard';
import { TriageQuoteCard } from '@/web/components/TriageQuoteCard';
import { buildFamilyAlertUrl } from '@/web/familyAlert';

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export default function RescueScreen() {
  const [text, setText] = useState('');
  const [landmarkId, setLandmarkId] = useState(KARACHI_LANDMARKS[0].id);
  const [vehicle, setVehicle] = useState<VehicleType>('car');
  const [job, setJob] = useState<RescueJob | null>(null);
  const [fallbackUsed, setFallbackUsed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [offerTimeoutSec, setOfferTimeoutSec] = useState(10);
  const [countdownSec, setCountdownSec] = useState(10);

  const timeoutTriggeredRef = useRef<string | null>(null);

  const handleRespond = useCallback(
    async (action: DispatchAction) => {
      if (!job) return;
      setLoading(true);
      setError(null);
      try {
        const res = await postJson<{ job: RescueJob }>(
          '/api/dispatch/respond',
          { jobId: job.id, action }
        );
        setJob(res.job);
        if (res.job.state === 'OFFERED') {
          timeoutTriggeredRef.current = null;
          setCountdownSec(offerTimeoutSec);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Dispatch update failed.');
      } finally {
        setLoading(false);
      }
    },
    [job, offerTimeoutSec]
  );

  useEffect(() => {
    if (!job || job.state !== 'OFFERED') return;

    const timer = setInterval(() => {
      setCountdownSec((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => clearInterval(timer);
  }, [job]);

  useEffect(() => {
    if (!job || job.state !== 'OFFERED' || countdownSec > 0 || loading) {
      return;
    }
    const hopKey = `${job.id}:${job.dispatch.hopCount}`;
    if (timeoutTriggeredRef.current === hopKey) return;
    timeoutTriggeredRef.current = hopKey;
    void handleRespond('timeout');
  }, [countdownSec, handleRespond, job, loading]);

  const runTriageRequest = async (payload: {
    landmarkId: string;
    text?: string;
    quickTap?: { vehicle: VehicleType; service: ServiceType };
  }) => {
    setLoading(true);
    setError(null);
    setFallbackUsed(false);
    try {
      const res = await postJson<{ job: RescueJob; fallbackUsed: boolean }>(
        '/api/triage',
        payload
      );
      setJob(res.job);
      setFallbackUsed(res.fallbackUsed);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Triage failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleDispatchNext = async () => {
    if (!job) return;
    setLoading(true);
    setError(null);
    try {
      const res = await postJson<{ job: RescueJob; offerTimeoutSec: number }>(
        '/api/dispatch/next',
        { jobId: job.id }
      );
      timeoutTriggeredRef.current = null;
      setOfferTimeoutSec(res.offerTimeoutSec);
      setCountdownSec(res.offerTimeoutSec);
      setJob(res.job);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Dispatch failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleComplete = async () => {
    if (!job) return;
    setLoading(true);
    setError(null);
    try {
      const res = await postJson<{ job: RescueJob }>('/api/job/complete', {
        jobId: job.id,
      });
      setJob(res.job);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not complete job.');
    } finally {
      setLoading(false);
    }
  };

  const handleResetDemo = async () => {
    setLoading(true);
    setError(null);
    try {
      await postJson<{ ok: true }>('/api/demo/reset', {});
      timeoutTriggeredRef.current = null;
      setJob(null);
      setText('');
      setFallbackUsed(false);
      setCountdownSec(offerTimeoutSec);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Reset failed.');
    } finally {
      setLoading(false);
    }
  };

  const landmarkLabel =
    KARACHI_LANDMARKS.find(
      (lm) => lm.id === (job?.input.landmarkId ?? landmarkId)
    )?.name ?? landmarkId;
  const familyAlertUrl = job ? buildFamilyAlertUrl(job, landmarkLabel) : '#';

  return (
    <main className={`ra-shell ${job ? 'ra-shell--active' : ''}`}>
      <header className="ra-header ra-span-full">
        <div className="min-w-0">
          <h1 className="text-lg font-extrabold leading-tight text-paper-3">
            Road-Aid KHI
          </h1>
          <p className="text-xs text-paper-2">Karachi roadside dispatch</p>
        </div>
        <button
          type="button"
          disabled={loading}
          aria-disabled={loading}
          aria-busy={loading}
          onClick={handleResetDemo}
          className="ra-btn ra-btn--ink-invert shrink-0 text-xs"
        >
          Reset demo
        </button>
      </header>

      {error && (
        <div
          role="alert"
          className="ra-span-full border-2 border-error bg-paper-3 p-3 text-xs font-extrabold text-error"
        >
          {error}
        </div>
      )}

      <div className={job ? 'ra-span-full' : ''}>
        <IntakeCard
          text={text}
          landmarkId={landmarkId}
          vehicle={vehicle}
          loading={loading}
          collapsed={Boolean(job)}
          fallbackUsed={fallbackUsed}
          hasError={Boolean(error)}
          onTextChange={setText}
          onLandmarkChange={setLandmarkId}
          onVehicleChange={setVehicle}
          onSubmitText={() =>
            runTriageRequest({
              landmarkId,
              text: text.trim(),
            })
          }
          onQuickTap={(service) =>
            runTriageRequest({
              landmarkId,
              ...(text.trim() ? { text: text.trim() } : {}),
              quickTap: { vehicle, service },
            })
          }
        />
      </div>

      {job && (
        <TriageQuoteCard
          job={job}
          loading={loading}
          onDispatch={handleDispatchNext}
        />
      )}

      {job && (
        <RiderSimCard
          job={job}
          countdownSec={countdownSec}
          loading={loading}
          familyAlertUrl={familyAlertUrl}
          onRespond={handleRespond}
          onComplete={handleComplete}
        />
      )}
    </main>
  );
}
