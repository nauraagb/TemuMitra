import { MatchFactorType } from "@/app/generated/prisma/client";
import { FACTOR_WEIGHTS } from "./config";
import { FactorScoreResult, ProjectScoringInput, InstitutionScoringInput } from "./types";

/**
 * Menghitung skor kecukupan anggaran:
 * - min(1, projectBudget / estimatedCost)
 * - estimatedCost = 0 -> 1.0
 * - Salah satu nilai tidak diketahui -> null (Budget kosong != 0)
 */
export function scoreBudget(
  project: ProjectScoringInput,
  institution: InstitutionScoringInput
): FactorScoreResult {
  const weight = FACTOR_WEIGHTS.BUDGET;

  if (project.budget === null || project.budget === undefined) {
    return {
      type: MatchFactorType.BUDGET,
      score: null,
      weight,
      evidence: "Anggaran proyek belum ditentukan.",
    };
  }

  // Cari kebutuhan institusi yang mencantumkan estimatedCost
  const needsWithCost = (institution.needs || []).filter(
    (n) => n.estimatedCost !== null && n.estimatedCost !== undefined
  );

  if (needsWithCost.length === 0) {
    return {
      type: MatchFactorType.BUDGET,
      score: null,
      weight,
      evidence: "Institusi belum mencantumkan estimasi biaya kebutuhan.",
    };
  }

  const totalEstimatedCost = needsWithCost.reduce(
    (sum, n) => sum + (n.estimatedCost ?? 0),
    0
  );

  if (totalEstimatedCost === 0) {
    return {
      type: MatchFactorType.BUDGET,
      score: 1.0,
      weight,
      evidence: "Kebutuhan institusi tidak memerlukan pembiayaan anggaran (Rp0).",
    };
  }

  const ratio = project.budget / totalEstimatedCost;
  const score = Math.min(1.0, Math.max(0.0, ratio));
  const percentage = Math.round(ratio * 100);

  return {
    type: MatchFactorType.BUDGET,
    score,
    weight,
    evidence: `Anggaran proyek (Rp${project.budget.toLocaleString("id-ID")}) mencakup ${percentage}% dari estimasi biaya kebutuhan (Rp${totalEstimatedCost.toLocaleString("id-ID")}).`,
  };
}
