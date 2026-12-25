import { OutreachStatus } from "@/app/generated/prisma/client";
import { prisma } from "@/lib/db/prisma";
import { ProjectNotFoundError } from "@/lib/matching/match-service";
import { InstitutionNotFoundError } from "@/lib/favorites/favorite-service";
import { CreateOutreachInput } from "@/lib/validation/outreach";

export class OutreachNotFoundError extends Error {
  constructor(message = "Aktivitas outreach tidak ditemukan.") {
    super(message);
    this.name = "OutreachNotFoundError";
  }
}

export type OutreachStatusCandidate = {
  institutionId: string;
  projectId: string;
  status: OutreachStatus;
  occurredAt: Date;
  createdAt: Date;
};

/**
 * Fungsi murni untuk menentukan status terkini per institusi (dalam satu proyek)
 * berdasarkan urutan konsisten: occurredAt terbaru, lalu createdAt terbaru.
 */
export function computeLatestStatusByInstitution<
  T extends OutreachStatusCandidate,
>(activities: T[]): Record<string, OutreachStatus> {
  const sorted = [...activities].sort((a, b) => {
    const occDiff = b.occurredAt.getTime() - a.occurredAt.getTime();
    if (occDiff !== 0) return occDiff;
    return b.createdAt.getTime() - a.createdAt.getTime();
  });

  const latest: Record<string, OutreachStatus> = {};
  for (const act of sorted) {
    if (!(act.institutionId in latest)) {
      latest[act.institutionId] = act.status;
    }
  }
  return latest;
}

/**
 * Mencatat aktivitas outreach baru (desain append-only).
 * - Memeriksa kepemilikan proyek berdasarkan organizationId dari session.
 * - Memeriksa institusi valid dan berstatus ACTIVE.
 * - Riwayat lama tidak pernah diubah.
 */
export async function createOutreachActivity(
  projectId: string,
  organizationId: string,
  input: CreateOutreachInput
) {
  const [project, institution] = await Promise.all([
    prisma.project.findFirst({
      where: {
        id: projectId,
        organizationId,
      },
      select: { id: true },
    }),
    prisma.institution.findFirst({
      where: {
        id: input.institutionId,
        status: "ACTIVE",
      },
      select: { id: true },
    }),
  ]);

  if (!project) {
    throw new ProjectNotFoundError();
  }

  if (!institution) {
    throw new InstitutionNotFoundError();
  }

  return prisma.outreachActivity.create({
    data: {
      organizationId,
      projectId,
      institutionId: input.institutionId,
      status: input.status,
      note: input.note ? input.note : null,
      followUpDate: input.followUpDate ?? null,
      occurredAt: input.occurredAt ?? new Date(),
    },
    select: {
      id: true,
      organizationId: true,
      projectId: true,
      institutionId: true,
      status: true,
      note: true,
      followUpDate: true,
      occurredAt: true,
      createdAt: true,
      updatedAt: true,
      institution: {
        select: {
          id: true,
          name: true,
          type: true,
          city: true,
          district: true,
        },
      },
    },
  });
}

/**
 * Membaca riwayat outreach suatu proyek (opsional difilter per institutionId),
 * diurutkan konsisten berdasarkan occurredAt DESC lalu createdAt DESC,
 * beserta ringkasan status terkini per institusi.
 */
export async function listProjectOutreach(
  projectId: string,
  organizationId: string,
  institutionId?: string
) {
  const project = await prisma.project.findFirst({
    where: {
      id: projectId,
      organizationId,
    },
    select: { id: true },
  });

  if (!project) {
    throw new ProjectNotFoundError();
  }

  const activities = await prisma.outreachActivity.findMany({
    where: {
      projectId,
      organizationId,
      ...(institutionId ? { institutionId } : {}),
    },
    orderBy: [{ occurredAt: "desc" }, { createdAt: "desc" }],
    select: {
      id: true,
      organizationId: true,
      projectId: true,
      institutionId: true,
      status: true,
      note: true,
      followUpDate: true,
      occurredAt: true,
      createdAt: true,
      updatedAt: true,
      institution: {
        select: {
          id: true,
          name: true,
          type: true,
          city: true,
          district: true,
          status: true,
        },
      },
    },
  });

  const latestStatusByInstitution = computeLatestStatusByInstitution(activities);

  return {
    activities,
    latestStatusByInstitution,
  };
}

/**
 * Mengambil detail satu aktivitas outreach, wajib milik organizationId login (anti-IDOR).
 */
export async function getOutreachActivityById(
  activityId: string,
  organizationId: string
) {
  const activity = await prisma.outreachActivity.findFirst({
    where: {
      id: activityId,
      organizationId,
    },
    select: {
      id: true,
      organizationId: true,
      projectId: true,
      institutionId: true,
      status: true,
      note: true,
      followUpDate: true,
      occurredAt: true,
      createdAt: true,
      updatedAt: true,
      project: {
        select: {
          id: true,
          title: true,
        },
      },
      institution: {
        select: {
          id: true,
          name: true,
          type: true,
          city: true,
          district: true,
        },
      },
    },
  });

  if (!activity) {
    throw new OutreachNotFoundError();
  }

  return activity;
}
