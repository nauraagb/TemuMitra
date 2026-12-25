/* eslint-disable @typescript-eslint/no-explicit-any */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";
import { getServerSession } from "next-auth";
import { prisma } from "@/lib/db/prisma";
import {
  GET as getMatches,
  POST as runMatches,
} from "@/app/api/projects/[id]/matches/route";

vi.mock("next-auth", () => ({
  getServerSession: vi.fn(),
}));

vi.mock("@/lib/db/prisma", () => ({
  prisma: {
    project: {
      findFirst: vi.fn(),
    },
    institution: {
      findMany: vi.fn(),
    },
    match: {
      findMany: vi.fn(),
      count: vi.fn(),
      upsert: vi.fn(),
    },
    matchFactor: {
      deleteMany: vi.fn(),
      createMany: vi.fn(),
    },
    $transaction: vi.fn(),
  },
}));

describe("Matches API Routes (/api/projects/[id]/matches)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  const mockSessionOrgA = {
    user: {
      id: "user-a",
      organizationId: "org-A",
      organizationName: "Organisasi A",
    },
  };

  describe("GET /api/projects/[id]/matches", () => {
    it("returns 401 when unauthenticated", async () => {
      vi.mocked(getServerSession).mockResolvedValueOnce(null);

      const request = new NextRequest(
        "http://localhost:3000/api/projects/proj-1/matches"
      );
      const response = await getMatches(request, {
        params: Promise.resolve({ id: "proj-1" }),
      });
      const json = await response.json();

      expect(response.status).toBe(401);
      expect(json.success).toBe(false);
      expect(json.error.code).toBe("UNAUTHORIZED");
    });

    it("returns 404 when Org A tries to read Org B's project matches (IDOR)", async () => {
      vi.mocked(getServerSession).mockResolvedValueOnce(mockSessionOrgA);
      vi.mocked(prisma.project.findFirst).mockResolvedValueOnce(null);

      const request = new NextRequest(
        "http://localhost:3000/api/projects/proj-org-b/matches"
      );
      const response = await getMatches(request, {
        params: Promise.resolve({ id: "proj-org-b" }),
      });
      const json = await response.json();

      expect(response.status).toBe(404);
      expect(json.success).toBe(false);
      expect(json.error.code).toBe("NOT_FOUND");
      expect(prisma.project.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: "proj-org-b", organizationId: "org-A" },
        })
      );
    });

    it("returns 400 when status query filter is invalid", async () => {
      vi.mocked(getServerSession).mockResolvedValueOnce(mockSessionOrgA);

      const request = new NextRequest(
        "http://localhost:3000/api/projects/proj-1/matches?status=INVALID_STATUS"
      );
      const response = await getMatches(request, {
        params: Promise.resolve({ id: "proj-1" }),
      });
      const json = await response.json();

      expect(response.status).toBe(400);
      expect(json.success).toBe(false);
      expect(json.error.code).toBe("VALIDATION_ERROR");
    });

    it("returns empty items list when project has no saved matches yet", async () => {
      vi.mocked(getServerSession).mockResolvedValueOnce(mockSessionOrgA);
      vi.mocked(prisma.project.findFirst).mockResolvedValueOnce({
        id: "proj-1",
      } as any);
      vi.mocked(prisma.$transaction).mockResolvedValueOnce([[], 0] as any);

      const request = new NextRequest(
        "http://localhost:3000/api/projects/proj-1/matches"
      );
      const response = await getMatches(request, {
        params: Promise.resolve({ id: "proj-1" }),
      });
      const json = await response.json();

      expect(response.status).toBe(200);
      expect(json.success).toBe(true);
      expect(json.data.items).toEqual([]);
      expect(json.data.pagination).toEqual({
        page: 1,
        limit: 10,
        total: 0,
        totalPages: 0,
      });
    });

    it("filters out ARCHIVED institutions, supports status filter, and applies backend sorting", async () => {
      vi.mocked(getServerSession).mockResolvedValueOnce(mockSessionOrgA);
      vi.mocked(prisma.project.findFirst).mockResolvedValueOnce({
        id: "proj-1",
      } as any);

      const mockMatches = [
        {
          id: "m-1",
          projectId: "proj-1",
          institutionId: "inst-1",
          totalScore: 0.9,
          completeness: 1.0,
          status: "MATCH",
          algorithmVersion: "1.0.0",
          updatedAt: new Date("2026-12-01T00:00:00.000Z"),
          institution: {
            id: "inst-1",
            name: "Panti Asuhan A",
            type: "ORPHANAGE",
            city: "Kota Bogor",
            district: "Bogor Barat",
            status: "ACTIVE",
            source: "Simulasi",
            checkedAt: new Date("2026-10-01T00:00:00.000Z"),
          },
          factors: [],
        },
      ];

      vi.mocked(prisma.$transaction).mockResolvedValueOnce([
        mockMatches,
        1,
      ] as any);

      const request = new NextRequest(
        "http://localhost:3000/api/projects/proj-1/matches?status=MATCH&page=1&limit=5"
      );
      const response = await getMatches(request, {
        params: Promise.resolve({ id: "proj-1" }),
      });
      const json = await response.json();

      expect(response.status).toBe(200);
      expect(json.success).toBe(true);
      expect(json.data.items).toHaveLength(1);
      expect(json.data.items[0].institution.status).toBe("ACTIVE");

      expect(prisma.match.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            projectId: "proj-1",
            status: "MATCH",
            institution: { status: "ACTIVE" },
          },
          orderBy: [
            { totalScore: { sort: "desc", nulls: "last" } },
            { completeness: "desc" },
            { institution: { name: "asc" } },
          ],
          skip: 0,
          take: 5,
        })
      );
    });
  });

  describe("POST /api/projects/[id]/matches", () => {
    it("returns 401 when unauthenticated", async () => {
      vi.mocked(getServerSession).mockResolvedValueOnce(null);

      const request = new NextRequest(
        "http://localhost:3000/api/projects/proj-1/matches",
        { method: "POST" }
      );
      const response = await runMatches(request, {
        params: Promise.resolve({ id: "proj-1" }),
      });
      const json = await response.json();

      expect(response.status).toBe(401);
      expect(json.success).toBe(false);
      expect(json.error.code).toBe("UNAUTHORIZED");
    });

    it("returns 404 when Org A tries to run matching on Org B's project", async () => {
      vi.mocked(getServerSession).mockResolvedValueOnce(mockSessionOrgA);
      vi.mocked(prisma.project.findFirst).mockResolvedValueOnce(null);

      const request = new NextRequest(
        "http://localhost:3000/api/projects/proj-org-b/matches",
        { method: "POST" }
      );
      const response = await runMatches(request, {
        params: Promise.resolve({ id: "proj-org-b" }),
      });
      const json = await response.json();

      expect(response.status).toBe(404);
      expect(json.success).toBe(false);
      expect(json.error.code).toBe("NOT_FOUND");
    });

    it("runs matching for Org A project and returns saved results in standard format", async () => {
      vi.mocked(getServerSession).mockResolvedValueOnce(mockSessionOrgA);

      // First findFirst in runMatchingForProject
      vi.mocked(prisma.project.findFirst).mockResolvedValueOnce({
        id: "proj-1",
        organizationId: "org-A",
        category: "EDUCATION",
        city: "Kota Bogor",
        district: "Bogor Barat",
        startDate: new Date("2026-06-01"),
        endDate: new Date("2026-06-30"),
        budget: 3000000,
        volunteerCount: 5,
        resources: [],
        skills: [],
      } as any);

      // Active institutions in runMatchingForProject
      vi.mocked(prisma.institution.findMany).mockResolvedValueOnce([
        {
          id: "inst-1",
          name: "Panti Asuhan A",
          city: "Kota Bogor",
          district: "Bogor Barat",
          status: "ACTIVE",
          needs: [
            {
              category: "EDUCATION",
              description: "Bantuan belajar",
              estimatedCost: 2000000,
              startDate: new Date("2026-06-05"),
              endDate: new Date("2026-06-20"),
              resources: [],
            },
          ],
        },
      ] as any);

      vi.mocked(prisma.match.upsert).mockResolvedValue({ id: "m-1" } as any);
      vi.mocked(prisma.matchFactor.deleteMany).mockResolvedValue({ count: 0 } as any);
      vi.mocked(prisma.matchFactor.createMany).mockResolvedValue({ count: 5 } as any);
      // Transaction 1: interactive transaction in runMatchingForProject
      vi.mocked(prisma.$transaction).mockImplementationOnce(async (fn: any) => fn(prisma));

      // Second findFirst in getMatchesForProject
      vi.mocked(prisma.project.findFirst).mockResolvedValueOnce({
        id: "proj-1",
      } as any);

      // Transaction 2: [items, total] in getMatchesForProject
      vi.mocked(prisma.$transaction).mockResolvedValueOnce([
        [
          {
            id: "m-1",
            projectId: "proj-1",
            institutionId: "inst-1",
            totalScore: 1.0,
            completeness: 0.75,
            status: "MATCH",
            algorithmVersion: "1.0.0",
            updatedAt: new Date("2026-12-01T00:00:00.000Z"),
            institution: {
              id: "inst-1",
              name: "Panti Asuhan A",
              type: "ORPHANAGE",
              city: "Kota Bogor",
              district: "Bogor Barat",
              status: "ACTIVE",
              source: "Simulasi",
              checkedAt: new Date("2026-10-01T00:00:00.000Z"),
            },
            factors: [],
          },
        ],
        1,
      ] as any);

      const request = new NextRequest(
        "http://localhost:3000/api/projects/proj-1/matches",
        { method: "POST" }
      );
      const response = await runMatches(request, {
        params: Promise.resolve({ id: "proj-1" }),
      });
      const json = await response.json();

      expect(response.status).toBe(200);
      expect(json.success).toBe(true);
      expect(json.data.matchedCount).toBe(1);
      expect(json.data.items).toHaveLength(1);
      expect(json.data.pagination.total).toBe(1);
    });
  });
});
