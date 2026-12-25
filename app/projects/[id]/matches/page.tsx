import { Suspense } from "react";
import { connection } from "next/server";
import { notFound, redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { prisma } from "@/lib/db/prisma";
import { getMatchesForProject } from "@/lib/matching/match-service";
import { listFavoriteInstitutionIds } from "@/lib/favorites/favorite-service";
import { listProjectOutreach } from "@/lib/outreach/outreach-service";
import MatchResultsView, {
  SavedMatchDTO,
} from "@/components/matching/match-results-view";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default function ProjectMatchesPage({ params }: PageProps) {
  return (
    <Suspense fallback={<p>Memuat hasil matching...</p>}>
      <ProjectMatchesContent params={params} />
    </Suspense>
  );
}

async function ProjectMatchesContent({ params }: PageProps) {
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
    select: {
      id: true,
      title: true,
    },
  });

  if (!project) {
    notFound();
  }

  const [saved, favoriteInstitutionIds, outreachData] = await Promise.all([
    getMatchesForProject(id, session.user.organizationId, {
      page: 1,
      limit: 10,
    }),
    listFavoriteInstitutionIds(session.user.organizationId),
    listProjectOutreach(id, session.user.organizationId),
  ]);

  const serializedItems: SavedMatchDTO[] = saved.items.map((item) => ({
    ...item,
    updatedAt: item.updatedAt.toISOString(),
    institution: {
      ...item.institution,
      checkedAt: item.institution.checkedAt.toISOString(),
    },
  }));

  return (
    <MatchResultsView
      projectId={project.id}
      projectTitle={project.title}
      initialItems={serializedItems}
      initialPagination={saved.pagination}
      initialFavoriteInstitutionIds={favoriteInstitutionIds}
      initialLatestOutreachByInstitution={
        outreachData.latestStatusByInstitution
      }
    />
  );
}
