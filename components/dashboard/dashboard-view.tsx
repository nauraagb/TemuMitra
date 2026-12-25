import Link from "next/link";
import AppHeader from "@/components/shared/app-header";
import AnimatedMetricNumber from "@/components/dashboard/animated-metric-number";
import {
  formatOutreachStatus,
  getOutreachStatusBadgeClass,
} from "@/lib/utils/labels";
import type { DashboardStats } from "@/lib/dashboard/dashboard-service";

type Props = {
  organizationName: string;
  email: string;
  stats: DashboardStats;
};

function formatDateTime(date: Date): string {
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export default function DashboardView({
  organizationName,
  email,
  stats,
}: Props) {
  return (
    <div className="min-h-screen bg-neutral-50/60">
      <AppHeader active="dashboard" />

      <main className="mx-auto max-w-7xl px-6 sm:px-8 py-8 space-y-8">
        <section className="rounded-2xl bg-gradient-to-r from-red-600 via-red-500/90 to-rose-50 p-6 shadow-md shadow-red-600/15 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
              Selamat datang, {organizationName}!
            </h1>
            <p className="text-sm text-red-50">{email}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/projects/new"
              className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-red-700 transition-colors border border-red-700/20"
            >
              + Buat Proyek Baru
            </Link>
            <Link
              href="/projects"
              className="rounded-lg border border-red-200 bg-white/90 px-4 py-2 text-sm font-semibold text-red-700 hover:bg-white transition-colors"
            >
              Kelola Proyek
            </Link>
            <Link
              href="/institutions"
              className="rounded-lg border border-neutral-200 bg-white/90 px-4 py-2 text-sm font-medium text-neutral-800 hover:bg-white transition-colors"
            >
              Cari Institusi
            </Link>
            <Link
              href="/favorites"
              className="rounded-lg border border-neutral-200 bg-white/90 px-4 py-2 text-sm font-medium text-neutral-800 hover:bg-white transition-colors"
            >
              Favorit
            </Link>
          </div>
        </section>

        <section
          aria-label="Ringkasan Statistik"
          className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-6 px-2 py-2"
        >
          <div className="space-y-1">
            <p className="text-xs font-medium uppercase tracking-wide text-neutral-500">
              Total Proyek
            </p>
            <p className="text-4xl font-bold text-neutral-900">
              <AnimatedMetricNumber value={stats.totalProjects} durationMs={900} />
            </p>
          </div>

          <div className="space-y-1">
            <p className="text-xs font-medium uppercase tracking-wide text-neutral-500">
              Proyek Aktif
            </p>
            <p className="text-4xl font-bold text-red-600">
              <AnimatedMetricNumber value={stats.activeProjects} durationMs={1050} />
            </p>
          </div>

          <div className="space-y-1">
            <p className="text-xs font-medium uppercase tracking-wide text-neutral-500">
              Institusi Ter-match
            </p>
            <p className="text-4xl font-bold text-neutral-900">
              <AnimatedMetricNumber
                value={stats.totalMatchedInstitutions}
                durationMs={1200}
              />
            </p>
          </div>

          <div className="space-y-1">
            <p className="text-xs font-medium uppercase tracking-wide text-neutral-500">
              Total Outreach
            </p>
            <p className="text-4xl font-bold text-neutral-900">
              <AnimatedMetricNumber value={stats.totalOutreach} durationMs={1350} />
            </p>
          </div>

          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
              Kerja Sama Disetujui
            </p>
            <p className="text-4xl font-bold text-emerald-600">
              <AnimatedMetricNumber
                value={stats.agreedPartnerships}
                durationMs={1500}
              />
            </p>
          </div>
        </section>

        <section className="rounded-xl bg-white p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-neutral-900">
              Project Overview
            </h2>
            <Link
              href="/projects"
              className="text-xs font-semibold text-red-600 hover:underline"
            >
              Lihat semua proyek →
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
            <div className="rounded-lg bg-neutral-50 p-3 flex items-center justify-between">
              <span className="text-neutral-600 font-medium">Draf</span>
              <strong className="text-neutral-900">
                {stats.projectsByStatus.DRAFT}
              </strong>
            </div>
            <div className="rounded-lg bg-red-50/70 p-3 flex items-center justify-between">
              <span className="text-red-700 font-medium">Aktif</span>
              <strong className="text-red-700">
                {stats.projectsByStatus.ACTIVE}
              </strong>
            </div>
            <div className="rounded-lg bg-neutral-50 p-3 flex items-center justify-between">
              <span className="text-neutral-600 font-medium">Selesai</span>
              <strong className="text-neutral-900">
                {stats.projectsByStatus.COMPLETED}
              </strong>
            </div>
            <div className="rounded-lg bg-neutral-50 p-3 flex items-center justify-between">
              <span className="text-neutral-600 font-medium">Diarsipkan</span>
              <strong className="text-neutral-900">
                {stats.projectsByStatus.ARCHIVED}
              </strong>
            </div>
          </div>
        </section>

        <section className="rounded-xl bg-white p-5 shadow-sm space-y-3">
          <h2 className="text-base font-semibold text-neutral-900">
            Outreach
          </h2>
          {stats.recentOutreach.length === 0 ? (
            <div className="rounded-lg bg-neutral-50 p-6 text-center space-y-2">
              <p className="text-sm font-medium text-neutral-700">
                Belum ada aktivitas outreach.
              </p>
              <p className="text-xs text-neutral-500">
                Buat proyek lalu jalankan matching untuk mulai menghubungi
                institusi sosial mitra.
              </p>
              <div className="pt-1">
                <Link
                  href="/projects/new"
                  className="inline-block rounded-lg bg-red-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
                >
                  + Buat Proyek Pertama
                </Link>
              </div>
            </div>
          ) : (
            <ul className="divide-y divide-neutral-100 text-sm">
              {stats.recentOutreach.map((item) => (
                <li
                  key={item.id}
                  className="flex flex-wrap items-baseline justify-between gap-2 py-3 first:pt-0 last:pb-0"
                >
                  <div>
                    <Link
                      href={`/projects/${item.projectId}/outreach?institutionId=${item.institutionId}`}
                      className="font-semibold text-neutral-900 hover:text-red-600 underline decoration-red-200"
                    >
                      {item.institutionName}
                    </Link>{" "}
                    <span className="text-xs text-neutral-500">
                      ({item.projectTitle})
                    </span>
                    {item.note && (
                      <p className="text-xs text-neutral-600 mt-0.5">
                        {item.note}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2 text-xs">
                    <span
                      className={`rounded-full px-2.5 py-0.5 font-semibold ${getOutreachStatusBadgeClass(
                        item.status
                      )}`}
                    >
                      {formatOutreachStatus(item.status)}
                    </span>
                    <span className="text-neutral-500">
                      {formatDateTime(item.occurredAt)}
                    </span>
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
