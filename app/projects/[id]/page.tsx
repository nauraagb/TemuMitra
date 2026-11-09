import { Suspense } from "react";
import { connection } from "next/server";
import { notFound, redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { prisma } from "@/lib/db/prisma";
import DeleteProjectButton from "@/components/projects/delete-project-button";


type PageProps = {
  params: Promise<{ id: string }>;
};

export default function ProjectDetailPage({ params }: PageProps) {
  return (
    <Suspense fallback={<p>Memuat detail proyek...</p>}>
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
    <main>
      <a href="/projects">← Kembali ke proyek</a>

      <h1>{project.title}</h1>

      <p>
        {project.category} · {project.city}
        {project.district ? `, ${project.district}` : ""}
      </p>

      <p>Status: {project.status}</p>

      <hr />

      <section>
        <h2>Deskripsi</h2>
        <p>{project.description}</p>
      </section>

      <section>
        <h2>Tujuan Proyek</h2>
        <p>{project.objective}</p>
      </section>

      <section>
        <h2>Penerima Manfaat</h2>
        <p>{project.beneficiaries}</p>
      </section>

      <hr />

      <section>
        <h2>Informasi Proyek</h2>

        <p>Lokasi: {project.city}</p>
        <p>Anggaran: {formatCurrency(project.budget)}</p>
        <p>Jumlah relawan: {project.volunteerCount ?? "-"}</p>
        <p>Tanggal mulai: {formatDate(project.startDate)}</p>
        <p>Tanggal selesai: {formatDate(project.endDate)}</p>
      </section>

      <hr />

      <section>
        <h2>Kebutuhan Sumber Daya</h2>

        {project.resources.length === 0 ? (
          <p>Belum ada kebutuhan sumber daya.</p>
        ) : (
          <ul>
            {project.resources.map((resource) => (
              <li key={resource.id}>
                {resource.type} — {resource.label}
                {resource.quantity !== null
                  ? ` (${resource.quantity})`
                  : ""}
              </li>
            ))}
          </ul>
        )}
      </section>

      <hr />

      <section>
        <h2>Skills yang Dibutuhkan</h2>

        {project.skills.length === 0 ? (
          <p>Belum ada skill yang ditambahkan.</p>
        ) : (
          <ul>
            {project.skills.map((skill) => (
              <li key={skill.id}>{skill.name}</li>
            ))}
          </ul>
        )}
      </section>

      <hr />

    <section>
        <h2>Pengelolaan Proyek</h2>
        <DeleteProjectButton projectId={project.id} />
    </section>
    </main>
  );
}
