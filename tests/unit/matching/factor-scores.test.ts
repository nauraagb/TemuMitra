import { describe, it, expect } from "vitest";
import { NeedCategory, ResourceType, InstitutionStatus } from "@/app/generated/prisma/client";
import { scoreRelevance } from "@/lib/matching/score-relevance";
import { scoreResources } from "@/lib/matching/score-resources";
import { scoreLocation, normalizeLocationName } from "@/lib/matching/score-location";
import { scoreTimeline } from "@/lib/matching/score-timeline";
import { scoreBudget } from "@/lib/matching/score-budget";
import { ProjectScoringInput, InstitutionScoringInput } from "@/lib/matching/types";

describe("Matching Factor Scoring (Pure Functions)", () => {
  const baseProject: ProjectScoringInput = {
    category: NeedCategory.EDUCATION,
    city: "Bogor",
    district: "Bogor Barat",
    startDate: new Date("2026-06-01"),
    endDate: new Date("2026-06-30"),
    budget: 3000000,
    volunteerCount: 5,
    resources: [{ type: ResourceType.GOODS, label: "Buku Tulis", quantity: 50 }],
    skills: [{ name: "Storytelling" }],
  };

  const baseInstitution: InstitutionScoringInput = {
    id: "inst-1",
    name: "Panti Asuhan Teladan",
    city: "Bogor",
    district: "Bogor Barat",
    status: InstitutionStatus.ACTIVE,
    needs: [
      {
        category: NeedCategory.EDUCATION,
        description: "Bantuan pendidikan anak",
        estimatedCost: 3000000,
        startDate: new Date("2026-06-05"),
        endDate: new Date("2026-06-25"),
        resources: [
          { type: ResourceType.VOLUNTEERS, label: "Tutor", quantity: 4 },
          { type: ResourceType.GOODS, label: "Buku Tulis", quantity: 40 },
          { type: ResourceType.SKILLS, label: "Storytelling" },
        ],
      },
    ],
  };

  describe("1. scoreRelevance", () => {
    it("returns 1.0 when category matches exactly", () => {
      const result = scoreRelevance(baseProject, baseInstitution);
      expect(result.score).toBe(1.0);
      expect(result.weight).toBe(0.35);
    });

    it("returns 0.5 when category is related (EDUCATION <-> MENTORING)", () => {
      const mentoringInst: InstitutionScoringInput = {
        ...baseInstitution,
        needs: [{ ...baseInstitution.needs[0], category: NeedCategory.MENTORING }],
      };
      const result = scoreRelevance(baseProject, mentoringInst);
      expect(result.score).toBe(0.5);
    });

    it("returns 0.0 when category is unrelated", () => {
      const foodInst: InstitutionScoringInput = {
        ...baseInstitution,
        needs: [{ ...baseInstitution.needs[0], category: NeedCategory.FOOD }],
      };
      const result = scoreRelevance(baseProject, foodInst);
      expect(result.score).toBe(0.0);
    });

    it("returns null when institution has no needs", () => {
      const noNeedsInst: InstitutionScoringInput = {
        ...baseInstitution,
        needs: [],
      };
      const result = scoreRelevance(baseProject, noNeedsInst);
      expect(result.score).toBeNull();
    });
  });

  describe("2. scoreResources", () => {
    it("returns 1.0 when all volunteers, goods, and skills are met", () => {
      const result = scoreResources(baseProject, baseInstitution);
      expect(result.score).toBe(1.0);
      expect(result.weight).toBe(0.25);
    });

    it("evaluates skills case-insensitively with trimming", () => {
      const inst: InstitutionScoringInput = {
        ...baseInstitution,
        needs: [
          {
            ...baseInstitution.needs[0],
            resources: [{ type: ResourceType.SKILLS, label: "  storytelling  " }],
          },
        ],
      };
      const result = scoreResources(baseProject, inst);
      expect(result.score).toBe(1.0);
    });

    it("calculates partial fulfillment ratio (fulfilled / total_checked)", () => {
      const inst: InstitutionScoringInput = {
        ...baseInstitution,
        needs: [
          {
            ...baseInstitution.needs[0],
            resources: [
              { type: ResourceType.VOLUNTEERS, label: "Relawan", quantity: 4 }, // fulfilled (project has 5)
              { type: ResourceType.GOODS, label: "Komputer", quantity: 10 }, // not fulfilled (project only has Buku Tulis)
            ],
          },
        ],
      };
      const result = scoreResources(baseProject, inst);
      expect(result.score).toBe(0.5); // 1 out of 2 fulfilled
    });

    it("returns null when institution has no resource needs listed", () => {
      const inst: InstitutionScoringInput = {
        ...baseInstitution,
        needs: [{ ...baseInstitution.needs[0], resources: [] }],
      };
      const result = scoreResources(baseProject, inst);
      expect(result.score).toBeNull();
    });
  });

  describe("3. scoreLocation", () => {
    it("returns 1.0 for same district", () => {
      const result = scoreLocation(baseProject, baseInstitution);
      expect(result.score).toBe(1.0);
      expect(result.weight).toBe(0.15);
    });

    it("normalizes administrative prefixes (Kota, Kabupaten, Kecamatan)", () => {
      expect(normalizeLocationName("Kota Bogor")).toBe("bogor");
      expect(normalizeLocationName("Kecamatan Bogor Barat")).toBe("bogor barat");
      expect(normalizeLocationName("Kab. Bogor")).toBe("bogor");
    });

    it("returns 0.5 for adjacent districts based on config table", () => {
      const adjacentInst: InstitutionScoringInput = {
        ...baseInstitution,
        district: "Bogor Tengah", // Bogor Barat is adjacent to Bogor Tengah
      };
      const result = scoreLocation(baseProject, adjacentInst);
      expect(result.score).toBe(0.5);
    });

    it("returns 0.7 for same city but non-adjacent district", () => {
      const sameCityInst: InstitutionScoringInput = {
        ...baseInstitution,
        district: "Cileungsi", // Not adjacent to Bogor Barat, but test same city logic
        city: "Bogor",
      };
      const result = scoreLocation(baseProject, sameCityInst);
      expect(result.score).toBe(0.7);
    });

    it("returns 0.0 for different cities", () => {
      const diffCityInst: InstitutionScoringInput = {
        ...baseInstitution,
        city: "Bandung",
        district: "Coblong",
      };
      const result = scoreLocation(baseProject, diffCityInst);
      expect(result.score).toBe(0.0);
    });

    it("returns null if city is missing", () => {
      const noCityProj: ProjectScoringInput = { ...baseProject, city: "" };
      const result = scoreLocation(noCityProj, baseInstitution);
      expect(result.score).toBeNull();
    });
  });

  describe("4. scoreTimeline", () => {
    it("returns 1.0 for full overlap", () => {
      // project is June 1 to June 30, need is June 5 to June 25 (need falls completely within project)
      const result = scoreTimeline(baseProject, baseInstitution);
      expect(result.score).toBe(1.0);
      expect(result.weight).toBe(0.15);
    });

    it("returns 0.5 for partial overlap", () => {
      const partialInst: InstitutionScoringInput = {
        ...baseInstitution,
        needs: [
          {
            ...baseInstitution.needs[0],
            startDate: new Date("2026-06-20"),
            endDate: new Date("2026-07-15"),
          },
        ],
      };
      const result = scoreTimeline(baseProject, partialInst);
      expect(result.score).toBe(0.5);
    });

    it("returns 0.0 when dates do not overlap or need is already past", () => {
      const noOverlapInst: InstitutionScoringInput = {
        ...baseInstitution,
        needs: [
          {
            ...baseInstitution.needs[0],
            startDate: new Date("2026-08-01"),
            endDate: new Date("2026-08-31"),
          },
        ],
      };
      const result = scoreTimeline(baseProject, noOverlapInst);
      expect(result.score).toBe(0.0);
    });

    it("returns null when project dates are missing", () => {
      const noDateProj: ProjectScoringInput = {
        ...baseProject,
        startDate: null,
        endDate: null,
      };
      const result = scoreTimeline(noDateProj, baseInstitution);
      expect(result.score).toBeNull();
    });

    it("returns null when institution needs have no dates", () => {
      const noDateInst: InstitutionScoringInput = {
        ...baseInstitution,
        needs: [{ ...baseInstitution.needs[0], startDate: null, endDate: null }],
      };
      const result = scoreTimeline(baseProject, noDateInst);
      expect(result.score).toBeNull();
    });
  });

  describe("5. scoreBudget", () => {
    it("returns 1.0 when project budget >= estimated cost", () => {
      const result = scoreBudget(baseProject, baseInstitution);
      expect(result.score).toBe(1.0);
      expect(result.weight).toBe(0.10);
    });

    it("returns min(1, budget / estimatedCost) when budget < estimated cost", () => {
      const highCostInst: InstitutionScoringInput = {
        ...baseInstitution,
        needs: [{ ...baseInstitution.needs[0], estimatedCost: 6000000 }], // project budget is 3,000,000
      };
      const result = scoreBudget(baseProject, highCostInst);
      expect(result.score).toBe(0.5);
    });

    it("returns 1.0 when estimatedCost is 0", () => {
      const zeroCostInst: InstitutionScoringInput = {
        ...baseInstitution,
        needs: [{ ...baseInstitution.needs[0], estimatedCost: 0 }],
      };
      const result = scoreBudget(baseProject, zeroCostInst);
      expect(result.score).toBe(1.0);
    });

    it("returns null when project budget is null (budget kosong != 0)", () => {
      const nullBudgetProj: ProjectScoringInput = {
        ...baseProject,
        budget: null,
      };
      const result = scoreBudget(nullBudgetProj, baseInstitution);
      expect(result.score).toBeNull();
    });

    it("returns null when institution estimated cost is null or missing", () => {
      const nullCostInst: InstitutionScoringInput = {
        ...baseInstitution,
        needs: [{ ...baseInstitution.needs[0], estimatedCost: null }],
      };
      const result = scoreBudget(baseProject, nullCostInst);
      expect(result.score).toBeNull();
    });
  });
});
