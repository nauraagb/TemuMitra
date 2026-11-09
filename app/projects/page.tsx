import Link from "next/link";
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { authOptions } from "@/lib/auth/options";
import { prisma } from "@/lib/db/prisma";

export default function ProjectsPage() {
  return (
    <Suspense fallback={<p>Memuat proyek...</p>}>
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
    <main>
      <Link href="/dashboard">← Dashboard</Link>

      <h1>Proyek Organisasi</h1>
      <p>Kelola program dan kebutuhan sumber daya organisasimu.</p>

      <p>
        <Link href="/projects/new">+ Buat proyek baru</Link>
      </p>

      {projects.length === 0 ? (
        <p>Belum ada proyek. Buat proyek pertamamu!</p>
      ) : (
        <ul>
          {projects.map((project) => (
            <li key={project.id}>
              <a href={`/projects/${project.id}`}>
                {project.title}
              </a>
              <p>{project.category} · {project.city}</p>
              <p>{project.description}</p>
              <p>
                Relawan: {project.volunteerCount ?? "Belum ditentukan"}
              </p>
              <p>
                Anggaran:{" "}
                {project.budget !== null
                  ? `Rp${Number(project.budget).toLocaleString("id-ID")}`
                  : "Belum ditentukan"}
              </p>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}