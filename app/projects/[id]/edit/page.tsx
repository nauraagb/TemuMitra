import { Suspense } from "react";
import { connection } from "next/server";
import ProjectForm from "@/app/projects/new/page";

type Props = {
  params: Promise<{ id: string }>;
};

async function EditProjectContent({ params }: Props) {
  await connection();
  const { id } = await params;
  return <ProjectForm projectId={id} />;
}

export default function EditProjectPage({ params }: Props) {
  return (
    <Suspense fallback={<p>Memuat form proyek...</p>}>
      <EditProjectContent params={params} />
    </Suspense>
  );
}