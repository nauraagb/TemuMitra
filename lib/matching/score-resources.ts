import { MatchFactorType, ResourceType } from "@/app/generated/prisma/client";
import { FACTOR_WEIGHTS } from "./config";
import { FactorScoreResult, ProjectScoringInput, InstitutionScoringInput, NeedResourceData } from "./types";

/**
 * Menghitung kecocokan sumber daya dan skills antara Project dan Institution.
 * - Relawan dibandingkan jumlah
 * - Barang/peralatan/dana dibandingkan jenis dan kuantitas
 * - Skills dibandingkan kemampuan (case-insensitive setelah trim)
 * - Rumus: kebutuhan terpenuhi / kebutuhan yang diperiksa
 * - Jika kebutuhan tidak diketahui = null
 */
export function scoreResources(
  project: ProjectScoringInput,
  institution: InstitutionScoringInput
): FactorScoreResult {
  const weight = FACTOR_WEIGHTS.RESOURCES;

  // Kumpulkan semua resource yang dibutuhkan institusi di semua needs-nya
  const allNeedResources: NeedResourceData[] = (institution.needs || []).flatMap(
    (need) => need.resources || []
  );

  if (allNeedResources.length === 0) {
    return {
      type: MatchFactorType.RESOURCES,
      score: null,
      weight,
      evidence: "Institusi belum mencantumkan rincian kebutuhan relawan, barang, atau skill.",
    };
  }

  // Siapkan data sumber daya proyek
  const projectVolunteerCount = project.volunteerCount ?? 0;
  const projectVolunteerResourceSum = (project.resources || [])
    .filter((r) => r.type === ResourceType.VOLUNTEERS)
    .reduce((sum, r) => sum + (r.quantity ?? 1), 0);
  const totalProjectVolunteers = Math.max(projectVolunteerCount, projectVolunteerResourceSum);

  const projectSkillSet = new Set(
    (project.skills || []).map((s) => s.name.trim().toLowerCase())
  );
  // Tambahkan juga jika ada resource bertipe SKILLS
  (project.resources || [])
    .filter((r) => r.type === ResourceType.SKILLS)
    .forEach((r) => projectSkillSet.add(r.label.trim().toLowerCase()));

  const projectOtherResources = (project.resources || []).filter(
    (r) => r.type !== ResourceType.VOLUNTEERS && r.type !== ResourceType.SKILLS
  );

  let fulfilledCount = 0;
  const totalChecked = allNeedResources.length;

  for (const needRes of allNeedResources) {
    const needType = needRes.type;
    const needQuantity = needRes.quantity;
    const needLabelNorm = needRes.label.trim().toLowerCase();

    if (needType === ResourceType.VOLUNTEERS) {
      if (needQuantity !== null && needQuantity !== undefined && needQuantity > 0) {
        if (totalProjectVolunteers >= needQuantity) {
          fulfilledCount++;
        }
      } else {
        // Jika tidak ditentukan kuantitas, asal proyek menyediakan relawan
        if (totalProjectVolunteers > 0) {
          fulfilledCount++;
        }
      }
    } else if (needType === ResourceType.SKILLS) {
      // Cek apakah proyek memiliki skill yang cocok (case-insensitive trim)
      const hasSkill = Array.from(projectSkillSet).some(
        (pSkill) =>
          pSkill === needLabelNorm ||
          pSkill.includes(needLabelNorm) ||
          needLabelNorm.includes(pSkill)
      );
      if (hasSkill) {
        fulfilledCount++;
      }
    } else {
      // Barang / Peralatan / Dana / Lainnya
      const matchingRes = projectOtherResources.find(
        (pr) =>
          pr.type === needType &&
          (pr.label.trim().toLowerCase() === needLabelNorm ||
            pr.label.toLowerCase().includes(needLabelNorm) ||
            needLabelNorm.includes(pr.label.toLowerCase()))
      );

      if (matchingRes) {
        if (needQuantity !== null && needQuantity !== undefined && needQuantity > 0) {
          if (
            matchingRes.quantity === null ||
            matchingRes.quantity === undefined ||
            matchingRes.quantity >= needQuantity
          ) {
            fulfilledCount++;
          }
        } else {
          fulfilledCount++;
        }
      }
    }
  }

  const score = totalChecked > 0 ? fulfilledCount / totalChecked : null;
  const percentage = score !== null ? Math.round(score * 100) : 0;

  return {
    type: MatchFactorType.RESOURCES,
    score,
    weight,
    evidence: `${fulfilledCount} dari ${totalChecked} rincian kebutuhan institusi dapat dipenuhi (${percentage}%).`,
  };
}
