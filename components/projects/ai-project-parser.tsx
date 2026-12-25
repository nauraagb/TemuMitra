"use client";

import { useState } from "react";
import type { ParsedProjectPreview } from "@/lib/validation/ai";

type Props = {
  onApplyPreview: (preview: ParsedProjectPreview) => void;
};

const CERTAINTY_LABELS: Record<string, string> = {
  EXPLICIT: "Eksplisit",
  INFERRED: "Disimpulkan",
  UNKNOWN: "Tidak Diketahui",
  NEEDS_CONFIRMATION: "Perlu Konfirmasi",
};

const FIELD_LABELS: Record<string, string> = {
  title: "Nama Proyek",
  description: "Deskripsi",
  objective: "Tujuan",
  beneficiaries: "Penerima Manfaat",
  category: "Kategori",
  city: "Kota/Kabupaten",
  district: "Kecamatan",
  startDate: "Tanggal Mulai",
  endDate: "Tanggal Selesai",
  budget: "Anggaran",
  volunteerCount: "Jumlah Relawan",
  resources: "Sumber Daya",
  skills: "Skills",
};

export default function AIProjectParser({ onApplyPreview }: Props) {
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [preview, setPreview] = useState<ParsedProjectPreview | null>(null);

  async function handleParse() {
    setError("");
    setLoading(true);

    try {
      const response = await fetch("/api/ai/parse-project", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.error?.message || "Gagal menganalisis deskripsi proyek."
        );
      }

      setPreview({
        fields: result.data.fields,
        fieldMeta: result.data.fieldMeta,
        warnings: result.data.warnings ?? [],
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan saat memproses deskripsi."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="rounded-xl border border-red-200 bg-red-50/40 p-5 mb-6 space-y-3">
      <div>
        <h2 className="text-base font-semibold text-neutral-900">
          Bantu Isi Form dari Deskripsi Natural (AI Preview)
        </h2>
        <p className="text-xs text-neutral-600">
          AI hanya membantu mengekstrak teks menjadi draf preview. Tidak ada data yang disimpan sampai Anda memeriksa dan menekan &quot;Simpan Proyek&quot;.
        </p>
      </div>

      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        maxLength={3000}
        rows={4}
        placeholder="Contoh: Kami ingin mengadakan program mengajar literasi untuk 30 anak panti asuhan di Bogor Barat sekitar awal tahun depan dengan 8 relawan dan anggaran 2 juta rupiah..."
        className="w-full rounded-lg border border-neutral-300 bg-white p-3 text-sm text-neutral-900 focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-500/20"
      />

      <div className="flex items-center justify-between gap-2">
        <span className="text-xs text-neutral-500">{text.length}/3000 karakter</span>
        <button
          type="button"
          onClick={handleParse}
          disabled={loading || text.trim().length < 10}
          className="rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 transition-colors disabled:opacity-50"
        >
          {loading ? "Menganalisis..." : "Ekstrak Preview dengan AI"}
        </button>
      </div>

      {error && (
        <p role="alert" className="rounded border border-red-300 bg-red-50 p-2 text-xs text-red-900">
          {error}
        </p>
      )}

      {preview && (
        <div className="rounded border bg-white p-3 space-y-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-semibold text-sm">
              Preview Hasil Ekstraksi (Belum Disimpan)
            </h3>
            <button
              type="button"
              onClick={() => onApplyPreview(preview)}
              className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
            >
              Terapkan ke Form
            </button>
          </div>

          {preview.warnings.length > 0 && (
            <div className="rounded border border-amber-300 bg-amber-50 p-2 text-amber-950">
              <p className="font-semibold">Perlu Perhatian:</p>
              <ul className="list-disc pl-4">
                {preview.warnings.map((w, idx) => (
                  <li key={idx}>{w}</li>
                ))}
              </ul>
            </div>
          )}

          <ul className="space-y-1">
            {Object.entries(preview.fieldMeta).map(([key, meta]) => (
              <li
                key={key}
                className="flex flex-wrap items-baseline justify-between gap-2 border-b last:border-b-0 pb-1"
              >
                <span>
                  <strong>{FIELD_LABELS[key] ?? key}:</strong>{" "}
                  <span className="rounded border px-1.5 py-0.5 bg-gray-100">
                    {CERTAINTY_LABELS[meta.status] ?? meta.status}
                  </span>
                </span>
                {meta.note && (
                  <span className="text-gray-600">{meta.note}</span>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
