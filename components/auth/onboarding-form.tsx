"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { SignOutButton } from "@/components/auth/sign-out-button";

type Props = {
  email: string;
};

export default function OnboardingForm({ email }: Props) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);

    const formData = new FormData(event.currentTarget);
    const payload = {
      organizationName: formData.get("organizationName"),
      description: formData.get("description") || undefined,
      city: formData.get("city"),
      district: formData.get("district") || undefined,
    };

    try {
      const response = await fetch("/api/auth/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        setError(result.error?.message ?? "Gagal menyimpan profil organisasi.");
        return;
      }

      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Tidak dapat terhubung ke server.");
    } finally {
      setLoading(false);
    }
  }

  const inputClass =
    "w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-500/20";

  return (
    <div className="min-h-screen bg-neutral-50 flex items-center justify-center px-4 py-12">
      <main className="w-full max-w-lg rounded-2xl bg-white p-8 shadow-sm space-y-6">
        <div className="flex items-center justify-between">
          <div className="inline-flex items-center gap-2">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-red-600 text-sm font-bold text-white">
              TM
            </span>
            <span className="text-lg font-bold text-neutral-900">
              Temu<span className="text-red-600">Mitra</span>
            </span>
          </div>
          <SignOutButton />
        </div>

        <div className="space-y-1">
          <h1 className="text-2xl font-bold text-neutral-900">
            Lengkapi Profil Organisasi
          </h1>
          <p className="text-sm text-neutral-600">
            Akun <strong>{email}</strong> berhasil masuk. Isi data organisasi
            mahasiswa Anda untuk mulai menggunakan TemuMitra.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="organizationName"
              className="block text-sm font-medium text-neutral-700 mb-1"
            >
              Nama organisasi
            </label>
            <input
              id="organizationName"
              name="organizationName"
              required
              minLength={2}
              maxLength={100}
              placeholder="Contoh: BEM FMIPA IPB"
              className={inputClass}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="city"
                className="block text-sm font-medium text-neutral-700 mb-1"
              >
                Kota/kabupaten
              </label>
              <input
                id="city"
                name="city"
                required
                minLength={2}
                maxLength={100}
                placeholder="Contoh: Kota Bogor"
                className={inputClass}
              />
            </div>

            <div>
              <label
                htmlFor="district"
                className="block text-sm font-medium text-neutral-700 mb-1"
              >
                Kecamatan (opsional)
              </label>
              <input
                id="district"
                name="district"
                maxLength={100}
                placeholder="Contoh: Dramaga"
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="description"
              className="block text-sm font-medium text-neutral-700 mb-1"
            >
              Deskripsi singkat organisasi (opsional)
            </label>
            <textarea
              id="description"
              name="description"
              maxLength={500}
              rows={3}
              placeholder="Ceritakan singkat fokus kegiatan sosial organisasi Anda..."
              className={inputClass}
            />
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-lg bg-red-50 p-3 text-sm text-red-700"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700 transition-colors disabled:opacity-50"
          >
            {loading ? "Menyimpan..." : "Simpan & Masuk ke Dashboard"}
          </button>
        </form>
      </main>
    </div>
  );
}
