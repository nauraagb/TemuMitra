import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { listFavorites } from "@/lib/favorites/favorite-service";
import FavoriteButton from "@/components/institutions/favorite-button";
import AppHeader from "@/components/shared/app-header";

export default function FavoritesPage() {
  return (
    <Suspense fallback={<p>Memuat daftar favorit...</p>}>
      <FavoritesContent />
    </Suspense>
  );
}

async function FavoritesContent() {
  await connection();

  const session = await getServerSession(authOptions);

  if (!session?.user?.organizationId) {
    redirect("/login");
  }

  const favorites = await listFavorites(session.user.organizationId);

  return (
    <div className="min-h-screen bg-neutral-50/60">
      <AppHeader active="favorites" />

      <main className="mx-auto max-w-7xl px-6 sm:px-8 py-8 space-y-6">
        <div>
          <Link
            href="/dashboard"
            className="text-xs font-medium text-red-600 hover:underline"
          >
            ← Kembali ke Dashboard
          </Link>
          <h1 className="text-2xl font-bold text-neutral-900 mt-1">
            Institusi Favorit
          </h1>
        </div>

        {favorites.length === 0 ? (
          <section className="rounded-2xl border border-dashed border-neutral-300 bg-white p-8 text-center space-y-2">
            <p className="font-medium text-neutral-800">
              Belum ada institusi favorit yang disimpan.
            </p>
            <p className="text-sm text-neutral-500">
              Simpan institusi dari halaman rekomendasi mitra atau direktori
              institusi.
            </p>
          </section>
        ) : (
          <ul className="space-y-3">
            {favorites.map((fav) => (
              <li
                key={fav.id}
                className="rounded-xl border border-neutral-200 bg-white p-5 shadow-xs flex flex-wrap items-start justify-between gap-4 hover:border-red-200 transition-colors"
              >
                <div>
                  <h2 className="text-lg font-semibold text-neutral-900">
                    <Link
                      href={`/institutions/${fav.institution.id}`}
                      className="hover:text-red-600 underline decoration-red-200"
                    >
                      {fav.institution.name}
                    </Link>
                  </h2>
                  <p className="text-xs text-neutral-500 mt-0.5">
                    {fav.institution.type} ·{" "}
                    {fav.institution.district
                      ? `${fav.institution.district}, `
                      : ""}
                    {fav.institution.city}
                  </p>
                  <p className="text-sm text-neutral-700 mt-1.5">
                    {fav.institution.description}
                  </p>
                </div>
                <FavoriteButton
                  institutionId={fav.institution.id}
                  initialFavorited={true}
                />
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  );
}
