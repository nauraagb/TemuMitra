/* eslint-disable @typescript-eslint/no-explicit-any */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { prisma } from "@/lib/db/prisma";
import { runMatchingForProject } from "@/lib/matching/match-service";
import { NeedCategory, InstitutionStatus } from "@/app/generated/prisma/client";

vi.mock("@/lib/db/prisma", () => ({
  prisma: {
    project: {
      findFirst: vi.fn(),
    },
    institution: {
      findMany: vi.fn(),
    },
    match: {
      upsert: vi.fn(),
    },
    matchFactor: {
      deleteMany: vi.fn(),
      createMany: vi.fn(),
    },
    $transaction: vi.fn(),
  },
}));

describe("match-service (runMatchingForProject)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  const mockProject = {
    id: "proj-1",
    organizationId: "org-1",
    category: NeedCategory.EDUCATION,
    city: "Bogor",
    district: "Bogor Barat",
    startDate: new Date("2026-06-01"),
    endDate: new Date("2026-06-30"),
    budget: 3000000,
    volunteerCount: 5,
    resources: [],
    skills: [],
  };

  const mockActiveInstitutions = [
    {
      id: "inst-1",
      name: "Panti Asuhan A",
      city: "Bogor",
      district: "Bogor Barat",
      status: InstitutionStatus.ACTIVE,
      needs: [
        {
          id: "need-1",
          category: NeedCategory.EDUCATION,
          description: "Belajar",
          estimatedCost: 2000000,
          startDate: new Date("2026-06-05"),
          endDate: new Date("2026-06-25"),
          resources: [],
        },
      ],
    },
    {
      id: "inst-2",
      name: "Panti Asuhan B",
      city: "Bogor",
      district: "Bogor Selatan",
      status: InstitutionStatus.ACTIVE,
      needs: [
        {
          id: "need-2",
          category: NeedCategory.MENTORING,
          description: "Bimbingan",
          estimatedCost: 5000000,
          startDate: new Date("2026-06-10"),
          endDate: new Date("2026-06-20"),
          resources: [],
        },
      ],
    },
  ];

  const mockInteractiveTransaction = async (fn: any) => fn(prisma);

  it("queries only ACTIVE institutions, strictly excluding ARCHIVED institutions", async () => {
    vi.mocked(prisma.project.findFirst).mockResolvedValueOnce(mockProject as any);
    vi.mocked(prisma.institution.findMany).mockResolvedValueOnce(mockActiveInstitutions as any);
    vi.mocked(prisma.match.upsert).mockResolvedValue({ id: "match-1" } as any);
    vi.mocked(prisma.matchFactor.deleteMany).mockResolvedValue({ count: 0 } as any);
    vi.mocked(prisma.matchFactor.createMany).mockResolvedValue({ count: 10 } as any);
    vi.mocked(prisma.$transaction).mockImplementationOnce(mockInteractiveTransaction as any);

    await runMatchingForProject("proj-1", "org-1");

    expect(prisma.institution.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          status: "ACTIVE",
        },
      })
    );
  });

  it("executes database persistence in a single atomic $transaction with upsert", async () => {
    vi.mocked(prisma.project.findFirst).mockResolvedValueOnce(mockProject as any);
    vi.mocked(prisma.institution.findMany).mockResolvedValueOnce(mockActiveInstitutions as any);
    vi.mocked(prisma.match.upsert).mockResolvedValue({ id: "match-1" } as any);
    vi.mocked(prisma.matchFactor.deleteMany).mockResolvedValue({ count: 0 } as any);
    vi.mocked(prisma.matchFactor.createMany).mockResolvedValue({ count: 10 } as any);
    vi.mocked(prisma.$transaction).mockImplementationOnce(mockInteractiveTransaction as any);

    const results = await runMatchingForProject("proj-1", "org-1");

    expect(results).toHaveLength(2);
    expect(prisma.match.upsert).toHaveBeenCalledTimes(2);
    expect(prisma.matchFactor.deleteMany).toHaveBeenCalledTimes(1);
    expect(prisma.matchFactor.createMany).toHaveBeenCalledTimes(1);

    // Verify upsert calls use the composite unique constraint: projectId_institutionId
    expect(prisma.match.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          projectId_institutionId: {
            projectId: "proj-1",
            institutionId: "inst-1",
          },
        },
      })
    );

    // Verify atomic $transaction call
    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
  });

  it("is idempotent: running matching twice produces identical upsert operations without duplicating records", async () => {
    vi.mocked(prisma.project.findFirst).mockResolvedValue(mockProject as any);
    vi.mocked(prisma.institution.findMany).mockResolvedValue(mockActiveInstitutions as any);
    vi.mocked(prisma.match.upsert).mockResolvedValue({ id: "match-1" } as any);
    vi.mocked(prisma.matchFactor.deleteMany).mockResolvedValue({ count: 0 } as any);
    vi.mocked(prisma.matchFactor.createMany).mockResolvedValue({ count: 10 } as any);
    vi.mocked(prisma.$transaction).mockImplementation(mockInteractiveTransaction as any);

    // Run 1
    const run1 = await runMatchingForProject("proj-1", "org-1");
    // Run 2
    const run2 = await runMatchingForProject("proj-1", "org-1");

    expect(run1).toEqual(run2);
    expect(prisma.$transaction).toHaveBeenCalledTimes(2);
  });

  it("throws error when project does not exist or organization mismatch", async () => {
    vi.mocked(prisma.project.findFirst).mockResolvedValueOnce(null);

    await expect(runMatchingForProject("non-existent-proj", "org-1")).rejects.toThrow(
      "Proyek tidak ditemukan"
    );
  });
});
