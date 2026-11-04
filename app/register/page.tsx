"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function RegisterPage() {
    const router = useRouter();
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    async function handleSubmit(event: React.FormEvent<HTMLFormElement>){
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
            distrcit: formData.get("district") || undefined,
        }; 

        try {
            const response = await fetch("/api/auth/register", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            });

            const result = await response.json();

            if(!response.ok) {
                setError(result.error ?? "Registrasi gagal.");
                return;
            }

            router.push("/login?registered=true");
        } catch {
            setError("Tidak dapat terhubung ke server.")
        } finally {
            setLoading(false);
        }
    }

    return (
    <main>
      <h1>Daftar TemuMitra</h1>

      <form onSubmit={handleSubmit}>
        <div>
          <label htmlFor="organizationName">Nama organisasi</label>
          <input
            id="organizationName"
            name="organizationName"
            required
            minLength={2}
            maxLength={100}
          />
        </div>

        <div>
          <label htmlFor="email">Email</label>
          <input id="email" name="email" type="email" required />
        </div>

        <div>
          <label htmlFor="password">Password (minimal 8 karakter)</label>
          <input
            id="password"
            name="password"
            type="password"
            minLength={8}
            maxLength={72}
            required
          />
        </div>

        <div>
          <label htmlFor="description">Deskripsi organisasi (opsional)</label>
          <textarea id="description" name="description" maxLength={500} />
        </div>

        <div>
          <label htmlFor="city">Kota/kabupaten</label>
          <input id="city" name="city" required minLength={2} maxLength={100} />
        </div>

        <div>
          <label htmlFor="district">Kecamatan (opsional)</label>
          <input id="district" name="district" maxLength={100} />
        </div>

        {error && <p role="alert">{error}</p>}

        <button type="submit" disabled={loading}>
          {loading ? "Mendaftarkan..." : "Daftar"}
        </button>
      </form>

      <p>
        Sudah punya akun? <Link href="/login">Login</Link>
      </p>
    </main>
  );
}
