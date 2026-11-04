import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { prisma } from "@/lib/db/prisma";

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
    <main>
      <Link href="/institutions">← Kembali ke direktori</Link>

      <h1>{institution.name}</h1>
      <p>
        {institution.type} · {institution.district}, {institution.city}
      </p>

      <p>{institution.description}</p>

      {institution.address && <p>Alamat: {institution.address}</p>}

      <h2>Kebutuhan institusi</h2>

      {institution.needs.length === 0 ? (
        <p>Belum ada kebutuhan yang tercatat.</p>
      ) : (
        <ul>
          {institution.needs.map((need) => (
            <li key={need.id}>
              <h3>{need.description}</h3>
              <p>Kategori: {need.category}</p>

              {need.estimatedCost !== null && (
                <p>
                  Estimasi biaya: Rp
                  {Number(need.estimatedCost).toLocaleString("id-ID")}
                </p>
              )}

              {need.startDate && (
                <p>
                  Mulai: {need.startDate.toLocaleDateString("id-ID")}
                </p>
              )}

              {need.endDate && (
                <p>
                  Selesai: {need.endDate.toLocaleDateString("id-ID")}
                </p>
              )}

              {need.resources.length > 0 && (
                <>
                  <h4>Sumber daya yang dibutuhkan</h4>
                  <ul>
                    {need.resources.map((resource, index) => (
                      <li key={`${need.id}-${index}`}>
                        {resource.label} ({resource.type})
                        {resource.quantity !== null &&
                          ` — ${resource.quantity}`}
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </li>
          ))}
        </ul>
      )}

      <p>
        Sumber data: {institution.source}
      </p>
      <p>
        Terakhir diperiksa:{" "}
        {institution.checkedAt.toLocaleDateString("id-ID")}
      </p>
    </main>
  );
}