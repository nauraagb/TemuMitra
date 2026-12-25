import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import {
  getMatchesForProject,
  ProjectNotFoundError,
  runMatchingForProject,
} from "@/lib/matching/match-service";
import { matchQuerySchema } from "@/lib/validation/match";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(
  request: NextRequest,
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

  const { id: projectId } = await params;
  const searchParams = request.nextUrl.searchParams;

  const rawQuery = {
    status: searchParams.get("status") || undefined,
    page: searchParams.get("page") || undefined,
    limit: searchParams.get("limit") || undefined,
  };

  const parsed = matchQuerySchema.safeParse(rawQuery);

  if (!parsed.success) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "Parameter query tidak valid.",
        },
      },
      { status: 400 }
    );
  }

  try {
    const data = await getMatchesForProject(
      projectId,
      session.user.organizationId,
      parsed.data
    );

    return NextResponse.json({
      success: true,
      data,
    });
  } catch (error) {
    if (error instanceof ProjectNotFoundError) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "NOT_FOUND",
            message: "Proyek tidak ditemukan.",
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
          message: "Gagal mengambil hasil matching.",
        },
      },
      { status: 500 }
    );
  }
}

export async function POST(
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

  const { id: projectId } = await params;

  try {
    const calculated = await runMatchingForProject(
      projectId,
      session.user.organizationId
    );

    const saved = await getMatchesForProject(
      projectId,
      session.user.organizationId,
      { page: 1, limit: 10 }
    );

    return NextResponse.json(
      {
        success: true,
        data: {
          matchedCount: calculated.length,
          ...saved,
        },
      },
      { status: 200 }
    );
  } catch (error) {
    if (error instanceof ProjectNotFoundError) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "NOT_FOUND",
            message: "Proyek tidak ditemukan.",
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
          message: "Gagal menjalankan matching untuk proyek ini.",
        },
      },
      { status: 500 }
    );
  }
}
