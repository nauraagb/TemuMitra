import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";
import { getServerSession } from "next-auth";
import { GET as getInstitutions } from "@/app/api/institutions/route";
import { GET as getInstitutionById } from "@/app/api/institutions/[id]/route";

vi.mock("next-auth", () => ({
  getServerSession: vi.fn(),
}));

vi.mock("@/lib/db/prisma", () => ({
  prisma: {
    $transaction: vi.fn().mockResolvedValue([[], 0]),
    institution: {
      findFirst: vi.fn(),
    },
  },
}));

describe("Institutions API Auth Protection", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("GET /api/institutions returns 401 when unauthenticated", async () => {
    vi.mocked(getServerSession).mockResolvedValueOnce(null);

    const request = new NextRequest("http://localhost:3000/api/institutions");
    const response = await getInstitutions(request);

    expect(response.status).toBe(401);
  });

  it("GET /api/institutions/[id] returns 401 when unauthenticated", async () => {
    vi.mocked(getServerSession).mockResolvedValueOnce(null);

    const request = new NextRequest("http://localhost:3000/api/institutions/inst-1");
    const response = await getInstitutionById(request, {
      params: Promise.resolve({ id: "inst-1" }),
    });

    expect(response.status).toBe(401);
  });
});
