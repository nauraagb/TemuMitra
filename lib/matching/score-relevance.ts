import { MatchFactorType } from "@/app/generated/prisma/client";
import { FACTOR_WEIGHTS, RELATED_CATEGORIES } from "./config";
import { FactorScoreResult, ProjectScoringInput, InstitutionScoringInput } from "./types";

/**
 * Menghitung skor relevance kategori antara Project dan Institution.
 * - Kategori sama = 1.0
 * - Kategori berhubungan (berdasarkan config) = 0.5
 * - Tidak sesuai = 0.0
 * - Kebutuhan institusi kosong/tidak diketahui = null
 */
export function scoreRelevance(
  project: ProjectScoringInput,
  institution: InstitutionScoringInput
): FactorScoreResult {
  const weight = FACTOR_WEIGHTS.NEED_RELEVANCE;

  if (!institution.needs || institution.needs.length === 0) {
    return {
      type: MatchFactorType.NEED_RELEVANCE,
      score: null,
      weight,
      evidence: "Institusi belum mencantumkan daftar kebutuhan program.",
    };
  }

  // Cek apakah ada kebutuhan dengan kategori persis sama
  const hasExactCategory = institution.needs.some(
    (need) => need.category === project.category
  );
  if (hasExactCategory) {
    return {
      type: MatchFactorType.NEED_RELEVANCE,
      score: 1.0,
      weight,
      evidence: `Kategori proyek (${project.category}) sesuai langsung dengan kebutuhan institusi.`,
    };
  }

  // Cek apakah ada kebutuhan dengan kategori yang berhubungan
  const relatedList = RELATED_CATEGORIES[project.category] || [];
  const relatedNeed = institution.needs.find((need) =>
    relatedList.includes(need.category)
  );

  if (relatedNeed) {
    return {
      type: MatchFactorType.NEED_RELEVANCE,
      score: 0.5,
      weight,
      evidence: `Kategori proyek (${project.category}) berhubungan dengan kebutuhan institusi (${relatedNeed.category}).`,
    };
  }

  return {
    type: MatchFactorType.NEED_RELEVANCE,
    score: 0.0,
    weight,
    evidence: `Kategori proyek (${project.category}) tidak sesuai dengan kategori kebutuhan institusi saat ini.`,
  };
}
