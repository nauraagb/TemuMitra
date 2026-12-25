import { MatchFactorType, MatchStatus } from "@/app/generated/prisma/client";
import { prisma } from "@/lib/db/prisma";
import { calculateMatchScore, sortMatchResults } from "./calculate-score";
import { FinalMatchResult, ProjectScoringInput, InstitutionScoringInput } from "./types";

export class ProjectNotFoundError extends Error {
  constructor(message = "Proyek tidak ditemukan atau akses ditolak.") {
    super(message);
    this.name = "ProjectNotFoundError";
  }
}

export type SavedMatchItem = {
  id: string;
  projectId: string;
  institutionId: string;
  totalScore: number | null;
  completeness: number;
  status: MatchStatus;
  algorithmVersion: string;
  updatedAt: Date;
  institution: {
    id: string;
    name: string;
    type: string;
    city: string;
    district: string | null;
    status: string;
    source: string;
    checkedAt: Date;
  };
  factors: {
    id: string;
    type: string;
    score: number | null;
    weight: number;
    evidence: string;
  }[];
};

export type GetMatchesOptions = {
  status?: MatchStatus;
  page?: number;
  limit?: number;
};

export type GetMatchesResult = {
  items: SavedMatchItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};

/**
 * Mengambil hasil matching yang sudah tersimpan untuk suatu proyek.
 * - Memeriksa kepemilikan proyek berdasarkan organizationId dari session.
 * - Mengecualikan institusi dengan status ARCHIVED.
 * - Mendukung filter status dan pagination.
 * - Urutan dari backend: totalScore tertinggi (null paling bawah), completeness tertinggi, nama institusi alfabetis.
 */
export async function getMatchesForProject(
  projectId: string,
  organizationId: string,
  options: GetMatchesOptions = {}
): Promise<GetMatchesResult> {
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

  const page = Math.max(1, options.page ?? 1);
  const limit = Math.min(50, Math.max(1, options.limit ?? 10));
  const skip = (page - 1) * limit;

  const where = {
    projectId,
    institution: {
      status: "ACTIVE" as const,
    },
    ...(options.status ? { status: options.status } : {}),
  };

  const [items, total] = await prisma.$transaction([
    prisma.match.findMany({
      where,
      orderBy: [
        { totalScore: { sort: "desc", nulls: "last" } },
        { completeness: "desc" },
        { institution: { name: "asc" } },
      ],
      skip,
      take: limit,
      select: {
        id: true,
        projectId: true,
        institutionId: true,
        totalScore: true,
        completeness: true,
        status: true,
        algorithmVersion: true,
        updatedAt: true,
        institution: {
          select: {
            id: true,
            name: true,
            type: true,
            city: true,
            district: true,
            status: true,
            source: true,
            checkedAt: true,
          },
        },
        factors: {
          select: {
            id: true,
            type: true,
            score: true,
            weight: true,
            evidence: true,
          },
        },
      },
    }),
    prisma.match.count({ where }),
  ]);

  const totalPages = Math.ceil(total / limit);

  return {
    items,
    pagination: {
      page,
      limit,
      total,
      totalPages,
    },
  };
}

/**
 * Menjalankan engine matching untuk suatu proyek terhadap seluruh institusi aktif:
 * - Query bebas N+1 (mengambil project dan institusi aktif dalam query terpisah berindeks)
 * - Institusi ARCHIVED otomatis dikecualikan
 * - Kalkulasi 100% di memori
 * - Penyimpanan atomik dalam satu $transaction dengan upsert pada unique([projectId, institutionId])
 * - Mengembalikan daftar hasil yang sudah diurutkan
 */
export async function runMatchingForProject(
  projectId: string,
  organizationId?: string
): Promise<FinalMatchResult[]> {
  // 1. Ambil data project
  const project = await prisma.project.findFirst({
    where: {
      id: projectId,
      ...(organizationId ? { organizationId } : {}),
    },
    include: {
      resources: true,
      skills: true,
    },
  });

  if (!project) {
    throw new ProjectNotFoundError();
  }

  // 2. Ambil semua institusi aktif beserta needs & resources (1 query bebas N+1)
  const activeInstitutions = await prisma.institution.findMany({
    where: {
      status: "ACTIVE",
    },
    include: {
      needs: {
        include: {
          resources: true,
        },
      },
    },
    orderBy: {
      name: "asc",
    },
  });

  if (activeInstitutions.length === 0) {
    return [];
  }

  const projectInput: ProjectScoringInput = {
    id: project.id,
    category: project.category,
    city: project.city,
    district: project.district,
    startDate: project.startDate,
    endDate: project.endDate,
    budget: project.budget,
    volunteerCount: project.volunteerCount,
    resources: project.resources,
    skills: project.skills,
  };

  // 3. Kalkulasi skor di memori
  const calculatedResults: FinalMatchResult[] = activeInstitutions.map((inst) => {
    const institutionInput: InstitutionScoringInput = {
      id: inst.id,
      name: inst.name,
      city: inst.city,
      district: inst.district,
      status: inst.status,
      needs: inst.needs,
    };

    return calculateMatchScore(projectInput, institutionInput);
  });

  // 4. Urutkan hasil (totalScore DESC -> completeness DESC -> nama ASC)
  const sortedResults = sortMatchResults(calculatedResults);

  // 5. Simpan seluruh hasil secara atomik dalam satu $transaction (bulk factor write + timeout aman untuk remote DB)
  await prisma.$transaction(
    async (tx) => {
      await tx.matchFactor.deleteMany({
        where: {
          match: { projectId },
        },
      });

      const factorRows: {
        matchId: string;
        type: MatchFactorType;
        score: number | null;
        weight: number;
        evidence: string;
      }[] = [];

      for (const result of sortedResults) {
        const savedMatch = await tx.match.upsert({
          where: {
            projectId_institutionId: {
              projectId,
              institutionId: result.institutionId,
            },
          },
          update: {
            totalScore: result.totalScore,
            completeness: result.completeness,
            status: result.status,
            algorithmVersion: result.algorithmVersion,
          },
          create: {
            projectId,
            institutionId: result.institutionId,
            totalScore: result.totalScore,
            completeness: result.completeness,
            status: result.status,
            algorithmVersion: result.algorithmVersion,
          },
          select: { id: true },
        });

        for (const f of result.factors) {
          factorRows.push({
            matchId: savedMatch.id,
            type: f.type,
            score: f.score,
            weight: f.weight,
            evidence: f.evidence,
          });
        }
      }

      if (factorRows.length > 0) {
        await tx.matchFactor.createMany({
          data: factorRows,
        });
      }
    },
    { maxWait: 10000, timeout: 30000 }
  );

  return sortedResults;
}
