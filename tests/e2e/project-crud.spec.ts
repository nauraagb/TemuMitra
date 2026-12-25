import { test, expect } from "@playwright/test";

test.describe("Project CRUD E2E Flow", () => {
  test.setTimeout(60000);

  const timestamp = Date.now();
  const testUser = {
    email: `e2e_org_${timestamp}@test.com`,
    password: "Password123!",
    organizationName: `Org Test ${timestamp}`,
    city: "Bogor",
    district: "Bogor Barat",
  };

  test("full flow: register -> login -> create -> detail -> edit -> delete", async ({
    page,
  }) => {
    // 1. Register
    await page.goto("/register");
    await page.fill('input[name="organizationName"]', testUser.organizationName);
    await page.fill('input[name="email"]', testUser.email);
    await page.fill('input[name="password"]', testUser.password);
    await page.fill('input[name="city"]', testUser.city);
    await page.fill('input[name="district"]', testUser.district);
    await page.click('button[type="submit"]');

    // Should navigate to login page with registered query
    await page.waitForURL((url) => url.pathname.includes("/login"));

    // 2. Login
    await page.fill('input[name="email"]', testUser.email);
    await page.fill('input[name="password"]', testUser.password);
    await page.click('button[type="submit"]');

    // Should navigate to dashboard
    await page.waitForURL((url) => url.pathname.includes("/dashboard"));
    await expect(page.getByRole("heading", { name: /Selamat datang/i })).toBeVisible();

    // 3. Navigate to projects and create new project
    await page.goto("/projects");
    await expect(page.getByRole("heading", { name: "Proyek Organisasi" })).toBeVisible();

    await page.click('a[href="/projects/new"]');
    await page.waitForURL((url) => url.pathname.includes("/projects/new"));

    // Fill project form
    await page.fill('input[name="title"]', "E2E Project Edukasi");
    await page.fill(
      'textarea[name="description"]',
      "Proyek edukasi literasi untuk anak-anak di Kota Bogor."
    );
    await page.fill('textarea[name="objective"]', "Meningkatkan minat baca");
    await page.fill('input[name="beneficiaries"]', "Anak usia SD");
    await page.selectOption('select[name="category"]', "EDUCATION");
    await page.fill('input[name="city"]', "Bogor");
    await page.fill('input[name="district"]', "Bogor Tengah");
    await page.fill('input[name="budget"]', "3000000");
    await page.fill('input[name="volunteerCount"]', "5");

    // Add a resource
    await page.click('text="+ Tambah kebutuhan"');
    await page.fill('input[placeholder="Contoh: Laptop untuk pelatihan"]', "Buku Bacaan");
    await page.fill('input[placeholder="Contoh: 10"]', "25");

    // Add a skill
    await page.click('text="+ Tambah skill"');
    await page.fill('input[placeholder="Contoh: Public Speaking"]', "Storytelling");

    // Submit form
    await page.getByRole("button", { name: "Simpan Proyek" }).click();

    // Wait for redirect to /projects
    await page.waitForURL((url) => url.pathname === "/projects");

    // Verify project link is visible in list
    const projectLink = page.getByRole("link", { name: "E2E Project Edukasi" });
    await expect(projectLink).toBeVisible();

    // 4. View Detail
    await projectLink.click();
    await page.waitForURL((url) => url.pathname.includes("/projects/"));

    await expect(page.getByRole("heading", { name: "E2E Project Edukasi" })).toBeVisible();
    await expect(page.locator("body")).toContainText("Storytelling");
    await expect(page.locator("body")).toContainText("Buku Bacaan");

    // 5. Edit Project
    await page.getByRole("link", { name: "Edit Project" }).click();
    await page.waitForURL((url) => url.pathname.includes("/edit"));

    // Wait for edit form submit button
    const saveButton = page.getByRole("button", { name: "Simpan Perubahan" });
    await expect(saveButton).toBeVisible();

    const editForm = page.locator("form", { has: saveButton });

    // Update title and city
    await editForm.locator('input[name="title"]').fill("E2E Project Edukasi Updated");
    await editForm.locator('input[name="city"]').fill("Bogor Selatan");
    await saveButton.click();

    // Should return to detail page
    await page.waitForURL((url) => url.pathname.includes("/projects/") && !url.pathname.includes("/edit"));
    await expect(page.getByRole("heading", { name: "E2E Project Edukasi Updated" })).toBeVisible();
    await expect(page.locator("body")).toContainText("Bogor Selatan");

    // 6. Delete Project
    page.once("dialog", async (dialog) => {
      await dialog.accept();
    });

    await page.click('text="Hapus Project"');

    // Should redirect back to /projects
    await page.waitForURL((url) => url.pathname === "/projects");
    await expect(page.getByRole("link", { name: "E2E Project Edukasi Updated" })).not.toBeVisible();
  });
});
