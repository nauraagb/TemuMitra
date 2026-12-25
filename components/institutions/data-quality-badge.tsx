import {
  formatCheckedDate,
  isStale,
  STALE_THRESHOLD_DAYS,
} from "@/lib/utils/freshness";

type Props = {
  source: string | null | undefined;
  checkedAt: Date | string | null | undefined;
  compact?: boolean;
};

export function cleanSourceText(source: string | null | undefined): string {
  const raw = source?.trim();
  if (!raw) return "Tidak diketahui";
  return raw.replace(/\s*[—–]\s*/g, ", ");
}

export function VerifiedCheckmark({ verified }: { verified: boolean }) {
  const tooltipText = verified
    ? "Data institusi sudah terverifikasi"
    : "Data institusi belum diverifikasi";

  return (
    <span
      className="relative inline-flex items-center group cursor-help"
      title={tooltipText}
      aria-label={tooltipText}
    >
      {verified ? (
        <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-emerald-600 text-white">
          <svg
            viewBox="0 0 20 20"
            fill="currentColor"
            className="h-3 w-3"
            aria-hidden="true"
          >
            <path
              fillRule="evenodd"
              d="M16.704 5.29a1 1 0 0 1 .006 1.414l-7.25 7.3a1 1 0 0 1-1.42-.004L3.29 9.21a1 1 0 1 1 1.42-1.408l4.044 4.076 6.536-6.582a1 1 0 0 1 1.414-.006Z"
              clipRule="evenodd"
            />
          </svg>
        </span>
      ) : (
        <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-neutral-300 text-[10px] font-bold text-neutral-700">
          ?
        </span>
      )}
      <span
        role="tooltip"
        className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 whitespace-nowrap rounded-md bg-neutral-900 px-2 py-1 text-[11px] font-medium text-white opacity-0 shadow-sm transition-opacity group-hover:opacity-100 z-20"
      >
        {tooltipText}
      </span>
    </span>
  );
}

export default function DataQualityBadge({
  source,
  checkedAt,
  compact = false,
}: Props) {
  const verified =
    Boolean(checkedAt) &&
    !Number.isNaN(
      (checkedAt instanceof Date ? checkedAt : new Date(checkedAt!)).getTime()
    );
  const stale = isStale(checkedAt);
  const cleanedSource = cleanSourceText(source);

  return (
    <div
      data-testid="data-quality-badge"
      className={`text-xs space-y-1 ${
        stale ? "text-amber-900" : "text-neutral-600"
      }`}
    >
      <div className="flex flex-wrap items-center gap-2">
        <VerifiedCheckmark verified={verified} />
        <span className="rounded bg-blue-50 px-1.5 py-0.5 text-[11px] font-medium text-blue-800">
          Data Simulasi
        </span>
        {stale && (
          <span
            data-testid="stale-warning"
            className="rounded bg-amber-100 px-1.5 py-0.5 text-[11px] font-semibold text-amber-900"
          >
            Peringatan: Data usang (&gt;{STALE_THRESHOLD_DAYS} hari)
          </span>
        )}
      </div>

      {!compact ? (
        <div className="space-y-0.5 text-neutral-600">
          <p>
            <strong className="text-neutral-800">Sumber:</strong> {cleanedSource}
          </p>
          <p>
            <strong className="text-neutral-800">Terakhir diperiksa:</strong>{" "}
            {formatCheckedDate(checkedAt)}
          </p>
        </div>
      ) : (
        <p className="text-neutral-500">
          Sumber: {cleanedSource} · Diperiksa: {formatCheckedDate(checkedAt)}
        </p>
      )}
    </div>
  );
}
