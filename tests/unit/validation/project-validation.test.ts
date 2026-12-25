import { describe, it, expect } from "vitest";
import { projectSchema } from "@/lib/validation/project";
import { NeedCategory, ResourceType } from "@/app/generated/prisma/client";

describe("Project Validation Schema (projectSchema)", () => {
  const baseValid = {
    title: "Program Mengajar Anak Desa",
    description: "Kegiatan belajar mengajar mingguan untuk anak-anak di daerah Bogor.",
    objective: "Meningkatkan kemampuan literasi anak",
    beneficiaries: "Anak-anak usia 6-12 tahun",
    category: NeedCategory.EDUCATION,
    city: "Bogor",
  };

  it("passes with valid minimum fields", () => {
    const result = projectSchema.safeParse(baseValid);
    expect(result.success).toBe(true);
  });

  it("passes with complete valid fields including resources and skills", () => {
    const complete = {
      ...baseValid,
      district: "Bogor Barat",
      startDate: "2026-06-01",
      endDate: "2026-06-30",
      budget: 5000000,
      volunteerCount: 10,
      resources: [
        {
          type: ResourceType.GOODS,
          label: "Buku Tulis",
          quantity: 50,
        },
      ],
      skills: ["Mengajar", "Public Speaking"],
    };
    const result = projectSchema.safeParse(complete);
    expect(result.success).toBe(true);
  });

  it("rejects empty or whitespace-only title", () => {
    const result = projectSchema.safeParse({
      ...baseValid,
      title: "   ",
    });
    expect(result.success).toBe(false);
  });

  it("rejects invalid category enum", () => {
    const result = projectSchema.safeParse({
      ...baseValid,
      category: "INVALID_CATEGORY",
    });
    expect(result.success).toBe(false);
  });

  it("accepts null budget and volunteerCount", () => {
    const result = projectSchema.safeParse({
      ...baseValid,
      budget: null,
      volunteerCount: null,
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.budget).toBeNull();
      expect(result.data.volunteerCount).toBeNull();
    }
  });

  it("accepts budget of 0 and rejects negative budget", () => {
    const zeroBudget = projectSchema.safeParse({
      ...baseValid,
      budget: 0,
    });
    expect(zeroBudget.success).toBe(true);

    const negativeBudget = projectSchema.safeParse({
      ...baseValid,
      budget: -1000,
    });
    expect(negativeBudget.success).toBe(false);
  });

  it("rejects non-integer volunteerCount or negative volunteerCount", () => {
    const floatCount = projectSchema.safeParse({
      ...baseValid,
      volunteerCount: 4.5,
    });
    expect(floatCount.success).toBe(false);

    const negativeCount = projectSchema.safeParse({
      ...baseValid,
      volunteerCount: -1,
    });
    expect(negativeCount.success).toBe(false);
  });

  it("rejects startDate after endDate", () => {
    const result = projectSchema.safeParse({
      ...baseValid,
      startDate: "2026-07-01",
      endDate: "2026-06-01",
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      const errorMsg = result.error.issues[0]?.message;
      expect(errorMsg).toContain("Tanggal selesai tidak boleh sebelum tanggal mulai");
    }
  });

  it("accepts null resource quantity and rejects 0 or negative quantity", () => {
    const nullQuantity = projectSchema.safeParse({
      ...baseValid,
      resources: [
        {
          type: ResourceType.GOODS,
          label: "Buku",
          quantity: null,
        },
      ],
    });
    expect(nullQuantity.success).toBe(true);

    const zeroQuantity = projectSchema.safeParse({
      ...baseValid,
      resources: [
        {
          type: ResourceType.GOODS,
          label: "Buku",
          quantity: 0,
        },
      ],
    });
    expect(zeroQuantity.success).toBe(false);
  });

  it("rejects case-insensitive duplicate skills", () => {
    const result = projectSchema.safeParse({
      ...baseValid,
      skills: ["Teaching", "teaching"],
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.flatten().fieldErrors.skills?.[0]).toContain("duplikat");
    }
  });

  it("rejects empty skill strings", () => {
    const result = projectSchema.safeParse({
      ...baseValid,
      skills: ["  "],
    });
    expect(result.success).toBe(false);
  });
});
