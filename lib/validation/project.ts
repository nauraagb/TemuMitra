import { z } from "zod";
import {
  NeedCategory,
  ProjectStatus,
  ResourceType,
} from "@/app/generated/prisma/client";

export const projectSchema = z
  .object({
    title: z.string().trim().min(1, "Judul tidak boleh kosong").max(150),
    description: z.string().trim().min(10, "Deskripsi minimal 10 karakter").max(2000),
    objective: z.string().trim().min(5, "Tujuan minimal 5 karakter").max(1000),
    beneficiaries: z.string().trim().min(2, "Penerima manfaat minimal 2 karakter").max(500),
    category: z.nativeEnum(NeedCategory),
    status: z.nativeEnum(ProjectStatus).optional(),
    city: z.string().trim().min(2, "Kota/kabupaten minimal 2 karakter").max(100),
    district: z.string().trim().max(100).nullable().optional(),
    startDate: z.coerce.date().nullable().optional(),
    endDate: z.coerce.date().nullable().optional(),
    budget: z.number().nonnegative("Anggaran tidak boleh negatif").nullable().optional(),
    volunteerCount: z.number().int("Jumlah relawan harus berupa bilangan bulat").nonnegative("Jumlah relawan tidak boleh negatif").nullable().optional(),
    resources: z
      .array(
        z.object({
          type: z.nativeEnum(ResourceType),
          label: z.string().trim().min(1, "Label resource tidak boleh kosong").max(100),
          quantity: z.number().int("Kuantitas harus bilangan bulat").positive("Kuantitas harus bernilai positif").nullable().optional(),
        })
      )
      .max(50)
      .default([]),
    skills: z
      .array(
        z.string().trim().min(1, "Skill tidak boleh kosong").max(100)
      )
      .max(50)
      .default([])
      .refine(
        (items) => {
          const seen = new Set<string>();
          for (const item of items) {
            const lower = item.toLowerCase();
            if (seen.has(lower)) return false;
            seen.add(lower);
          }
          return true;
        },
        { message: "Skills tidak boleh mengandung duplikat (case-insensitive)." }
      ),
  })
  .refine(
    (data) =>
      !data.startDate ||
      !data.endDate ||
      data.endDate >= data.startDate,
    {
      message: "Tanggal selesai tidak boleh sebelum tanggal mulai.",
      path: ["endDate"],
    }
  );

export type ProjectInput = z.infer<typeof projectSchema>;