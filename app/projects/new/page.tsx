
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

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

export default function NewProjectPage() {
  const router = useRouter();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    title: "",
    description: "",
    objective: "",
    beneficiaries: "",
    category: "EDUCATION",
    city: "",
    district: "",
    startDate: "",
    endDate: "",
    budget: "",
    volunteerCount: "",
  });

  const [resources, setResources] = useState<Resource[]>([]);
  const [skills, setSkills] = useState<string[]>([]);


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

      const response = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Gagal membuat proyek.");
      }

      router.push("/projects");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Terjadi kesalahan."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main>
      <h1>Buat Proyek Baru</h1>
      <p>Tambahkan informasi program organisasi yang ingin kamu jalankan.</p>

      <form onSubmit={handleSubmit}>
        <div>
          <label>Nama proyek</label>
          <input
            name="title"
            value={form.title}
            onChange={handleChange}
            required
            minLength={3}
            maxLength={150}
          />
        </div>

        <div>
          <label>Deskripsi proyek</label>
          <textarea
            name="description"
            value={form.description}
            onChange={handleChange}
            required
            minLength={10}
          />
        </div>

        <div>
          <label>Tujuan proyek</label>
          <textarea
            name="objective"
            value={form.objective}
            onChange={handleChange}
            required
            minLength={5}
          />
        </div>

        <div>
          <label>Penerima manfaat</label>
          <input
            name="beneficiaries"
            value={form.beneficiaries}
            onChange={handleChange}
            required
          />
        </div>

        <div>
          <label>Kategori</label>
          <select
            name="category"
            value={form.category}
            onChange={handleChange}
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

        <div>
          <label>Kota/Kabupaten</label>
          <input
            name="city"
            value={form.city}
            onChange={handleChange}
            required
          />
        </div>

        <div>
          <label>Kecamatan (opsional)</label>
          <input
            name="district"
            value={form.district}
            onChange={handleChange}
          />
        </div>

        <div>
          <label>Tanggal mulai</label>
          <input
            type="date"
            name="startDate"
            value={form.startDate}
            onChange={handleChange}
          />
        </div>

        <div>
          <label>Tanggal selesai</label>
          <input
            type="date"
            name="endDate"
            value={form.endDate}
            onChange={handleChange}
          />
        </div>

        <div>
          <label>Anggaran (Rupiah)</label>
          <input
            type="number"
            name="budget"
            min="0"
            value={form.budget}
            onChange={handleChange}
          />
        </div>

        <div>
          <label>Jumlah relawan</label>
          <input
            type="number"
            name="volunteerCount"
            min="0"
            value={form.volunteerCount}
            onChange={handleChange}
          />
        </div>

        <hr />

        <section>
          <h2>Kebutuhan Sumber Daya</h2>
          <p>Tambahkan barang, dana, peralatan, atau relawan yang dibutuhkan.</p>

          {resources.map((resource, index) => (
            <div key={index}>
              <h3>Resource {index + 1}</h3>

              <div>
                <label>Jenis kebutuhan</label>
                <select
                  value={resource.type}
                  onChange={(e) =>
                    updateResource(index, "type", e.target.value)
                  }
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
                <label>Nama/keterangan kebutuhan</label>
                <input
                  value={resource.label}
                  onChange={(e) =>
                    updateResource(index, "label", e.target.value)
                  }
                  placeholder="Contoh: Laptop untuk pelatihan"
                />
              </div>

              <div>
                <label>Jumlah (opsional)</label>
                <input
                  type="number"
                  min="1"
                  value={resource.quantity}
                  onChange={(e) =>
                    updateResource(index, "quantity", e.target.value)
                  }
                  placeholder="Contoh: 10"
                />
              </div>

              <button
                type="button"
                onClick={() => removeResource(index)}
              >
                Hapus resource
              </button>

              <hr />
            </div>
          ))}

          <button type="button" onClick={addResource}>
            + Tambah kebutuhan
          </button>
        </section>

        {error && <p role="alert">{error}</p>}
        
        <hr />

        <section>
          <h2>Skills yang Dibutuhkan</h2>
          <p>
            Tambahkan kemampuan yang diperlukan untuk menjalankan proyek.
          </p>

          {skills.map((skill, index) => (
            <div key={index}>
              <label>Skill {index + 1}</label>

              <input
                value={skill}
                onChange={(e) => updateSkill(index, e.target.value)}
                placeholder="Contoh: Public Speaking"
              />

              <button
                type="button"
                onClick={() => removeSkill(index)}
              >
                Hapus
              </button>
            </div>
          ))}

          <button type="button" onClick={addSkill}>
            + Tambah skill
          </button>
        </section>

        <button type="submit" disabled={loading}>
          {loading ? "Menyimpan..." : "Simpan Proyek"}
        </button>

        <button
          type="button"
          onClick={() => router.push("/projects")}
          disabled={loading}
        >
          Batal
        </button>
      </form>
    </main>
  );
}
