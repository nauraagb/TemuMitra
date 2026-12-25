import { test, expect } from "@playwright/test";

test.describe("Full MVP Journey E2E", () => {
  test.setTimeout(90000);

  const timestamp = Date.now();
  const testUser = {
    email: `e2e_mvp_${timestamp}@test.com`,
    password: "Password123!",
    organizationName: `Org MVP ${timestamp}`,
    city: "Kota Bogor",
    district: "Bogor Barat",
  };

  test("register -> login -> create active project -> matching -> favorite -> outreach (AGREED) -> dashboard stats", async ({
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
    await page.waitForURL((url) => url.pathname.includes("/login"));

    // 2. Login
    await page.fill('input[name="email"]', testUser.email);
    await page.fill('input[name="password"]', testUser.password);
    await page.click('button[type="submit"]');
    await page.waitForURL((url) => url.pathname.includes("/dashboard"));
    await expect(
      page.getByRole("heading", { name: new RegExp(testUser.organizationName) })
    ).toBeVisible();

    // 3. Create ACTIVE project
    await page.goto("/projects/new");
    await page.fill('input[name="title"]', "Proker MVP Literasi Bogor");
    await page.fill(
      'textarea[name="description"]',
      "Program kolaborasi literasi dan mentoring anak panti asuhan di Kota Bogor."
    );
    await page.fill('textarea[name="objective"]', "Meningkatkan literasi anak");
    await page.fill('input[name="beneficiaries"]', "Anak usia SD");
    await page.selectOption('select[name="category"]', "EDUCATION");
    await page.selectOption('select[name="status"]', "ACTIVE");
    await page.fill('input[name="city"]', "Kota Bogor");
    await page.fill('input[name="district"]', "Bogor Barat");
    await page.fill('input[name="budget"]', "3000000");
    await page.fill('input[name="volunteerCount"]', "6");
    await page.getByRole("button", { name: "Simpan Proyek" }).click();
    await page.waitForURL((url) => url.pathname === "/projects");

    // 4. Open matching results & run matching
    await page.getByRole("link", { name: "Rekomendasi Mitra" }).first().click();
    await page.waitForURL((url) => url.pathname.endsWith("/matches"));

    await page.getByRole("button", { name: "Jalankan Matching" }).click();
    const firstCard = page.getByTestId("match-card").first();
    await expect(firstCard).toBeVisible({ timeout: 15000 });

    // 5. Save Favorite
    await firstCard.getByRole("button", { name: /Simpan Favorit/i }).click();
    await expect(
      firstCard.getByRole("button", { name: /Tersimpan di Favorit/i })
    ).toBeVisible({ timeout: 10000 });

    // 6. Outreach -> record AGREED
    await firstCard.getByRole("link", { name: "Hubungi Institusi" }).click();
    await page.waitForURL((url) => url.pathname.includes("/outreach"));

    await page.selectOption("#outreach-status", "AGREED");
    await page.fill("#outreach-note", "Pengurus panti menyetujui kerja sama");
    await page.getByRole("button", { name: "Catat Aktivitas" }).click();

    await expect(page.getByTestId("current-outreach-status")).toContainText(
      "Disetujui",
      { timeout: 10000 }
    );

    // 7. Return to Dashboard & verify real stats via API + UI
    const statsRes = await page.request.get("/api/dashboard/stats");
    expect(statsRes.status()).toBe(200);
    const statsJson = await statsRes.json();
    expect(statsJson.success).toBe(true);
    expect(statsJson.data.totalProjects).toBe(1);
    expect(statsJson.data.activeProjects).toBe(1);
    expect(statsJson.data.totalMatchedInstitutions).toBeGreaterThan(0);
    expect(statsJson.data.totalOutreach).toBe(1);
    expect(statsJson.data.agreedPartnerships).toBe(1);

    await page.goto("/dashboard");
    await expect(page.locator("body")).toContainText("Disetujui");
    await expect(page.locator("body")).toContainText("Proker MVP Literasi Bogor");
  });
});
