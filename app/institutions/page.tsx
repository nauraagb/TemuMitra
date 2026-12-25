import Link from "next/link";
import { InstitutionType } from "@/app/generated/prisma/client";
import { prisma } from "@/lib/db/prisma";
import { connection } from "next/server";
import { Suspense } from "react";
import {
  cleanSourceText,
  VerifiedCheckmark,
} from "@/components/institutions/data-quality-badge";
import {
  formatCheckedDate,
  isStale,
  STALE_THRESHOLD_DAYS,
} from "@/lib/utils/freshness";
import AppHeader from "@/components/shared/app-header";

type InstitutionsPageProps = {
    searchParams: Promise<{
        q?: string;
        type?: string;
        page?: string;
    }>;
};

const institutionTypes = Object.values(InstitutionType);

export default function InstitutionsPage({
    searchParams,
}: InstitutionsPageProps) {
     return (
    <Suspense fallback={<p>Memuat direktori institusi...</p>}>
      <InstitutionsContent searchParams={searchParams} />
    </Suspense>
  );
}
async function InstitutionsContent({
    searchParams,
}: InstitutionsPageProps) {
    await connection();
    const params = await searchParams;

    const q = params.q?.trim() ?? "";
    const type = params.type;
    const page = Math.max(1, Number(params.page) || 1);
    const limit = 12;

    const validType = 
        type && institutionTypes.includes(type as InstitutionType)
        ? (type as InstitutionType)
        : undefined;
    
    const where = {
       status: "ACTIVE" as const,
    ...(validType ? { type: validType } : {}),
    ...(q
      ? {
          OR: [
            { name: { contains: q, mode: "insensitive" as const } },
            { description: { contains: q, mode: "insensitive" as const } },
            { city: { contains: q, mode: "insensitive" as const } },
            { district: { contains: q, mode: "insensitive" as const } },
          ],
        }
      : {}), 
    };  

    const [institutions, total] = await prisma.$transaction([
    prisma.institution.findMany({
      where,
      orderBy: { name: "asc" },
      skip: (page - 1) * limit,
      take: limit,
      select: {
        id: true,
        name: true,
        type: true,
        description: true,
        city: true,
        district: true,
        source: true,
        checkedAt: true,
        needs: {
          select: {
            id: true,
            description: true,
            category: true,
            estimatedCost: true,
          },
        },
      },
    }),
    prisma.institution.count({ where }),
  ]);

  const totalPages = Math.ceil(total / limit);

  function pageUrl(nextPage: number) {
    const nextParams = new URLSearchParams();

    if (q) nextParams.set("q", q);
    if (validType) nextParams.set("type", validType);
    nextParams.set("page", String(nextPage));

    return `/institutions?${nextParams.toString()}`;
  }

  return (
    <div className="min-h-screen bg-white">
      <AppHeader active="institutions" />

      <main className="mx-auto max-w-7xl px-6 sm:px-8 py-8 space-y-6">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold text-neutral-900">
            Direktori Institusi
          </h1>
          <p className="text-sm text-neutral-600">
            Temukan institusi sosial dan kebutuhan yang dapat didukung oleh
            program organisasimu.
          </p>
        </div>

        <form
          action="/institutions"
          method="GET"
          className="rounded-xl border border-neutral-200 bg-white p-4 shadow-xs flex flex-wrap gap-3"
        >
          <input
            type="search"
            name="q"
            placeholder="Cari nama, deskripsi, atau lokasi..."
            defaultValue={q}
            className="flex-1 min-w-[200px] rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-500/20"
          />

          <select
            name="type"
            defaultValue={validType ?? ""}
            className="rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 focus:border-red-500 focus:outline-none"
          >
            <option value="">Semua tipe</option>
            {institutionTypes.map((institutionType) => (
              <option key={institutionType} value={institutionType}>
                {institutionType}
              </option>
            ))}
          </select>

          <button
            type="submit"
            className="rounded-lg bg-red-600 px-5 py-2 text-sm font-semibold text-white hover:bg-red-700 transition-colors"
          >
            Cari
          </button>
        </form>

        <p className="text-sm text-neutral-600">
          <strong className="text-neutral-900">{total}</strong> institusi
          ditemukan
        </p>

        {institutions.length === 0 ? (
          <p className="py-8 text-center text-sm text-neutral-600">
            Belum ada institusi yang sesuai dengan pencarian.
          </p>
        ) : (
          <ul className="divide-y divide-neutral-200 border-t border-neutral-200">
            {institutions.map((institution) => {
              const verified = !Number.isNaN(institution.checkedAt.getTime());
              const stale = isStale(institution.checkedAt);

              return (
                <li
                  key={institution.id}
                  className="py-5 space-y-1.5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <h2 className="text-lg font-semibold text-neutral-900">
                          <Link
                            href={`/institutions/${institution.id}`}
                            className="hover:text-red-600 hover:underline"
                          >
                            {institution.name}
                          </Link>
                        </h2>
                        <VerifiedCheckmark verified={verified} />
                      </div>
                      <p className="text-xs text-neutral-500">
                        {institution.type} · {institution.district},{" "}
                        {institution.city}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {stale && (
                        <span
                          data-testid="stale-warning"
                          className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-900"
                        >
                          Data usang (&gt;{STALE_THRESHOLD_DAYS} hari)
                        </span>
                      )}
                      <span className="rounded-full bg-neutral-100 px-2.5 py-0.5 text-[11px] font-medium text-neutral-600">
                        Data Simulasi
                      </span>
                    </div>
                  </div>

                  <p className="text-sm text-neutral-700 leading-relaxed">
                    {institution.description}
                  </p>

                  {institution.needs.length > 0 && (
                    <div className="pt-1 flex flex-wrap items-center gap-2 text-xs text-neutral-700">
                      <span className="font-semibold text-red-700">
                        Kebutuhan:
                      </span>
                      {institution.needs.map((need) => (
                        <span key={need.id} className="text-neutral-700">
                          {need.description}{" "}
                          <span className="font-semibold text-neutral-900">
                            ({need.category})
                          </span>
                        </span>
                      ))}
                    </div>
                  )}

                  <p className="text-xs text-neutral-400 pt-0.5">
                    Sumber: {cleanSourceText(institution.source)} · Diperiksa:{" "}
                    {formatCheckedDate(institution.checkedAt)}
                  </p>
                </li>
              );
            })}
          </ul>
        )}

        <nav
          aria-label="Pagination"
          className="flex items-center justify-center gap-4 text-sm pt-2"
        >
          {page > 1 && (
            <Link
              href={pageUrl(page - 1)}
              className="rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-neutral-700 hover:bg-neutral-50"
            >
              Sebelumnya
            </Link>
          )}
          <span className="text-neutral-600">
            Halaman {page} dari {Math.max(1, totalPages)}
          </span>
          {page < totalPages && (
            <Link
              href={pageUrl(page + 1)}
              className="rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-neutral-700 hover:bg-neutral-50"
            >
              Berikutnya
            </Link>
          )}
        </nav>
      </main>
    </div>
  );
}