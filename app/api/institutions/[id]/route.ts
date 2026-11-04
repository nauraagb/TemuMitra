import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(
  _request: NextRequest,
  { params }: RouteContext,
) {
  const { id } = await params;

  try {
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

    if (!institution) {
      return NextResponse.json(
        { error: "Institusi tidak ditemukan." },
        { status: 404 },
      );
    }

    return NextResponse.json({ data: institution });
  } catch {
    return NextResponse.json(
      { error: "Gagal mengambil detail institusi." },
      { status: 500 },
    );
  }
}