import { describe, it, expect } from "vitest";
import { NeedCategory, ResourceType, InstitutionStatus, MatchStatus } from "@/app/generated/prisma/client";
import { calculateMatchScore, sortMatchResults } from "@/lib/matching/calculate-score";
import { ProjectScoringInput, InstitutionScoringInput, FinalMatchResult } from "@/lib/matching/types";

describe("calculateMatchScore and sortMatchResults", () => {
  const fullProject: ProjectScoringInput = {
    category: NeedCategory.EDUCATION,
    city: "Bogor",
    district: "Bogor Barat",
    startDate: new Date("2026-06-01"),
    endDate: new Date("2026-06-30"),
    budget: 5000000,
    volunteerCount: 5,
    resources: [{ type: ResourceType.GOODS, label: "Buku", quantity: 50 }],
    skills: [{ name: "Tutor" }],
  };

  const perfectInstitution: InstitutionScoringInput = {
    id: "inst-perfect",
    name: "Yayasan Belajar Ceria",
    city: "Bogor",
    district: "Bogor Barat",
    status: InstitutionStatus.ACTIVE,
    needs: [
      {
        category: NeedCategory.EDUCATION,
        description: "Bantuan belajar",
        estimatedCost: 5000000,
        startDate: new Date("2026-06-05"),
        endDate: new Date("2026-06-25"),
        resources: [
          { type: ResourceType.VOLUNTEERS, label: "Tutor", quantity: 4 },
          { type: ResourceType.GOODS, label: "Buku", quantity: 50 },
          { type: ResourceType.SKILLS, label: "Tutor" },
        ],
      },
    ],
  };

  it("calculates 1.0 totalScore and MATCH status when all factors are 1.0", () => {
    const result = calculateMatchScore(fullProject, perfectInstitution);

    expect(result.completeness).toBe(1.0);
    expect(result.totalScore).toBe(1.0);
    expect(result.status).toBe(MatchStatus.MATCH);
    expect(result.factors).toHaveLength(5);
  });

  it("computes weighted score only over non-null factors when partially null", () => {
    // Project with no budget (weight 0.10) and no dates (weight 0.15)
    // Known weights: Relevance (0.35), Resources (0.25), Location (0.15) = 0.75 >= 0.5
    const partialProject: ProjectScoringInput = {
      ...fullProject,
      budget: null,
      startDate: null,
      endDate: null,
    };

    const result = calculateMatchScore(partialProject, perfectInstitution);

    expect(result.completeness).toBe(0.75);
    expect(result.totalScore).toBe(1.0); // (0.35*1 + 0.25*1 + 0.15*1) / 0.75 = 1.0
    expect(result.status).toBe(MatchStatus.MATCH);
    expect(Number.isNaN(result.totalScore)).toBe(false);
  });

  it("calculates totalScore when completeness is exactly 0.5", () => {
    // Relevance (0.35) + Location (0.15) = 0.50
    // Resources null (no need resources), Timeline null (no dates), Budget null (no budget)
    const instExactHalf: InstitutionScoringInput = {
      id: "inst-half",
      name: "Inst Half",
      city: "Bogor",
      district: "Bogor Barat",
      status: InstitutionStatus.ACTIVE,
      needs: [
        {
          category: NeedCategory.EDUCATION,
          description: "Kebutuhan pendidikan tanpa rincian tanggal atau resource",
          estimatedCost: null,
          startDate: null,
          endDate: null,
          resources: [],
        },
      ],
    };

    const projectNoBudgetNoDates: ProjectScoringInput = {
      ...fullProject,
      budget: null,
      startDate: null,
      endDate: null,
    };

    const result = calculateMatchScore(projectNoBudgetNoDates, instExactHalf);

    expect(result.completeness).toBe(0.5);
    expect(result.totalScore).not.toBeNull();
    expect(result.totalScore).toBe(1.0);
    expect(result.status).toBe(MatchStatus.MATCH);
  });

  it("returns totalScore = null and status UNKNOWN when completeness is below 0.5", () => {
    // Only Relevance (0.35) is known -> completeness = 0.35 < 0.5
    const instOnlyRelevance: InstitutionScoringInput = {
      id: "inst-low-complete",
      name: "Inst Low Complete",
      city: "", // location will be null
      district: null,
      status: InstitutionStatus.ACTIVE,
      needs: [
        {
          category: NeedCategory.EDUCATION,
          description: "Kebutuhan umum",
          estimatedCost: null,
          startDate: null,
          endDate: null,
          resources: [],
        },
      ],
    };

    const projectMinimal: ProjectScoringInput = {
      ...fullProject,
      city: "", // location will be null
      budget: null,
      startDate: null,
      endDate: null,
    };

    const result = calculateMatchScore(projectMinimal, instOnlyRelevance);

    expect(result.completeness).toBe(0.35);
    expect(result.totalScore).toBeNull();
    expect(result.status).toBe(MatchStatus.UNKNOWN);
  });

  it("handles completely null data safely with completeness 0 and no NaN", () => {
    const emptyProj: ProjectScoringInput = {
      category: NeedCategory.OTHER,
      city: "",
      district: null,
      startDate: null,
      endDate: null,
      budget: null,
      volunteerCount: null,
      resources: [],
      skills: [],
    };

    const emptyInst: InstitutionScoringInput = {
      id: "inst-empty",
      name: "Inst Empty",
      city: "",
      district: null,
      status: InstitutionStatus.ACTIVE,
      needs: [],
    };

    const result = calculateMatchScore(emptyProj, emptyInst);

    expect(result.completeness).toBe(0);
    expect(result.totalScore).toBeNull();
    expect(result.status).toBe(MatchStatus.UNKNOWN);
    expect(Number.isNaN(result.completeness)).toBe(false);
  });

  it("correctly assigns PARTIAL status (>= 0.25 and < 0.75)", () => {
    // Relevance 0.5 (mentoring) * 0.35 = 0.175
    // Location 0.7 (same city) * 0.15 = 0.105
    // Total known weights = 0.50
    // rawScore = (0.175 + 0.105) / 0.50 = 0.28 / 0.50 = 0.56 -> PARTIAL
    const instPartial: InstitutionScoringInput = {
      id: "inst-part",
      name: "Inst Partial",
      city: "Bogor",
      district: "Cileungsi",
      status: InstitutionStatus.ACTIVE,
      needs: [
        {
          category: NeedCategory.MENTORING,
          description: "Mentoring",
          estimatedCost: null,
          startDate: null,
          endDate: null,
          resources: [],
        },
      ],
    };

    const projPartial: ProjectScoringInput = {
      ...fullProject,
      district: "Bogor Barat",
      budget: null,
      startDate: null,
      endDate: null,
    };

    const result = calculateMatchScore(projPartial, instPartial);

    expect(result.completeness).toBe(0.5);
    expect(result.totalScore).toBeCloseTo(0.56, 2);
    expect(result.status).toBe(MatchStatus.PARTIAL);
  });

  it("correctly assigns MISMATCH status (< 0.25)", () => {
    // Relevance 0.0 (FOOD vs EDUCATION) * 0.35 = 0
    // Location 0.7 (same city) * 0.15 = 0.105
    // Total known weights = 0.50
    // rawScore = 0.105 / 0.50 = 0.21 -> MISMATCH (< 0.25)
    const instMismatch: InstitutionScoringInput = {
      id: "inst-mis",
      name: "Inst Mismatch",
      city: "Bogor",
      district: "Cileungsi",
      status: InstitutionStatus.ACTIVE,
      needs: [
        {
          category: NeedCategory.FOOD,
          description: "Bantuan pangan",
          estimatedCost: null,
          startDate: null,
          endDate: null,
          resources: [],
        },
      ],
    };

    const projMismatch: ProjectScoringInput = {
      ...fullProject,
      district: "Bogor Barat",
      budget: null,
      startDate: null,
      endDate: null,
    };

    const result = calculateMatchScore(projMismatch, instMismatch);

    expect(result.completeness).toBe(0.5);
    expect(result.totalScore).toBeCloseTo(0.21, 2);
    expect(result.status).toBe(MatchStatus.MISMATCH);
  });

  describe("sortMatchResults", () => {
    it("sorts by totalScore DESC, null scores at the bottom, completeness DESC, and name ASC", () => {
      const items: FinalMatchResult[] = [
        {
          institutionId: "3",
          institutionName: "Yayasan C",
          totalScore: null,
          completeness: 0.35,
          status: MatchStatus.UNKNOWN,
          algorithmVersion: "1.0.0",
          factors: [],
        },
        {
          institutionId: "1",
          institutionName: "Yayasan Z",
          totalScore: 0.85,
          completeness: 1.0,
          status: MatchStatus.MATCH,
          algorithmVersion: "1.0.0",
          factors: [],
        },
        {
          institutionId: "2",
          institutionName: "Yayasan A",
          totalScore: 0.85,
          completeness: 1.0,
          status: MatchStatus.MATCH,
          algorithmVersion: "1.0.0",
          factors: [],
        },
        {
          institutionId: "4",
          institutionName: "Yayasan B",
          totalScore: 0.50,
          completeness: 0.85,
          status: MatchStatus.PARTIAL,
          algorithmVersion: "1.0.0",
          factors: [],
        },
        {
          institutionId: "5",
          institutionName: "Yayasan D",
          totalScore: null,
          completeness: 0.45,
          status: MatchStatus.UNKNOWN,
          algorithmVersion: "1.0.0",
          factors: [],
        },
      ];

      const sorted = sortMatchResults(items);

      // Order should be:
      // 1. Yayasan A (score 0.85, comp 1.0, name A)
      // 2. Yayasan Z (score 0.85, comp 1.0, name Z)
      // 3. Yayasan B (score 0.50, comp 0.85)
      // 4. Yayasan D (score null, comp 0.45)
      // 5. Yayasan C (score null, comp 0.35)
      expect(sorted[0].institutionName).toBe("Yayasan A");
      expect(sorted[1].institutionName).toBe("Yayasan Z");
      expect(sorted[2].institutionName).toBe("Yayasan B");
      expect(sorted[3].institutionName).toBe("Yayasan D");
      expect(sorted[4].institutionName).toBe("Yayasan C");
    });
  });
});
