"use client";

import { useState } from "react";
import Link from "next/link";
import FavoriteButton from "@/components/institutions/favorite-button";
import DataQualityBadge from "@/components/institutions/data-quality-badge";
import AppHeader from "@/components/shared/app-header";
import {
  formatOutreachStatus,
  getOutreachStatusBadgeClass,
} from "@/lib/utils/labels";

export type MatchFactorDTO = {
  id: string;
  type: string;
  score: number | null;
  weight: number;
  evidence: string;
};

export type SavedMatchDTO = {
  id: string;
  projectId: string;
  institutionId: string;
  totalScore: number | null;
  completeness: number;
  status: "MATCH" | "PARTIAL" | "MISMATCH" | "UNKNOWN";
  algorithmVersion: string;
  updatedAt: string;
  institution: {
    id: string;
    name: string;
    type: string;
    city: string;
    district: string | null;
    status: string;
    source: string;
    checkedAt: string;
  };
  factors: MatchFactorDTO[];
};

export type PaginationDTO = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

type Props = {
  projectId: string;
  projectTitle: string;
  initialItems: SavedMatchDTO[];
  initialPagination: PaginationDTO;
  initialFavoriteInstitutionIds?: string[];
  initialLatestOutreachByInstitution?: Record<string, string>;
};

const STATUS_OPTIONS = [
  { value: "", label: "Semua Status" },
  { value: "MATCH", label: "Match" },
  { value: "PARTIAL", label: "Partial" },
  { value: "MISMATCH", label: "Mismatch" },
  { value: "UNKNOWN", label: "Unknown (Data Belum Cukup)" },
] as const;

const FACTOR_LABELS: Record<string, string> = {
  NEED_RELEVANCE: "Relevansi Kebutuhan",
  RESOURCES: "Sumber Daya & Skills",
  LOCATION: "Lokasi",
  TIMELINE: "Jadwal / Timeline",
  BUDGET: "Anggaran",
};

const STATUS_META: Record<
  SavedMatchDTO["status"],
  { label: string; description: string; badgeClass: string }
> = {
  MATCH: {
    label: "MATCH",
    description: "Kecocokan tinggi berdasarkan aturan sistem.",
    badgeClass: "bg-green-100 text-green-800 border border-green-300",
  },
  PARTIAL: {
    label: "PARTIAL",
    description: "Kecocokan sebagian; beberapa faktor belum terpenuhi penuh.",
    badgeClass: "bg-yellow-100 text-yellow-800 border border-yellow-300",
  },
  MISMATCH: {
    label: "MISMATCH",
    description: "Kecocokan rendah terhadap kebutuhan institusi.",
    badgeClass: "bg-red-100 text-red-800 border border-red-300",
  },
  UNKNOWN: {
    label: "UNKNOWN",
    description: "Data belum cukup untuk menghitung skor kecocokan (kelengkapan < 50%).",
    badgeClass: "bg-gray-100 text-gray-800 border border-gray-300",
  },
};

function formatPercentage(value: number): string {
  return `${Math.round(value * 100)}%`;
}

