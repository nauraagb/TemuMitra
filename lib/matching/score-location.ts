import { MatchFactorType } from "@/app/generated/prisma/client";
import { FACTOR_WEIGHTS, ADJACENT_DISTRICTS } from "./config";
import { FactorScoreResult, ProjectScoringInput, InstitutionScoringInput } from "./types";

/**
 * Normalisasi nama kota/kecamatan (lowercase, trim, hapus prefix administratif).
 */
export function normalizeLocationName(name?: string | null): string {
  if (!name) return "";
  return name
    .toLowerCase()
    .trim()
    .replace(/^(kota|kabupaten|kab\.|kecamatan|kec\.)\s+/i, "")
    .trim();
}

/**
 * Menghitung skor lokasi antara Project dan Institution:
 * - Kecamatan sama = 1.0
 * - Kota/kabupaten sama = 0.7
 * - Kecamatan berdekatan (tabel eksplisit) = 0.5
 * - Berbeda = 0.0
 * - Lokasi kosong / tidak diketahui = null
 */
export function scoreLocation(
  project: ProjectScoringInput,
  institution: InstitutionScoringInput
): FactorScoreResult {
  const weight = FACTOR_WEIGHTS.LOCATION;

  const projCity = normalizeLocationName(project.city);
  const instCity = normalizeLocationName(institution.city);

  if (!projCity || !instCity) {
    return {
      type: MatchFactorType.LOCATION,
      score: null,
      weight,
      evidence: "Data kota/kabupaten belum lengkap.",
    };
  }

  const projDistrict = normalizeLocationName(project.district);
  const instDistrict = normalizeLocationName(institution.district);

  // Jika kedua pihak mencantumkan kecamatan
  if (projDistrict && instDistrict) {
    if (projDistrict === instDistrict) {
      return {
        type: MatchFactorType.LOCATION,
        score: 1.0,
        weight,
        evidence: `Kecamatan sama (${project.district}, ${project.city}).`,
      };
    }

    // Cek relasi ketetanggaan wilayah dari tabel config
    const isAdjacent =
      ADJACENT_DISTRICTS[projDistrict]?.includes(instDistrict) ||
      ADJACENT_DISTRICTS[instDistrict]?.includes(projDistrict);

    if (isAdjacent) {
      return {
        type: MatchFactorType.LOCATION,
        score: 0.5,
        weight,
        evidence: `Kecamatan berdekatan (${project.district} dan ${institution.district}).`,
      };
    }

    if (projCity === instCity) {
      return {
        type: MatchFactorType.LOCATION,
        score: 0.7,
        weight,
        evidence: `Kota/kabupaten sama (${project.city}), namun berada di kecamatan berbeda.`,
      };
    }

    return {
      type: MatchFactorType.LOCATION,
      score: 0.0,
      weight,
      evidence: `Wilayah berbeda (${project.city} vs ${institution.city}).`,
    };
  }

  // Jika salah satu atau kedua kecamatan kosong, cek kesamaan kota
  if (projCity === instCity) {
    return {
      type: MatchFactorType.LOCATION,
      score: 0.7,
      weight,
      evidence: `Kota/kabupaten sama (${project.city}), rincian kecamatan tidak lengkap.`,
    };
  }

  return {
    type: MatchFactorType.LOCATION,
    score: 0.0,
    weight,
    evidence: `Kota/kabupaten berbeda (${project.city} vs ${institution.city}).`,
  };
}
