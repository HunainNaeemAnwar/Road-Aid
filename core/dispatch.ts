import crypto from 'node:crypto';
import shopsRaw from '@/data/shops.json';
import {
  MAX_DISPATCH_HOPS,
  ShopSchema,
  type DispatchAction,
  type EtaBand,
  type RescueJob,
  type ServiceType,
  type Shop,
  type ShopOffer,
} from '@/core/contracts';
import {
  calculateQuote,
  getLandmarkById,
  haversineKm,
} from '@/core/pricing';
import {
  InvalidTransitionError,
  saveJob,
  transitionJob,
} from '@/core/state';

const defaultShops: Shop[] = (shopsRaw as unknown[]).map((item) =>
  ShopSchema.parse(item)
);

export interface RankedShop {
  shop: Shop;
  distanceKm: number;
  etaBandMin: EtaBand;
  score: number;
}

export function computeEtaBand(distanceKm: number): EtaBand {
  const roadKm = distanceKm * 1.8;
  const minEta = Math.max(8, Math.round((roadKm / 22) * 60));
  return [minEta, minEta + 8];
}

export function rankEligibleShops(
  landmarkId: string,
  service: ServiceType,
  triedShopIds: readonly string[],
  shops: readonly Shop[] = defaultShops
): RankedShop[] {
  const landmark = getLandmarkById(landmarkId);

  const eligible = shops.filter(
    (shop) =>
      shop.online &&
      shop.staffCount >= 2 &&
      shop.services.includes(service) &&
      !triedShopIds.includes(shop.id)
  );

  if (eligible.length === 0) {
    return [];
  }

  const withDistances = eligible.map((shop) => {
    const distanceKm = Number(
      haversineKm(landmark.lat, landmark.lng, shop.lat, shop.lng).toFixed(2)
    );
    const roadKm = distanceKm * 1.8;
    const rawEtaMin = Math.max(0.5, (roadKm / 22) * 60);
    return {
      shop,
      distanceKm,
      rawEtaMin,
      etaBandMin: computeEtaBand(distanceKm),
    };
  });

  const minRawEta = Math.min(...withDistances.map((item) => item.rawEtaMin));

  return withDistances
    .map((item) => {
      const etaNorm = item.rawEtaMin / minRawEta;
      const score =
        0.5 * (1 / etaNorm) +
        0.3 * (item.shop.nightReady ? 1 : 0) +
        0.2 * (item.shop.rating / 5);
      return {
        shop: item.shop,
        distanceKm: item.distanceKm,
        etaBandMin: item.etaBandMin,
        score,
      };
    })
    .sort((a, b) => b.score - a.score);
}

export function offerNextShop(
  job: RescueJob,
  shops: readonly Shop[] = defaultShops,
  cascadeReason?: string
): RescueJob {
  if (
    (job.state !== 'TRIAGED' && job.state !== 'OFFERED') ||
    !job.triage
  ) {
    throw new InvalidTransitionError(job.state, 'OFFERED');
  }

  if (job.dispatch.hopCount >= MAX_DISPATCH_HOPS) {
    const cleared = saveJob({
      ...job,
      dispatch: {
        ...job.dispatch,
        currentShop: undefined,
        etaBandMin: undefined,
      },
    });
    return transitionJob(
      cleared,
      'ESCALATED',
      `${cascadeReason ? `${cascadeReason} — ` : ''}Max ${MAX_DISPATCH_HOPS} dispatch hops reached; escalated to manual ops.`
    );
  }

  const ranked = rankEligibleShops(
    job.input.landmarkId,
    job.triage.service,
    job.dispatch.triedShopIds,
    shops
  );

  if (ranked.length === 0) {
    const cleared = saveJob({
      ...job,
      dispatch: {
        ...job.dispatch,
        currentShop: undefined,
        etaBandMin: undefined,
      },
    });
    return transitionJob(
      cleared,
      'ESCALATED',
      `${cascadeReason ? `${cascadeReason} — ` : ''}No eligible 2+ staff shops available; escalated to manual ops.`
    );
  }

  const winner = ranked[0];
  const offer: ShopOffer = {
    shopId: winner.shop.id,
    shopName: winner.shop.name,
    riderName: winner.shop.rider,
    verifiedBadge: winner.shop.verifiedBadge,
    staffCount: winner.shop.staffCount,
    rating: winner.shop.rating,
    distanceKm: winner.distanceKm,
    etaBandMin: winner.etaBandMin,
  };

  const nextHop = job.dispatch.hopCount + 1;
  const updatedQuote = calculateQuote(
    job.triage.vehicle,
    job.triage.service,
    offer.distanceKm
  );

  const prepared = saveJob({
    ...job,
    quote: updatedQuote,
    dispatch: {
      ...job.dispatch,
      currentShop: offer,
      triedShopIds: [...job.dispatch.triedShopIds, winner.shop.id],
      hopCount: nextHop,
      etaBandMin: offer.etaBandMin,
    },
  });

  const prefix = cascadeReason ? `${cascadeReason} — ` : '';
  return transitionJob(
    prepared,
    'OFFERED',
    `${prefix}Offered to ${offer.shopName} (hop ${nextHop})`
  );
}

export function respondToOffer(
  job: RescueJob,
  action: DispatchAction,
  shops: readonly Shop[] = defaultShops
): RescueJob {
  if (job.state !== 'OFFERED' || !job.dispatch.currentShop) {
    throw new InvalidTransitionError(
      job.state,
      action === 'accept' ? 'ACCEPTED' : 'OFFERED'
    );
  }

  const currentShop = job.dispatch.currentShop;

  if (action === 'accept') {
    const otp = String(crypto.randomInt(1000, 10000));
    const withOtp = saveJob({
      ...job,
      dispatch: {
        ...job.dispatch,
        otp,
      },
    });
    return transitionJob(
      withOtp,
      'ACCEPTED',
      `Accepted by ${currentShop.shopName} (${currentShop.riderName}); OTP issued`
    );
  }

  const reason = `Shop ${currentShop.shopName} ${action}`;
  return offerNextShop(job, shops, reason);
}
