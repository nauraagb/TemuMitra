import { MatchStatus } from "@/app/generated/prisma/client";
import { ALGORITHM_VERSION, MATCH_STATUS_THRESHOLDS } from "./config";
import {
  ProjectScoringInput,
  InstitutionScoringInput,
  FactorScoreResult,
  FinalMatchResult,
} from "./types";
import { scoreRelevance } from "./score-relevance";
import { scoreResources } from "./score-resources";
import { scoreLocation } from "./score-location";
import { scoreTimeline } from "./score-timeline";
import { scoreBudget } from "./score-budget";

/**
 * Menghitung total skor, kelengkapan (completeness), dan status match
 * untuk satu pasangan Project dan Institution.
 * Fungsi ini MURNI (pure function), tanpa efek samping dan tanpa akses DB.
 */
export function calculateMatchScore(
  project: ProjectScoringInput,
  institution: InstitutionScoringInput
): FinalMatchResult {
  const factors: FactorScoreResult[] = [
    scoreRelevance(project, institution),
    scoreResources(project, institution),
    scoreLocation(project, institution),
    scoreTimeline(project, institution),
    scoreBudget(project, institution),
  ];

  let sumKnownWeights = 0;
  let sumWeightedScores = 0;

  for (const factor of factors) {
    if (factor.score !== null && !isNaN(factor.score)) {
      sumKnownWeights += factor.weight;
      sumWeightedScores += factor.weight * factor.score;
    }
  }

  // Normalisasi float precision untuk completeness (misal 0.5000000000000001 -> 0.5)
  const completeness = Math.round(sumKnownWeights * 10000) / 10000;

  let totalScore: number | null = null;
  let status: MatchStatus = MatchStatus.UNKNOWN;

  // Jika completeness < 0.5 -> totalScore null, status UNKNOWN
  if (completeness >= MATCH_STATUS_THRESHOLDS.COMPLETENESS_MIN && sumKnownWeights > 0) {
    const rawScore = sumWeightedScores / sumKnownWeights;
    totalScore = Math.min(1.0, Math.max(0.0, rawScore));

    if (totalScore >= MATCH_STATUS_THRESHOLDS.MATCH_MIN) {
      status = MatchStatus.MATCH;
    } else if (totalScore >= MATCH_STATUS_THRESHOLDS.PARTIAL_MIN) {
      status = MatchStatus.PARTIAL;
    } else {
      status = MatchStatus.MISMATCH;
    }
  } else {
    totalScore = null;
    status = MatchStatus.UNKNOWN;
  }

  return {
    institutionId: institution.id,
    institutionName: institution.name,
    totalScore,
    completeness,
    status,
    algorithmVersion: ALGORITHM_VERSION,
    factors,
  };
}

/**
 * Mengurutkan hasil matching sesuai kriteria aturan:
 * 1. totalScore tertinggi (skor null diletakkan paling bawah)
 * 2. completeness tertinggi
 * 3. nama institusi alfabetis (A-Z)
 */
export function sortMatchResults(results: FinalMatchResult[]): FinalMatchResult[] {
  return [...results].sort((a, b) => {
    // 1. totalScore descending (null diletakkan di bawah)
    if (a.totalScore !== null && b.totalScore !== null) {
      if (b.totalScore !== a.totalScore) {
        return b.totalScore - a.totalScore;
      }
    } else if (a.totalScore !== null && b.totalScore === null) {
      return -1;
    } else if (a.totalScore === null && b.totalScore !== null) {
      return 1;
    }

    // 2. completeness descending
    if (b.completeness !== a.completeness) {
      return b.completeness - a.completeness;
    }

    // 3. Nama institusi alfabetis ascending
    return a.institutionName.localeCompare(b.institutionName, "id", {
      sensitivity: "base",
    });
  });
}
