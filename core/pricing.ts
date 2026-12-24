import landmarksRaw from '@/data/landmarks.json';
import pricingRaw from '@/data/pricing.json';
import safeSpotsRaw from '@/data/safe_spots.json';
import {
  LandmarkSchema,
  SafeSpotSchema,
  STAY_IN_VEHICLE_DISTANCE_METERS,
  type Landmark,
  type Quote,
  type RiskLevel,
  type SafeSpot,
  type SafetyInfo,
  type ServiceType,
  type VehicleType,
} from '@/core/contracts';

interface PricingSku {
  serviceFee: number;
  calloutFee: number;
  safetyFee: number;
  totalPkr: number;
  shopPayoutPkr: number;
  platformFeePkr: number;
}

interface PricingConfig {
  freeRadiusKm: number;
  extraKmRatePkr: number;
  skus: Record<string, PricingSku>;
}

const pricingConfig = pricingRaw as PricingConfig;
const landmarks: Landmark[] = (landmarksRaw as unknown[]).map((item) =>
  LandmarkSchema.parse(item)
);
const safeSpots: SafeSpot[] = (safeSpotsRaw as unknown[]).map((item) =>
  SafeSpotSchema.parse(item)
);

export class LandmarkNotFoundError extends Error {
  readonly code = 'VALIDATION_ERROR' as const;
  constructor(landmarkId: string) {
    super(`Unknown landmark "${landmarkId}".`);
    this.name = 'LandmarkNotFoundError';
  }
}

export function haversineMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const earthRadiusMeters = 6_371_000;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * earthRadiusMeters * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function haversineKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  return haversineMeters(lat1, lng1, lat2, lng2) / 1000;
}

export function getLandmarks(): readonly Landmark[] {
  return landmarks;
}

export function getLandmarkById(landmarkId: string): Landmark {
  const found = landmarks.find((lm) => lm.id === landmarkId);
  if (!found) {
    throw new LandmarkNotFoundError(landmarkId);
  }
  return found;
}

function resolveSkuKey(vehicle: VehicleType, service: ServiceType): string {
  const directKey = `${vehicle}.${service}`;
  if (pricingConfig.skus[directKey]) {
    return directKey;
  }
  if (service === 'mechanical_tow') {
    return 'car.mechanical_tow';
  }
  if (vehicle === 'bike' && service === 'battery_jumpstart') {
    return 'bike.safe_spot_push';
  }
  return 'car.puncture';
}

export function calculateQuote(
  vehicle: VehicleType,
  service: ServiceType,
  distanceKm = 0
): Quote {
  const sku = pricingConfig.skus[resolveSkuKey(vehicle, service)];
  const extraKm = Math.max(
    0,
    Math.ceil(distanceKm - pricingConfig.freeRadiusKm)
  );
  const extraKmFee = extraKm * pricingConfig.extraKmRatePkr;

  return {
    serviceFee: sku.serviceFee,
    calloutFee: sku.calloutFee,
    safetyFee: sku.safetyFee,
    extraKmFee,
    totalPkr: sku.totalPkr + extraKmFee,
    shopPayoutPkr: sku.shopPayoutPkr + extraKmFee,
    platformFeePkr: sku.platformFeePkr,
  };
}

export function computeSafetyInfo(
  landmarkId: string,
  riskLevel: RiskLevel
): SafetyInfo {
  const landmark = getLandmarkById(landmarkId);
  const litSpots = safeSpots.filter((spot) => spot.lit24x7);
  const candidates = litSpots.length > 0 ? litSpots : safeSpots;

  let nearestSpot = candidates[0];
  let minMeters = haversineMeters(
    landmark.lat,
    landmark.lng,
    nearestSpot.lat,
    nearestSpot.lng
  );

  for (const spot of candidates.slice(1)) {
    const meters = haversineMeters(
      landmark.lat,
      landmark.lng,
      spot.lat,
      spot.lng
    );
    if (meters < minMeters) {
      minMeters = meters;
      nearestSpot = spot;
    }
  }

  const distanceMeters = Math.round(minMeters);
  const stayInVehicle =
    riskLevel === 'HIGH' && distanceMeters >= STAY_IN_VEHICLE_DISTANCE_METERS;

  if (stayInVehicle) {
    return {
      directive: 'STAY_IN_VEHICLE',
      adviceText: `High-risk area and nearest lit 24/7 Safe-Spot (${nearestSpot.name}) is ${distanceMeters}m away. Lock doors, turn hazard lights ON, and stay inside your vehicle until your verified rider arrives.`,
      nearestSafeSpot: nearestSpot,
      distanceMeters,
    };
  }

  return {
    directive: 'MOVE_TO_SAFE_SPOT',
    adviceText: `Nearest lit 24/7 Safe-Spot (${nearestSpot.name}) is ${distanceMeters}m away. Move to this well-lit spot and wait for your verified rider.`,
    nearestSafeSpot: nearestSpot,
    distanceMeters,
  };
}
