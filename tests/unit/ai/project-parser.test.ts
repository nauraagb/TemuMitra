import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  AIOutputValidationError,
  parseProjectDescription,
} from "@/lib/ai/project-parser";
import * as geminiModule from "@/lib/ai/gemini";

vi.mock("@/lib/ai/gemini", async () => {
  const actual = await vi.importActual<typeof geminiModule>("@/lib/ai/gemini");
  return {
    ...actual,
    generateStructuredJson: vi.fn(),
  };
});

function buildValidAIOutput() {
  return {
    fields: {
      title: "Literasi Anak Bogor Barat",
      description: "Program mengajar membaca dan berhitung untuk anak panti asuhan.",
      objective: "Meningkatkan kemampuan literasi dasar",
      beneficiaries: "Anak panti asuhan usia SD",
      category: "EDUCATION",
      city: "Kota Bogor",
      district: "Bogor Barat",
      startDate: null as string | null,
      endDate: null as string | null,
      budget: 2000000,
      volunteerCount: 8,
      resources: [
        { type: "GOODS", label: "Buku bacaan", quantity: 50 },
      ],
      skills: ["Mengajar", "mengajar", "Public Speaking"],
    },
    fieldMeta: {
      title: { status: "INFERRED", note: "Disimpulkan dari topik kegiatan" },
      description: { status: "EXPLICIT", note: null },
      objective: { status: "INFERRED", note: null },
      beneficiaries: { status: "EXPLICIT", note: null },
      category: { status: "INFERRED", note: "Kegiatan mengajar anak" },
      city: { status: "EXPLICIT", note: null },
      district: { status: "EXPLICIT", note: null },
      startDate: {
        status: "NEEDS_CONFIRMATION",
        note: 'Disebut "awal tahun depan", perlu tanggal pasti',
      },
      endDate: { status: "UNKNOWN", note: null },
      budget: { status: "EXPLICIT", note: null },
      volunteerCount: { status: "EXPLICIT", note: null },
      resources: { status: "EXPLICIT", note: null },
      skills: { status: "EXPLICIT", note: null },
    },
    warnings: ['Tanggal "awal tahun depan" bersifat perkiraan dan perlu dikonfirmasi.'],
  };
}

describe("parseProjectDescription (unit with mocked Gemini)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("parses valid structured output, preserves field certainty metadata, and deduplicates skills", async () => {
    vi.mocked(geminiModule.generateStructuredJson).mockResolvedValueOnce(
      JSON.stringify(buildValidAIOutput())
    );

    const result = await parseProjectDescription(
      "Program mengajar membaca di Bogor Barat awal tahun depan dengan 8 relawan dan dana 2 juta."
    );

    expect(result.fields.category).toBe("EDUCATION");
    expect(result.fields.startDate).toBeNull();
    expect(result.fieldMeta.startDate.status).toBe("NEEDS_CONFIRMATION");
    expect(result.fieldMeta.endDate.status).toBe("UNKNOWN");
    expect(result.fields.skills).toEqual(["Mengajar", "Public Speaking"]);
    expect(result.warnings).toHaveLength(1);

    // Ensure user text is wrapped as data delimiter
    expect(geminiModule.generateStructuredJson).toHaveBeenCalledWith(
      expect.objectContaining({
        userPrompt: expect.stringContaining("<USER_PROJECT_DESCRIPTION>"),
      })
    );
  });

  it("throws AIOutputValidationError when Gemini returns broken JSON", async () => {
    vi.mocked(geminiModule.generateStructuredJson).mockResolvedValueOnce(
      "{ broken json"
    );

    await expect(
      parseProjectDescription("Program sosial mahasiswa di Kota Bogor.")
    ).rejects.toThrow(AIOutputValidationError);
  });

  it("throws AIOutputValidationError when Gemini output violates Zod schema", async () => {
    const invalid = buildValidAIOutput();
    // Invalid category enum & negative budget
    (invalid.fields as unknown as { category: string }).category = "NON_EXISTENT";
    invalid.fields.budget = -5000;

    vi.mocked(geminiModule.generateStructuredJson).mockResolvedValueOnce(
      JSON.stringify(invalid)
    );

    await expect(
      parseProjectDescription("Program sosial mahasiswa di Kota Bogor.")
    ).rejects.toThrow(AIOutputValidationError);
  });

  it("throws AIOutputValidationError when endDate is before startDate", async () => {
    const invalidDates = buildValidAIOutput();
    invalidDates.fields.startDate = "2026-08-10";
    invalidDates.fields.endDate = "2026-08-01";

    vi.mocked(geminiModule.generateStructuredJson).mockResolvedValueOnce(
      JSON.stringify(invalidDates)
    );

    await expect(
      parseProjectDescription("Program sosial mahasiswa di Kota Bogor.")
    ).rejects.toThrow(AIOutputValidationError);
  });
});
