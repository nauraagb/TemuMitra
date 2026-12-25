import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { prisma } from "@/lib/db/prisma";
import { projectSchema } from "@/lib/validation/project";

export async function POST(request: NextRequest) {
    const session = await getServerSession(authOptions);

    if(!session?.user?.organizationId) {
        return NextResponse.json(
            { error: "Silahkan login terlebih dahulu." },
            { status: 401 },
        );
    }

    let body: unknown;

    try {
        body = await request.json();
    } catch {
        return NextResponse.json(
            { error: "format JSON tidak valid" },
            { status: 400 },
        );
    }

    const parsed = projectSchema.safeParse(body);

    if(!parsed.success) {
        return NextResponse.json(
            {
                error: "DATA PROYEK TIDAK VALID.",
                details: parsed.error.flatten(),
            },
            { status: 400 },
        );
    }

    const data = parsed.data;

    try {
    const project = await prisma.project.create({
      data: {
        organizationId: session.user.organizationId,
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
          create: data.resources.map((r) => ({
            type: r.type,
            label: r.label,
            quantity: r.quantity ?? null,
          })),
        },
        skills: {
          create: data.skills.map((name) => ({ name })),
        },
      },
      include: {
        resources: true,
        skills: true,
      },
    });

    return NextResponse.json({ data: project }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Gagal membuat proyek." },
      { status: 500 },
    );
  }
}

export async function GET() {
  const session = await getServerSession(authOptions);

  if (!session?.user?.organizationId) {
    return NextResponse.json(
      { error: "Kamu harus login terlebih dahulu." },
      { status: 401 },
    );
  }

  try {
    const projects = await prisma.project.findMany({
      where: {
        organizationId: session.user.organizationId,
      },
      orderBy: {
        createdAt: "desc",
      },
      include: {
        resources: true,
        skills: true,
      },
    });

    return NextResponse.json({ data: projects });
  } catch {
    return NextResponse.json(
      { error: "Gagal mengambil daftar proyek." },
      { status: 500 },
    );
  }
}