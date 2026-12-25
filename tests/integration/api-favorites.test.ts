/* eslint-disable @typescript-eslint/no-explicit-any */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";
import { getServerSession } from "next-auth";
import { prisma } from "@/lib/db/prisma";
import {
  POST as addFavoriteRoute,
  DELETE as removeFavoriteRoute,
} from "@/app/api/institutions/[id]/favorite/route";
import { GET as listFavoritesRoute } from "@/app/api/favorites/route";

vi.mock("next-auth", () => ({
  getServerSession: vi.fn(),
}));

vi.mock("@/lib/db/prisma", () => ({
  prisma: {
    institution: {
      findFirst: vi.fn(),
    },
    savedInstitution: {
      upsert: vi.fn(),
      deleteMany: vi.fn(),
      findMany: vi.fn(),
    },
  },
}));

describe("Favorites API Routes", () => {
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

  describe("POST /api/institutions/[id]/favorite", () => {
    it("returns 401 when unauthenticated", async () => {
      vi.mocked(getServerSession).mockResolvedValueOnce(null);

      const req = new NextRequest(
        "http://localhost:3000/api/institutions/inst-1/favorite",
        { method: "POST" }
      );
      const res = await addFavoriteRoute(req, {
        params: Promise.resolve({ id: "inst-1" }),
      });
      const json = await res.json();

      expect(res.status).toBe(401);
      expect(json.success).toBe(false);
    });

    it("returns 404 when institution does not exist or is ARCHIVED", async () => {
      vi.mocked(getServerSession).mockResolvedValueOnce(mockSessionOrgA);
      vi.mocked(prisma.institution.findFirst).mockResolvedValueOnce(null);

      const req = new NextRequest(
        "http://localhost:3000/api/institutions/inst-archived/favorite",
        { method: "POST" }
      );
      const res = await addFavoriteRoute(req, {
        params: Promise.resolve({ id: "inst-archived" }),
      });
      const json = await res.json();

      expect(res.status).toBe(404);
      expect(json.success).toBe(false);
      expect(prisma.institution.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: "inst-archived", status: "ACTIVE" },
        })
      );
      expect(prisma.savedInstitution.upsert).not.toHaveBeenCalled();
    });

    it("is idempotent on duplicate favorite requests using upsert", async () => {
      vi.mocked(getServerSession).mockResolvedValue(mockSessionOrgA);
      vi.mocked(prisma.institution.findFirst).mockResolvedValue({
        id: "inst-1",
      } as any);
      vi.mocked(prisma.savedInstitution.upsert).mockResolvedValue({
        id: "fav-1",
        organizationId: "org-A",
        institutionId: "inst-1",
        createdAt: new Date("2026-12-22T00:00:00.000Z"),
      } as any);

      const req1 = new NextRequest(
        "http://localhost:3000/api/institutions/inst-1/favorite",
        { method: "POST" }
      );
      const res1 = await addFavoriteRoute(req1, {
        params: Promise.resolve({ id: "inst-1" }),
      });

      const req2 = new NextRequest(
        "http://localhost:3000/api/institutions/inst-1/favorite",
        { method: "POST" }
      );
      const res2 = await addFavoriteRoute(req2, {
        params: Promise.resolve({ id: "inst-1" }),
      });

      expect(res1.status).toBe(200);
      expect(res2.status).toBe(200);
      expect(prisma.savedInstitution.upsert).toHaveBeenCalledTimes(2);
      expect(prisma.savedInstitution.upsert).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            organizationId_institutionId: {
              organizationId: "org-A",
              institutionId: "inst-1",
            },
          },
        })
      );
    });
  });

  describe("DELETE /api/institutions/[id]/favorite", () => {
    it("returns 401 when unauthenticated", async () => {
      vi.mocked(getServerSession).mockResolvedValueOnce(null);

      const req = new NextRequest(
        "http://localhost:3000/api/institutions/inst-1/favorite",
        { method: "DELETE" }
      );
      const res = await removeFavoriteRoute(req, {
        params: Promise.resolve({ id: "inst-1" }),
      });

      expect(res.status).toBe(401);
    });

    it("uses deleteMany scoped by organizationId from session", async () => {
      vi.mocked(getServerSession).mockResolvedValueOnce(mockSessionOrgA);
      vi.mocked(prisma.savedInstitution.deleteMany).mockResolvedValueOnce({
        count: 1,
      });

      const req = new NextRequest(
        "http://localhost:3000/api/institutions/inst-1/favorite",
        { method: "DELETE" }
      );
      const res = await removeFavoriteRoute(req, {
        params: Promise.resolve({ id: "inst-1" }),
      });
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.success).toBe(true);
      expect(json.data.removedCount).toBe(1);
      expect(prisma.savedInstitution.deleteMany).toHaveBeenCalledWith({
        where: {
          organizationId: "org-A",
          institutionId: "inst-1",
        },
      });
    });
  });

  describe("GET /api/favorites", () => {
    it("returns 401 when unauthenticated", async () => {
      vi.mocked(getServerSession).mockResolvedValueOnce(null);

      const res = await listFavoritesRoute();
      expect(res.status).toBe(401);
    });

    it("isolates favorites strictly to logged-in organizationId and ACTIVE institutions", async () => {
      vi.mocked(getServerSession).mockResolvedValueOnce(mockSessionOrgA);
      vi.mocked(prisma.savedInstitution.findMany).mockResolvedValueOnce([]);

      const res = await listFavoritesRoute();
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.success).toBe(true);
      expect(json.data).toEqual([]);
      expect(prisma.savedInstitution.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            organizationId: "org-A",
            institution: { status: "ACTIVE" },
          },
        })
      );
    });
  });
});
