'use client';

import type { RescueJob, ServiceType } from '@/core/contracts';

const SERVICE_LABELS: Record<ServiceType, string> = {
  puncture: 'Tyre Puncture Fix',
  battery_jumpstart: 'Battery Jumpstart',
  safe_spot_push: 'Safe-Spot Push Assist',
  mechanical_tow: 'Senior Mechanic / Tow Visit',
};

interface TriageQuoteCardProps {
  job: RescueJob;
  loading: boolean;
  onDispatch: () => void;
}

export function TriageQuoteCard({
  job,
  loading,
  onDispatch,
}: TriageQuoteCardProps) {
  const { triage, safety, quote, state } = job;
  if (!triage || !safety || !quote) return null;

  const stayInCar = safety.directive === 'STAY_IN_VEHICLE';
  const formatPkr = (amount: number) =>
    `Rs. ${amount.toLocaleString('en-PK')}`;

  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4 shadow-lg">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-amber-400">
          2. Smart Safety & Fixed Price
        </h2>
        <span
          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
            triage.riskLevel === 'HIGH'
              ? 'bg-rose-500/20 text-rose-300 ring-1 ring-rose-500/40'
              : triage.riskLevel === 'MEDIUM'
                ? 'bg-amber-500/20 text-amber-300 ring-1 ring-amber-500/40'
                : 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/40'
          }`}
        >
          {triage.riskLevel} RISK
        </span>
      </div>

      <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs">
        <span className="rounded-lg bg-slate-800 px-2.5 py-1 font-medium capitalize text-slate-200">
          {triage.vehicle}
        </span>
        <span className="rounded-lg bg-slate-800 px-2.5 py-1 font-semibold text-white">
          {SERVICE_LABELS[triage.service]}
        </span>
        {triage.majorFaultDetected && (
          <span className="rounded-lg bg-purple-500/20 px-2.5 py-1 font-semibold text-purple-200 ring-1 ring-purple-500/40">
            Major Fault Catch
          </span>
        )}
      </div>

      <p className="mt-2 text-xs leading-relaxed text-slate-300">
        {triage.reply}
      </p>

      <div
        className={`mt-3 rounded-xl border p-3 ${
          stayInCar
            ? 'border-amber-500/50 bg-amber-500/15 text-amber-100'
            : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-100'
        }`}
      >
        <div className="text-xs font-bold uppercase tracking-wide">
          {stayInCar ? 'STAY IN VEHICLE' : 'MOVE TO SAFE-SPOT'}
        </div>
        <p className="mt-1 text-xs leading-relaxed opacity-95">
          {safety.adviceText}
        </p>
        <div className="mt-2 flex items-center justify-between text-[11px] opacity-85">
          <span>{safety.nearestSafeSpot.name}</span>
          <span className="font-mono font-semibold">
            {safety.distanceMeters}m away
          </span>
        </div>
      </div>

      <div className="mt-3 rounded-xl border border-slate-800 bg-slate-950/90 p-3">
        <div className="space-y-1.5 text-xs text-slate-300">
          <div className="flex justify-between">
            <span>Service Fee</span>
            <span className="tabular-nums">{formatPkr(quote.serviceFee)}</span>
          </div>
          <div className="flex justify-between">
            <span>Callout Fee</span>
            <span className="tabular-nums">{formatPkr(quote.calloutFee)}</span>
          </div>
          <div className="flex justify-between">
            <span>Night / Safety Escort</span>
            <span className="tabular-nums">{formatPkr(quote.safetyFee)}</span>
          </div>
          {quote.extraKmFee > 0 && (
            <div className="flex justify-between text-amber-300">
              <span>Extra Distance (&gt;3km)</span>
              <span className="tabular-nums">
                {formatPkr(quote.extraKmFee)}
              </span>
            </div>
          )}
          <div className="flex justify-between border-t border-slate-800 pt-2 text-sm font-bold text-white">
            <span>Locked Customer Total</span>
            <span className="tabular-nums text-amber-400">
              {formatPkr(quote.totalPkr)}
            </span>
          </div>
          <div className="flex justify-between text-[11px] text-slate-400">
            <span>Partner Payout: {formatPkr(quote.shopPayoutPkr)}</span>
            <span>Platform Fee: {formatPkr(quote.platformFeePkr)}</span>
          </div>
        </div>
      </div>

      {state === 'TRIAGED' && (
        <button
          type="button"
          disabled={loading}
          onClick={onDispatch}
          className="mt-3 w-full rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-50"
        >
          {loading ? 'Finding Verified 2+ Staff Shop...' : 'Dispatch Verified Partner'}
        </button>
      )}
    </section>
  );
}
