import { prisma } from "@/lib/db/prisma";

export class InstitutionNotFoundError extends Error {
  constructor(message = "Institusi tidak ditemukan atau tidak aktif.") {
    super(message);
    this.name = "InstitutionNotFoundError";
  }
}

/**
 * Menyimpan institusi ke daftar favorit organisasi (idempoten).
 * Institusi harus ada dan berstatus ACTIVE.
 */
export async function addFavorite(
  organizationId: string,
  institutionId: string
) {
  const institution = await prisma.institution.findFirst({
    where: {
      id: institutionId,
      status: "ACTIVE",
    },
    select: { id: true },
  });

  if (!institution) {
    throw new InstitutionNotFoundError();
  }

  return prisma.savedInstitution.upsert({
    where: {
      organizationId_institutionId: {
        organizationId,
        institutionId,
      },
    },
    update: {},
    create: {
      organizationId,
      institutionId,
    },
    select: {
      id: true,
      organizationId: true,
      institutionId: true,
      createdAt: true,
    },
  });
}

/**
 * Menghapus institusi dari daftar favorit organisasi.
 * Memakai deleteMany agar idempoten dan aman meskipun belum tersimpan.
 */
export async function removeFavorite(
  organizationId: string,
  institutionId: string
) {
  const result = await prisma.savedInstitution.deleteMany({
    where: {
      organizationId,
      institutionId,
    },
  });

  return { removedCount: result.count };
}

/**
 * Mengambil seluruh institusi aktif yang difavoritkan organisasi.
 */
export async function listFavorites(organizationId: string) {
  return prisma.savedInstitution.findMany({
    where: {
      organizationId,
      institution: {
        status: "ACTIVE",
      },
    },
    orderBy: {
      createdAt: "desc",
    },
    select: {
      id: true,
      institutionId: true,
      createdAt: true,
      institution: {
        select: {
          id: true,
          name: true,
          type: true,
          city: true,
          district: true,
          description: true,
          source: true,
          checkedAt: true,
        },
      },
    },
  });
}

/**
 * Mengambil daftar ID institusi yang difavoritkan oleh organisasi (untuk sinkronisasi UI).
 */
export async function listFavoriteInstitutionIds(
  organizationId: string
): Promise<string[]> {
  const rows = await prisma.savedInstitution.findMany({
    where: {
      organizationId,
      institution: {
        status: "ACTIVE",
      },
    },
    select: {
      institutionId: true,
    },
  });

  return rows.map((r) => r.institutionId);
}
