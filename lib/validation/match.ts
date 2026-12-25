import { z } from "zod";
import { MatchStatus } from "@/app/generated/prisma/client";

export const matchQuerySchema = z.object({
  status: z.nativeEnum(MatchStatus).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export type MatchQueryInput = z.infer<typeof matchQuerySchema>;
