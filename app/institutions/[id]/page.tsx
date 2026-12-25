import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { prisma } from "@/lib/db/prisma";
import DataQualityBadge from "@/components/institutions/data-quality-badge";
import AppHeader from "@/components/shared/app-header";

type PageProps = {
    params: Promise<{ id: string}>;


};

export default function InstitutionDetailPage({ params }: PageProps) {
    return (
        <Suspense fallback={<p>Memuat detail institusi...</p>}>
            <InstitutionDetail params={params} />
        </Suspense>
    );
}

async function InstitutionDetail({ params }: PageProps) {
    await connection();

    const { id } = await params;

    const institution = await prisma.institution.findFirst({
        where: {
      id,
      status: "ACTIVE",
    },
    select: {
      id: true,
      name: true,
      type: true,
      description: true,
      city: true,
      district: true,
      address: true,
      source: true,
      checkedAt: true,
      needs: {
        select: {
          id: true,
          description: true,
          category: true,
          estimatedCost: true,
          startDate: true,
          endDate: true,
          resources: {
            select: {
              type: true,
              label: true,
              quantity: true,
            },
          },
        },
      },
    },
    });

    if (!institution) notFound();

  return (
    <div className="min-h-screen bg-neutral-50/60">
      <AppHeader active="institutions" />

      <main className="mx-auto max-w-7xl px-6 sm:px-8 py-8 space-y-6">
        <div className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-xs space-y-3">
          <Link
            href="/institutions"
            className="text-xs font-medium text-red-600 hover:underline"
          >
            ← Kembali ke direktori
          </Link>

          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h1 className="text-2xl font-bold text-neutral-900">
                {institution.name}
              </h1>
              <p className="text-sm text-neutral-600 mt-0.5">
                {institution.type} · {institution.district}, {institution.city}
              </p>
            </div>
            <span className="rounded-full border border-red-200 bg-red-50 px-3 py-1 text-xs font-semibold text-red-700">
              {institution.type}
            </span>
          </div>

          <p className="text-sm text-neutral-800">{institution.description}</p>
          {institution.address && (
            <p className="text-xs text-neutral-600">
              <strong>Alamat:</strong> {institution.address}
            </p>
          )}

          <DataQualityBadge
            source={institution.source}
            checkedAt={institution.checkedAt}
          />
        </div>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-neutral-900">
            Kebutuhan institusi
          </h2>

          {institution.needs.length === 0 ? (
            <p className="rounded-xl border border-neutral-200 bg-white p-5 text-sm text-neutral-600">
              Belum ada kebutuhan yang tercatat.
            </p>
          ) : (
            <ul className="space-y-3">
              {institution.needs.map((need) => (
                <li
                  key={need.id}
                  className="rounded-xl border border-neutral-200 bg-white p-5 shadow-xs space-y-2 text-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-semibold text-neutral-900">
                      {need.description}
                    </h3>
                    <span className="rounded-full bg-red-50 border border-red-200 px-2.5 py-0.5 text-xs font-semibold text-red-700">
                      {need.category}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-4 text-xs text-neutral-600">
                    {need.estimatedCost !== null && (
                      <span>
                        Estimasi biaya:{" "}
                        <strong className="text-neutral-900">
                          Rp{Number(need.estimatedCost).toLocaleString("id-ID")}
                        </strong>
                      </span>
                    )}
                    {need.startDate && (
                      <span>
                        Mulai: {need.startDate.toLocaleDateString("id-ID")}
                      </span>
                    )}
                    {need.endDate && (
                      <span>
                        Selesai: {need.endDate.toLocaleDateString("id-ID")}
                      </span>
                    )}
                  </div>

                  {need.resources.length > 0 && (
                    <div className="pt-2 border-t border-neutral-100">
                      <h4 className="text-xs font-semibold text-neutral-700 mb-1">
                        Sumber daya yang dibutuhkan
                      </h4>
                      <ul className="space-y-1 text-xs text-neutral-700">
                        {need.resources.map((resource, index) => (
                          <li key={`${need.id}-${index}`}>
                            • {resource.label} ({resource.type})
                            {resource.quantity !== null &&
                              `: ${resource.quantity}`}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </div>
  );
}