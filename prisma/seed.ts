import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import {
  PrismaClient,
  InstitutionType,
  NeedCategory,
  ResourceType,
} from "../app/generated/prisma/client";

const adapter = new PrismaPg({
    connectionString: process.env.DATABASE_URL!,
});

const prisma = new PrismaClient({ adapter });

const institutions = [
  {
    id: "demo-inst-001",
    name: "Panti Asuhan Pelita Harapan",
    type: InstitutionType.ORPHANAGE,
    city: "Bogor",
    district: "Bogor Barat",
    description: "Simulasi panti asuhan yang mendukung pendidikan anak.",
    needs: [{
      category: NeedCategory.EDUCATION,
      description: "Pendampingan belajar matematika dan bahasa Inggris.",
      estimatedCost: 1500000,
      resources: [{ type: ResourceType.VOLUNTEERS, label: "Tutor", quantity: 4 }],
    }],
  },
  {
    id: "demo-inst-002",
    name: "Yayasan Tunas Cendekia",
    type: InstitutionType.FOUNDATION,
    city: "Bogor",
    district: "Bogor Tengah",
    description: "Simulasi yayasan pendidikan anak.",
    needs: [{
      category: NeedCategory.EDUCATION,
      description: "Penyediaan buku bacaan anak.",
      estimatedCost: 2000000,
      resources: [{ type: ResourceType.GOODS, label: "Buku bacaan", quantity: 100 }],
    }],
  },
  {
    id: "demo-inst-003",
    name: "Sekolah Harapan Bangsa",
    type: InstitutionType.SCHOOL,
    city: "Bogor",
    district: "Bogor Selatan",
    description: "Simulasi sekolah dengan fasilitas belajar terbatas.",
    needs: [{
      category: NeedCategory.FACILITY,
      description: "Perbaikan meja dan kursi kelas.",
      estimatedCost: 3000000,
      resources: [{ type: ResourceType.FUNDING, label: "Dana perbaikan", quantity: 1 }],
    }],
  },
  {
    id: "demo-inst-004",
    name: "Komunitas Belajar Langkah Kecil",
    type: InstitutionType.COMMUNITY,
    city: "Bogor",
    district: "Tanah Sareal",
    description: "Simulasi komunitas belajar anak.",
    needs: [{
      category: NeedCategory.MENTORING,
      description: "Relawan untuk kegiatan akhir pekan.",
      estimatedCost: 500000,
      resources: [{ type: ResourceType.VOLUNTEERS, label: "Relawan", quantity: 5 }],
    }],
  },
  {
    id: "demo-inst-005",
    name: "Rumah Singgah Bintang Kecil",
    type: InstitutionType.OTHER,
    city: "Bogor",
    district: "Bogor Timur",
    description: "Simulasi rumah singgah untuk anak dan keluarga.",
    needs: [{
      category: NeedCategory.HEALTH,
      description: "Paket kebersihan dan edukasi kesehatan.",
      estimatedCost: 1200000,
      resources: [{ type: ResourceType.GOODS, label: "Paket kebersihan", quantity: 30 }],
    }],
  },
  {
    id: "demo-inst-006",
    name: "Panti Asuhan Kasih Sesama",
    type: InstitutionType.ORPHANAGE,
    city: "Bogor",
    district: "Bogor Utara",
    description: "Simulasi panti asuhan.",
    needs: [{
      category: NeedCategory.FOOD,
      description: "Bantuan bahan pangan bulanan.",
      estimatedCost: 2500000,
      resources: [{ type: ResourceType.GOODS, label: "Paket bahan pangan", quantity: 25 }],
    }],
  },
  {
    id: "demo-inst-007",
    name: "Yayasan Citra Mandiri",
    type: InstitutionType.FOUNDATION,
    city: "Kabupaten Bogor",
    district: "Cibinong",
    description: "Simulasi yayasan pemberdayaan masyarakat.",
    needs: [{
      category: NeedCategory.EDUCATION,
      description: "Pelatihan literasi digital dasar.",
      estimatedCost: 1800000,
      resources: [{ type: ResourceType.VOLUNTEERS, label: "Fasilitator", quantity: 3 }],
    }],
  },
  {
    id: "demo-inst-008",
    name: "Sekolah Rakyat Mekar",
    type: InstitutionType.SCHOOL,
    city: "Kabupaten Bogor",
    district: "Dramaga",
    description: "Simulasi sekolah dengan kebutuhan alat belajar.",
    needs: [{
      category: NeedCategory.EDUCATION,
      description: "Alat tulis dan perlengkapan belajar.",
      estimatedCost: 1000000,
      resources: [{ type: ResourceType.GOODS, label: "Paket alat tulis", quantity: 50 }],
    }],
  },
  {
    id: "demo-inst-009",
    name: "Komunitas Sahabat Lingkungan",
    type: InstitutionType.COMMUNITY,
    city: "Bogor",
    district: "Bogor Tengah",
    description: "Simulasi komunitas lingkungan.",
    needs: [{
      category: NeedCategory.FACILITY,
      description: "Peralatan untuk kegiatan bersih lingkungan.",
      estimatedCost: 900000,
      resources: [{ type: ResourceType.EQUIPMENT, label: "Peralatan kebersihan", quantity: 10 }],
    }],
  },
  {
    id: "demo-inst-010",
    name: "Panti Asuhan Mentari",
    type: InstitutionType.ORPHANAGE,
    city: "Kabupaten Bogor",
    district: "Cileungsi",
    description: "Simulasi panti asuhan.",
    needs: [{
      category: NeedCategory.CLOTHING,
      description: "Pakaian layak pakai untuk anak.",
      estimatedCost: 1500000,
      resources: [{ type: ResourceType.GOODS, label: "Paket pakaian", quantity: 40 }],
    }],
  },
  {
    id: "demo-inst-011",
    name: "Yayasan Rumah Kreatif",
    type: InstitutionType.FOUNDATION,
    city: "Bogor",
    district: "Bogor Selatan",
    description: "Simulasi yayasan pengembangan kreativitas.",
    needs: [{
      category: NeedCategory.MENTORING,
      description: "Workshop seni dan kreativitas.",
      estimatedCost: 1200000,
      resources: [{ type: ResourceType.VOLUNTEERS, label: "Mentor seni", quantity: 2 }],
    }],
  },
  {
    id: "demo-inst-012",
    name: "Sekolah Pelita Desa",
    type: InstitutionType.SCHOOL,
    city: "Kabupaten Bogor",
    district: "Ciawi",
    description: "Simulasi sekolah di wilayah pedesaan.",
    needs: [{
      category: NeedCategory.FACILITY,
      description: "Perangkat komputer untuk pembelajaran.",
      estimatedCost: 5000000,
      resources: [{ type: ResourceType.EQUIPMENT, label: "Komputer", quantity: 5 }],
    }],
  },
  {
    id: "demo-inst-013",
    name: "Komunitas Generasi Cerdas",
    type: InstitutionType.COMMUNITY,
    city: "Bogor",
    district: "Bogor Barat",
    description: "Simulasi komunitas pendampingan remaja.",
    needs: [{
      category: NeedCategory.EDUCATION,
      description: "Kelas persiapan karier dan beasiswa.",
      estimatedCost: 800000,
      resources: [{ type: ResourceType.VOLUNTEERS, label: "Mentor", quantity: 4 }],
    }],
  },
  {
    id: "demo-inst-014",
    name: "Rumah Belajar Pelangi",
    type: InstitutionType.OTHER,
    city: "Kabupaten Bogor",
    district: "Gunung Putri",
    description: "Simulasi ruang belajar komunitas.",
    needs: [{
      category: NeedCategory.EDUCATION,
      description: "Buku dan materi pembelajaran.",
      estimatedCost: 1100000,
      resources: [{ type: ResourceType.GOODS, label: "Buku dan modul", quantity: 60 }],
    }],
  },
  {
    id: "demo-inst-015",
    name: "Yayasan Peduli Sehat",
    type: InstitutionType.FOUNDATION,
    city: "Bogor",
    district: "Bogor Timur",
    description: "Simulasi yayasan edukasi kesehatan.",
    needs: [{
      category: NeedCategory.HEALTH,
      description: "Kegiatan edukasi kesehatan masyarakat.",
      estimatedCost: 2000000,
      resources: [{ type: ResourceType.VOLUNTEERS, label: "Relawan kesehatan", quantity: 4 }],
    }],
  },
];

async function main() {
  for (const institution of institutions) {
    const { needs, ...data } = institution;

    await prisma.institution.upsert({
      where: { id: institution.id },
      update: {
        ...data,
        needs: {
          deleteMany: {},
          create: needs.map((need) => ({
            ...need,
            resources: { create: need.resources },
          })),
        },
      },
      create: {
        ...data,
        source: "Data simulasi internal TemuMitra — bukan institusi nyata",
        checkedAt: new Date("2026-10-01T00:00:00Z"),
        needs: {
          create: needs.map((need) => ({
            ...need,
            resources: { create: need.resources },
          })),
        },
      },
    });
  }

  console.log(`Seeded ${institutions.length} fictional institutions.`);
}

main()
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });