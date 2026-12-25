# TemuMitra

## Latar Belakang

TemuMitra lahir dari masalah yang sering dialami organisasi mahasiswa ketika menyusun program kerja (proker) sosial: **sulit menemukan stakeholder atau institusi sosial yang tepat**, dan **sering kali proker yang sudah disusun ternyata tidak sesuai dengan kebutuhan nyata stakeholder** di lapangan.

Akibatnya, banyak waktu panitia habis hanya untuk mencari kontak panti asuhan, sekolah, yayasan, atau komunitas secara manual, sementara bantuan atau kegiatan yang dibawa belum tentu menjawab kebutuhan prioritas mereka.

**TemuMitra** hadir untuk menjembatani hal tersebut dengan membantu organisasi mahasiswa mencocokkan program kerja mereka dengan institusi sosial mitra (fokus awal: Kota dan Kabupaten Bogor) secara terukur, transparan, dan berbasis data kebutuhan nyata.

> **Catatan Data Simulasi:** Proyek ini adalah proyek portfolio solo. Seluruh data institusi sosial yang tersedia di dalam aplikasi merupakan **data dummy fiktif** untuk keperluan simulasi dan bukan institusi nyata.

---

## Prinsip Utama Produk

1. **Matching 100% Berbasis Aturan (Rule-Based):** Skor kecocokan dihitung secara deterministik dari 5 faktor (Relevansi Kebutuhan 35%, Sumber Daya & Skills 25%, Lokasi 15%, Jadwal/Timeline 15%, dan Anggaran 10%). AI **tidak pernah** menghitung skor atau meranking institusi.
2. **Skor adalah Estimasi, Bukan Jaminan:** Hasil pencocokan membantu prioritas pencarian mitra, bukan jaminan institusi menerima kerja sama.
3. **AI Hanya untuk Ekstraksi Draf (Preview):** Gemini API hanya digunakan untuk membantu mengubah deskripsi proker berbahasa natural menjadi draf form terstruktur yang wajib ditinjau dan dikonfirmasi pengguna sebelum disimpan.

---

## Fitur Utama

- **Autentikasi Organisasi:** Satu akun mewakili satu organisasi mahasiswa (NextAuth Credentials + JWT + bcryptjs), dengan isolasi data ketat per organisasi.
- **Manajemen Program Kerja (CRUD):** Buat, lihat, ubah (termasuk status Draf, Aktif, Selesai, Diarsipkan), dan hapus proker beserta daftar kebutuhan sumber daya dan skills.
- **AI Project Parser (Preview):** Ekstraksi deskripsi proker natural menggunakan Gemini (`gemini-3.5-flash-lite`) dengan penanda kepastian per field (*Eksplisit*, *Disimpulkan*, *Tidak Diketahui*, *Perlu Konfirmasi*) serta rate limiting per organisasi.
- **Rule-Based Matching Engine:** Menjalankan pencocokan per proker terhadap institusi aktif, menyimpan hasil secara atomik, menampilkan breakdown alasan tiap faktor, dan membedakan status `UNKNOWN` (kelengkapan data < 50%) dari `MISMATCH`.
- **Favorit & Riwayat Outreach (Append-Only):** Simpan institusi favorit dan catat perkembangan komunikasi per pasangan proker dan institusi tanpa menimpa riwayat sebelumnya.
- **Kualitas Data & Dashboard:** Penanda verifikasi, peringatan data usang (>90 hari), serta ringkasan statistik organisasi di Dashboard.

---

## Tech Stack

- **Framework:** Next.js 16 (App Router, Turbopack), React 19, TypeScript
- **Styling:** Tailwind CSS v4
- **Database & ORM:** PostgreSQL (Supabase) + Prisma 7 (`@prisma/adapter-pg`)
- **Autentikasi & Validasi:** NextAuth v4 (Credentials + JWT), `bcryptjs`, Zod v4
- **AI Parser:** Google Gemini API (`@google/genai`)
- **Testing:** Vitest (unit & integration) + Playwright (E2E)

---

## Cara Menjalankan Secara Lokal

### 1. Clone & Install Dependency

```bash
git clone https://github.com/nauraagb/TemuMitra.git
cd TemuMitra
npm install --legacy-peer-deps
```

### 2. Konfigurasi Environment Variable

Salin `.env.example` menjadi `.env`, lalu isi nilainya:

```bash
cp .env.example .env
```

Variabel yang dibutuhkan:
- `DATABASE_URL`: Connection string PostgreSQL (Supabase).
- `NEXTAUTH_SECRET`: Secret acak yang kuat untuk signing JWT NextAuth.
- `NEXTAUTH_URL`: URL aplikasi (misalnya `http://localhost:3000` untuk lokal).
- `GEMINI_API_KEY`: API key dari Google AI Studio (opsional; jika belum diisi, form proyek tetap bisa diisi manual).

### 3. Migrasi Database & Seed Data Simulasi

```bash
npx prisma migrate dev
npx prisma generate
npx tsx prisma/seed.ts
```

### 4. Jalankan Development Server

```bash
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000) di browser.

---

## Menjalankan Pengujian

```bash
# Type check & Lint
npx tsc --noEmit
npx eslint .

# Unit & Integration Tests (Vitest)
npm test

# End-to-End Tests (Playwright)
npm run build
npm run test:e2e
```

---

## Deployment ke Vercel + Supabase

1. **Siapkan Database Supabase Production**
   - Jalankan migrasi ke database production dengan perintah (JANGAN gunakan `migrate dev` untuk production):
     ```bash
     npx prisma migrate deploy
     ```
   - (Opsional) Seed data simulasi demo:
     ```bash
     npx tsx prisma/seed.ts
     ```
2. **Import Proyek di Vercel**
   - Buka [vercel.com](https://vercel.com) -> **Add New Project** -> pilih repositori `TemuMitra`.
   - Build command default (`npm run build`) sudah otomatis menjalankan `prisma generate && next build`, dan `.npmrc` sudah mengaktifkan `legacy-peer-deps=true`.
3. **Atur Environment Variables di Vercel**
   - `DATABASE_URL`: Connection string PostgreSQL Supabase (gunakan Supavisor pooler port `6543`/`5432` sesuai kebutuhan).
   - `NEXTAUTH_SECRET`: Secret acak baru khusus production (minimal 32 karakter).
   - `NEXTAUTH_URL`: URL HTTPS production Vercel Anda (misalnya `https://temumitra.vercel.app`).
   - `GOOGLE_CLIENT_ID` & `GOOGLE_CLIENT_SECRET`: (Opsional, untuk Login dengan Google) dari Google Cloud Console dengan Authorized Redirect URI `https://<domain-vercel-anda>/api/auth/callback/google` (dan `http://localhost:3000/api/auth/callback/google` untuk lokal).
   - `GEMINI_API_KEY`: API key Google AI Studio (server-only).
4. **Deploy & Verifikasi**
   - Klik **Deploy**, lalu uji alur registrasi, login, buat proyek, matching, favorit, outreach, dan dashboard di domain HTTPS production.
