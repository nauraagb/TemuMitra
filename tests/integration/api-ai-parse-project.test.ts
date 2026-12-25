import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";
import { getServerSession } from "next-auth";
import { POST as parseProjectRoute } from "@/app/api/ai/parse-project/route";
import * as geminiModule from "@/lib/ai/gemini";
import { resetOrgRateLimiter } from "@/lib/ai/rate-limiter";
import { MAX_AI_INPUT_LENGTH } from "@/lib/validation/ai";

vi.mock("next-auth", () => ({
  getServerSession: vi.fn(),
}));

vi.mock("@/lib/ai/gemini", async () => {
  const actual = await vi.importActual<typeof geminiModule>("@/lib/ai/gemini");
  return {
    ...actual,
    generateStructuredJson: vi.fn(),
  };
});

function buildValidAIJson() {
  return JSON.stringify({
    fields: {
      title: "Bakti Sosial Bogor",
      description: "Pembagian paket buku untuk anak sekolah dasar.",
      objective: "Mendukung kebutuhan belajar",
      beneficiaries: "Siswa SD",
      category: "EDUCATION",
      city: "Kota Bogor",
      district: "Bogor Tengah",
      startDate: "2026-07-01",
      endDate: "2026-07-10",
      budget: 1500000,
      volunteerCount: 5,
      resources: [{ type: "GOODS", label: "Buku Tulis", quantity: 30 }],
      skills: ["Mengajar"],
    },
    fieldMeta: {
      title: { status: "EXPLICIT" },
      description: { status: "EXPLICIT" },
      objective: { status: "INFERRED" },
      beneficiaries: { status: "EXPLICIT" },
      category: { status: "INFERRED" },
      city: { status: "EXPLICIT" },
      district: { status: "EXPLICIT" },
      startDate: { status: "EXPLICIT" },
      endDate: { status: "EXPLICIT" },
      budget: { status: "EXPLICIT" },
      volunteerCount: { status: "EXPLICIT" },
      resources: { status: "EXPLICIT" },
      skills: { status: "EXPLICIT" },
    },
    warnings: [],
  });
}

