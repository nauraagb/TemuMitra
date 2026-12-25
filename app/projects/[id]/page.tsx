import { Suspense } from "react";
import { connection } from "next/server";
import { notFound, redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { prisma } from "@/lib/db/prisma";
import DeleteProjectButton from "@/components/projects/delete-project-button";
import AppHeader from "@/components/shared/app-header";
import { formatProjectStatus } from "@/lib/utils/labels";
import Link from "next/link";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default function ProjectDetailPage({ params }: PageProps) {
  return (
    <Suspense fallback={<p className="p-6 text-sm text-neutral-600">Memuat detail proyek...</p>}>
      <ProjectDetail params={params} />
    </Suspense>
  );
}

async function ProjectDetail({ params }: PageProps) {
  await connection();

  const session = await getServerSession(authOptions);

  if (!session?.user?.organizationId) {
    redirect("/login");
  }

  const { id } = await params;

  const project = await prisma.project.findFirst({
    where: {
      id,
      organizationId: session.user.organizationId,
    },
    include: {
      resources: true,
      skills: true,
    },
  });

  if (!project) {
    notFound();
  }

  const formatDate = (date: Date | null) => {
    if (!date) return "-";

    return new Intl.DateTimeFormat("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(date);
  };

  const formatCurrency = (amount: number | null) => {
    if (amount === null) return "-";

    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    }).format(amount);
  };

  return (
    <div className="min-h-screen bg-neutral-50/60">
      <AppHeader active="projects" />

      <main className="mx-auto max-w-7xl px-6 sm:px-8 py-8 space-y-6">
        <div className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-xs space-y-3">
          <Link
            href="/projects"
            className="text-xs font-medium text-red-600 hover:underline"
          >
            ← Kembali ke proyek
          </Link>

          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1">
              <h1 className="text-2xl font-bold text-neutral-900">
                {project.title}
              </h1>
              <p className="text-sm text-neutral-600">
                {project.category} · {project.city}
                {project.district ? `, ${project.district}` : ""} · Status:{" "}
                <strong className="text-neutral-900">
                  {formatProjectStatus(project.status)}
                </strong>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Link
                href={`/projects/${project.id}/matches`}
                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 transition-colors"
              >
                Lihat Rekomendasi Mitra
              </Link>
              <Link
                href={`/projects/${project.id}/outreach`}
                className="rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-100 transition-colors"
              >
                Riwayat Outreach
              </Link>
            </div>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <section className="rounded-xl border border-neutral-200 bg-white p-5 space-y-3 sm:col-span-2">
            <div>
              <h2 className="text-sm font-semibold text-red-700 uppercase tracking-wide">
                Deskripsi
              </h2>
              <p className="text-sm text-neutral-800 mt-1">
                {project.description}
              </p>
            </div>
            <div>
              <h2 className="text-sm font-semibold text-red-700 uppercase tracking-wide">
                Tujuan Proyek
              </h2>
              <p className="text-sm text-neutral-800 mt-1">
                {project.objective}
              </p>
            </div>
            <div>
              <h2 className="text-sm font-semibold text-red-700 uppercase tracking-wide">
                Penerima Manfaat
              </h2>
              <p className="text-sm text-neutral-800 mt-1">
                {project.beneficiaries}
              </p>
            </div>
          </section>

          <section className="rounded-xl border border-neutral-200 bg-white p-5 space-y-2 text-sm">
            <h2 className="text-base font-semibold text-neutral-900 mb-2">
              Informasi Proyek
            </h2>
            <p>
              <span className="text-neutral-500">Lokasi:</span> {project.city}
            </p>
            <p>
              <span className="text-neutral-500">Anggaran:</span>{" "}
              {formatCurrency(project.budget)}
            </p>
            <p>
              <span className="text-neutral-500">Jumlah relawan:</span>{" "}
              {project.volunteerCount ?? "-"}
            </p>
            <p>
              <span className="text-neutral-500">Tanggal mulai:</span>{" "}
              {formatDate(project.startDate)}
            </p>
            <p>
              <span className="text-neutral-500">Tanggal selesai:</span>{" "}
              {formatDate(project.endDate)}
            </p>
          </section>

          <section className="rounded-xl border border-neutral-200 bg-white p-5 space-y-4 text-sm">
            <div>
              <h2 className="text-base font-semibold text-neutral-900 mb-2">
                Kebutuhan Sumber Daya
              </h2>
              {project.resources.length === 0 ? (
                <p className="text-neutral-500">
                  Belum ada kebutuhan sumber daya.
                </p>
              ) : (
                <ul className="space-y-1">
                  {project.resources.map((resource) => (
                    <li
                      key={resource.id}
                      className="rounded-md bg-neutral-50 px-2.5 py-1.5 text-neutral-800"
                    >
                      <span className="font-semibold text-red-700">
                        {resource.type}
                      </span>
                      : {resource.label}
                      {resource.quantity !== null
                        ? ` (${resource.quantity})`
                        : ""}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div>
              <h2 className="text-base font-semibold text-neutral-900 mb-2">
                Skills yang Dibutuhkan
              </h2>
              {project.skills.length === 0 ? (
                <p className="text-neutral-500">
                  Belum ada skill yang ditambahkan.
                </p>
              ) : (
                <ul className="flex flex-wrap gap-1.5">
                  {project.skills.map((skill) => (
                    <li
                      key={skill.id}
                      className="rounded-full border border-red-200 bg-red-50 px-3 py-0.5 text-xs font-medium text-red-700"
                    >
                      {skill.name}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        </div>

        <section className="rounded-xl border border-neutral-200 bg-white p-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-neutral-900">
              Pengelolaan Proyek
            </h2>
            <p className="text-xs text-neutral-500">
              Ubah data proyek atau hapus proyek yang belum memiliki riwayat
              outreach.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href={`/projects/${project.id}/edit`}
              className="rounded-lg border border-neutral-300 bg-white px-4 py-2 text-sm font-medium text-neutral-800 hover:bg-neutral-50"
            >
              Edit Project
            </Link>
            <DeleteProjectButton projectId={project.id} />
          </div>
        </section>
      </main>
    </div>
  );
}
