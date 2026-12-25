"use client";

import { useState } from "react";
import Link from "next/link";
import AppHeader from "@/components/shared/app-header";
import {
  formatOutreachStatus,
  getOutreachStatusBadgeClass,
} from "@/lib/utils/labels";

export type OutreachStatusValue =
  | "NOT_CONTACTED"
  | "PLANNED"
  | "CONTACTED"
  | "WAITING_RESPONSE"
  | "DISCUSSING"
  | "REJECTED"
  | "AGREED";

export type OutreachActivityDTO = {
  id: string;
  projectId: string;
  institutionId: string;
  status: OutreachStatusValue;
  note: string | null;
  followUpDate: string | null;
  occurredAt: string;
  createdAt: string;
  institution: {
    id: string;
    name: string;
    type: string;
    city: string;
    district: string | null;
  };
};

export type InstitutionOption = {
  id: string;
  name: string;
  city: string;
  district: string | null;
};

type Props = {
  projectId: string;
  projectTitle: string;
  institutions: InstitutionOption[];
  initialSelectedInstitutionId: string;
  initialActivities: OutreachActivityDTO[];
  initialLatestStatusByInstitution: Record<string, OutreachStatusValue>;
};

const OUTREACH_STATUS_OPTIONS: { value: OutreachStatusValue; label: string }[] =
  [
    { value: "NOT_CONTACTED", label: "Belum Dihubungi" },
    { value: "PLANNED", label: "Direncanakan" },
    { value: "CONTACTED", label: "Sudah Dihubungi" },
    { value: "WAITING_RESPONSE", label: "Menunggu Balasan" },
    { value: "DISCUSSING", label: "Sedang Diskusi" },
    { value: "AGREED", label: "Disetujui" },
    { value: "REJECTED", label: "Ditolak" },
  ];

function formatDateTime(iso: string): string {
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

function formatDate(iso: string): string {
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(iso));
}

