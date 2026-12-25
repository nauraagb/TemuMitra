import {
  parsedProjectPreviewSchema,
  type ParsedProjectPreview,
} from "@/lib/validation/ai";
import { generateStructuredJson } from "./gemini";
import {
  buildProjectParserUserPrompt,
  PROJECT_PARSER_RESPONSE_SCHEMA,
  PROJECT_PARSER_SYSTEM_INSTRUCTION,
} from "./prompts";

export class AIOutputValidationError extends Error {
  constructor(
    message = "Hasil ekstraksi AI tidak sesuai format yang diharapkan. Silakan coba lagi atau isi form secara manual."
  ) {
    super(message);
    this.name = "AIOutputValidationError";
  }
}

/**
 * Mengubah teks deskripsi natural menjadi PREVIEW data proyek terstruktur.
 * - Tidak pernah menulis ke database.
 * - Output AI dianggap data tidak tepercaya dan wajib lolos validasi Zod.
 */
export async function parseProjectDescription(
  text: string
): Promise<ParsedProjectPreview> {
  const rawJson = await generateStructuredJson({
    systemInstruction: PROJECT_PARSER_SYSTEM_INSTRUCTION,
    userPrompt: buildProjectParserUserPrompt(text),
    responseSchema: PROJECT_PARSER_RESPONSE_SCHEMA,
  });

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawJson);
  } catch {
    throw new AIOutputValidationError();
  }

  const validated = parsedProjectPreviewSchema.safeParse(parsedJson);
  if (!validated.success) {
    throw new AIOutputValidationError();
  }

  // Deduplikasi skills secara case-insensitive setelah trim (mempertahankan kemunculan pertama)
  const seenSkills = new Set<string>();
  const uniqueSkills: string[] = [];
  for (const rawSkill of validated.data.fields.skills) {
    const trimmed = rawSkill.trim();
    const lower = trimmed.toLowerCase();
    if (trimmed && !seenSkills.has(lower)) {
      seenSkills.add(lower);
      uniqueSkills.push(trimmed);
    }
  }

  return {
    ...validated.data,
    fields: {
      ...validated.data.fields,
      skills: uniqueSkills,
    },
  };
}
