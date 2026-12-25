import { MatchFactorType } from "@/app/generated/prisma/client";
import { FACTOR_WEIGHTS } from "./config";
import { FactorScoreResult, ProjectScoringInput, InstitutionScoringInput } from "./types";

/**
 * Menghitung skor keselarasan timeline/jadwal antara Project dan Institution:
 * - Overlap penuh (periode project mencakup kebutuhan atau kebutuhan berjalan di dalam periode) = 1.0
 * - Overlap sebagian (ada irisan waktu) = 0.5
 * - Tidak overlap atau kebutuhan sudah lewat = 0.0
 * - Tanggal tidak lengkap / tidak diketahui = null
 */
export function scoreTimeline(
  project: ProjectScoringInput,
  institution: InstitutionScoringInput
): FactorScoreResult {
  const weight = FACTOR_WEIGHTS.TIMELINE;

  if (!project.startDate || !project.endDate) {
    return {
      type: MatchFactorType.TIMELINE,
      score: null,
      weight,
      evidence: "Tanggal pelaksanaan proyek belum ditentukan.",
    };
  }

  const pStart = new Date(project.startDate).getTime();
  const pEnd = new Date(project.endDate).getTime();

  if (isNaN(pStart) || isNaN(pEnd) || pStart > pEnd) {
    return {
      type: MatchFactorType.TIMELINE,
      score: null,
      weight,
      evidence: "Rentang tanggal proyek tidak valid.",
    };
  }

  // Filter kebutuhan institusi yang memiliki tanggal
  const needsWithDates = (institution.needs || []).filter(
    (n) => n.startDate || n.endDate
  );

  if (needsWithDates.length === 0) {
    return {
      type: MatchFactorType.TIMELINE,
      score: null,
      weight,
      evidence: "Institusi belum mencantumkan jadwal tanggal kebutuhan program.",
    };
  }

  let bestScore: number | null = null;
  let bestEvidence = "";

  for (const need of needsWithDates) {
    const nStart = need.startDate ? new Date(need.startDate).getTime() : pStart;
    const nEnd = need.endDate ? new Date(need.endDate).getTime() : pEnd;

    if (isNaN(nStart) || isNaN(nEnd)) continue;

    const overlap = pStart <= nEnd && pEnd >= nStart;

    if (!overlap) {
      if (bestScore === null || 0 > bestScore) {
        bestScore = 0.0;
        bestEvidence = "Jadwal proyek tidak beririsan dengan jadwal kebutuhan institusi.";
      }
    } else {
      // Cek apakah overlap penuh atau sebagian
      const fullOverlap =
        (pStart <= nStart && pEnd >= nEnd) || (nStart <= pStart && nEnd >= pEnd);

      if (fullOverlap) {
        bestScore = 1.0;
        bestEvidence = "Periode pelaksanaan proyek selaras penuh dengan jadwal kebutuhan institusi.";
        break; // Skor maksimal tercapai
      } else {
        if (bestScore === null || 0.5 > bestScore) {
          bestScore = 0.5;
          bestEvidence = "Periode pelaksanaan proyek beririsan sebagian dengan kebutuhan institusi.";
        }
      }
    }
  }

  return {
    type: MatchFactorType.TIMELINE,
    score: bestScore,
    weight,
    evidence: bestEvidence || "Data jadwal tidak mencukupi untuk penilaian.",
  };
}
