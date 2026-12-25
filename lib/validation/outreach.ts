import { z } from "zod";
import { OutreachStatus } from "@/app/generated/prisma/client";

export const MAX_OUTREACH_NOTE_LENGTH = 1000;

export const createOutreachSchema = z.object({
  institutionId: z.string().trim().min(1, "Institusi wajib dipilih."),
  status: z.nativeEnum(OutreachStatus),
  note: z
    .string()
    .trim()
    .max(
      MAX_OUTREACH_NOTE_LENGTH,
      `Catatan maksimal ${MAX_OUTREACH_NOTE_LENGTH} karakter.`
    )
    .nullable()
    .optional(),
  followUpDate: z.coerce
    .date({ message: "Tanggal follow-up tidak valid." })
    .nullable()
    .optional(),
  occurredAt: z.coerce
    .date({ message: "Tanggal aktivitas tidak valid." })
    .optional(),
});

export type CreateOutreachInput = z.infer<typeof createOutreachSchema>;

export const outreachQuerySchema = z.object({
  institutionId: z.string().trim().min(1).optional(),
});

export type OutreachQueryInput = z.infer<typeof outreachQuerySchema>;
