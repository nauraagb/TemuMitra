import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { prisma } from "@/lib/db/prisma";
import { projectSchema } from "@/lib/validation/project";


type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(
  request: Request,
  { params }: RouteContext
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
    const project = await prisma.project.findFirst({
      where: {
        id,
        organizationId: session.user.organizationId,
      },
      include: {
        resources: true,
        skills: true,
      },
    });

    if (!project) {
      return NextResponse.json(
        { error: "Proyek tidak ditemukan." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      data: project,
      project,
    });
  } catch {
    return NextResponse.json(
      { error: "Gagal mengambil data proyek." },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: Request,
  { params }: RouteContext
) {
  const session = await getServerSession(authOptions);

  if (!session?.user?.organizationId) {
    return NextResponse.json(
      { error: "Kamu harus login terlebih dahulu." },
      { status: 401 }
    );
  }

  const { id } = await params;

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Format JSON tidak valid." },
      { status: 400 }
    );
  }

  const parsed = projectSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Data proyek tidak valid.",
        details: parsed.error.flatten(),
      },
      { status: 400 }
    );
  }

  const data = parsed.data;

  try {
    const existingProject = await prisma.project.findFirst({
      where: {
        id,
        organizationId: session.user.organizationId,
      },
    });

    if (!existingProject) {
      return NextResponse.json(
        { error: "Proyek tidak ditemukan." },
        { status: 404 }
      );
    }

    const project = await prisma.project.update({
      where: { id },
      data: {
        title: data.title,
        description: data.description,
        objective: data.objective,
        beneficiaries: data.beneficiaries,
        category: data.category,
        ...(data.status ? { status: data.status } : {}),
        city: data.city,
        district: data.district ?? null,
        startDate: data.startDate ?? null,
        endDate: data.endDate ?? null,
        budget: data.budget ?? null,
        volunteerCount: data.volunteerCount ?? null,

        resources: {
          deleteMany: {},
          create: data.resources.map((r) => ({
            type: r.type,
            label: r.label,
            quantity: r.quantity ?? null,
          })),
        },

        skills: {
          deleteMany: {},
          create: data.skills.map((name) => ({ name })),
        },
      },
      include: {
        resources: true,
        skills: true,
      },
    });

    return NextResponse.json({
      message: "Proyek berhasil diperbarui.",
      data: project,
      project,
    });
  } catch {
    return NextResponse.json(
      { error: "Gagal memperbarui proyek." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  { params }: RouteContext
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
    const existingProject = await prisma.project.findFirst({
      where: {
        id,
        organizationId: session.user.organizationId,
      },
      include: {
        outreachActivities: {
          select: { id: true },
          take: 1,
        },
      },
    });

    if (!existingProject) {
      return NextResponse.json(
        { error: "Proyek tidak ditemukan." },
        { status: 404 }
      );
    }

    if (existingProject.outreachActivities.length > 0) {
      return NextResponse.json(
        { error: "Proyek tidak dapat dihapus karena memiliki riwayat outreach." },
        { status: 400 }
      );
    }

    await prisma.project.delete({
      where: { id },
    });

    return NextResponse.json({
      message: "Proyek berhasil dihapus.",
    });
  } catch {
    return NextResponse.json(
      { error: "Gagal menghapus proyek." },
      { status: 500 }
    );
  }
}

