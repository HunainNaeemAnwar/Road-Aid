import { describe, expect, it } from 'vitest';
import {
  calculateQuote,
  computeSafetyInfo,
  getLandmarkById,
} from '@/core/pricing';

describe('A1-03 Deterministic Pricing & Smart Safety Rule', () => {
  it('computes exact locked quotes for all 6 SKUs within 3km', () => {
    expect(calculateQuote('bike', 'puncture', 1.2)).toEqual({
      serviceFee: 250,
      calloutFee: 250,
      safetyFee: 200,
      extraKmFee: 0,
      totalPkr: 700,
      shopPayoutPkr: 500,
      platformFeePkr: 200,
    });

    expect(calculateQuote('bike', 'safe_spot_push', 3)).toEqual({
      serviceFee: 300,
      calloutFee: 250,
      safetyFee: 150,
      extraKmFee: 0,
      totalPkr: 700,
      shopPayoutPkr: 550,
      platformFeePkr: 150,
    });

    expect(calculateQuote('car', 'safe_spot_push', 2.5)).toEqual({
      serviceFee: 450,
      calloutFee: 250,
      safetyFee: 200,
      extraKmFee: 0,
      totalPkr: 900,
      shopPayoutPkr: 700,
      platformFeePkr: 200,
    });

    expect(calculateQuote('car', 'puncture', 0.5)).toEqual({
      serviceFee: 600,
      calloutFee: 400,
      safetyFee: 250,
      extraKmFee: 0,
      totalPkr: 1250,
      shopPayoutPkr: 1000,
      platformFeePkr: 250,
    });

    expect(calculateQuote('car', 'battery_jumpstart', 1.0)).toEqual({
      serviceFee: 600,
      calloutFee: 400,
      safetyFee: 250,
      extraKmFee: 0,
      totalPkr: 1250,
      shopPayoutPkr: 1000,
      platformFeePkr: 250,
    });

    expect(calculateQuote('car', 'mechanical_tow', 2.0)).toEqual({
      serviceFee: 600,
      calloutFee: 0,
      safetyFee: 0,
      extraKmFee: 0,
      totalPkr: 600,
      shopPayoutPkr: 500,
      platformFeePkr: 100,
    });
  });

  it('adds +Rs. 50/km beyond 3km to extraKmFee, totalPkr, and shopPayoutPkr', () => {
    const quote = calculateQuote('car', 'battery_jumpstart', 5);
    expect(quote.extraKmFee).toBe(100);
    expect(quote.totalPkr).toBe(1350);
    expect(quote.shopPayoutPkr).toBe(1100);
    expect(quote.platformFeePkr).toBe(250);
  });

  it('sets STAY_IN_VEHICLE when riskLevel is HIGH and nearest safe spot is >= 100m (Karsaz)', () => {
    const safety = computeSafetyInfo('lm-karsaz', 'HIGH');
    expect(safety.directive).toBe('STAY_IN_VEHICLE');
    expect(safety.distanceMeters).toBeGreaterThanOrEqual(100);
    expect(safety.nearestSafeSpot.id).toBe('ss-pso-karsaz');
    expect(safety.adviceText.toLowerCase()).toContain('lock');
  });

  it('sets MOVE_TO_SAFE_SPOT when nearest safe spot is < 100m (Nursery) or risk is LOW', () => {
    const closeHighRisk = computeSafetyInfo('lm-nursery', 'HIGH');
    expect(closeHighRisk.distanceMeters).toBeLessThan(100);
    expect(closeHighRisk.directive).toBe('MOVE_TO_SAFE_SPOT');

    const daytimeKarsaz = computeSafetyInfo('lm-karsaz', 'LOW');
    expect(daytimeKarsaz.directive).toBe('MOVE_TO_SAFE_SPOT');
  });

  it('throws on unknown landmarkId', () => {
    expect(() => getLandmarkById('lm-unknown')).toThrow();
  });
});
