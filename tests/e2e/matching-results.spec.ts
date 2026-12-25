import { test, expect } from "@playwright/test";

test.describe("Matching Results E2E Flow", () => {
  test.setTimeout(60000);

  const timestamp = Date.now();
  const testUser = {
    email: `e2e_match_${timestamp}@test.com`,
    password: "Password123!",
    organizationName: `Org Match ${timestamp}`,
    city: "Kota Bogor",
    district: "Bogor Barat",
  };

  test("run matching -> ordered results appear -> refresh keeps saved results unchanged", async ({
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

    // 3. Create project
    await page.goto("/projects/new");
    await page.fill('input[name="title"]', "E2E Matching Literasi Bogor");
    await page.fill(
      'textarea[name="description"]',
      "Program literasi dan bimbingan belajar untuk anak-anak di Kota Bogor."
    );
    await page.fill('textarea[name="objective"]', "Meningkatkan literasi anak");
    await page.fill('input[name="beneficiaries"]', "Anak usia sekolah dasar");
    await page.selectOption('select[name="category"]', "EDUCATION");
    await page.fill('input[name="city"]', "Kota Bogor");
    await page.fill('input[name="district"]', "Bogor Barat");
    await page.fill('input[name="budget"]', "3000000");
    await page.fill('input[name="volunteerCount"]', "8");
    await page.getByRole("button", { name: "Simpan Proyek" }).click();
    await page.waitForURL((url) => url.pathname === "/projects");

    // 4. Open detail and navigate to matches page
    await page.getByRole("link", { name: "E2E Matching Literasi Bogor" }).click();
    await page.waitForURL((url) => url.pathname.includes("/projects/"));

    await page.getByRole("link", { name: "Lihat Rekomendasi Mitra" }).click();
    await page.waitForURL((url) => url.pathname.endsWith("/matches"));

    // Verify disclaimer and empty state before running matching
    await expect(page.locator("body")).toContainText("estimasi kecocokan, bukan jaminan");
    await expect(page.locator("body")).toContainText("Belum ada hasil matching untuk proyek ini.");

    // 5. Run matching
    await page.getByRole("button", { name: "Jalankan Matching" }).click();

    // Wait for match cards to appear
    const cards = page.getByTestId("match-card");
    await expect(cards.first()).toBeVisible({ timeout: 15000 });

    const countBeforeRefresh = await cards.count();
    expect(countBeforeRefresh).toBeGreaterThan(0);

    // Capture institution names and scores before refresh
    const namesBefore: string[] = [];
    const scoresBefore: (number | null)[] = [];

    for (let i = 0; i < countBeforeRefresh; i++) {
      const card = cards.nth(i);
      const name = await card.locator("h2").innerText();
      const scoreText = await card.getByTestId("match-score").innerText();
      const statusText = await card.getByTestId("match-status").innerText();

      namesBefore.push(name.trim());

      if (statusText.trim() === "UNKNOWN") {
        // UNKNOWN must NOT show a percentage
        expect(scoreText).not.toContain("%");
        scoresBefore.push(null);
      } else {
        const match = scoreText.match(/(\d+)%/);
        expect(match).not.toBeNull();
        scoresBefore.push(Number(match![1]));
      }
    }

    // Verify descending order (nulls at the bottom)
    let seenNull = false;
    let prevScore = 101;
    for (const s of scoresBefore) {
      if (s === null) {
        seenNull = true;
      } else {
        expect(seenNull).toBe(false);
        expect(s).toBeLessThanOrEqual(prevScore);
        prevScore = s;
      }
    }

    // 6. Reload page and verify saved results remain unchanged
    await page.reload();
    await expect(cards.first()).toBeVisible({ timeout: 15000 });

    const countAfterRefresh = await cards.count();
    expect(countAfterRefresh).toBe(countBeforeRefresh);

    const namesAfter: string[] = [];
    for (let i = 0; i < countAfterRefresh; i++) {
      const name = await cards.nth(i).locator("h2").innerText();
      namesAfter.push(name.trim());
    }

    expect(namesAfter).toEqual(namesBefore);
  });
});
