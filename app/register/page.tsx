"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function RegisterPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);

    const formData = new FormData(event.currentTarget);
    const payload = {
      email: formData.get("email"),
      password: formData.get("password"),
      organizationName: formData.get("organizationName"),
      description: formData.get("description") || undefined,
      city: formData.get("city"),
      district: formData.get("district") || undefined,
    };

    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const result = await response.json();

      if (!response.ok) {
        setError(result.error ?? "Registrasi gagal.");
        return;
      }

      router.push("/login?registered=true");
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
      <main className="w-full max-w-lg rounded-2xl border border-neutral-200 bg-white p-8 shadow-xs space-y-6">
        <div className="space-y-1 text-center">
          <Link href="/" className="inline-flex items-center gap-2 mb-2">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-red-600 text-sm font-bold text-white">
              TM
            </span>
            <span className="text-lg font-bold text-neutral-900">
              Temu<span className="text-red-600">Mitra</span>
            </span>
          </Link>
          <h1 className="text-2xl font-bold text-neutral-900">
            Daftar TemuMitra
          </h1>
          <p className="text-sm text-neutral-600">
            Satu akun untuk satu organisasi mahasiswa.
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
              className={inputClass}
            />
          </div>

          <div>
            <label
              htmlFor="email"
              className="block text-sm font-medium text-neutral-700 mb-1"
            >
              Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              required
              className={inputClass}
            />
          </div>

          <div>
            <label
              htmlFor="password"
              className="block text-sm font-medium text-neutral-700 mb-1"
            >
              Password (minimal 8 karakter)
            </label>
            <input
              id="password"
              name="password"
              type="password"
              minLength={8}
              maxLength={72}
              required
              className={inputClass}
            />
          </div>

          <div>
            <label
              htmlFor="description"
              className="block text-sm font-medium text-neutral-700 mb-1"
            >
              Deskripsi organisasi (opsional)
            </label>
            <textarea
              id="description"
              name="description"
              maxLength={500}
              rows={3}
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
                className={inputClass}
              />
            </div>
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700 transition-colors disabled:opacity-50"
          >
            {loading ? "Mendaftarkan..." : "Daftar"}
          </button>
        </form>

        <p className="text-center text-sm text-neutral-600">
          Sudah punya akun?{" "}
          <Link
            href="/login"
            className="font-semibold text-red-600 hover:underline"
          >
            Login
          </Link>
        </p>
      </main>
    </div>
  );
}
