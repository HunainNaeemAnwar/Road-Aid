'use client';

import type { ServiceType, VehicleType } from '@/core/contracts';

export interface LandmarkOption {
  id: string;
  name: string;
}

export const KARACHI_LANDMARKS: LandmarkOption[] = [
  { id: 'lm-karsaz', name: 'Karsaz Flyover, Shahrah-e-Faisal' },
  { id: 'lm-nursery', name: 'Nursery Flyover, Shahrah-e-Faisal' },
  { id: 'lm-clifton', name: 'Teen Talwar, Clifton' },
  { id: 'lm-nipa', name: 'NIPA Chowrangi, University Road' },
  { id: 'lm-drigh', name: 'Drigh Road Underpass, Shahrah-e-Faisal' },
];

const QUICK_TAPS: Array<{ service: ServiceType; label: string; hint: string }> = [
  { service: 'puncture', label: 'Puncture', hint: 'Tyre fix' },
  { service: 'battery_jumpstart', label: 'Jumpstart', hint: 'Battery boost' },
  { service: 'safe_spot_push', label: 'Safe-Spot', hint: 'Push to lit pump' },
  {
    service: 'mechanical_tow',
    label: 'Mechanical/Tow',
    hint: 'Senior mechanic',
  },
];

interface IntakeCardProps {
  text: string;
  landmarkId: string;
  vehicle: VehicleType;
  loading: boolean;
  disabled: boolean;
  fallbackUsed: boolean;
  error: string | null;
  onTextChange: (value: string) => void;
  onLandmarkChange: (id: string) => void;
  onVehicleChange: (vehicle: VehicleType) => void;
  onSubmitText: () => void;
  onQuickTap: (service: ServiceType) => void;
}

export function IntakeCard({
  text,
  landmarkId,
  vehicle,
  loading,
  disabled,
  fallbackUsed,
  error,
  onTextChange,
  onLandmarkChange,
  onVehicleChange,
  onSubmitText,
  onQuickTap,
}: IntakeCardProps) {
  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4 shadow-lg">
      <div className="flex items-center justify-between">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-amber-400">
          1. Panic Intake & Location
        </h2>
        <div className="inline-flex rounded-lg border border-slate-700 bg-slate-950 p-0.5 text-xs">
          {(['car', 'bike'] as const).map((v) => (
            <button
              key={v}
              type="button"
              disabled={loading || disabled}
              onClick={() => onVehicleChange(v)}
              className={`rounded-md px-2.5 py-1 font-medium capitalize transition ${
                vehicle === v
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              } disabled:opacity-50`}
            >
              {v}
            </button>
          ))}
        </div>
      </div>

      <label
        htmlFor="landmark-select"
        className="mt-3 block text-xs font-medium text-slate-300"
      >
        Nearest Karachi Corridor Landmark
      </label>
      <select
        id="landmark-select"
        value={landmarkId}
        disabled={loading || disabled}
        onChange={(e) => onLandmarkChange(e.target.value)}
        className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-slate-100 focus:border-amber-400 focus:outline-none disabled:opacity-60"
      >
        {KARACHI_LANDMARKS.map((lm) => (
          <option key={lm.id} value={lm.id}>
            {lm.name}
          </option>
        ))}
      </select>

      <label
        htmlFor="panic-text"
        className="mt-3 block text-xs font-medium text-slate-300"
      >
        Describe Issue (Roman Urdu or English)
      </label>
      <textarea
        id="panic-text"
        rows={3}
        value={text}
        disabled={loading || disabled}
        onChange={(e) => onTextChange(e.target.value)}
        placeholder="e.g., Raat ke 2 baje akeli hun Karsaz par, gari start nahi ho rahi lights dim hain"
        className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-amber-400 focus:outline-none disabled:opacity-60"
      />

      <button
        type="button"
        disabled={loading || disabled || text.trim().length === 0}
        onClick={onSubmitText}
        className="mt-3 w-full rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {loading ? 'Analyzing Safety & Pricing...' : 'Request Rescue & Fixed Quote'}
      </button>

      <div className="mt-3">
        <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
          Or 1-Tap Quick Rescue
        </p>
        <div className="mt-1.5 grid grid-cols-2 gap-2">
          {QUICK_TAPS.map((item) => (
            <button
              key={item.service}
              type="button"
              disabled={loading || disabled}
              onClick={() => onQuickTap(item.service)}
              className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-left transition hover:border-amber-400/70 hover:bg-slate-800/80 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <div className="text-xs font-semibold text-slate-100">
                {item.label}
              </div>
              <div className="text-[11px] text-slate-400">{item.hint}</div>
            </button>
          ))}
        </div>
      </div>

      {fallbackUsed && (
        <div
          role="status"
          className="mt-3 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-200"
        >
          Quick-tap fallback active — AI timed out or offline, deterministic
          triage & pricing applied safely.
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mt-3 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-200"
        >
          {error}
        </div>
      )}
    </section>
  );
}