export default function ProjectOutreachView({
  projectId,
  projectTitle,
  institutions,
  initialSelectedInstitutionId,
  initialActivities,
  initialLatestStatusByInstitution,
}: Props) {
  const [selectedInstitutionId, setSelectedInstitutionId] = useState(
    initialSelectedInstitutionId
  );
  const [activities, setActivities] =
    useState<OutreachActivityDTO[]>(initialActivities);
  const [latestByInst, setLatestByInst] = useState<
    Record<string, OutreachStatusValue>
  >(initialLatestStatusByInstitution);

  const [status, setStatus] = useState<OutreachStatusValue>("CONTACTED");
  const [note, setNote] = useState("");
  const [followUpDate, setFollowUpDate] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  async function refreshActivities(institutionFilter: string) {
    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams();
      if (institutionFilter) {
        params.set("institutionId", institutionFilter);
      }
      const query = params.toString() ? `?${params.toString()}` : "";
      const response = await fetch(`/api/projects/${projectId}/outreach${query}`);
      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.error?.message || "Gagal memuat riwayat outreach."
        );
      }

      setActivities(result.data.activities);
      setLatestByInst(result.data.latestStatusByInstitution);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan saat memuat riwayat outreach."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!selectedInstitutionId) {
      setError("Pilih institusi terlebih dahulu.");
      return;
    }

    setSubmitting(true);
    setError("");
    setSuccessMessage("");

    try {
      const payload = {
        institutionId: selectedInstitutionId,
        status,
        note: note.trim() || null,
        followUpDate: followUpDate || null,
      };

      const response = await fetch(`/api/projects/${projectId}/outreach`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.error?.message || "Gagal mencatat aktivitas outreach."
        );
      }

      setNote("");
      setFollowUpDate("");
      setSuccessMessage("Aktivitas outreach berhasil dicatat.");
      await refreshActivities(selectedInstitutionId);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan saat mencatat outreach."
      );
    } finally {
      setSubmitting(false);
    }
  }

  function handleInstitutionFilterChange(nextInstId: string) {
    setSelectedInstitutionId(nextInstId);
    setSuccessMessage("");
    void refreshActivities(nextInstId);
  }

  const currentStatus = selectedInstitutionId
    ? latestByInst[selectedInstitutionId]
    : undefined;

  return (
    <div className="min-h-screen bg-neutral-50/60">
      <AppHeader active="projects" />

      <main className="mx-auto max-w-7xl px-6 sm:px-8 py-8 space-y-6">
        <div className="space-y-1">
          <div className="flex gap-4 text-xs font-medium text-red-600">
            <Link href={`/projects/${projectId}/matches`} className="hover:underline">
              ← Kembali ke Rekomendasi Mitra
            </Link>
            <Link href={`/projects/${projectId}`} className="hover:underline">
              Detail Proyek
            </Link>
          </div>
          <h1 className="text-2xl font-bold text-neutral-900">
            Riwayat Outreach: {projectTitle}
          </h1>
          <p className="text-sm text-neutral-600">
            Pencatatan bersifat append-only: mengubah status akan menambahkan catatan riwayat baru tanpa mengubah riwayat lama.
          </p>
        </div>

        <section className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-semibold text-neutral-900">Catat Aktivitas Outreach</h2>
            {selectedInstitutionId && (
              <span
                data-testid="current-outreach-status"
                className={`rounded-full px-3 py-1 text-xs font-semibold ${getOutreachStatusBadgeClass(
                  currentStatus ?? "NOT_CONTACTED"
                )}`}
              >
                Status Terkini: {formatOutreachStatus(currentStatus ?? "NOT_CONTACTED")}
              </span>
            )}
          </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="outreach-institution"
              className="block text-sm font-medium mb-1"
            >
              Institusi Mitra
            </label>
            <select
              id="outreach-institution"
              value={selectedInstitutionId}
              onChange={(e) => handleInstitutionFilterChange(e.target.value)}
              className="w-full rounded border px-3 py-2 text-sm"
              required
            >
              <option value="">-- Pilih Institusi --</option>
              {institutions.map((inst) => (
                <option key={inst.id} value={inst.id}>
                  {inst.name} ({inst.district ? `${inst.district}, ` : ""}
                  {inst.city})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="outreach-status"
              className="block text-sm font-medium mb-1"
            >
              Status Aktivitas
            </label>
            <select
              id="outreach-status"
              value={status}
              onChange={(e) =>
                setStatus(e.target.value as OutreachStatusValue)
              }
              className="w-full rounded border px-3 py-2 text-sm"
            >
              {OUTREACH_STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="outreach-note"
              className="block text-sm font-medium mb-1"
            >
              Catatan (maks. 1000 karakter)
            </label>
            <textarea
              id="outreach-note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={1000}
              rows={3}
              placeholder="Contoh: Sudah mengirim proposal via WhatsApp ke pengurus panti."
              className="w-full rounded border px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="outreach-followup"
              className="block text-sm font-medium mb-1"
            >
              Tanggal Follow-up (opsional)
            </label>
            <input
              id="outreach-followup"
              type="date"
              value={followUpDate}
              onChange={(e) => setFollowUpDate(e.target.value)}
              className="rounded border px-3 py-2 text-sm"
            />
          </div>

          {error && (
            <p
              role="alert"
              className="rounded border border-red-300 bg-red-50 p-3 text-sm text-red-900"
            >
              {error}
            </p>
          )}

          {successMessage && (
            <p
              role="status"
              className="rounded border border-green-300 bg-green-50 p-3 text-sm text-green-900"
            >
              {successMessage}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting || !selectedInstitutionId}
            className="rounded-lg bg-red-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-red-700 transition-colors disabled:opacity-50"
          >
            {submitting ? "Menyimpan..." : "Catat Aktivitas"}
          </button>
        </form>
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">
            Riwayat Aktivitas{" "}
            {selectedInstitutionId ? "(Institusi Terpilih)" : "(Semua Institusi)"}
          </h2>
          {selectedInstitutionId && (
            <button
              type="button"
              onClick={() => handleInstitutionFilterChange("")}
              className="text-xs underline"
            >
              Tampilkan semua institusi di proyek ini
            </button>
          )}
        </div>

        {loading ? (
          <p>Memuat riwayat outreach...</p>
        ) : activities.length === 0 ? (
          <p className="rounded border p-4 text-sm text-gray-600">
            Belum ada aktivitas outreach yang tercatat.
          </p>
        ) : (
          <ul className="space-y-3">
            {activities.map((act) => (
              <li
                key={act.id}
                data-testid="outreach-item"
                className="rounded-xl border border-neutral-200 bg-white p-4 shadow-xs space-y-1 text-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold">{act.institution.name}</span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${getOutreachStatusBadgeClass(
                      act.status
                    )}`}
                  >
                    {formatOutreachStatus(act.status)}
                  </span>
                </div>
                {act.note && <p className="text-gray-800">{act.note}</p>}
                <div className="flex flex-wrap gap-4 text-xs text-gray-500 pt-1">
                  <span>Waktu: {formatDateTime(act.occurredAt)}</span>
                  {act.followUpDate && (
                    <span>Follow-up: {formatDate(act.followUpDate)}</span>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
      </main>
    </div>
  );
}
