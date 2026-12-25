"use client";

import { signIn } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import Link from "next/link";
import GoogleSignInButton from "@/components/auth/google-sign-in-button";

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const registered = searchParams.get("registered") === "true";
  const authErrorParam = searchParams.get("error");

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);

    const formData = new FormData(event.currentTarget);
    const result = await signIn("credentials", {
      email: formData.get("email"),
      password: formData.get("password"),
      redirect: false,
    });

    setLoading(false);

    if (result?.error) {
      setError("Email atau password salah.");
      return;
    }

    router.push("/dashboard");
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-neutral-50 flex items-center justify-center px-4 py-12">
      <main className="w-full max-w-md rounded-2xl bg-white p-8 shadow-sm space-y-6">
        <div className="space-y-1 text-center">
          <Link href="/" className="inline-flex items-center gap-2 mb-2">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-red-600 text-sm font-bold text-white shadow-xs">
              TM
            </span>
            <span className="text-xl font-bold text-neutral-900">
              Temu<span className="text-red-600">Mitra</span>
            </span>
          </Link>
          <h1 className="text-2xl font-bold text-neutral-900">
            Login TemuMitra
          </h1>
          <p className="text-sm text-neutral-600">
            Masuk dengan akun organisasi mahasiswa Anda.
          </p>
        </div>

        {registered && (
          <p
            role="status"
            className="rounded-lg bg-emerald-50 p-3 text-sm font-medium text-emerald-800"
          >
            Registrasi berhasil! Silakan masuk menggunakan email dan password
            Anda.
          </p>
        )}

        {authErrorParam && !error && (
          <p
            role="alert"
            className="rounded-lg bg-red-50 p-3 text-sm text-red-700"
          >
            Gagal masuk dengan akun Google. Silakan coba lagi atau gunakan email
            dan password.
          </p>
        )}

        <GoogleSignInButton label="Lanjutkan dengan Google" />

        <div className="relative flex items-center">
          <div className="flex-grow border-t border-neutral-200" />
          <span className="mx-3 shrink-0 text-xs text-neutral-400">
            atau masuk dengan email
          </span>
          <div className="flex-grow border-t border-neutral-200" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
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
              autoComplete="email"
              placeholder="organisasi@kampus.ac.id"
              required
              className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-500/20"
            />
          </div>

          <div>
            <label
              htmlFor="password"
              className="block text-sm font-medium text-neutral-700 mb-1"
            >
              Password
            </label>
            <div className="relative">
              <input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                required
                className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 pr-16 text-sm text-neutral-900 focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-500/20"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs font-medium text-neutral-500 hover:text-neutral-800"
              >
                {showPassword ? "Tutup" : "Lihat"}
              </button>
            </div>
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
            {loading ? "Memproses..." : "Login"}
          </button>
        </form>

        <p className="text-center text-sm text-neutral-600">
          Belum punya akun?{" "}
          <Link
            href="/register"
            className="font-semibold text-red-600 hover:underline"
          >
            Daftar
          </Link>
        </p>
      </main>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-neutral-50 flex items-center justify-center">
          <p className="text-sm text-neutral-600">Memuat halaman login...</p>
        </div>
      }
    >
      <LoginFormContent />
    </Suspense>
  );
}
