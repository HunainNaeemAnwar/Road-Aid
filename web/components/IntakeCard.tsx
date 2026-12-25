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
  { service: 'safe_spot_push', label: 'Safe-Spot', hint: 'Push to pump' },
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
  collapsed: boolean;
  fallbackUsed: boolean;
  hasError: boolean;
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
  collapsed,
  fallbackUsed,
  hasError,
  onTextChange,
  onLandmarkChange,
  onVehicleChange,
  onSubmitText,
  onQuickTap,
}: IntakeCardProps) {
  const landmarkName =
    KARACHI_LANDMARKS.find((lm) => lm.id === landmarkId)?.name ?? landmarkId;

  if (collapsed) {
    return (
      <section className="ra-surface" aria-labelledby="intake-summary-heading">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h2
              id="intake-summary-heading"
              className="text-sm font-extrabold text-ink"
            >
              Active request: {landmarkName}
            </h2>
            {text.trim().length > 0 && (
              <p className="mt-1 truncate text-xs text-ink-2">{text.trim()}</p>
            )}
          </div>
          <span className="shrink-0 border border-ink bg-paper-2 px-2 py-1 text-xs font-extrabold capitalize text-ink">
            {vehicle}
          </span>
        </div>

        {fallbackUsed && (
          <div
            role="status"
            className="ra-plate--amber mt-3 text-xs leading-relaxed"
          >
            Quick-tap fallback active: deterministic triage and pricing applied
            safely.
          </div>
        )}
      </section>
    );
  }

  const isSubmitDisabled = loading || text.trim().length === 0;

  return (
    <section className="ra-surface" aria-labelledby="intake-heading">
      <div className="flex items-center justify-between gap-2 border-b-2 border-ink pb-3">
        <h2 id="intake-heading" className="font-extrabold text-ink">
          Panic intake and location
        </h2>
        <div
          className="inline-flex border-2 border-ink bg-paper-3"
          role="group"
          aria-label="Vehicle type"
        >
          {(['car', 'bike'] as const).map((v, idx) => {
            const selected = vehicle === v;
            return (
              <button
                key={v}
                type="button"
                disabled={loading}
                aria-disabled={loading}
                aria-busy={loading}
                aria-pressed={selected}
                onClick={() => onVehicleChange(v)}
                className={`ra-cell-btn px-3 text-sm font-extrabold capitalize ${
                  idx > 0 ? 'border-l-2 border-ink' : ''
                } ${selected ? 'ra-cell-btn--selected' : ''}`}
              >
                {v}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-3 space-y-3">
        <div>
          <label
            htmlFor="landmark-select"
            className="mb-1 block text-sm font-medium text-ink-2"
          >
            Nearest Karachi corridor landmark
          </label>
          <select
            id="landmark-select"
            name="landmarkId"
            value={landmarkId}
            disabled={loading}
            onChange={(e) => onLandmarkChange(e.target.value)}
            className="ra-field min-h-[44px]"
          >
            {KARACHI_LANDMARKS.map((lm) => (
              <option key={lm.id} value={lm.id}>
                {lm.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="panic-text"
            className="mb-1 block text-sm font-medium text-ink-2"
          >
            Describe issue in Roman Urdu or English
          </label>
          <textarea
            id="panic-text"
            name="panicText"
            rows={3}
            value={text}
            disabled={loading}
            aria-invalid={hasError}
            onChange={(e) => onTextChange(e.target.value)}
            placeholder="e.g. Raat ke 2 baje akeli hun Karsaz par, gari start nahi ho rahi"
            className="ra-field min-h-[88px] resize-y"
          />
        </div>

        <button
          type="button"
          disabled={isSubmitDisabled}
          aria-disabled={isSubmitDisabled}
          aria-busy={loading}
          onClick={onSubmitText}
          className="ra-btn ra-btn--primary w-full"
        >
          {loading ? 'Checking…' : 'Request rescue'}
        </button>
      </div>

      <div className="mt-4 border-t border-rule pt-3">
        <p className="text-xs font-medium text-muted">
          Or tap a service directly
        </p>
        <div className="mt-2 grid grid-cols-2 border-l-2 border-t-2 border-ink">
          {QUICK_TAPS.map((item) => (
            <button
              key={item.service}
              type="button"
              disabled={loading}
              aria-disabled={loading}
              aria-busy={loading}
              onClick={() => onQuickTap(item.service)}
              className="ra-cell-btn min-h-[52px] flex-col items-start border-b-2 border-r-2 border-ink px-3 py-2 text-left"
            >
              <span className="text-sm font-extrabold">{item.label}</span>
              <span className="text-xs text-muted">{item.hint}</span>
            </button>
          ))}
        </div>
      </div>

      {fallbackUsed && (
        <div
          role="status"
          className="ra-plate--amber mt-3 text-xs leading-relaxed"
        >
          Quick-tap fallback active: deterministic triage and pricing applied
          safely.
        </div>
      )}
    </section>
  );
}
