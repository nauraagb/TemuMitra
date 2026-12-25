import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import OnboardingForm from "@/components/auth/onboarding-form";

async function OnboardingContent() {
  await connection();

  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    redirect("/login");
  }

  if (session.user.organizationId) {
    redirect("/dashboard");
  }

  return <OnboardingForm email={session.user.email ?? ""} />;
}

export default function OnboardingPage() {
  return (
    <Suspense
      fallback={
        <p className="p-6 text-sm text-neutral-600">
          Memuat halaman lengkapi profil...
        </p>
      }
    >
      <OnboardingContent />
    </Suspense>
  );
}
