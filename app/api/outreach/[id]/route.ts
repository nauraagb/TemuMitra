import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import {
  getOutreachActivityById,
  OutreachNotFoundError,
} from "@/lib/outreach/outreach-service";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(
  _request: NextRequest,
  { params }: RouteContext
) {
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

  const { id: activityId } = await params;

  try {
    const activity = await getOutreachActivityById(
      activityId,
      session.user.organizationId
    );

    return NextResponse.json({
      success: true,
      data: activity,
    });
  } catch (error) {
    if (error instanceof OutreachNotFoundError) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "NOT_FOUND",
            message: "Aktivitas outreach tidak ditemukan.",
          },
        },
        { status: 404 }
      );
    }

    return NextResponse.json(
      {
        success: false,
        error: {
          code: "INTERNAL_ERROR",
          message: "Gagal mengambil detail aktivitas outreach.",
        },
      },
      { status: 500 }
    );
  }
}
