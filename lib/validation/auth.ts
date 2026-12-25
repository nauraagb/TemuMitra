import { z } from "zod";

export const registerSchema = z.object({
  email: z
    .string()
    .trim()
    .email("Format email tidak valid")
    .transform((value) => value.toLowerCase()),

  password: z
    .string()
    .min(8, "Password minimal 8 karakter")
    .max(72, "Password maksimal 72 karakter"),

  organizationName: z
    .string()
    .trim()
    .min(2, "Nama organisasi minimal 2 karakter")
    .max(100, "Nama organisasi maksimal 100 karakter"),

  description: z
    .string()
    .trim()
    .max(500, "Deskripsi maksimal 500 karakter")
    .optional(),

  city: z
    .string()
    .trim()
    .min(2, "Kota/kabupaten wajib diisi")
    .max(100),

  district: z
    .string()
    .trim()
    .max(100)
    .optional(),
});

export type RegisterInput = z.infer<typeof registerSchema>;

export const onboardingSchema = z.object({
  organizationName: z
    .string()
    .trim()
    .min(2, "Nama organisasi minimal 2 karakter")
    .max(100, "Nama organisasi maksimal 100 karakter"),

  description: z
    .string()
    .trim()
    .max(500, "Deskripsi maksimal 500 karakter")
    .optional(),

  city: z
    .string()
    .trim()
    .min(2, "Kota/kabupaten wajib diisi")
    .max(100),

  district: z
    .string()
    .trim()
    .max(100)
    .optional(),
});

export type OnboardingInput = z.infer<typeof onboardingSchema>;