"use client";

import { useState } from "react";

type Props = {
  institutionId: string;
  initialFavorited: boolean;
  onChanged?: (favorited: boolean) => void;
};

export default function FavoriteButton({
  institutionId,
  initialFavorited,
  onChanged,
}: Props) {
  const [favorited, setFavorited] = useState(initialFavorited);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function handleToggle() {
    if (pending) return;
    setPending(true);
    setError("");

    const nextFavorited = !favorited;

    try {
      const response = await fetch(
        `/api/institutions/${institutionId}/favorite`,
        {
          method: nextFavorited ? "POST" : "DELETE",
        }
      );
      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.error?.message || "Gagal memperbarui status favorit."
        );
      }

      setFavorited(nextFavorited);
      onChanged?.(nextFavorited);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan saat menyimpan favorit."
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="inline-flex flex-col items-start gap-1">
      <button
        type="button"
        onClick={handleToggle}
        disabled={pending}
        aria-pressed={favorited}
        className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors disabled:opacity-50 ${
          favorited
            ? "border-red-300 bg-red-50 text-red-700 hover:bg-red-100"
            : "border-neutral-300 bg-white text-neutral-800 hover:border-red-200 hover:bg-red-50/40"
        }`}
      >
        {pending
          ? "Menyimpan..."
          : favorited
            ? "★ Tersimpan di Favorit"
            : "☆ Simpan Favorit"}
      </button>
      {error && (
        <span role="alert" className="text-xs text-red-700">
          {error}
        </span>
      )}
    </div>
  );
}
