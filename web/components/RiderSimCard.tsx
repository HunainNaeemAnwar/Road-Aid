'use client';

import type { DispatchAction, JobState, RescueJob } from '@/core/contracts';

const STATE_LABELS: Record<JobState, string> = {
  NEW: 'New',
  TRIAGED: 'Triaged',
  OFFERED: 'Offered',
  ACCEPTED: 'Accepted',
  DONE: 'Rescue completed',
  ESCALATED: 'Escalated',
};

interface RiderSimCardProps {
  job: RescueJob;
  countdownSec: number;
  loading: boolean;
  familyAlertUrl: string;
  onRespond: (action: DispatchAction) => void;
  onComplete: () => void;
}

export function RiderSimCard({
  job,
  countdownSec,
  loading,
  familyAlertUrl,
  onRespond,
  onComplete,
}: RiderSimCardProps) {
  const { state, dispatch } = job;
  if (state === 'NEW' || state === 'TRIAGED') return null;

  const shop = dispatch.currentShop;
  const etaText = dispatch.etaBandMin
    ? `${dispatch.etaBandMin[0]}-${dispatch.etaBandMin[1]} min`
    : 'Pending';

  const statusText =
    state === 'OFFERED'
      ? `Offered • ${String(countdownSec).padStart(2, '0')}s`
      : STATE_LABELS[state];

  const statusTone =
    state === 'OFFERED'
      ? 'bg-accent text-accent-ink'
      : state === 'ACCEPTED' || state === 'DONE'
        ? 'bg-ink text-paper-3'
        : 'bg-accent-2 text-ink border border-ink';

  return (
    <section className="ra-surface" aria-labelledby="dispatch-heading">
      <div className="flex items-center justify-between gap-2 border-b-2 border-ink pb-3">
        <h2 id="dispatch-heading" className="font-extrabold text-ink">
          Verified rider dispatch
        </h2>
        <span
          role="status"
          className={`num px-2 py-1 text-xs font-extrabold ${statusTone}`}
        >
          {statusText}
        </span>
      </div>

      {state === 'ESCALATED' && (
        <div role="alert" className="ra-plate--amber mt-3">
          <div className="text-sm font-extrabold">
            Manual ops escalation triggered
          </div>
          <p className="mt-1 text-xs leading-relaxed">
            All {dispatch.hopCount} partner hops declined or timed out. Road-Aid
            Karachi Ops is assigning a standby recovery unit.
          </p>
        </div>
      )}

      {shop && (
        <div className="mt-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="text-base font-extrabold leading-snug text-ink">
                {shop.shopName}
              </div>
              <div className="mt-1 text-xs text-ink-2">
                Rider: <span className="font-medium text-ink">{shop.riderName}</span>
                {', '}Hop {dispatch.hopCount}
              </div>
            </div>
            {shop.verifiedBadge && (
              <span className="shrink-0 border border-ink bg-paper-2 px-2 py-1 text-xs font-extrabold text-ink">
                Verified {shop.staffCount}+ staff
              </span>
            )}
          </div>

          <dl className="mt-3 grid grid-cols-3 border-y-2 border-ink">
            <div className="py-2 pr-2">
              <dt className="text-xs text-muted">Honest ETA</dt>
              <dd className="num mt-1 text-sm font-extrabold text-ink">
                {etaText}
              </dd>
            </div>
            <div className="border-l border-rule px-2 py-2">
              <dt className="text-xs text-muted">Distance</dt>
              <dd className="num mt-1 text-sm font-extrabold text-ink">
                {shop.distanceKm} km
              </dd>
            </div>
            <div className="border-l border-rule py-2 pl-2">
              <dt className="text-xs text-muted">Rating</dt>
              <dd className="num mt-1 text-sm font-extrabold text-ink">
                {shop.rating.toFixed(1)} / 5
              </dd>
            </div>
          </dl>

          {dispatch.otp && (
            <div className="ra-plate mt-3 flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-extrabold text-paper-3">
                  4-digit arrival OTP
                </div>
                <div className="mt-1 text-xs text-paper-2">
                  Share only when the rider reaches you
                </div>
              </div>
              <div className="ra-figure-amber text-2xl leading-none">
                {dispatch.otp}
              </div>
            </div>
          )}
        </div>
      )}

      {state === 'OFFERED' && (
        <div className="mt-4 border-t border-rule pt-3">
          <p className="text-xs font-medium text-muted">
            Judge shop simulator (auto-cascades on decline or timeout)
          </p>
          <div className="mt-2 grid grid-cols-3 gap-2">
            <button
              type="button"
              disabled={loading}
              aria-disabled={loading}
              aria-busy={loading}
              onClick={() => onRespond('accept')}
              className="ra-btn ra-btn--accent-outline px-2"
            >
              Accept
            </button>
            <button
              type="button"
              disabled={loading}
              aria-disabled={loading}
              aria-busy={loading}
              onClick={() => onRespond('decline')}
              className="ra-btn px-2"
            >
              Decline
            </button>
            <button
              type="button"
              disabled={loading}
              aria-disabled={loading}
              aria-busy={loading}
              onClick={() => onRespond('timeout')}
              className="ra-btn px-2"
            >
              Timeout
            </button>
          </div>
        </div>
      )}

      {(state === 'ACCEPTED' || state === 'DONE') && (
        <div className="mt-4 space-y-2 border-t border-rule pt-3">
          <a href={familyAlertUrl} target="_blank" rel="noopener noreferrer" aria-label="Share Family Safety Alert (WhatsApp)" className="ra-btn ra-btn--primary w-full whitespace-nowrap text-xs">
            Share Family Safety Alert
          </a>

          {state === 'ACCEPTED' && (
            <button
              type="button"
              disabled={loading}
              aria-disabled={loading}
              aria-busy={loading}
              onClick={onComplete}
              className="ra-btn w-full"
            >
              Mark done
            </button>
          )}
        </div>
      )}
    </section>
  );
}
