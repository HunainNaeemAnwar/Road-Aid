import type { RescueJob } from '@/core/contracts';

export function buildFamilyAlertUrl(
  job: RescueJob,
  landmarkLabel?: string
): string {
  const location = landmarkLabel || job.input.landmarkId;
  const shop = job.dispatch.currentShop;
  const shopName = shop?.shopName ?? 'Assigning partner';
  const riderName = shop?.riderName ?? 'Pending';
  const eta = job.dispatch.etaBandMin
    ? `${job.dispatch.etaBandMin[0]}-${job.dispatch.etaBandMin[1]} min`
    : 'Pending';
  const otp = job.dispatch.otp ?? 'Pending';

  const lines = [
    'Road-Aid KHI Family Safety Alert',
    `Location: ${location}`,
    `Shop: ${shopName}`,
    `Rider: ${riderName}`,
    `ETA: ${eta}`,
    `OTP: ${otp}`,
  ];

  return `https://wa.me/?text=${encodeURIComponent(lines.join('\n'))}`;
}
