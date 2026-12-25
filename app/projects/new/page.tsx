
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import AIProjectParser from "@/components/projects/ai-project-parser";
import AppHeader from "@/components/shared/app-header";
import type { ParsedProjectPreview } from "@/lib/validation/ai";

type Resource = {
  type: string;
  label: string;
  quantity: string;
};

const emptyResource: Resource = {
  type: "GOODS",
  label: "",
  quantity: "",
};

type ProjectFormProps = {
  projectId?: string;
};

export default function ProjectForm({ projectId }: ProjectFormProps) {
  const router = useRouter();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    title: "",
    description: "",
    objective: "",
    beneficiaries: "",
    category: "EDUCATION",
    status: "DRAFT",
    city: "",
    district: "",
    startDate: "",
    endDate: "",
    budget: "",
    volunteerCount: "",
  });

  const [resources, setResources] = useState<Resource[]>([]);
  const [skills, setSkills] = useState<string[]>([]);

  const [initialLoading, setInitialLoading] = useState(!!projectId);

useEffect(() => {
  if (!projectId) return;

  async function fetchProject() {
    try {
      const response = await fetch(`/api/projects/${projectId}`);
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Gagal mengambil project.");
      }

      const project = result.project;

      setForm({
        title: project.title,
        description: project.description,
        objective: project.objective,
        beneficiaries: project.beneficiaries,
        category: project.category,
        status: project.status ?? "DRAFT",
        city: project.city,
        district: project.district ?? "",
        startDate: project.startDate
          ? new Date(project.startDate).toISOString().slice(0, 10)
          : "",
        endDate: project.endDate
          ? new Date(project.endDate).toISOString().slice(0, 10)
          : "",
        budget: project.budget?.toString() ?? "",
        volunteerCount: project.volunteerCount?.toString() ?? "",
      });

      setResources(
        project.resources.map((resource: {
          type: string;
          label: string;
          quantity: number | null;
        }) => ({
          type: resource.type,
          label: resource.label,
          quantity: resource.quantity?.toString() ?? "",
        }))
      );

      setSkills(project.skills.map((skill: { name: string }) => skill.name));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Terjadi kesalahan."
      );
    } finally {
      setInitialLoading(false);
    }
  }

  fetchProject();
}, [projectId]);

  function handleChange(
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  function addResource() {
    setResources((prev) => [...prev, { ...emptyResource }]);
  }

  function updateResource(
    index: number,
    field: keyof Resource,
    value: string
  ) {
    setResources((prev) =>
      prev.map((resource, i) =>
        i === index ? { ...resource, [field]: value } : resource
      )
    );
  }

  function removeResource(index: number) {
    setResources((prev) => prev.filter((_, i) => i !== index));
  }

  function addSkill() {
    setSkills((prev) => [...prev, ""]);
  }

  function updateSkill(index: number, value: string) {
    setSkills((prev) => prev.map((skill, i) => (i === index ? value : skill)));
  }

  function removeSkill(index: number) {
    setSkills((prev) => prev.filter((_, i) => i !== index));
  }


  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const payload = {
        ...form,
        startDate: form.startDate || undefined,
        endDate: form.endDate || undefined,
        budget: form.budget === "" ? undefined : Number(form.budget),
        volunteerCount:
          form.volunteerCount === ""
            ? undefined
            : Number(form.volunteerCount),
        resources: resources
          .filter((resource) => resource.label.trim() !== "")
          .map((resource) => ({
            type: resource.type,
            label: resource.label.trim(),
            quantity:
              resource.quantity === ""
                ? undefined
                : Number(resource.quantity),
          })),
        skills: [
          ...new Map(
            skills
              .map((skill) => skill.trim())
              .filter(Boolean)
              .map((skill) => [skill.toLowerCase(), skill])
          ).values(),
        ],
      };

      const response = await fetch(
        projectId ? `/api/projects/${projectId}` : "/api/projects",
        {
          method: projectId ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Gagal membuat proyek.");
      }

      router.push(projectId ? `/projects/${projectId}` : "/projects");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Terjadi kesalahan."
      );
    } finally {
      setLoading(false);
    }
  }

  function applyAIPreview(preview: ParsedProjectPreview) {
    const f = preview.fields;
    setForm((prev) => ({
      title: f.title ?? prev.title,
      description: f.description ?? prev.description,
      objective: f.objective ?? prev.objective,
      beneficiaries: f.beneficiaries ?? prev.beneficiaries,
      category: f.category ?? prev.category,
      status: prev.status,
      city: f.city ?? prev.city,
      district: f.district ?? prev.district,
      startDate: f.startDate ?? prev.startDate,
      endDate: f.endDate ?? prev.endDate,
      budget: f.budget !== null ? String(f.budget) : prev.budget,
      volunteerCount:
        f.volunteerCount !== null
          ? String(f.volunteerCount)
          : prev.volunteerCount,
    }));

    if (f.resources.length > 0) {
      setResources(
        f.resources.map((r) => ({
          type: r.type,
          label: r.label,
          quantity: r.quantity !== null ? String(r.quantity) : "",
        }))
      );
    }

    if (f.skills.length > 0) {
      setSkills(f.skills);
    }
  }

  const inputClass =
    "w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-500/20";
  const labelClass = "block text-sm font-medium text-neutral-700 mb-1";

  return (
    <div className="min-h-screen bg-neutral-50/60">
      <AppHeader active="projects" />

      <main className="mx-auto max-w-6xl px-6 sm:px-8 py-8 space-y-6">
        <div className="space-y-1">
          <Link
            href="/projects"
            className="text-xs font-medium text-red-600 hover:underline"
          >
            ← Kembali ke daftar proyek
          </Link>
          <h1 className="text-2xl font-bold text-neutral-900">
            {projectId ? "Edit Proyek" : "Buat Proyek Baru"}
          </h1>
          <p className="text-sm text-neutral-600">
            Tambahkan informasi program organisasi yang ingin kamu jalankan.
          </p>
        </div>

        {!projectId && <AIProjectParser onApplyPreview={applyAIPreview} />}

        {initialLoading ? (
          <p className="text-sm text-neutral-600">Memuat data project...</p>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-xs space-y-5"
          >
            <div>
              <label className={labelClass}>Nama proyek</label>
              <input
                name="title"
                value={form.title}
                onChange={handleChange}
                required
                minLength={3}
                maxLength={150}
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>Deskripsi proyek</label>
              <textarea
                name="description"
                value={form.description}
                onChange={handleChange}
                required
                minLength={10}
                rows={3}
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>Tujuan proyek</label>
              <textarea
                name="objective"
                value={form.objective}
                onChange={handleChange}
                required
                minLength={5}
                rows={2}
                className={inputClass}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className={labelClass}>Penerima manfaat</label>
                <input
                  name="beneficiaries"
                  value={form.beneficiaries}
                  onChange={handleChange}
                  required
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Kategori</label>
                <select
                  name="category"
                  value={form.category}
                  onChange={handleChange}
                  className={inputClass}
                >
                  <option value="EDUCATION">Education</option>
                  <option value="HEALTH">Health</option>
                  <option value="FOOD">Food</option>
                  <option value="CLOTHING">Clothing</option>
                  <option value="FACILITY">Facility</option>
                  <option value="MENTORING">Mentoring</option>
                  <option value="OTHER">Other</option>
                </select>
              </div>
            </div>

            <div>
              <label className={labelClass}>Status proyek</label>
              <select
                name="status"
                value={form.status}
                onChange={handleChange}
                className={inputClass}
              >
                <option value="DRAFT">Draf</option>
                <option value="ACTIVE">Aktif</option>
                <option value="COMPLETED">Selesai</option>
                <option value="ARCHIVED">Diarsipkan</option>
              </select>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className={labelClass}>Kota/Kabupaten</label>
                <input
                  name="city"
                  value={form.city}
                  onChange={handleChange}
                  required
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Kecamatan (opsional)</label>
                <input
                  name="district"
                  value={form.district}
                  onChange={handleChange}
                  className={inputClass}
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className={labelClass}>Tanggal mulai</label>
                <input
                  type="date"
                  name="startDate"
                  value={form.startDate}
                  onChange={handleChange}
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Tanggal selesai</label>
                <input
                  type="date"
                  name="endDate"
                  value={form.endDate}
                  onChange={handleChange}
                  className={inputClass}
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className={labelClass}>Anggaran (Rupiah)</label>
                <input
                  type="number"
                  name="budget"
                  min="0"
                  value={form.budget}
                  onChange={handleChange}
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Jumlah relawan</label>
                <input
                  type="number"
                  name="volunteerCount"
                  min="0"
                  value={form.volunteerCount}
                  onChange={handleChange}
                  className={inputClass}
                />
              </div>
            </div>

            <hr className="border-neutral-200" />

            <section className="space-y-3">
              <div>
                <h2 className="text-base font-semibold text-neutral-900">
                  Kebutuhan Sumber Daya
                </h2>
                <p className="text-xs text-neutral-600">
                  Tambahkan barang, dana, peralatan, atau relawan yang
                  dibutuhkan.
                </p>
              </div>

              {resources.map((resource, index) => (
                <div
                  key={index}
                  className="rounded-xl border border-neutral-200 bg-neutral-50/60 p-4 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-neutral-800">
                      Resource {index + 1}
                    </h3>
                    <button
                      type="button"
                      onClick={() => removeResource(index)}
                      className="text-xs font-medium text-red-600 hover:underline"
                    >
                      Hapus resource
                    </button>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-3">
                    <div>
                      <label className={labelClass}>Jenis kebutuhan</label>
                      <select
                        value={resource.type}
                        onChange={(e) =>
                          updateResource(index, "type", e.target.value)
                        }
                        className={inputClass}
                      >
                        <option value="FUNDING">Funding</option>
                        <option value="VOLUNTEERS">Volunteers</option>
                        <option value="GOODS">Goods</option>
                        <option value="EQUIPMENT">Equipment</option>
                        <option value="SKILLS">Skills</option>
                        <option value="OTHER">Other</option>
                      </select>
                    </div>

                    <div>
                      <label className={labelClass}>
                        Nama/keterangan kebutuhan
                      </label>
                      <input
                        value={resource.label}
                        onChange={(e) =>
                          updateResource(index, "label", e.target.value)
                        }
                        placeholder="Contoh: Laptop untuk pelatihan"
                        className={inputClass}
                      />
                    </div>

                    <div>
                      <label className={labelClass}>Jumlah (opsional)</label>
                      <input
                        type="number"
                        min="1"
                        value={resource.quantity}
                        onChange={(e) =>
                          updateResource(index, "quantity", e.target.value)
                        }
                        placeholder="Contoh: 10"
                        className={inputClass}
                      />
                    </div>
                  </div>
                </div>
              ))}

              <button
                type="button"
                onClick={addResource}
                className="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100"
              >
                + Tambah kebutuhan
              </button>
            </section>

            {error && (
              <p
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
              >
                {error}
              </p>
            )}

            <hr className="border-neutral-200" />

            <section className="space-y-3">
              <div>
                <h2 className="text-base font-semibold text-neutral-900">
                  Skills yang Dibutuhkan
                </h2>
                <p className="text-xs text-neutral-600">
                  Tambahkan kemampuan yang diperlukan untuk menjalankan proyek.
                </p>
              </div>

              {skills.map((skill, index) => (
                <div key={index} className="flex items-center gap-2">
                  <label className="text-xs font-medium text-neutral-600 shrink-0">
                    Skill {index + 1}
                  </label>
                  <input
                    value={skill}
                    onChange={(e) => updateSkill(index, e.target.value)}
                    placeholder="Contoh: Public Speaking"
                    className={inputClass}
                  />
                  <button
                    type="button"
                    onClick={() => removeSkill(index)}
                    className="rounded-lg border border-red-200 px-3 py-2 text-xs font-medium text-red-700 hover:bg-red-50"
                  >
                    Hapus
                  </button>
                </div>
              ))}

              <button
                type="button"
                onClick={addSkill}
                className="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100"
              >
                + Tambah skill
              </button>
            </section>

            <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-neutral-200">
              <button
                type="submit"
                disabled={loading}
                className="rounded-lg bg-red-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-red-700 transition-colors disabled:opacity-50"
              >
                {loading
                  ? "Menyimpan..."
                  : projectId
                    ? "Simpan Perubahan"
                    : "Simpan Proyek"}
              </button>

              <button
                type="button"
                onClick={() => router.push("/projects")}
                disabled={loading}
                className="rounded-lg border border-neutral-300 bg-white px-5 py-2.5 text-sm font-medium text-neutral-700 hover:bg-neutral-50"
              >
                Batal
              </button>
            </div>
          </form>
        )}
      </main>
    </div>
  );
}
