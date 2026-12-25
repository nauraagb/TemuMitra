import { Suspense } from "react";
import { connection } from "next/server";
import { notFound, redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { prisma } from "@/lib/db/prisma";
import { listProjectOutreach } from "@/lib/outreach/outreach-service";
import ProjectOutreachView, {
  OutreachActivityDTO,
} from "@/components/outreach/project-outreach-view";

type PageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ institutionId?: string }>;
};

export default function ProjectOutreachPage({
  params,
  searchParams,
}: PageProps) {
  return (
    <Suspense fallback={<p>Memuat halaman outreach...</p>}>
      <ProjectOutreachContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function ProjectOutreachContent({ params, searchParams }: PageProps) {
  await connection();

  const session = await getServerSession(authOptions);

  if (!session?.user?.organizationId) {
    redirect("/login");
  }

  const { id: projectId } = await params;
  const query = await searchParams;
  const initialInstitutionId = query.institutionId?.trim() ?? "";

  const [project, institutions] = await Promise.all([
    prisma.project.findFirst({
      where: {
        id: projectId,
        organizationId: session.user.organizationId,
      },
      select: {
        id: true,
        title: true,
      },
    }),
    prisma.institution.findMany({
      where: { status: "ACTIVE" },
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        city: true,
        district: true,
      },
    }),
  ]);

  if (!project) {
    notFound();
  }

  const validSelectedId = institutions.some((i) => i.id === initialInstitutionId)
    ? initialInstitutionId
    : "";

  const outreachData = await listProjectOutreach(
    project.id,
    session.user.organizationId,
    validSelectedId || undefined
  );

  const serializedActivities: OutreachActivityDTO[] =
    outreachData.activities.map((a) => ({
      id: a.id,
      projectId: a.projectId,
      institutionId: a.institutionId,
      status: a.status,
      note: a.note,
      followUpDate: a.followUpDate ? a.followUpDate.toISOString() : null,
      occurredAt: a.occurredAt.toISOString(),
      createdAt: a.createdAt.toISOString(),
      institution: {
        id: a.institution.id,
        name: a.institution.name,
        type: a.institution.type,
        city: a.institution.city,
        district: a.institution.district,
      },
    }));

  return (
    <ProjectOutreachView
      projectId={project.id}
      projectTitle={project.title}
      institutions={institutions}
      initialSelectedInstitutionId={validSelectedId}
      initialActivities={serializedActivities}
      initialLatestStatusByInstitution={outreachData.latestStatusByInstitution}
    />
  );
}
