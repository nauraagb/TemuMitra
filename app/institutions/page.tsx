import Link from "next/link";
import { InstitutionType } from "@/app/generated/prisma/client";
import { prisma } from "@/lib/db/prisma";
import { connection } from "next/server";
import { Suspense } from "react";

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
    <main>
      <h1>Direktori Institusi</h1>
      <p>Temukan institusi dan kebutuhan yang dapat didukung oleh program organisasimu.</p>

      <form action="/institutions" method="GET">
        <input
          type="search"
          name="q"
          placeholder="Cari nama, deskripsi, atau lokasi..."
          defaultValue={q}
        />

        <select name="type" defaultValue={validType ?? ""}>
          <option value="">Semua tipe</option>
          {institutionTypes.map((institutionType) => (
            <option key={institutionType} value={institutionType}>
              {institutionType}
            </option>
          ))}
        </select>

        <button type="submit">Cari</button>
      </form>

      <p>{total} institusi ditemukan</p>

      {institutions.length === 0 ? (
        <p>Belum ada institusi yang sesuai dengan pencarian.</p>
      ) : (
        <ul>
          {institutions.map((institution) => (
            <li key={institution.id}>
              <h2>
                <Link href={`/institutions/${institution.id}`}>
                  {institution.name}
                </Link>
              </h2>
              <p>
                {institution.type} · {institution.district}, {institution.city}
              </p>
              <p>{institution.description}</p>

              <h3>Kebutuhan</h3>
              {institution.needs.length === 0 ? (
                <p>Belum ada kebutuhan yang tercatat.</p>
              ) : (
                <ul>
                  {institution.needs.map((need) => (
                    <li key={need.id}>
                      {need.description} — {need.category}
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
      )}

      <nav aria-label="Pagination">
        {page > 1 && <Link href={pageUrl(page - 1)}>Sebelumnya</Link>}
        {" "}
        Halaman {page} dari {Math.max(1, totalPages)}
        {" "}
        {page < totalPages && <Link href={pageUrl(page + 1)}>Berikutnya</Link>}
      </nav>
    </main>
  );
}