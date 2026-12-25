import { NeedCategory, MatchFactorType } from "@/app/generated/prisma/client";

export const ALGORITHM_VERSION = "1.0.0";

export const FACTOR_WEIGHTS: Record<MatchFactorType, number> = {
  NEED_RELEVANCE: 0.35,
  RESOURCES: 0.25,
  LOCATION: 0.15,
  TIMELINE: 0.15,
  BUDGET: 0.10,
};

export const MATCH_STATUS_THRESHOLDS = {
  MATCH_MIN: 0.75,
  PARTIAL_MIN: 0.25,
  COMPLETENESS_MIN: 0.50,
};

/**
 * Mapping kategori yang berhubungan (skor 0.5).
 * Kategori sama selalu 1.0.
 * Default mapping: EDUCATION <-> MENTORING, sisanya tidak ada relasi.
 */
export const RELATED_CATEGORIES: Partial<Record<NeedCategory, NeedCategory[]>> = {
  [NeedCategory.EDUCATION]: [NeedCategory.MENTORING],
  [NeedCategory.MENTORING]: [NeedCategory.EDUCATION],
};

/**
 * Relasi ketetanggaan wilayah (kecamatan berdekatan di Kota dan Kabupaten Bogor).
 * Nilai disimpan dalam format lowercase dan trimmed.
 */
export const ADJACENT_DISTRICTS: Record<string, string[]> = {
  "bogor tengah": ["bogor barat", "bogor selatan", "bogor timur", "bogor utara", "tanah sareal"],
  "bogor barat": ["bogor tengah", "bogor selatan", "tanah sareal", "dramaga", "ciomas"],
  "bogor selatan": ["bogor tengah", "bogor barat", "bogor timur", "ciawi", "tamansari", "cijeruk"],
  "bogor timur": ["bogor tengah", "bogor selatan", "bogor utara", "sukaraja", "ciawi"],
  "bogor utara": ["bogor tengah", "bogor timur", "tanah sareal", "sukaraja"],
  "tanah sareal": ["bogor tengah", "bogor barat", "bogor utara", "sukaraja", "kemang", "bojonggede"],
  "cibinong": ["bojonggede", "sukaraja", "citeureup", "babakan madang"],
  "dramaga": ["bogor barat", "ciomas", "ciampea", "tenjolaya"],
  "ciawi": ["bogor timur", "bogor selatan", "megamendung", "sukaraja", "caringin"],
  "cileungsi": ["klapanunggal", "gunung putri", "jonggol"],
  "gunung putri": ["cileungsi", "citeureup", "klapanunggal"],
  "citeureup": ["cibinong", "babakan madang", "gunung putri", "sukaraja"],
  "sukaraja": ["bogor utara", "bogor timur", "tanah sareal", "cibinong", "babakan madang"],
  "ciomas": ["bogor barat", "dramaga", "tamansari"],
};
