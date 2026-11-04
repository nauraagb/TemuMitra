import { Suspense } from "react";
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";

import { authOptions } from "@/lib/auth/options";
import { SignOutButton } from "@/components/auth/sign-out-button";

async function DashboardContent() {
  const session = await getServerSession(authOptions);

  if (!session?.user) {
    redirect("/login");
  }

  return (
    <main>
      <h1>Dashboard TemuMitra</h1>
      <p>Selamat datang, {session.user.organizationName}!</p>
      <p>Email: {session.user.email}</p>
      <SignOutButton />
    </main>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<p>Memuat dashboard...</p>}>
      <DashboardContent />
    </Suspense>
  );
}