export default function MatchResultsView({
  projectId,
  projectTitle,
  initialItems,
  initialPagination,
  initialFavoriteInstitutionIds = [],
  initialLatestOutreachByInstitution = {},
}: Props) {
  const [items, setItems] = useState<SavedMatchDTO[]>(initialItems);
  const [pagination, setPagination] = useState<PaginationDTO>(initialPagination);
  const [favoriteIds, setFavoriteIds] = useState<Set<string>>(
    () => new Set(initialFavoriteInstitutionIds)
  );
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState("");
  const [infoMessage, setInfoMessage] = useState("");

  async function fetchMatches(nextStatus: string, nextPage: number) {
    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams();
      if (nextStatus) params.set("status", nextStatus);
      params.set("page", String(nextPage));
      params.set("limit", String(pagination.limit || 10));

      const response = await fetch(
        `/api/projects/${projectId}/matches?${params.toString()}`
      );
      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.error?.message || "Gagal mengambil hasil matching."
        );
      }

      setItems(result.data.items);
      setPagination(result.data.pagination);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan saat memuat hasil matching."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleRunMatching() {
    setRunning(true);
    setError("");
    setInfoMessage("");

    try {
      const response = await fetch(`/api/projects/${projectId}/matches`, {
        method: "POST",
      });
      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.error?.message || "Gagal menjalankan matching."
        );
      }

      setStatusFilter("");
      setItems(result.data.items);
      setPagination(result.data.pagination);
      setInfoMessage(
        `Matching selesai dijalankan untuk ${result.data.matchedCount} institusi aktif.`
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan saat menjalankan matching."
      );
    } finally {
      setRunning(false);
    }
  }

  function handleStatusChange(nextStatus: string) {
    setStatusFilter(nextStatus);
    void fetchMatches(nextStatus, 1);
  }

  function handlePageChange(nextPage: number) {
    void fetchMatches(statusFilter, nextPage);
  }

  return (
    <div className="min-h-screen bg-neutral-50/60">
      <AppHeader active="projects" />

      <main className="mx-auto max-w-7xl px-6 sm:px-8 py-8 space-y-6">
        <div>
          <Link
            href={`/projects/${projectId}`}
            className="text-xs font-medium text-red-600 hover:underline"
          >
            ← Kembali ke detail proyek
          </Link>
          <h1 className="text-2xl font-bold text-neutral-900 mt-1">
            Rekomendasi Mitra: {projectTitle}
          </h1>
        </div>

        <div
          role="note"
          className="rounded-xl border border-red-200 bg-red-50/60 p-4 text-sm text-red-950 space-y-1"
        >
          <p className="font-semibold">
            Catatan Penting: Skor adalah estimasi kecocokan, bukan jaminan institusi menerima kerja sama.
          </p>
          <p className="text-xs text-red-900">
            Semua data institusi di platform ini adalah data dummy simulasi untuk keperluan portfolio dan bukan institusi nyata.
          </p>
        </div>

        <section className="rounded-xl border border-neutral-200 bg-white p-4 shadow-xs flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={handleRunMatching}
            disabled={running || loading}
            className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-red-700 transition-colors disabled:opacity-50"
          >
            {running ? "Menjalankan Matching..." : "Jalankan Matching"}
          </button>

          <div className="flex items-center gap-2">
            <label htmlFor="status-filter" className="text-sm font-medium text-neutral-700">
              Filter Status:
            </label>
            <select
              id="status-filter"
              value={statusFilter}
              onChange={(e) => handleStatusChange(e.target.value)}
              disabled={loading || running}
              className="rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-sm text-neutral-900 focus:border-red-500 focus:outline-none"
            >
              {STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </section>

      {infoMessage && (
        <p role="status" className="rounded border border-green-300 bg-green-50 p-3 text-sm text-green-900">
          {infoMessage}
        </p>
      )}

      {error && (
        <p role="alert" className="rounded border border-red-300 bg-red-50 p-3 text-sm text-red-900">
          {error}
        </p>
      )}

      {loading ? (
        <p>Memuat hasil matching...</p>
      ) : items.length === 0 ? (
        <section className="rounded border p-6 text-center space-y-2">
          <p className="font-medium">
            {statusFilter
              ? `Tidak ada institusi dengan status ${statusFilter}.`
              : "Belum ada hasil matching untuk proyek ini."}
          </p>
          <p className="text-sm text-gray-600">
            {statusFilter
              ? "Coba pilih filter status lain atau jalankan ulang matching."
              : 'Klik tombol "Jalankan Matching" untuk mencari rekomendasi institusi mitra.'}
          </p>
        </section>
      ) : (
        <section className="space-y-4">
          <p className="text-sm text-gray-600">
            Menampilkan {items.length} dari {pagination.total} hasil tersimpan (Halaman{" "}
            {pagination.page} dari {Math.max(1, pagination.totalPages)}).
          </p>

          <ul className="space-y-4">
            {items.map((match) => {
              const meta = STATUS_META[match.status];

              return (
                <li
                  key={match.id}
                  data-testid="match-card"
                  className="rounded-xl border border-neutral-200 bg-white p-5 shadow-xs space-y-3 hover:border-red-200 transition-colors"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 className="text-lg font-semibold">
                        <Link
                          href={`/institutions/${match.institution.id}`}
                          className="underline"
                        >
                          {match.institution.name}
                        </Link>
                      </h2>
                      <p className="text-sm text-gray-600">
                        {match.institution.type} ·{" "}
                        {match.institution.district
                          ? `${match.institution.district}, `
                          : ""}
                        {match.institution.city}
                      </p>
                    </div>

                    <div className="flex flex-col items-end gap-1">
                      <span
                        data-testid="match-status"
                        className={`rounded px-2.5 py-0.5 text-xs font-semibold ${meta.badgeClass}`}
                      >
                        {meta.label}
                      </span>

                      {match.status === "UNKNOWN" || match.totalScore === null ? (
                        <span
                          data-testid="match-score"
                          className="text-sm font-medium text-gray-700"
                        >
                          Skor tidak tersedia (data belum cukup)
                        </span>
                      ) : (
                        <span
                          data-testid="match-score"
                          className="text-lg font-bold"
                        >
                          {formatPercentage(match.totalScore)}
                        </span>
                      )}

                      <span className="text-xs text-gray-500">
                        Kelengkapan data: {formatPercentage(match.completeness)}
                      </span>
                    </div>
                  </div>

                  <p className="text-xs text-gray-600">{meta.description}</p>

                  <DataQualityBadge
                    source={match.institution.source}
                    checkedAt={match.institution.checkedAt}
                    compact
                  />

                  <div className="border-t pt-3 space-y-2">
                    <h3 className="text-sm font-semibold">Rincian Faktor</h3>
                    <ul className="space-y-1.5 text-sm">
                      {match.factors.map((factor) => (
                        <li
                          key={factor.id}
                          className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1 border-b last:border-b-0 pb-1.5 last:pb-0"
                        >
                          <div>
                            <span className="font-medium">
                              {FACTOR_LABELS[factor.type] ?? factor.type}
                            </span>{" "}
                            <span className="text-xs text-gray-500">
                              (Bobot {formatPercentage(factor.weight)})
                            </span>
                            <p className="text-xs text-gray-700">
                              {factor.evidence}
                            </p>
                          </div>
                          <span className="text-xs font-semibold shrink-0">
                            {factor.score === null
                              ? "Tidak diketahui"
                              : formatPercentage(factor.score)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="pt-3 flex flex-wrap items-center justify-between gap-3 text-xs text-gray-500 border-t">
                    <div className="flex flex-wrap items-center gap-2">
                      <FavoriteButton
                        institutionId={match.institution.id}
                        initialFavorited={favoriteIds.has(match.institution.id)}
                        onChanged={(isFav) => {
                          setFavoriteIds((prev) => {
                            const next = new Set(prev);
                            if (isFav) {
                              next.add(match.institution.id);
                            } else {
                              next.delete(match.institution.id);
                            }
                            return next;
                          });
                        }}
                      />
                      <Link
                        href={`/projects/${projectId}/outreach?institutionId=${match.institution.id}`}
                        className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700 transition-colors"
                      >
                        Hubungi Institusi
                      </Link>
                      {initialLatestOutreachByInstitution[
                        match.institution.id
                      ] && (
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${getOutreachStatusBadgeClass(
                            initialLatestOutreachByInstitution[
                              match.institution.id
                            ]
                          )}`}
                        >
                          Outreach:{" "}
                          {formatOutreachStatus(
                            initialLatestOutreachByInstitution[
                              match.institution.id
                            ]
                          )}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-3">
                      <span>Algoritma v{match.algorithmVersion}</span>
                      <Link
                        href={`/institutions/${match.institution.id}`}
                        className="underline font-medium text-black"
                      >
                        Lihat Detail Institusi →
                      </Link>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>

          {pagination.totalPages > 1 && (
            <nav
              aria-label="Pagination hasil matching"
              className="flex items-center justify-center gap-4 pt-2 text-sm"
            >
              <button
                type="button"
                onClick={() => handlePageChange(pagination.page - 1)}
                disabled={pagination.page <= 1 || loading}
                className="rounded border px-3 py-1 disabled:opacity-50"
              >
                Sebelumnya
              </button>
              <span>
                Halaman {pagination.page} dari {pagination.totalPages}
              </span>
              <button
                type="button"
                onClick={() => handlePageChange(pagination.page + 1)}
                disabled={pagination.page >= pagination.totalPages || loading}
                className="rounded border px-3 py-1 disabled:opacity-50"
              >
                Berikutnya
              </button>
            </nav>
          )}
        </section>
      )}
      </main>
    </div>
  );
}
