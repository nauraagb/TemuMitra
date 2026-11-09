
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { prisma } from "@/lib/db/prisma";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function DELETE(
  request: Request,
  { params }: RouteContext
) {
  const session = await getServerSession(authOptions);

  if (!session?.user?.organizationId) {
    return NextResponse.json(
      { error: "Unauthorized." },
      { status: 401 }
    );
  }

  const { id } = await params;

  try {
    const result = await prisma.project.deleteMany({
      where: {
        id,
        organizationId: session.user.organizationId,
      },
    });

    if (result.count === 0) {
      return NextResponse.json(
        { error: "Project tidak ditemukan." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      message: "Project berhasil dihapus.",
    });
  } catch {
    return NextResponse.json(
      { error: "Gagal menghapus project." },
      { status: 500 }
    );
  }
}
