import { Suspense } from "react";
import { connection } from "next/server";
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";

import { authOptions } from "@/lib/auth/options";
import { getDashboardStats } from "@/lib/dashboard/dashboard-service";
import DashboardView from "@/components/dashboard/dashboard-view";

async function DashboardContent() {
  await connection();

  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    redirect("/login");
  }

  if (!session.user.organizationId) {
    redirect("/onboarding");
  }

  const stats = await getDashboardStats(session.user.organizationId);

  return (
    <DashboardView
      organizationName={session.user.organizationName ?? "Organisasi"}
      email={session.user.email ?? ""}
      stats={stats}
    />
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<p>Memuat dashboard...</p>}>
      <DashboardContent />
    </Suspense>
  );
}
