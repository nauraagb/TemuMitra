import Link from "next/link";

export default function Home() {
  return (
    <div className="min-h-screen bg-white text-neutral-900 flex flex-col">
      <header className="border-b border-neutral-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 sm:px-8 py-4">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-red-600 text-sm font-bold text-white">
              TM
            </span>
            <span className="text-xl font-bold tracking-tight">
              Temu<span className="text-red-600">Mitra</span>
            </span>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="rounded-lg border border-neutral-300 px-4 py-2 text-sm font-medium text-neutral-800 hover:bg-neutral-50 transition-colors"
            >
              Masuk
            </Link>
            <Link
              href="/register"
              className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 transition-colors"
            >
              Daftar Organisasi
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto flex-1 max-w-7xl px-6 sm:px-8 py-16 space-y-14">
        <section className="max-w-3xl space-y-6">
          <span className="inline-block rounded-full border border-red-200 bg-red-50 px-3 py-1 text-xs font-semibold text-red-700">
            Kolaborasi Sosial Mahasiswa · Kota &amp; Kabupaten Bogor
          </span>
          <h1 className="text-4xl sm:text-5xl font-bold tracking-tight leading-tight text-neutral-900">
            Hubungkan Program Kerja Organisasimu dengan{" "}
            <span className="text-red-600">Institusi Sosial Mitra</span> yang
            Tepat.
          </h1>
          <p className="text-lg text-neutral-600 leading-relaxed">
            TemuMitra membantu organisasi mahasiswa mencocokkan program kerja
            sosial dengan kebutuhan panti asuhan, sekolah, yayasan, dan
            komunitas secara transparan berbasis aturan.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href="/register"
              className="rounded-lg bg-red-600 px-6 py-3 text-sm font-semibold text-white shadow-xs hover:bg-red-700 transition-colors"
            >
              Mulai Daftarkan Organisasi
            </Link>
            <Link
              href="/login"
              className="rounded-lg border border-red-200 bg-red-50 px-6 py-3 text-sm font-semibold text-red-700 hover:bg-red-100 transition-colors"
            >
              Masuk ke Dashboard
            </Link>
          </div>
        </section>

        <section className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-neutral-200 bg-white p-5 space-y-2 shadow-xs">
            <div className="h-1.5 w-10 rounded-full bg-red-600" />
            <h2 className="font-semibold text-neutral-900">
              Pencocokan Transparan
            </h2>
            <p className="text-sm text-neutral-600">
              Skor kecocokan 100% berbasis aturan dari relevansi kebutuhan,
              sumber daya, lokasi, jadwal, dan anggaran.
            </p>
          </div>
          <div className="rounded-xl border border-neutral-200 bg-white p-5 space-y-2 shadow-xs">
            <div className="h-1.5 w-10 rounded-full bg-red-600" />
            <h2 className="font-semibold text-neutral-900">
              Riwayat Outreach Rapi
            </h2>
            <p className="text-sm text-neutral-600">
              Simpan institusi favorit dan catat perkembangan komunikasi per
              program kerja tanpa kehilangan riwayat.
            </p>
          </div>
          <div className="rounded-xl border border-neutral-200 bg-white p-5 space-y-2 shadow-xs">
            <div className="h-1.5 w-10 rounded-full bg-red-600" />
            <h2 className="font-semibold text-neutral-900">
              Bantu Isi Form dengan AI
            </h2>
            <p className="text-sm text-neutral-600">
              Ubah deskripsi proker natural menjadi draf terstruktur yang tetap
              Anda tinjau dan konfirmasi sendiri.
            </p>
          </div>
        </section>

        <div className="rounded-xl border border-red-200 bg-red-50/60 p-4 text-xs text-red-900">
          <strong>Catatan Simulasi:</strong> Seluruh data institusi yang tampil
          di TemuMitra saat ini merupakan data dummy fiktif untuk keperluan
          simulasi dan portfolio.
        </div>
      </main>
    </div>
  );
}
