/* eslint-disable @typescript-eslint/no-explicit-any */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";
import { getServerSession } from "next-auth";
import { prisma } from "@/lib/db/prisma";
import { POST as createProject, GET as getProjects } from "@/app/api/projects/route";
import {
  GET as getProjectById,
  PUT as updateProject,
  DELETE as deleteProject,
} from "@/app/api/projects/[id]/route";

vi.mock("next-auth", () => ({
  getServerSession: vi.fn(),
}));

vi.mock("@/lib/db/prisma", () => ({
  prisma: {
    project: {
      create: vi.fn(),
      findMany: vi.fn(),
      findFirst: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
  },
}));

describe("Projects API Routes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  const mockSessionOrgA = {
    user: {
      id: "user-1",
      organizationId: "org-A",
      organizationName: "Organisasi A",
    },
  };

  const validPayload = {
    title: "Program Bakti Sosial",
    description: "Kegiatan bakti sosial dan pemberian bantuan buku untuk anak panti asuhan.",
    objective: "Membantu sarana belajar",
    beneficiaries: "Anak panti asuhan",
    category: "EDUCATION",
    city: "Bogor",
    district: "Bogor Barat",
    budget: 2000000,
    volunteerCount: 5,
    resources: [{ type: "GOODS", label: "Buku Tulis", quantity: 50 }],
    skills: ["Mengajar"],
  };

  describe("POST /api/projects", () => {
    it("returns 401 when not authenticated", async () => {
      vi.mocked(getServerSession).mockResolvedValueOnce(null);

      const request = new NextRequest("http://localhost:3000/api/projects", {
        method: "POST",
        body: JSON.stringify(validPayload),
      });

      const response = await createProject(request);
      const json = await response.json();

      expect(response.status).toBe(401);
      expect(json.error).toBeDefined();
    });

    it("returns 400 when payload is invalid", async () => {
      vi.mocked(getServerSession).mockResolvedValueOnce(mockSessionOrgA);

      const request = new NextRequest("http://localhost:3000/api/projects", {
        method: "POST",
        body: JSON.stringify({ title: "" }),
      });

      const response = await createProject(request);
      const json = await response.json();

      expect(response.status).toBe(400);
      expect(json.error).toContain("DATA PROYEK TIDAK VALID");
    });

    it("creates project with organizationId from session and returns 201", async () => {
      vi.mocked(getServerSession).mockResolvedValueOnce(mockSessionOrgA);
      vi.mocked(prisma.project.create).mockResolvedValueOnce({
        id: "proj-1",
        organizationId: "org-A",
        ...validPayload,
      } as any);

      const request = new NextRequest("http://localhost:3000/api/projects", {
        method: "POST",
        body: JSON.stringify(validPayload),
      });

      const response = await createProject(request);
      const json = await response.json();

      expect(response.status).toBe(201);
      expect(json.data.id).toBe("proj-1");
      expect(prisma.project.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            organizationId: "org-A",
            title: validPayload.title,
          }),
        })
      );
    });
  });

  describe("GET /api/projects", () => {
    it("returns 401 when unauthenticated", async () => {
      vi.mocked(getServerSession).mockResolvedValueOnce(null);

      const response = await getProjects();
      expect(response.status).toBe(401);
    });

    it("filters projects strictly by logged in organizationId", async () => {
      vi.mocked(getServerSession).mockResolvedValueOnce(mockSessionOrgA);
      vi.mocked(prisma.project.findMany).mockResolvedValueOnce([]);

      const response = await getProjects();
      const json = await response.json();

      expect(response.status).toBe(200);
      expect(json.data).toEqual([]);
      expect(prisma.project.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { organizationId: "org-A" },
        })
      );
    });
  });

  describe("GET /api/projects/[id]", () => {
    it("returns 401 when unauthenticated", async () => {
      vi.mocked(getServerSession).mockResolvedValueOnce(null);

      const request = new Request("http://localhost:3000/api/projects/proj-1");
      const response = await getProjectById(request, {
        params: Promise.resolve({ id: "proj-1" }),
      });

      expect(response.status).toBe(401);
    });

    it("returns 404 when project does not exist or belongs to another organization (Org B)", async () => {
      vi.mocked(getServerSession).mockResolvedValueOnce(mockSessionOrgA);
      vi.mocked(prisma.project.findFirst).mockResolvedValueOnce(null);

      const request = new Request("http://localhost:3000/api/projects/proj-org-b");
      const response = await getProjectById(request, {
        params: Promise.resolve({ id: "proj-org-b" }),
      });

      expect(response.status).toBe(404);
      expect(prisma.project.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: "proj-org-b", organizationId: "org-A" },
        })
      );
    });

    it("returns project data when found for logged in organization", async () => {
      vi.mocked(getServerSession).mockResolvedValueOnce(mockSessionOrgA);
      vi.mocked(prisma.project.findFirst).mockResolvedValueOnce({
        id: "proj-1",
        title: "Project 1",
        organizationId: "org-A",
      } as any);

      const request = new Request("http://localhost:3000/api/projects/proj-1");
      const response = await getProjectById(request, {
        params: Promise.resolve({ id: "proj-1" }),
      });
      const json = await response.json();

      expect(response.status).toBe(200);
      expect(json.data.id).toBe("proj-1");
    });
  });

  describe("PUT /api/projects/[id]", () => {
    it("returns 401 when unauthenticated", async () => {
      vi.mocked(getServerSession).mockResolvedValueOnce(null);

      const request = new Request("http://localhost:3000/api/projects/proj-1", {
        method: "PUT",
        body: JSON.stringify(validPayload),
      });
      const response = await updateProject(request, {
        params: Promise.resolve({ id: "proj-1" }),
      });

      expect(response.status).toBe(401);
    });

    it("returns 404 when trying to update another organization's project (Org B)", async () => {
      vi.mocked(getServerSession).mockResolvedValueOnce(mockSessionOrgA);
      vi.mocked(prisma.project.findFirst).mockResolvedValueOnce(null);

      const request = new Request("http://localhost:3000/api/projects/proj-org-b", {
        method: "PUT",
        body: JSON.stringify(validPayload),
      });
      const response = await updateProject(request, {
        params: Promise.resolve({ id: "proj-org-b" }),
      });

      expect(response.status).toBe(404);
      expect(prisma.project.update).not.toHaveBeenCalled();
    });

    it("updates project atomically and returns updated data", async () => {
      vi.mocked(getServerSession).mockResolvedValueOnce(mockSessionOrgA);
      vi.mocked(prisma.project.findFirst).mockResolvedValueOnce({
        id: "proj-1",
        organizationId: "org-A",
      } as any);
      vi.mocked(prisma.project.update).mockResolvedValueOnce({
        id: "proj-1",
        ...validPayload,
      } as any);

      const request = new Request("http://localhost:3000/api/projects/proj-1", {
        method: "PUT",
        body: JSON.stringify(validPayload),
      });
      const response = await updateProject(request, {
        params: Promise.resolve({ id: "proj-1" }),
      });
      const json = await response.json();

      expect(response.status).toBe(200);
      expect(json.message).toContain("berhasil diperbarui");
      expect(prisma.project.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: "proj-1" },
          data: expect.objectContaining({
            title: validPayload.title,
            resources: expect.objectContaining({
              deleteMany: {},
              create: expect.any(Array),
            }),
            skills: expect.objectContaining({
              deleteMany: {},
              create: expect.any(Array),
            }),
          }),
        })
      );
    });
  });

  describe("DELETE /api/projects/[id]", () => {
    it("returns 401 when unauthenticated", async () => {
      vi.mocked(getServerSession).mockResolvedValueOnce(null);

      const request = new Request("http://localhost:3000/api/projects/proj-1", {
        method: "DELETE",
      });
      const response = await deleteProject(request, {
        params: Promise.resolve({ id: "proj-1" }),
      });

      expect(response.status).toBe(401);
    });

    it("returns 404 when trying to delete another org's project (Org B)", async () => {
      vi.mocked(getServerSession).mockResolvedValueOnce(mockSessionOrgA);
      vi.mocked(prisma.project.findFirst).mockResolvedValueOnce(null);

      const request = new Request("http://localhost:3000/api/projects/proj-org-b", {
        method: "DELETE",
      });
      const response = await deleteProject(request, {
        params: Promise.resolve({ id: "proj-org-b" }),
      });

      expect(response.status).toBe(404);
      expect(prisma.project.delete).not.toHaveBeenCalled();
    });

    it("returns 400 when project has existing outreach activities (RESTRICT policy)", async () => {
      vi.mocked(getServerSession).mockResolvedValueOnce(mockSessionOrgA);
      vi.mocked(prisma.project.findFirst).mockResolvedValueOnce({
        id: "proj-1",
        organizationId: "org-A",
        outreachActivities: [{ id: "outreach-1" }],
      } as any);

      const request = new Request("http://localhost:3000/api/projects/proj-1", {
        method: "DELETE",
      });
      const response = await deleteProject(request, {
        params: Promise.resolve({ id: "proj-1" }),
      });
      const json = await response.json();

      expect(response.status).toBe(400);
      expect(json.error).toContain("riwayat outreach");
      expect(prisma.project.delete).not.toHaveBeenCalled();
    });

    it("deletes project when no outreach activities exist", async () => {
      vi.mocked(getServerSession).mockResolvedValueOnce(mockSessionOrgA);
      vi.mocked(prisma.project.findFirst).mockResolvedValueOnce({
        id: "proj-1",
        organizationId: "org-A",
        outreachActivities: [],
      } as any);
      vi.mocked(prisma.project.delete).mockResolvedValueOnce({
        id: "proj-1",
      } as any);

      const request = new Request("http://localhost:3000/api/projects/proj-1", {
        method: "DELETE",
      });
      const response = await deleteProject(request, {
        params: Promise.resolve({ id: "proj-1" }),
      });
      const json = await response.json();

      expect(response.status).toBe(200);
      expect(json.message).toContain("berhasil dihapus");
      expect(prisma.project.delete).toHaveBeenCalledWith({
        where: { id: "proj-1" },
      });
    });
  });
});
