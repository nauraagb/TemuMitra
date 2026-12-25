import { test, expect } from "@playwright/test";

test.describe("Favorites & Outreach E2E Flow", () => {
  test.setTimeout(60000);

  const timestamp = Date.now();
  const testUser = {
    email: `e2e_fav_out_${timestamp}@test.com`,
    password: "Password123!",
    organizationName: `Org FavOut ${timestamp}`,
    city: "Kota Bogor",
    district: "Bogor Barat",
  };

  test("favorite persists across reload and outreach appends history with accurate latest status", async ({
    page,
  }) => {
    // 1. Register & Login
    await page.goto("/register");
    await page.fill('input[name="organizationName"]', testUser.organizationName);
    await page.fill('input[name="email"]', testUser.email);
    await page.fill('input[name="password"]', testUser.password);
    await page.fill('input[name="city"]', testUser.city);
    await page.fill('input[name="district"]', testUser.district);
    await page.click('button[type="submit"]');
    await page.waitForURL((url) => url.pathname.includes("/login"));

    await page.fill('input[name="email"]', testUser.email);
    await page.fill('input[name="password"]', testUser.password);
    await page.click('button[type="submit"]');
    await page.waitForURL((url) => url.pathname.includes("/dashboard"));

    // 2. Create project
    await page.goto("/projects/new");
    await page.fill('input[name="title"]', "E2E Proker Favorit & Outreach");
    await page.fill(
      'textarea[name="description"]',
      "Program kolaborasi pendidikan dan pendampingan panti asuhan di Bogor."
    );
    await page.fill('textarea[name="objective"]', "Menjalin kerja sama mitra");
    await page.fill('input[name="beneficiaries"]', "Anak panti asuhan");
    await page.selectOption('select[name="category"]', "EDUCATION");
    await page.fill('input[name="city"]', "Kota Bogor");
    await page.fill('input[name="district"]', "Bogor Barat");
    await page.fill('input[name="budget"]', "2500000");
    await page.fill('input[name="volunteerCount"]', "6");
    await page.getByRole("button", { name: "Simpan Proyek" }).click();
    await page.waitForURL((url) => url.pathname === "/projects");

    // 3. Go to matches & run matching
    await page.getByRole("link", { name: "E2E Proker Favorit & Outreach" }).click();
    await page.waitForURL((url) => url.pathname.includes("/projects/"));
    await page.getByRole("link", { name: "Lihat Rekomendasi Mitra" }).click();
    await page.waitForURL((url) => url.pathname.endsWith("/matches"));

    await page.getByRole("button", { name: "Jalankan Matching" }).click();
    const firstCard = page.getByTestId("match-card").first();
    await expect(firstCard).toBeVisible({ timeout: 15000 });

    // 4. Toggle Favorite on first card & verify persistence across reload
    await firstCard.getByRole("button", { name: /Simpan Favorit/i }).click();
    await expect(
      firstCard.getByRole("button", { name: /Tersimpan di Favorit/i })
    ).toBeVisible({ timeout: 10000 });

    await page.reload();
    const firstCardAfterReload = page.getByTestId("match-card").first();
    await expect(
      firstCardAfterReload.getByRole("button", { name: /Tersimpan di Favorit/i })
    ).toBeVisible({ timeout: 10000 });

    // 5. Click "Hubungi Institusi" -> navigate to outreach page
    await firstCardAfterReload
      .getByRole("link", { name: "Hubungi Institusi" })
      .click();
    await page.waitForURL((url) => url.pathname.includes("/outreach"));

    // Record first activity: CONTACTED
    await page.selectOption("#outreach-status", "CONTACTED");
    await page.fill("#outreach-note", "Kirim surat pengantar via WhatsApp");
    await page.getByRole("button", { name: "Catat Aktivitas" }).click();

    await expect(page.getByTestId("current-outreach-status")).toContainText(
      "Sudah Dihubungi",
      { timeout: 10000 }
    );

    // Record second activity: DISCUSSING (append-only)
    await page.selectOption("#outreach-status", "DISCUSSING");
    await page.fill("#outreach-note", "Sedang membahas jadwal kegiatan");
    await page.getByRole("button", { name: "Catat Aktivitas" }).click();

    await expect(page.getByTestId("current-outreach-status")).toContainText(
      "Sedang Diskusi",
      { timeout: 10000 }
    );

    // Both activities must remain in history (append-only)
    const historyItems = page.getByTestId("outreach-item");
    await expect(historyItems).toHaveCount(2);
    await expect(historyItems.nth(0)).toContainText("Sedang Diskusi");
    await expect(historyItems.nth(1)).toContainText("Sudah Dihubungi");
  });
});
