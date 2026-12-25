import { z } from "zod";
import { NeedCategory, ResourceType } from "@/app/generated/prisma/client";

export const MIN_AI_INPUT_LENGTH = 10;
export const MAX_AI_INPUT_LENGTH = 3000;

export const parseProjectInputSchema = z.object({
  text: z
    .string()
    .trim()
    .min(
      MIN_AI_INPUT_LENGTH,
      `Deskripsi proyek minimal ${MIN_AI_INPUT_LENGTH} karakter.`
    )
    .max(
      MAX_AI_INPUT_LENGTH,
      `Deskripsi proyek maksimal ${MAX_AI_INPUT_LENGTH} karakter.`
    ),
});

export type ParseProjectInput = z.infer<typeof parseProjectInputSchema>;

export const fieldCertaintySchema = z.enum([
  "EXPLICIT",
  "INFERRED",
  "UNKNOWN",
  "NEEDS_CONFIRMATION",
]);

export type FieldCertainty = z.infer<typeof fieldCertaintySchema>;

export const fieldMetaItemSchema = z.object({
  status: fieldCertaintySchema,
  note: z.string().trim().max(300).nullable().optional(),
});

const isoDateStringSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal harus YYYY-MM-DD.")
  .refine((val) => !Number.isNaN(new Date(`${val}T00:00:00.000Z`).getTime()), {
    message: "Tanggal tidak valid.",
  });

export const parsedProjectFieldsSchema = z
  .object({
    title: z.string().trim().max(150).nullable(),
    description: z.string().trim().max(2000).nullable(),
    objective: z.string().trim().max(1000).nullable(),
    beneficiaries: z.string().trim().max(500).nullable(),
    category: z.nativeEnum(NeedCategory).nullable(),
    city: z.string().trim().max(100).nullable(),
    district: z.string().trim().max(100).nullable(),
    startDate: isoDateStringSchema.nullable(),
    endDate: isoDateStringSchema.nullable(),
    budget: z.number().nonnegative().nullable(),
    volunteerCount: z.number().int().nonnegative().nullable(),
    resources: z
      .array(
        z.object({
          type: z.nativeEnum(ResourceType),
          label: z.string().trim().min(1).max(100),
          quantity: z.number().int().positive().nullable(),
        })
      )
      .max(50),
    skills: z.array(z.string().trim().min(1).max(100)).max(50),
  })
  .refine(
    (data) => {
      if (!data.startDate || !data.endDate) return true;
      return (
        new Date(`${data.endDate}T00:00:00.000Z`).getTime() >=
        new Date(`${data.startDate}T00:00:00.000Z`).getTime()
      );
    },
    {
      message: "Tanggal selesai tidak boleh sebelum tanggal mulai.",
      path: ["endDate"],
    }
  );

export const parsedProjectFieldMetaSchema = z.object({
  title: fieldMetaItemSchema,
  description: fieldMetaItemSchema,
  objective: fieldMetaItemSchema,
  beneficiaries: fieldMetaItemSchema,
  category: fieldMetaItemSchema,
  city: fieldMetaItemSchema,
  district: fieldMetaItemSchema,
  startDate: fieldMetaItemSchema,
  endDate: fieldMetaItemSchema,
  budget: fieldMetaItemSchema,
  volunteerCount: fieldMetaItemSchema,
  resources: fieldMetaItemSchema,
  skills: fieldMetaItemSchema,
});

export const parsedProjectPreviewSchema = z.object({
  fields: parsedProjectFieldsSchema,
  fieldMeta: parsedProjectFieldMetaSchema,
  warnings: z.array(z.string().trim().min(1).max(300)).max(20).default([]),
});

export type ParsedProjectPreview = z.infer<typeof parsedProjectPreviewSchema>;
