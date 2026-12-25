export const STALE_THRESHOLD_DAYS = 90;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Menentukan apakah data institusi sudah usang (stale).
 * - Stale jika checkedAt null/undefined/tidak valid, atau lebih dari 90 hari sejak verifikasi terakhir.
 */
export function isStale(
  checkedAt: Date | string | null | undefined,
  now: Date = new Date()
): boolean {
  if (!checkedAt) return true;

  const checkedDate =
    checkedAt instanceof Date ? checkedAt : new Date(checkedAt);

  if (Number.isNaN(checkedDate.getTime())) {
    return true;
  }

  const ageMs = now.getTime() - checkedDate.getTime();
  return ageMs > STALE_THRESHOLD_DAYS * MS_PER_DAY;
}

export function formatCheckedDate(
  checkedAt: Date | string | null | undefined
): string {
  if (!checkedAt) return "Belum diverifikasi";

  const date = checkedAt instanceof Date ? checkedAt : new Date(checkedAt);
  if (Number.isNaN(date.getTime())) return "Belum diverifikasi";

  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}
