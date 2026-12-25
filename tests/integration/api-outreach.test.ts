/* eslint-disable @typescript-eslint/no-explicit-any */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";
import { getServerSession } from "next-auth";
import { OutreachStatus } from "@/app/generated/prisma/client";
import { prisma } from "@/lib/db/prisma";
import { computeLatestStatusByInstitution } from "@/lib/outreach/outreach-service";
import {
  GET as getProjectOutreach,
  POST as createProjectOutreach,
} from "@/app/api/projects/[id]/outreach/route";
import { GET as getOutreachById } from "@/app/api/outreach/[id]/route";

vi.mock("next-auth", () => ({
  getServerSession: vi.fn(),
}));

vi.mock("@/lib/db/prisma", () => ({
  prisma: {
    project: {
      findFirst: vi.fn(),
    },
    institution: {
      findFirst: vi.fn(),
    },
    outreachActivity: {
      create: vi.fn(),
      findMany: vi.fn(),
      findFirst: vi.fn(),
    },
  },
}));

describe("Outreach Logic & API Routes", () => {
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

  describe("computeLatestStatusByInstitution (append-only latest status)", () => {
    it("determines latest status by occurredAt DESC, then createdAt DESC", () => {
      const activities = [
        {
          projectId: "proj-1",
          institutionId: "inst-1",
          status: OutreachStatus.PLANNED,
          occurredAt: new Date("2026-12-01T10:00:00.000Z"),
          createdAt: new Date("2026-12-01T10:00:00.000Z"),
        },
        {
          projectId: "proj-1",
          institutionId: "inst-1",
          status: OutreachStatus.CONTACTED,
          occurredAt: new Date("2026-12-05T10:00:00.000Z"),
          createdAt: new Date("2026-12-05T10:00:00.000Z"),
        },
        {
          // Same occurredAt as CONTACTED, but newer createdAt -> should win!
          projectId: "proj-1",
          institutionId: "inst-1",
          status: OutreachStatus.DISCUSSING,
          occurredAt: new Date("2026-12-05T10:00:00.000Z"),
          createdAt: new Date("2026-12-05T10:05:00.000Z"),
        },
        {
          // Older occurredAt even though recorded later -> should NOT overwrite newer occurredAt
          projectId: "proj-1",
          institutionId: "inst-1",
          status: OutreachStatus.NOT_CONTACTED,
          occurredAt: new Date("2026-11-20T10:00:00.000Z"),
          createdAt: new Date("2026-12-10T10:00:00.000Z"),
        },
        {
          projectId: "proj-1",
          institutionId: "inst-2",
          status: OutreachStatus.AGREED,
          occurredAt: new Date("2026-12-03T10:00:00.000Z"),
          createdAt: new Date("2026-12-03T10:00:00.000Z"),
        },
      ];

      const latest = computeLatestStatusByInstitution(activities);

      expect(latest["inst-1"]).toBe(OutreachStatus.DISCUSSING);
      expect(latest["inst-2"]).toBe(OutreachStatus.AGREED);
    });
  });

  describe("POST /api/projects/[id]/outreach", () => {
    it("returns 401 when unauthenticated", async () => {
      vi.mocked(getServerSession).mockResolvedValueOnce(null);

      const req = new NextRequest(
        "http://localhost:3000/api/projects/proj-1/outreach",
        {
          method: "POST",
          body: JSON.stringify({
            institutionId: "inst-1",
            status: "CONTACTED",
          }),
        }
      );
      const res = await createProjectOutreach(req, {
        params: Promise.resolve({ id: "proj-1" }),
      });

      expect(res.status).toBe(401);
    });

    it("rejects invalid status enum, overly long note, and invalid followUpDate", async () => {
      vi.mocked(getServerSession).mockResolvedValue(mockSessionOrgA);

      // 1. Invalid enum
      const reqEnum = new NextRequest(
        "http://localhost:3000/api/projects/proj-1/outreach",
        {
          method: "POST",
          body: JSON.stringify({
            institutionId: "inst-1",
            status: "INVALID_ENUM",
          }),
        }
      );
      const resEnum = await createProjectOutreach(reqEnum, {
        params: Promise.resolve({ id: "proj-1" }),
      });
      expect(resEnum.status).toBe(400);

      // 2. Note > 1000 chars
      const reqLongNote = new NextRequest(
        "http://localhost:3000/api/projects/proj-1/outreach",
        {
          method: "POST",
          body: JSON.stringify({
            institutionId: "inst-1",
            status: "CONTACTED",
            note: "a".repeat(1001),
          }),
        }
      );
      const resLongNote = await createProjectOutreach(reqLongNote, {
        params: Promise.resolve({ id: "proj-1" }),
      });
      expect(resLongNote.status).toBe(400);

      // 3. Invalid followUpDate
      const reqBadDate = new NextRequest(
        "http://localhost:3000/api/projects/proj-1/outreach",
        {
          method: "POST",
          body: JSON.stringify({
            institutionId: "inst-1",
            status: "CONTACTED",
            followUpDate: "not-a-date",
          }),
        }
      );
      const resBadDate = await createProjectOutreach(reqBadDate, {
        params: Promise.resolve({ id: "proj-1" }),
      });
      expect(resBadDate.status).toBe(400);
    });

    it("returns 404 when Org A tries to post outreach to Org B's project (IDOR)", async () => {
      vi.mocked(getServerSession).mockResolvedValueOnce(mockSessionOrgA);
      vi.mocked(prisma.project.findFirst).mockResolvedValueOnce(null);
      vi.mocked(prisma.institution.findFirst).mockResolvedValueOnce({
        id: "inst-1",
      } as any);

      const req = new NextRequest(
        "http://localhost:3000/api/projects/proj-org-b/outreach",
        {
          method: "POST",
          body: JSON.stringify({
            institutionId: "inst-1",
            status: "CONTACTED",
          }),
        }
      );
      const res = await createProjectOutreach(req, {
        params: Promise.resolve({ id: "proj-org-b" }),
      });

      expect(res.status).toBe(404);
      expect(prisma.outreachActivity.create).not.toHaveBeenCalled();
    });

    it("returns 404 when institution is ARCHIVED or missing", async () => {
      vi.mocked(getServerSession).mockResolvedValueOnce(mockSessionOrgA);
      vi.mocked(prisma.project.findFirst).mockResolvedValueOnce({
        id: "proj-1",
      } as any);
      vi.mocked(prisma.institution.findFirst).mockResolvedValueOnce(null);

      const req = new NextRequest(
        "http://localhost:3000/api/projects/proj-1/outreach",
        {
          method: "POST",
          body: JSON.stringify({
            institutionId: "inst-archived",
            status: "CONTACTED",
          }),
        }
      );
      const res = await createProjectOutreach(req, {
        params: Promise.resolve({ id: "proj-1" }),
      });

      expect(res.status).toBe(404);
      expect(prisma.outreachActivity.create).not.toHaveBeenCalled();
    });

    it("appends a new outreach activity using organizationId from session", async () => {
      vi.mocked(getServerSession).mockResolvedValueOnce(mockSessionOrgA);
      vi.mocked(prisma.project.findFirst).mockResolvedValueOnce({
        id: "proj-1",
      } as any);
      vi.mocked(prisma.institution.findFirst).mockResolvedValueOnce({
        id: "inst-1",
      } as any);
      vi.mocked(prisma.outreachActivity.create).mockResolvedValueOnce({
        id: "out-1",
        organizationId: "org-A",
        projectId: "proj-1",
        institutionId: "inst-1",
        status: OutreachStatus.CONTACTED,
        note: "Sudah kirim proposal",
        followUpDate: new Date("2026-12-30T00:00:00.000Z"),
        occurredAt: new Date("2026-12-22T10:00:00.000Z"),
        createdAt: new Date("2026-12-22T10:00:00.000Z"),
        updatedAt: new Date("2026-12-22T10:00:00.000Z"),
      } as any);

      const req = new NextRequest(
        "http://localhost:3000/api/projects/proj-1/outreach",
        {
          method: "POST",
          body: JSON.stringify({
            institutionId: "inst-1",
            status: "CONTACTED",
            note: "Sudah kirim proposal",
            followUpDate: "2026-12-30",
          }),
        }
      );
      const res = await createProjectOutreach(req, {
        params: Promise.resolve({ id: "proj-1" }),
      });
      const json = await res.json();

      expect(res.status).toBe(201);
      expect(json.success).toBe(true);
      expect(json.data.id).toBe("out-1");
      expect(prisma.outreachActivity.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            organizationId: "org-A",
            projectId: "proj-1",
            institutionId: "inst-1",
            status: OutreachStatus.CONTACTED,
          }),
        })
      );
    });
  });

  describe("GET /api/projects/[id]/outreach", () => {
    it("returns 404 when Org A accesses Org B's project outreach", async () => {
      vi.mocked(getServerSession).mockResolvedValueOnce(mockSessionOrgA);
      vi.mocked(prisma.project.findFirst).mockResolvedValueOnce(null);

      const req = new NextRequest(
        "http://localhost:3000/api/projects/proj-org-b/outreach"
      );
      const res = await getProjectOutreach(req, {
        params: Promise.resolve({ id: "proj-org-b" }),
      });

      expect(res.status).toBe(404);
    });

    it("returns ordered activities and computed latestStatusByInstitution", async () => {
      vi.mocked(getServerSession).mockResolvedValueOnce(mockSessionOrgA);
      vi.mocked(prisma.project.findFirst).mockResolvedValueOnce({
        id: "proj-1",
      } as any);
      vi.mocked(prisma.outreachActivity.findMany).mockResolvedValueOnce([
        {
          id: "out-2",
          organizationId: "org-A",
          projectId: "proj-1",
          institutionId: "inst-1",
          status: OutreachStatus.AGREED,
          note: "Sepakat",
          followUpDate: null,
          occurredAt: new Date("2026-12-22T12:00:00.000Z"),
          createdAt: new Date("2026-12-22T12:00:00.000Z"),
          updatedAt: new Date("2026-12-22T12:00:00.000Z"),
          institution: { id: "inst-1", name: "Panti A" },
        },
        {
          id: "out-1",
          organizationId: "org-A",
          projectId: "proj-1",
          institutionId: "inst-1",
          status: OutreachStatus.CONTACTED,
          note: "Kontak awal",
          followUpDate: null,
          occurredAt: new Date("2026-12-20T12:00:00.000Z"),
          createdAt: new Date("2026-12-20T12:00:00.000Z"),
          updatedAt: new Date("2026-12-20T12:00:00.000Z"),
          institution: { id: "inst-1", name: "Panti A" },
        },
      ] as any);

      const req = new NextRequest(
        "http://localhost:3000/api/projects/proj-1/outreach"
      );
      const res = await getProjectOutreach(req, {
        params: Promise.resolve({ id: "proj-1" }),
      });
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.success).toBe(true);
      expect(json.data.activities).toHaveLength(2);
      expect(json.data.latestStatusByInstitution["inst-1"]).toBe(
        OutreachStatus.AGREED
      );
    });
  });

  describe("GET /api/outreach/[id]", () => {
    it("returns 401 when unauthenticated", async () => {
      vi.mocked(getServerSession).mockResolvedValueOnce(null);

      const req = new NextRequest("http://localhost:3000/api/outreach/out-1");
      const res = await getOutreachById(req, {
        params: Promise.resolve({ id: "out-1" }),
      });

      expect(res.status).toBe(401);
    });

    it("returns 404 when Org A accesses Org B's outreach activity (IDOR)", async () => {
      vi.mocked(getServerSession).mockResolvedValueOnce(mockSessionOrgA);
      vi.mocked(prisma.outreachActivity.findFirst).mockResolvedValueOnce(null);

      const req = new NextRequest(
        "http://localhost:3000/api/outreach/out-org-b"
      );
      const res = await getOutreachById(req, {
        params: Promise.resolve({ id: "out-org-b" }),
      });

      expect(res.status).toBe(404);
      expect(prisma.outreachActivity.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: "out-org-b", organizationId: "org-A" },
        })
      );
    });
  });
});
