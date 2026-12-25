/* eslint-disable @typescript-eslint/no-explicit-any */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";
import { getServerSession } from "next-auth";
import { prisma } from "@/lib/db/prisma";
import { POST as onboardingRoute } from "@/app/api/auth/onboarding/route";

vi.mock("next-auth", () => ({
  getServerSession: vi.fn(),
}));

vi.mock("@/lib/db/prisma", () => ({
  prisma: {
    studentOrganization: {
      findUnique: vi.fn(),
      create: vi.fn(),
    },
  },
}));

describe("POST /api/auth/onboarding", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  const googleUserSession = {
    user: {
      id: "user-google-1",
      email: "org@gmail.com",
      organizationId: "",
      organizationName: "",
    },
  };

  it("returns 401 when unauthenticated", async () => {
    vi.mocked(getServerSession).mockResolvedValueOnce(null);

    const req = new NextRequest("http://localhost:3000/api/auth/onboarding", {
      method: "POST",
      body: JSON.stringify({
        organizationName: "BEM FMIPA",
        city: "Kota Bogor",
      }),
    });
    const res = await onboardingRoute(req);

    expect(res.status).toBe(401);
  });

  it("returns 400 when payload is invalid", async () => {
    vi.mocked(getServerSession).mockResolvedValueOnce(googleUserSession);

    const req = new NextRequest("http://localhost:3000/api/auth/onboarding", {
      method: "POST",
      body: JSON.stringify({
        organizationName: "A",
        city: "",
      }),
    });
    const res = await onboardingRoute(req);

    expect(res.status).toBe(400);
  });

  it("returns 409 when user already has an organization", async () => {
    vi.mocked(getServerSession).mockResolvedValueOnce(googleUserSession);
    vi.mocked(prisma.studentOrganization.findUnique).mockResolvedValueOnce({
      id: "existing-org",
    } as any);

    const req = new NextRequest("http://localhost:3000/api/auth/onboarding", {
      method: "POST",
      body: JSON.stringify({
        organizationName: "BEM FMIPA",
        city: "Kota Bogor",
      }),
    });
    const res = await onboardingRoute(req);

    expect(res.status).toBe(409);
    expect(prisma.studentOrganization.create).not.toHaveBeenCalled();
  });

  it("creates organization strictly for session.user.id and returns 201", async () => {
    vi.mocked(getServerSession).mockResolvedValueOnce(googleUserSession);
    vi.mocked(prisma.studentOrganization.findUnique).mockResolvedValueOnce(null);
    vi.mocked(prisma.studentOrganization.create).mockResolvedValueOnce({
      id: "org-new",
      name: "BEM FMIPA",
      city: "Kota Bogor",
      district: "Dramaga",
    } as any);

    const req = new NextRequest("http://localhost:3000/api/auth/onboarding", {
      method: "POST",
      body: JSON.stringify({
        organizationName: "BEM FMIPA",
        city: "Kota Bogor",
        district: "Dramaga",
      }),
    });
    const res = await onboardingRoute(req);
    const json = await res.json();

    expect(res.status).toBe(201);
    expect(json.success).toBe(true);
    expect(json.data.id).toBe("org-new");
    expect(prisma.studentOrganization.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          userId: "user-google-1",
          name: "BEM FMIPA",
          city: "Kota Bogor",
          district: "Dramaga",
        }),
      })
    );
  });
});
