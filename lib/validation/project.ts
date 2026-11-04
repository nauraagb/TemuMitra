import { z } from "zod";
import {
  NeedCategory,
  ResourceType,
} from "@/app/generated/prisma/client";

export const projectSchema = z.object({
  title: z.string().trim().min(3).max(150),
  description: z.string().trim().min(10).max(2000),
  objective: z.string().trim().min(5).max(1000),
  beneficiaries: z.string().trim().min(2).max(500),
  category: z.nativeEnum(NeedCategory),
  city: z.string().trim().min(2).max(100),
  district: z.string().trim().max(100).optional(),
  startDate: z.coerce.date().optional(),
  endDate: z.coerce.date().optional(),
  budget: z.number().nonnegative().optional(),
  volunteerCount: z.number().int().nonnegative().optional(),
  resources: z.array(
    z.object({
      type: z.nativeEnum(ResourceType),
      label: z.string().trim().min(1).max(100),
      quantity: z.number().int().positive().optional(),
    }),
  ).max(50).default([]),
  skills: z.array(
    z.string().trim().min(1).max(100),
  ).max(50).default([]),
}).refine(
  (data) =>
    !data.startDate ||
    !data.endDate ||
    data.endDate >= data.startDate,
  {
    message: "Tanggal selesai harus setelah tanggal mulai.",
    path: ["endDate"],
  },
);

export type ProjectInput = z.infer<typeof projectSchema>;