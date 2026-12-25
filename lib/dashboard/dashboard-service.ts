import { OutreachStatus, ProjectStatus } from "@/app/generated/prisma/client";
import { prisma } from "@/lib/db/prisma";

export type OutreachPairCandidate = {
  projectId: string;
  institutionId: string;
  status: OutreachStatus;
  occurredAt: Date;
  createdAt: Date;
};

/**
 * Fungsi murni untuk menghitung jumlah kerja sama yang disetujui (AGREED)
 * berdasarkan STATUS TERKINI tiap pasangan (projectId, institutionId).
 * Urutan status terkini: occurredAt DESC, lalu createdAt DESC.
 */
export function countAgreedFromLatestStatus<T extends OutreachPairCandidate>(
  activities: T[]
): number {
  const sorted = [...activities].sort((a, b) => {
    const occDiff = b.occurredAt.getTime() - a.occurredAt.getTime();
    if (occDiff !== 0) return occDiff;
    return b.createdAt.getTime() - a.createdAt.getTime();
  });

  const latestByPair = new Map<string, OutreachStatus>();
  for (const act of sorted) {
    const key = `${act.projectId}:${act.institutionId}`;
    if (!latestByPair.has(key)) {
      latestByPair.set(key, act.status);
    }
  }

  let agreedCount = 0;
  for (const status of latestByPair.values()) {
    if (status === OutreachStatus.AGREED) {
      agreedCount++;
    }
  }
  return agreedCount;
}

export type DashboardStats = {
  totalProjects: number;
  activeProjects: number;
  totalMatchedInstitutions: number;
  totalOutreach: number;
  agreedPartnerships: number;
  projectsByStatus: Record<ProjectStatus, number>;
  recentOutreach: {
    id: string;
    projectId: string;
    projectTitle: string;
    institutionId: string;
    institutionName: string;
    status: OutreachStatus;
    note: string | null;
    occurredAt: Date;
    followUpDate: Date | null;
  }[];
};

/**
 * Agregasi statistik dashboard organisasi dalam satu service tanpa N+1.
 * Seluruh query difilter berdasarkan organizationId dari session server.
 */
export async function getDashboardStats(
  organizationId: string
): Promise<DashboardStats> {
  const [
    projectGroups,
    matchedInstitutions,
    allOutreachForStatus,
    recentOutreachRows,
  ] = await Promise.all([
    prisma.project.groupBy({
      by: ["status"],
      where: { organizationId },
      _count: { _all: true },
    }),
    prisma.match.findMany({
      where: {
        project: { organizationId },
        institution: { status: "ACTIVE" },
      },
      distinct: ["institutionId"],
      select: { institutionId: true },
    }),
    prisma.outreachActivity.findMany({
      where: { organizationId },
      orderBy: [{ occurredAt: "desc" }, { createdAt: "desc" }],
      select: {
        projectId: true,
        institutionId: true,
        status: true,
        occurredAt: true,
        createdAt: true,
      },
    }),
    prisma.outreachActivity.findMany({
      where: { organizationId },
      orderBy: [{ occurredAt: "desc" }, { createdAt: "desc" }],
      take: 5,
      select: {
        id: true,
        projectId: true,
        institutionId: true,
        status: true,
        note: true,
        occurredAt: true,
        followUpDate: true,
        project: {
          select: { title: true },
        },
        institution: {
          select: { name: true },
        },
      },
    }),
  ]);

  const projectsByStatus: Record<ProjectStatus, number> = {
    DRAFT: 0,
    ACTIVE: 0,
    COMPLETED: 0,
    ARCHIVED: 0,
  };

  let totalProjects = 0;
  for (const group of projectGroups) {
    projectsByStatus[group.status] = group._count._all;
    totalProjects += group._count._all;
  }

  const agreedPartnerships = countAgreedFromLatestStatus(allOutreachForStatus);

  return {
    totalProjects,
    activeProjects: projectsByStatus.ACTIVE,
    totalMatchedInstitutions: matchedInstitutions.length,
    totalOutreach: allOutreachForStatus.length,
    agreedPartnerships,
    projectsByStatus,
    recentOutreach: recentOutreachRows.map((row) => ({
      id: row.id,
      projectId: row.projectId,
      projectTitle: row.project.title,
      institutionId: row.institutionId,
      institutionName: row.institution.name,
      status: row.status,
      note: row.note,
      occurredAt: row.occurredAt,
      followUpDate: row.followUpDate,
    })),
  };
}
