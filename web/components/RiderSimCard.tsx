'use client';

import type { DispatchAction, RescueJob } from '@/core/contracts';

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

  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4 shadow-lg">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-amber-400">
          3. Verified Rider & Cascade Sim
        </h2>
        <span
          className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] font-bold ${
            state === 'OFFERED'
              ? 'bg-amber-500/20 text-amber-300 ring-1 ring-amber-500/40'
              : state === 'ACCEPTED'
                ? 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/40'
                : state === 'DONE'
                  ? 'bg-cyan-500/20 text-cyan-300 ring-1 ring-cyan-500/40'
                  : 'bg-rose-500/20 text-rose-300 ring-1 ring-rose-500/40'
          }`}
        >
          {state === 'OFFERED'
            ? `OFFERED • ${String(countdownSec).padStart(2, '0')}s`
            : state === 'DONE'
              ? 'Rescue Completed'
              : state}
        </span>
      </div>

      {state === 'ESCALATED' && (
        <div className="mt-3 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200">
          <div className="font-bold">Manual Ops Escalation Triggered</div>
          <p className="mt-1">
            All {dispatch.hopCount} partner hops declined or timed out. Road-Aid
            Karachi Ops is dispatching a standby recovery team.
          </p>
        </div>
      )}

      {shop && (
        <div className="mt-3 rounded-xl border border-slate-800 bg-slate-950 p-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="text-sm font-bold text-white">
                {shop.shopName}
              </div>
              <div className="mt-0.5 text-xs text-slate-300">
                Rider: <span className="font-medium">{shop.riderName}</span> •
                Hop #{dispatch.hopCount}
              </div>
            </div>
            {shop.verifiedBadge && (
              <span className="shrink-0 rounded-md bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-300 ring-1 ring-emerald-500/30">
                Verified {shop.staffCount}+ Staff
              </span>
            )}
          </div>

          <div className="mt-2.5 grid grid-cols-3 gap-2 text-center text-xs">
            <div className="rounded-lg bg-slate-900 p-2">
              <div className="text-[10px] text-slate-400">Honest ETA</div>
              <div className="font-semibold text-amber-300">{etaText}</div>
            </div>
            <div className="rounded-lg bg-slate-900 p-2">
              <div className="text-[10px] text-slate-400">Distance</div>
              <div className="font-semibold text-slate-100">
                {shop.distanceKm} km
              </div>
            </div>
            <div className="rounded-lg bg-slate-900 p-2">
              <div className="text-[10px] text-slate-400">Rating</div>
              <div className="font-semibold text-slate-100">
                ★ {shop.rating.toFixed(1)}
              </div>
            </div>
          </div>

          {dispatch.otp && (
            <div className="mt-3 flex items-center justify-between rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3 py-2.5">
              <div>
                <div className="text-[11px] font-medium text-emerald-200">
                  4-Digit Arrival OTP
                </div>
                <div className="text-[10px] text-emerald-300/80">
                  Share only when rider reaches you
                </div>
              </div>
              <div className="font-mono text-2xl font-extrabold tracking-widest text-emerald-300">
                {dispatch.otp}
              </div>
            </div>
          )}
        </div>
      )}

      {state === 'OFFERED' && (
        <div className="mt-3">
          <div className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
            Judge Shop Simulator (Auto-Cascade on Decline/Timeout)
          </div>
          <div className="mt-1.5 grid grid-cols-3 gap-2">
            <button
              type="button"
              disabled={loading}
              onClick={() => onRespond('accept')}
              className="rounded-xl bg-emerald-500 px-3 py-2 text-xs font-bold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-50"
            >
              Accept
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() => onRespond('decline')}
              className="rounded-xl border border-rose-500/50 bg-rose-500/15 px-3 py-2 text-xs font-semibold text-rose-200 transition hover:bg-rose-500/25 disabled:opacity-50"
            >
              Decline
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() => onRespond('timeout')}
              className="rounded-xl border border-amber-500/50 bg-amber-500/15 px-3 py-2 text-xs font-semibold text-amber-200 transition hover:bg-amber-500/25 disabled:opacity-50"
            >
              Timeout
            </button>
          </div>
        </div>
      )}

      {(state === 'ACCEPTED' || state === 'DONE') && (
        <div className="mt-3 space-y-2">
          <a
            href={familyAlertUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex w-full items-center justify-center rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-500"
          >
            Share Family Safety Alert (WhatsApp)
          </a>

          {state === 'ACCEPTED' && (
            <button
              type="button"
              disabled={loading}
              onClick={onComplete}
              className="w-full rounded-xl border border-cyan-500/50 bg-cyan-500/15 px-4 py-2 text-xs font-semibold text-cyan-200 transition hover:bg-cyan-500/25 disabled:opacity-50"
            >
              Mark Done
            </button>
          )}
        </div>
      )}
    </section>
  );
}
