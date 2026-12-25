'use client';

import type { RescueJob, RiskLevel, ServiceType } from '@/core/contracts';

const SERVICE_LABELS: Record<ServiceType, string> = {
  puncture: 'Tyre puncture fix',
  battery_jumpstart: 'Battery jumpstart',
  safe_spot_push: 'Safe-Spot push assist',
  mechanical_tow: 'Senior mechanic / tow visit',
};

const RISK_LABELS: Record<RiskLevel, string> = {
  HIGH: 'High risk',
  MEDIUM: 'Medium risk',
  LOW: 'Low risk',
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
    <section className="ra-surface" aria-labelledby="safety-quote-heading">
      <div className="flex items-center justify-between gap-2 border-b-2 border-ink pb-3">
        <h2 id="safety-quote-heading" className="font-extrabold text-ink">
          Smart safety and fixed quote
        </h2>
        <span
          className={`border border-ink px-2 py-1 text-xs font-extrabold ${
            triage.riskLevel === 'HIGH'
              ? 'bg-accent-2 text-ink'
              : triage.riskLevel === 'MEDIUM'
                ? 'bg-ink text-accent-2'
                : 'bg-paper-2 text-ink'
          }`}
        >
          {RISK_LABELS[triage.riskLevel]}
        </span>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
        <span className="border border-ink bg-paper-2 px-2 py-1 font-medium capitalize text-ink">
          {triage.vehicle}
        </span>
        <span className="border border-ink bg-ink px-2 py-1 font-extrabold text-paper-3">
          {SERVICE_LABELS[triage.service]}
        </span>
        {triage.majorFaultDetected && (
          <span className="border border-ink bg-accent-2 px-2 py-1 font-extrabold text-ink">
            Major fault catch
          </span>
        )}
      </div>

      <p className="mt-3 text-sm leading-relaxed text-ink-2">{triage.reply}</p>

      <div
        className={`mt-3 ${stayInCar ? 'ra-plate--amber' : 'ra-plate'}`}
        role="status"
      >
        <div className="flex items-baseline justify-between gap-2">
          <div className="text-lg font-extrabold leading-tight">
            {stayInCar ? 'Stay in vehicle' : 'Move to Safe-Spot'}
          </div>
          <span className="num text-xs font-extrabold">
            {safety.distanceMeters} m away
          </span>
        </div>
        <p className="mt-2 text-xs leading-relaxed">{safety.adviceText}</p>
        <div
          className={`mt-2 border-t pt-2 text-xs font-medium ${
            stayInCar ? 'border-ink/30' : 'border-ink-rule text-paper-2'
          }`}
        >
          {safety.nearestSafeSpot.name}
        </div>
      </div>

      <table className="mt-4 w-full border-collapse text-xs">
        <caption className="visually-hidden">Locked PKR quote breakdown</caption>
        <tbody>
          <tr className="border-b border-rule">
            <th scope="row" className="py-2 text-left font-medium text-ink-2">
              Service fee
            </th>
            <td className="num py-2 text-right font-medium text-ink">
              {formatPkr(quote.serviceFee)}
            </td>
          </tr>
          <tr className="border-b border-rule">
            <th scope="row" className="py-2 text-left font-medium text-ink-2">
              Callout fee
            </th>
            <td className="num py-2 text-right font-medium text-ink">
              {formatPkr(quote.calloutFee)}
            </td>
          </tr>
          <tr className="border-b border-rule">
            <th scope="row" className="py-2 text-left font-medium text-ink-2">
              Night safety escort
            </th>
            <td className="num py-2 text-right font-medium text-ink">
              {formatPkr(quote.safetyFee)}
            </td>
          </tr>
          {quote.extraKmFee > 0 && (
            <tr className="border-b border-rule">
              <th scope="row" className="py-2 text-left font-medium text-ink">
                Extra distance (over 3 km)
              </th>
              <td className="num py-2 text-right font-extrabold text-ink">
                {formatPkr(quote.extraKmFee)}
              </td>
            </tr>
          )}
          <tr className="border-t-2 border-ink">
            <th
              scope="row"
              className="pt-3 text-left text-sm font-extrabold text-ink"
            >
              Locked customer total
            </th>
            <td className="num pt-3 text-right text-xl font-extrabold text-accent">
              {formatPkr(quote.totalPkr)}
            </td>
          </tr>
        </tbody>
      </table>

      <div className="mt-2 flex items-center justify-between text-xs text-muted">
        <span className="num">
          Partner payout: {formatPkr(quote.shopPayoutPkr)}
        </span>
        <span className="num">
          Platform fee: {formatPkr(quote.platformFeePkr)}
        </span>
      </div>

      {state === 'TRIAGED' && (
        <button
          type="button"
          disabled={loading}
          aria-disabled={loading}
          aria-busy={loading}
          onClick={onDispatch}
          className="ra-btn ra-btn--primary mt-4 w-full text-xs"
        >
          {loading ? 'Dispatching…' : 'Dispatch Verified Partner'}
        </button>
      )}
    </section>
  );
}
