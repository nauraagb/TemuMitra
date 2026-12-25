import Link from "next/link";
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { authOptions } from "@/lib/auth/options";
import { prisma } from "@/lib/db/prisma";
import AppHeader from "@/components/shared/app-header";
import { formatProjectStatus } from "@/lib/utils/labels";

export default function ProjectsPage() {
  return (
    <Suspense fallback={<p className="p-6 text-sm text-neutral-600">Memuat proyek...</p>}>
      <ProjectsContent />
    </Suspense>
  );
}

async function ProjectsContent() {
  await connection();

  const session = await getServerSession(authOptions);

  if (!session?.user?.organizationId) {
    redirect("/login");
  }

  const projects = await prisma.project.findMany({
    where: {
      organizationId: session.user.organizationId,
    },
    orderBy: {
      createdAt: "desc",
    },
    include: {
      resources: true,
      skills: true,
    },
  });

  return (
    <div className="min-h-screen bg-neutral-50/60">
      <AppHeader active="projects" />

      <main className="mx-auto max-w-7xl px-6 sm:px-8 py-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link
              href="/dashboard"
              className="text-xs font-medium text-red-600 hover:underline"
            >
              ← Dashboard
            </Link>
            <h1 className="text-2xl font-bold text-neutral-900 mt-1">
              Proyek Organisasi
            </h1>
            <p className="text-sm text-neutral-600">
              Kelola program kerja dan cari rekomendasi institusi mitra untuk
              masing-masing proyek.
            </p>
          </div>

          <Link
            href="/projects/new"
            className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-red-700 transition-colors"
          >
            + Buat proyek baru
          </Link>
        </div>

        {projects.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-neutral-300 bg-white p-10 text-center space-y-2">
            <p className="font-medium text-neutral-800">
              Belum ada proyek. Buat proyek pertamamu!
            </p>
            <p className="text-sm text-neutral-500">
              Tambahkan program kerja untuk mulai mencocokkan dengan panti
              asuhan atau yayasan di Bogor.
            </p>
          </div>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2">
            {projects.map((project) => (
              <li
                key={project.id}
                className="rounded-xl bg-white p-5 shadow-sm hover:shadow-md active:shadow-lg transition-shadow flex flex-col justify-between space-y-4"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      href={`/projects/${project.id}`}
                      className="text-lg font-semibold text-neutral-900 hover:text-red-600"
                    >
                      {project.title}
                    </Link>
                    <span className="rounded-full border border-red-200 bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-red-700 shrink-0">
                      {project.category}
                    </span>
                  </div>
                  <p className="text-xs text-neutral-500">
                    {project.city}
                    {project.district ? `, ${project.district}` : ""} · Status:{" "}
                    {formatProjectStatus(project.status)}
                  </p>
                  <p className="text-sm text-neutral-700 line-clamp-2">
                    {project.description}
                  </p>
                </div>

                <div className="space-y-3 border-t border-neutral-100 pt-3">
                  <div className="flex flex-wrap gap-4 text-xs text-neutral-600">
                    <span>
                      Relawan:{" "}
                      <strong className="text-neutral-900">
                        {project.volunteerCount ?? "Belum ditentukan"}
                      </strong>
                    </span>
                    <span>
                      Anggaran:{" "}
                      <strong className="text-neutral-900">
                        {project.budget !== null
                          ? `Rp${Number(project.budget).toLocaleString("id-ID")}`
                          : "Belum ditentukan"}
                      </strong>
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Link
                      href={`/projects/${project.id}/matches`}
                      className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
                    >
                      Rekomendasi Mitra
                    </Link>
                    <Link
                      href={`/projects/${project.id}`}
                      className="rounded-lg border border-neutral-300 px-3 py-1.5 text-xs font-medium text-neutral-700 hover:bg-neutral-50"
                    >
                      Detail
                    </Link>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  );
}
