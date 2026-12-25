import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { prisma } from "@/lib/db/prisma";
import { onboardingSchema } from "@/lib/validation/auth";

export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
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

  const parsed = onboardingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message:
            parsed.error.issues[0]?.message ||
            "Data profil organisasi tidak valid.",
        },
      },
      { status: 400 }
    );
  }

  try {
    const existing = await prisma.studentOrganization.findUnique({
      where: { userId: session.user.id },
      select: { id: true },
    });

    if (existing) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "ALREADY_EXISTS",
            message: "Profil organisasi sudah terdaftar untuk akun ini.",
          },
        },
        { status: 409 }
      );
    }

    const organization = await prisma.studentOrganization.create({
      data: {
        userId: session.user.id,
        name: parsed.data.organizationName,
        description: parsed.data.description || null,
        city: parsed.data.city,
        district: parsed.data.district || null,
      },
      select: {
        id: true,
        name: true,
        city: true,
        district: true,
      },
    });

    return NextResponse.json(
      {
        success: true,
        data: organization,
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "INTERNAL_ERROR",
          message: "Gagal menyimpan profil organisasi.",
        },
      },
      { status: 500 }
    );
  }
}
