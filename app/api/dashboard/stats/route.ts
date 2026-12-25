import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { getDashboardStats } from "@/lib/dashboard/dashboard-service";

export async function GET() {
  const session = await getServerSession(authOptions);

  if (!session?.user?.organizationId) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "UNAUTHORIZED",
          message: "Kamu harus login terlebih dahulu.",
        },
      },
      { status: 401 }
    );
  }

  try {
    const stats = await getDashboardStats(session.user.organizationId);

    return NextResponse.json({
      success: true,
      data: stats,
    });
  } catch {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "INTERNAL_ERROR",
          message: "Gagal memuat statistik dashboard.",
        },
      },
      { status: 500 }
    );
  }
}