describe("POST /api/ai/parse-project", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetOrgRateLimiter();
  });

  const sessionOrgA = {
    user: {
      id: "user-a",
      organizationId: "org-A",
      organizationName: "Organisasi A",
    },
  };

  it("returns 401 when unauthenticated", async () => {
    vi.mocked(getServerSession).mockResolvedValueOnce(null);

    const req = new NextRequest("http://localhost:3000/api/ai/parse-project", {
      method: "POST",
      body: JSON.stringify({ text: "Program mengajar anak panti di Bogor." }),
    });
    const res = await parseProjectRoute(req);
    const json = await res.json();

    expect(res.status).toBe(401);
    expect(json.success).toBe(false);
    expect(json.error.code).toBe("UNAUTHORIZED");
  });

  it("returns 400 when input text exceeds maximum length", async () => {
    vi.mocked(getServerSession).mockResolvedValueOnce(sessionOrgA);

    const req = new NextRequest("http://localhost:3000/api/ai/parse-project", {
      method: "POST",
      body: JSON.stringify({ text: "a".repeat(MAX_AI_INPUT_LENGTH + 1) }),
    });
    const res = await parseProjectRoute(req);
    const json = await res.json();

    expect(res.status).toBe(400);
    expect(json.success).toBe(false);
    expect(json.error.code).toBe("VALIDATION_ERROR");
  });

  it("returns 200 with previewOnly: true on valid mocked Gemini output", async () => {
    vi.mocked(getServerSession).mockResolvedValueOnce(sessionOrgA);
    vi.mocked(geminiModule.generateStructuredJson).mockResolvedValueOnce(
      buildValidAIJson()
    );

    const req = new NextRequest("http://localhost:3000/api/ai/parse-project", {
      method: "POST",
      body: JSON.stringify({
        text: "Kami ingin mengadakan bakti sosial pembagian buku di Bogor Tengah dengan 5 relawan.",
      }),
    });
    const res = await parseProjectRoute(req);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.success).toBe(true);
    expect(json.data.previewOnly).toBe(true);
    expect(json.data.fields.title).toBe("Bakti Sosial Bogor");
    expect(json.data.fieldMeta.category.status).toBe("INFERRED");
  });

  it("returns 422 when Gemini returns malformed JSON", async () => {
    vi.mocked(getServerSession).mockResolvedValueOnce(sessionOrgA);
    vi.mocked(geminiModule.generateStructuredJson).mockResolvedValueOnce(
      "not-valid-json{"
    );

    const req = new NextRequest("http://localhost:3000/api/ai/parse-project", {
      method: "POST",
      body: JSON.stringify({
        text: "Program pendidikan anak di Kota Bogor selama satu minggu.",
      }),
    });
    const res = await parseProjectRoute(req);
    const json = await res.json();

    expect(res.status).toBe(422);
    expect(json.success).toBe(false);
    expect(json.error.code).toBe("UNPROCESSABLE_AI_OUTPUT");
  });

  it("returns 422 when Gemini returns fields violating Zod schema", async () => {
    vi.mocked(getServerSession).mockResolvedValueOnce(sessionOrgA);
    vi.mocked(geminiModule.generateStructuredJson).mockResolvedValueOnce(
      JSON.stringify({ fields: { title: "Only Title" } })
    );

    const req = new NextRequest("http://localhost:3000/api/ai/parse-project", {
      method: "POST",
      body: JSON.stringify({
        text: "Program pendidikan anak di Kota Bogor selama satu minggu.",
      }),
    });
    const res = await parseProjectRoute(req);
    const json = await res.json();

    expect(res.status).toBe(422);
    expect(json.success).toBe(false);
    expect(json.error.code).toBe("UNPROCESSABLE_AI_OUTPUT");
  });

  it("returns 504 when Gemini times out", async () => {
    vi.mocked(getServerSession).mockResolvedValueOnce(sessionOrgA);
    vi.mocked(geminiModule.generateStructuredJson).mockRejectedValueOnce(
      new geminiModule.AITimeoutError()
    );

    const req = new NextRequest("http://localhost:3000/api/ai/parse-project", {
      method: "POST",
      body: JSON.stringify({
        text: "Program pendidikan anak di Kota Bogor selama satu minggu.",
      }),
    });
    const res = await parseProjectRoute(req);
    const json = await res.json();

    expect(res.status).toBe(504);
    expect(json.success).toBe(false);
    expect(json.error.code).toBe("AI_TIMEOUT");
  });

  it("returns 503 with safe message when Gemini provider fails", async () => {
    vi.mocked(getServerSession).mockResolvedValueOnce(sessionOrgA);
    vi.mocked(geminiModule.generateStructuredJson).mockRejectedValueOnce(
      new geminiModule.AIProviderError()
    );

    const req = new NextRequest("http://localhost:3000/api/ai/parse-project", {
      method: "POST",
      body: JSON.stringify({
        text: "Program pendidikan anak di Kota Bogor selama satu minggu.",
      }),
    });
    const res = await parseProjectRoute(req);
    const json = await res.json();

    expect(res.status).toBe(503);
    expect(json.success).toBe(false);
    expect(json.error.code).toBe("AI_PROVIDER_ERROR");
  });

  it("enforces per-organization rate limiting (429 after 10 requests)", async () => {
    vi.mocked(getServerSession).mockResolvedValue(sessionOrgA);
    vi.mocked(geminiModule.generateStructuredJson).mockResolvedValue(
      buildValidAIJson()
    );

    for (let i = 0; i < 10; i++) {
      const req = new NextRequest(
        "http://localhost:3000/api/ai/parse-project",
        {
          method: "POST",
          body: JSON.stringify({
            text: "Program pendidikan anak di Kota Bogor selama satu minggu.",
          }),
        }
      );
      const res = await parseProjectRoute(req);
      expect(res.status).toBe(200);
    }

    // 11th request from same org should be rate limited
    const blockedReq = new NextRequest(
      "http://localhost:3000/api/ai/parse-project",
      {
        method: "POST",
        body: JSON.stringify({
          text: "Program pendidikan anak di Kota Bogor selama satu minggu.",
        }),
      }
    );
    const blockedRes = await parseProjectRoute(blockedReq);
    const blockedJson = await blockedRes.json();

    expect(blockedRes.status).toBe(429);
    expect(blockedJson.success).toBe(false);
    expect(blockedJson.error.code).toBe("RATE_LIMITED");
    expect(blockedRes.headers.get("Retry-After")).toBeTruthy();
  });
});
