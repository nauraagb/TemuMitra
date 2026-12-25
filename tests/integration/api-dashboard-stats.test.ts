/* eslint-disable @typescript-eslint/no-explicit-any */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { getServerSession } from "next-auth";
import { OutreachStatus, ProjectStatus } from "@/app/generated/prisma/client";
import { prisma } from "@/lib/db/prisma";
import { countAgreedFromLatestStatus } from "@/lib/dashboard/dashboard-service";
import { GET as getDashboardStatsRoute } from "@/app/api/dashboard/stats/route";

vi.mock("next-auth", () => ({
  getServerSession: vi.fn(),
}));

vi.mock("@/lib/db/prisma", () => ({
  prisma: {
    project: {
      groupBy: vi.fn(),
    },
    match: {
      findMany: vi.fn(),
    },
    outreachActivity: {
      findMany: vi.fn(),
    },
  },
}));

describe("Dashboard Stats Logic & API (GET /api/dashboard/stats)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  const sessionOrgA = {
    user: {
      id: "user-a",
      organizationId: "org-A",
      organizationName: "Organisasi A",
    },
  };

  describe("countAgreedFromLatestStatus", () => {
    it("counts AGREED strictly from the latest status per (projectId, institutionId) pair", () => {
      // Pair 1 (p1, i1): AGREED earlier -> later changed to REJECTED => NOT agreed
      // Pair 2 (p1, i2): CONTACTED -> AGREED -> AGREED again => counts as 1 (not 2)
      // Pair 3 (p2, i2): AGREED => counts as 1 (different project)
      const activities = [
        {
          projectId: "p1",
          institutionId: "i1",
          status: OutreachStatus.AGREED,
          occurredAt: new Date("2026-12-01T10:00:00.000Z"),
          createdAt: new Date("2026-12-01T10:00:00.000Z"),
        },
        {
          projectId: "p1",
          institutionId: "i1",
          status: OutreachStatus.REJECTED,
          occurredAt: new Date("2026-12-05T10:00:00.000Z"),
          createdAt: new Date("2026-12-05T10:00:00.000Z"),
        },
        {
          projectId: "p1",
          institutionId: "i2",
          status: OutreachStatus.CONTACTED,
          occurredAt: new Date("2026-12-01T10:00:00.000Z"),
          createdAt: new Date("2026-12-01T10:00:00.000Z"),
        },
        {
          projectId: "p1",
          institutionId: "i2",
          status: OutreachStatus.AGREED,
          occurredAt: new Date("2026-12-03T10:00:00.000Z"),
          createdAt: new Date("2026-12-03T10:00:00.000Z"),
        },
        {
          projectId: "p1",
          institutionId: "i2",
          status: OutreachStatus.AGREED,
          occurredAt: new Date("2026-12-04T10:00:00.000Z"),
          createdAt: new Date("2026-12-04T10:00:00.000Z"),
        },
        {
          projectId: "p2",
          institutionId: "i2",
          status: OutreachStatus.AGREED,
          occurredAt: new Date("2026-12-02T10:00:00.000Z"),
          createdAt: new Date("2026-12-02T10:00:00.000Z"),
        },
      ];

      expect(countAgreedFromLatestStatus(activities)).toBe(2);
    });

    it("returns 0 when there are no activities", () => {
      expect(countAgreedFromLatestStatus([])).toBe(0);
    });
  });

  describe("GET /api/dashboard/stats", () => {
    it("returns 401 when unauthenticated", async () => {
      vi.mocked(getServerSession).mockResolvedValueOnce(null);

      const res = await getDashboardStatsRoute();
      const json = await res.json();

      expect(res.status).toBe(401);
      expect(json.success).toBe(false);
      expect(json.error.code).toBe("UNAUTHORIZED");
    });

    it("handles empty data gracefully with all zero counters", async () => {
      vi.mocked(getServerSession).mockResolvedValueOnce(sessionOrgA);
      vi.mocked(prisma.project.groupBy).mockResolvedValueOnce([] as any);
      vi.mocked(prisma.match.findMany).mockResolvedValueOnce([] as any);
      vi.mocked(prisma.outreachActivity.findMany)
        .mockResolvedValueOnce([] as any)
        .mockResolvedValueOnce([] as any);

      const res = await getDashboardStatsRoute();
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.success).toBe(true);
      expect(json.data).toEqual({
        totalProjects: 0,
        activeProjects: 0,
        totalMatchedInstitutions: 0,
        totalOutreach: 0,
        agreedPartnerships: 0,
        projectsByStatus: {
          DRAFT: 0,
          ACTIVE: 0,
          COMPLETED: 0,
          ARCHIVED: 0,
        },
        recentOutreach: [],
      });
    });

    it("aggregates metrics accurately and filters every query strictly by organizationId", async () => {
      vi.mocked(getServerSession).mockResolvedValueOnce(sessionOrgA);
      vi.mocked(prisma.project.groupBy).mockResolvedValueOnce([
        { status: ProjectStatus.DRAFT, _count: { _all: 2 } },
        { status: ProjectStatus.ACTIVE, _count: { _all: 3 } },
        { status: ProjectStatus.COMPLETED, _count: { _all: 1 } },
      ] as any);
      vi.mocked(prisma.match.findMany).mockResolvedValueOnce([
        { institutionId: "inst-1" },
        { institutionId: "inst-2" },
      ] as any);
      vi.mocked(prisma.outreachActivity.findMany)
        .mockResolvedValueOnce([
          {
            projectId: "p1",
            institutionId: "inst-1",
            status: OutreachStatus.AGREED,
            occurredAt: new Date("2026-12-10T00:00:00.000Z"),
            createdAt: new Date("2026-12-10T00:00:00.000Z"),
          },
          {
            projectId: "p1",
            institutionId: "inst-1",
            status: OutreachStatus.CONTACTED,
            occurredAt: new Date("2026-12-08T00:00:00.000Z"),
            createdAt: new Date("2026-12-08T00:00:00.000Z"),
          },
        ] as any)
        .mockResolvedValueOnce([
          {
            id: "out-2",
            projectId: "p1",
            institutionId: "inst-1",
            status: OutreachStatus.AGREED,
            note: "Disetujui pengurus",
            occurredAt: new Date("2026-12-10T00:00:00.000Z"),
            followUpDate: null,
            project: { title: "Proker Literasi" },
            institution: { name: "Panti Asuhan A" },
          },
        ] as any);

      const res = await getDashboardStatsRoute();
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.success).toBe(true);
      expect(json.data.totalProjects).toBe(6);
      expect(json.data.activeProjects).toBe(3);
      expect(json.data.totalMatchedInstitutions).toBe(2);
      expect(json.data.totalOutreach).toBe(2);
      expect(json.data.agreedPartnerships).toBe(1);
      expect(json.data.recentOutreach).toHaveLength(1);
      expect(json.data.recentOutreach[0].institutionName).toBe("Panti Asuhan A");

      // Verify strict organization isolation across all queries
      expect(prisma.project.groupBy).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { organizationId: "org-A" },
        })
      );
      expect(prisma.match.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            project: { organizationId: "org-A" },
            institution: { status: "ACTIVE" },
          },
        })
      );
      expect(prisma.outreachActivity.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { organizationId: "org-A" },
        })
      );
    });
  });
});
