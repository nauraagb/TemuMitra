import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { prisma } from "@/lib/db/prisma";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(
  _request: NextRequest,
  { params }: RouteContext,
) {
  const session = await getServerSession(authOptions);

  if (!session?.user?.organizationId) {
    return NextResponse.json(
      { error: "Kamu harus login terlebih dahulu." },
      { status: 401 }
    );
  }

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