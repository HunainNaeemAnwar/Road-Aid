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
    KARACHI_LANDMARKS.find((lm) => lm.id === (job?.input.landmarkId ?? landmarkId))
      ?.name ?? landmarkId;
  const familyAlertUrl = job ? buildFamilyAlertUrl(job, landmarkLabel) : '#';

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-[390px] flex-col gap-3 px-3 py-5">
      <header className="flex items-center justify-between rounded-2xl border border-slate-800 bg-slate-900/95 px-4 py-3 shadow-lg">
        <div>
          <h1 className="text-base font-extrabold tracking-tight text-white">
            Road-Aid KHI
          </h1>
          <p className="text-[11px] text-slate-400">
            Zero-App Karachi Roadside Rescue
          </p>
        </div>
        <button
          type="button"
          disabled={loading}
          onClick={handleResetDemo}
          className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-[11px] font-semibold text-slate-200 transition hover:border-amber-400 hover:text-amber-300 disabled:opacity-50"
        >
          Reset Demo
        </button>
      </header>

      <IntakeCard
        text={text}
        landmarkId={landmarkId}
        vehicle={vehicle}
        loading={loading}
        disabled={Boolean(job)}
        fallbackUsed={fallbackUsed}
        error={error}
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
