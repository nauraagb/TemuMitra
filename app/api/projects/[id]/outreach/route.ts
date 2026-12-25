import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { ProjectNotFoundError } from "@/lib/matching/match-service";
import { InstitutionNotFoundError } from "@/lib/favorites/favorite-service";
import {
  createOutreachActivity,
  listProjectOutreach,
} from "@/lib/outreach/outreach-service";
import {
  createOutreachSchema,
  outreachQuerySchema,
} from "@/lib/validation/outreach";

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
  const parsedQuery = outreachQuerySchema.safeParse({
    institutionId:
      request.nextUrl.searchParams.get("institutionId") || undefined,
  });

  if (!parsedQuery.success) {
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
    const data = await listProjectOutreach(
      projectId,
      session.user.organizationId,
      parsedQuery.data.institutionId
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
          message: "Gagal mengambil riwayat outreach.",
        },
      },
      { status: 500 }
    );
  }
}

export async function POST(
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

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "INVALID_JSON",
          message: "Format JSON tidak valid.",
        },
      },
      { status: 400 }
    );
  }

  const parsed = createOutreachSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message:
            parsed.error.issues[0]?.message ||
            "Data aktivitas outreach tidak valid.",
        },
      },
      { status: 400 }
    );
  }

  const { id: projectId } = await params;

  try {
    const activity = await createOutreachActivity(
      projectId,
      session.user.organizationId,
      parsed.data
    );

    return NextResponse.json(
      {
        success: true,
        data: activity,
      },
      { status: 201 }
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

    if (error instanceof InstitutionNotFoundError) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "NOT_FOUND",
            message: "Institusi tidak ditemukan atau tidak aktif.",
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
          message: "Gagal mencatat aktivitas outreach.",
        },
      },
      { status: 500 }
    );
  }
}
