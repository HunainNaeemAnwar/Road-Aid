import { describe, expect, it } from 'vitest';
import type { RescueJob } from '@/core/contracts';
import { buildFamilyAlertUrl } from '@/web/familyAlert';

describe('A2-03 Family Safety Alert Builder', () => {
  it('builds encoded https://wa.me/?text=... URL with landmark, shop, rider, ETA band, and 4-digit OTP', () => {
    const now = new Date().toISOString();
    const job: RescueJob = {
      id: 'job-demo-1',
      state: 'ACCEPTED',
      createdAt: now,
      updatedAt: now,
      input: {
        landmarkId: 'lm-karsaz',
        text: 'Karsaz par battery dead hai',
      },
      dispatch: {
        currentShop: {
          shopId: 'shop-2',
          shopName: 'Al-Madina 24/7 Tyre & Jumpstart',
          riderName: 'Kamran Khan',
          verifiedBadge: true,
          staffCount: 2,
          rating: 4.7,
          distanceKm: 1.43,
          etaBandMin: [8, 16],
        },
        triedShopIds: ['shop-1', 'shop-2'],
        hopCount: 2,
        etaBandMin: [8, 16],
        otp: '4829',
      },
      events: [],
    };

    const url = buildFamilyAlertUrl(job, 'Karsaz Flyover, Shahrah-e-Faisal');
    expect(url.startsWith('https://wa.me/?text=')).toBe(true);

    const decoded = decodeURIComponent(url.replace('https://wa.me/?text=', ''));
    expect(decoded).toContain('Karsaz Flyover, Shahrah-e-Faisal');
    expect(decoded).toContain('Al-Madina 24/7 Tyre & Jumpstart');
    expect(decoded).toContain('Kamran Khan');
    expect(decoded).toContain('8-16 min');
    expect(decoded).toContain('4829');
  });
});
