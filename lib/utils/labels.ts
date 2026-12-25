export const PROJECT_STATUS_LABELS: Record<string, string> = {
  DRAFT: "Draf",
  ACTIVE: "Aktif",
  COMPLETED: "Selesai",
  ARCHIVED: "Diarsipkan",
};

export const PROJECT_STATUS_BADGE_CLASSES: Record<string, string> = {
  DRAFT: "bg-neutral-100 text-neutral-700",
  ACTIVE: "bg-emerald-100 text-emerald-800",
  COMPLETED: "bg-sky-100 text-sky-800",
  ARCHIVED: "bg-amber-100 text-amber-800",
};

export const OUTREACH_STATUS_LABELS: Record<string, string> = {
  NOT_CONTACTED: "Belum Dihubungi",
  PLANNED: "Direncanakan",
  CONTACTED: "Sudah Dihubungi",
  WAITING_RESPONSE: "Menunggu Balasan",
  DISCUSSING: "Sedang Diskusi",
  AGREED: "Disetujui",
  REJECTED: "Ditolak",
};

export const OUTREACH_STATUS_BADGE_CLASSES: Record<string, string> = {
  NOT_CONTACTED: "bg-neutral-100 text-neutral-700",
  PLANNED: "bg-sky-100 text-sky-800",
  CONTACTED: "bg-indigo-100 text-indigo-800",
  WAITING_RESPONSE: "bg-amber-100 text-amber-800",
  DISCUSSING: "bg-purple-100 text-purple-800",
  AGREED: "bg-emerald-100 text-emerald-800",
  REJECTED: "bg-red-100 text-red-700",
};

export function formatProjectStatus(status: string): string {
  return PROJECT_STATUS_LABELS[status] ?? status.replace(/_/g, " ");
}

export function getProjectStatusBadgeClass(status: string): string {
  return PROJECT_STATUS_BADGE_CLASSES[status] ?? "bg-neutral-100 text-neutral-700";
}

export function formatOutreachStatus(status: string): string {
  return OUTREACH_STATUS_LABELS[status] ?? status.replace(/_/g, " ");
}

export function getOutreachStatusBadgeClass(status: string): string {
  return OUTREACH_STATUS_BADGE_CLASSES[status] ?? "bg-neutral-100 text-neutral-700";
}
