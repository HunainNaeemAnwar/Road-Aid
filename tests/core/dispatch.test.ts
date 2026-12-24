import { beforeEach, describe, expect, it } from 'vitest';
import { ShopOfferSchema, type Shop } from '@/core/contracts';
import {
  computeEtaBand,
  offerNextShop,
  rankEligibleShops,
  respondToOffer,
} from '@/core/dispatch';
import { calculateQuote, computeSafetyInfo } from '@/core/pricing';
import { createJob, resetDemoStore, saveJob, transitionJob } from '@/core/state';

function createTriagedKarsazJob(service: 'battery_jumpstart' | 'mechanical_tow' = 'battery_jumpstart') {
  const created = createJob({
    landmarkId: 'lm-karsaz',
    text: 'Karsaz par gari band ho gayi hai',
  });
  const triaged = transitionJob(created, 'TRIAGED', 'Triaged for test');
  return saveJob({
    ...triaged,
    triage: {
      vehicle: 'car',
      service,
      riskLevel: 'HIGH',
      riskFlags: ['late_night', 'solo_driver'],
      reply: 'Stay inside the car.',
      confidence: 0.9,
      majorFaultDetected: service === 'mechanical_tow',
    },
    safety: computeSafetyInfo('lm-karsaz', 'HIGH'),
    quote: calculateQuote('car', service, 0),
  });
}

describe('A1-04 Weighted Cascade Dispatch', () => {
  beforeEach(() => {
    resetDemoStore();
  });

  it('excludes single-staff shops (staffCount < 2) even when closest to Karsaz', () => {
    const ranked = rankEligibleShops('lm-karsaz', 'battery_jumpstart', []);
    expect(ranked.some((r) => r.shop.id === 'shop-7')).toBe(false);
    expect(ranked.every((r) => r.shop.staffCount >= 2)).toBe(true);
    expect(ranked[0].shop.id).toBe('shop-1');
    expect(ranked[1].shop.id).toBe('shop-2');
    expect(ranked[2].shop.id).toBe('shop-3');
  });

  it('computes honest ETA band [min, min+8] with floor of 8 minutes', () => {
    expect(computeEtaBand(0.4)).toEqual([8, 16]);
    // 5 km * 1.8 = 9 roadKm -> 9 / 22 * 60 = 24.54 -> 25 min -> [25, 33]
    expect(computeEtaBand(5)).toEqual([25, 33]);
  });

  it('auto-cascades Shop #1 -> Shop #2 on timeout and issues 4-digit OTP on accept', () => {
    const triaged = createTriagedKarsazJob('battery_jumpstart');

    const hop1 = offerNextShop(triaged);
    expect(hop1.state).toBe('OFFERED');
    expect(hop1.dispatch.hopCount).toBe(1);
    expect(hop1.dispatch.currentShop?.shopId).toBe('shop-1');
    expect(ShopOfferSchema.parse(hop1.dispatch.currentShop)).toBeTruthy();

    const hop2 = respondToOffer(hop1, 'timeout');
    expect(hop2.state).toBe('OFFERED');
    expect(hop2.dispatch.hopCount).toBe(2);
    expect(hop2.dispatch.currentShop?.shopId).toBe('shop-2');
    expect(hop2.dispatch.triedShopIds).toEqual(['shop-1', 'shop-2']);

    const accepted = respondToOffer(hop2, 'accept');
    expect(accepted.state).toBe('ACCEPTED');
    expect(accepted.dispatch.otp).toMatch(/^\d{4}$/);
    expect(accepted.dispatch.currentShop?.shopId).toBe('shop-2');
  });

  it('escalates after max 3 failed hops (decline/timeout)', () => {
    const triaged = createTriagedKarsazJob('battery_jumpstart');
    const hop1 = offerNextShop(triaged);
    const hop2 = respondToOffer(hop1, 'decline');
    const hop3 = respondToOffer(hop2, 'timeout');
    expect(hop3.state).toBe('OFFERED');
    expect(hop3.dispatch.hopCount).toBe(3);

    const escalated = respondToOffer(hop3, 'decline');
    expect(escalated.state).toBe('ESCALATED');
    expect(escalated.dispatch.currentShop).toBeUndefined();
  });

  it('escalates immediately if no eligible 2+ staff online shops support the service', () => {
    const triaged = createTriagedKarsazJob('mechanical_tow');
    const offlineOverride: Shop[] = [
      {
        id: 'shop-offline',
        name: 'Offline Tow',
        rider: 'Test',
        phone: '+92-300-0000000',
        corridor: 'Shahrah-e-Faisal',
        lat: 24.87,
        lng: 67.08,
        services: ['mechanical_tow'],
        staffCount: 2,
        nightReady: true,
        verifiedBadge: true,
        rating: 4.5,
        online: false,
      },
    ];

    const result = offerNextShop(triaged, offlineOverride);
    expect(result.state).toBe('ESCALATED');
  });
});
