import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  LandmarkSchema,
  SafeSpotSchema,
  ShopSchema,
  STAY_IN_VEHICLE_DISTANCE_METERS,
} from '@/core/contracts';

const DATA_DIR = path.resolve(process.cwd(), 'data');

function readJson(filename: string): unknown {
  const filePath = path.join(DATA_DIR, filename);
  return JSON.parse(fs.readFileSync(filePath, 'utf-8'));
}

function haversineMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371000;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

describe('A1-01 Seed Data', () => {
  it('validates 5 Karachi landmarks including Karsaz Flyover', () => {
    const raw = readJson('landmarks.json');
    expect(Array.isArray(raw)).toBe(true);
    const parsed = (raw as unknown[]).map((item) => LandmarkSchema.parse(item));
    expect(parsed).toHaveLength(5);
    expect(parsed.some((l) => l.id === 'lm-karsaz')).toBe(true);
  });

  it('validates 6 lit 24/7 safe spots and places nearest Karsaz safe spot >= 100m away', () => {
    const landmarks = (readJson('landmarks.json') as unknown[]).map((item) =>
      LandmarkSchema.parse(item)
    );
    const karsaz = landmarks.find((l) => l.id === 'lm-karsaz');
    expect(karsaz).toBeDefined();

    const raw = readJson('safe_spots.json');
    expect(Array.isArray(raw)).toBe(true);
    const spots = (raw as unknown[]).map((item) => SafeSpotSchema.parse(item));
    expect(spots).toHaveLength(6);
    expect(spots.every((s) => s.lit24x7 === true)).toBe(true);

    const nearestMeters = Math.min(
      ...spots.map((s) =>
        haversineMeters(karsaz!.lat, karsaz!.lng, s.lat, s.lng)
      )
    );
    expect(nearestMeters).toBeGreaterThanOrEqual(
      STAY_IN_VEHICLE_DISTANCE_METERS
    );
  });

  it('validates 6-8 shops with >=2 staff partners, 1 single-staff exclusion fixture, and >=1 mechanical_tow partner', () => {
    const raw = readJson('shops.json');
    expect(Array.isArray(raw)).toBe(true);
    const shops = (raw as unknown[]).map((item) => ShopSchema.parse(item));
    expect(shops.length).toBeGreaterThanOrEqual(6);
    expect(shops.length).toBeLessThanOrEqual(8);

    const multiStaffOnline = shops.filter((s) => s.staffCount >= 2 && s.online);
    expect(multiStaffOnline.length).toBeGreaterThanOrEqual(5);

    const singleStaff = shops.filter((s) => s.staffCount === 1);
    expect(singleStaff.length).toBeGreaterThanOrEqual(1);

    const towShops = multiStaffOnline.filter((s) =>
      s.services.includes('mechanical_tow')
    );
    expect(towShops.length).toBeGreaterThanOrEqual(1);

    const jumpstartShops = multiStaffOnline.filter((s) =>
      s.services.includes('battery_jumpstart')
    );
    expect(jumpstartShops.length).toBeGreaterThanOrEqual(2);
  });

  it('validates synced 6-SKU pricing.json matching spec Section 6', () => {
    const pricing = readJson('pricing.json') as {
      freeRadiusKm: number;
      extraKmRatePkr: number;
      skus: Record<
        string,
        {
          serviceFee: number;
          calloutFee: number;
          safetyFee: number;
          totalPkr: number;
          shopPayoutPkr: number;
          platformFeePkr: number;
        }
      >;
    };

    expect(pricing.freeRadiusKm).toBe(3);
    expect(pricing.extraKmRatePkr).toBe(50);

    expect(pricing.skus['bike.puncture']).toEqual({
      serviceFee: 250,
      calloutFee: 250,
      safetyFee: 200,
      totalPkr: 700,
      shopPayoutPkr: 500,
      platformFeePkr: 200,
    });
    expect(pricing.skus['bike.safe_spot_push']).toEqual({
      serviceFee: 300,
      calloutFee: 250,
      safetyFee: 150,
      totalPkr: 700,
      shopPayoutPkr: 550,
      platformFeePkr: 150,
    });
    expect(pricing.skus['car.safe_spot_push']).toEqual({
      serviceFee: 450,
      calloutFee: 250,
      safetyFee: 200,
      totalPkr: 900,
      shopPayoutPkr: 700,
      platformFeePkr: 200,
    });
    expect(pricing.skus['car.puncture']).toEqual({
      serviceFee: 600,
      calloutFee: 400,
      safetyFee: 250,
      totalPkr: 1250,
      shopPayoutPkr: 1000,
      platformFeePkr: 250,
    });
    expect(pricing.skus['car.battery_jumpstart']).toEqual({
      serviceFee: 600,
      calloutFee: 400,
      safetyFee: 250,
      totalPkr: 1250,
      shopPayoutPkr: 1000,
      platformFeePkr: 250,
    });
    expect(pricing.skus['car.mechanical_tow']).toEqual({
      serviceFee: 600,
      calloutFee: 0,
      safetyFee: 0,
      totalPkr: 600,
      shopPayoutPkr: 500,
      platformFeePkr: 100,
    });
  });
});
