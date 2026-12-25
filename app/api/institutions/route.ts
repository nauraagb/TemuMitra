import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { InstitutionType } from "@/app/generated/prisma/client";
import { prisma } from "@/lib/db/prisma";

const institutionTypes = Object.values(InstitutionType);

export async function GET(request: NextRequest) {
    const session = await getServerSession(authOptions);

    if (!session?.user?.organizationId) {
        return NextResponse.json(
            { error: "Kamu harus login terlebih dahulu." },
            { status: 401 }
        );
    }

    const params = request.nextUrl.searchParams;

    const q = params.get("q")?.trim();
    const type = params.get("type");
    const city = params.get("city")?.trim();

    const page = Math.max(1, Number(params.get("page")) || 1);
    const requestedLimit = Number(params.get("limit")) || 12;
    const limit = Math.min(50, Math.max(1, requestedLimit));

    if (type && !institutionTypes.includes(type as InstitutionType)) {
        return NextResponse.json(
            {error: "Filter type tidak valid."},
            {status: 400},

        );
    }

    const where = {
    status: "ACTIVE" as const,
    ...(type ? { type: type as InstitutionType } : {}),
    ...(city ? { city: { contains: city, mode: "insensitive" as const } } : {}),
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

   try {
    const [institutions, total] = await prisma.$transaction([
      prisma.institution.findMany({
        where,
        orderBy: [{ name: "asc" }],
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
      }),
      prisma.institution.count({ where }),
    ]);

    return NextResponse.json({
      data: institutions,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  }    catch (error) {
    console.error("GET /api/institutions failed:", error);

    return NextResponse.json(
      { error: "Gagal mengambil data institusi." },
      { status: 500 },
    );
  }
}