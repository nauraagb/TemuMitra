import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import {
  addFavorite,
  InstitutionNotFoundError,
  removeFavorite,
} from "@/lib/favorites/favorite-service";

type RouteContext = {
  params: Promise<{ id: string }>;
};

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

  const { id: institutionId } = await params;

  try {
    const favorite = await addFavorite(
      session.user.organizationId,
      institutionId
    );

    return NextResponse.json({
      success: true,
      data: favorite,
    });
  } catch (error) {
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
          message: "Gagal menyimpan institusi favorit.",
        },
      },
      { status: 500 }
    );
  }
}

export async function DELETE(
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

  const { id: institutionId } = await params;

  try {
    const result = await removeFavorite(
      session.user.organizationId,
      institutionId
    );

    return NextResponse.json({
      success: true,
      data: result,
    });
  } catch {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "INTERNAL_ERROR",
          message: "Gagal menghapus institusi favorit.",
        },
      },
      { status: 500 }
    );
  }
}
