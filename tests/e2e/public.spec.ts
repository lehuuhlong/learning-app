import { expect, test } from "@playwright/test";

import { a11yViolations, expectNoHorizontalOverflow, watchErrors } from "./helpers";

const PAGES = [
  { path: "/", heading: /tiếng Nhật/ },
  { path: "/games", heading: "Phố trò chơi" },
  { path: "/games/taiko?level=N4&theme=nature", heading: "Trống taiko" },
  { path: "/vocab", heading: "Từ vựng" },
  // Furigana sits on the kanji only: 食(た)べる.
  { path: "/vocab/taberu", heading: /食 ?た ?べる/ },
  { path: "/kanji", heading: "Kanji" },
  { path: "/kanji/%E9%A3%9F", heading: /食/ },
  { path: "/grammar", heading: "Ngữ pháp" },
  { path: "/reading", heading: "Đọc hiểu" },
  { path: "/listening", heading: "Nghe hiểu" },
  { path: "/mock-test", heading: "Thi thử JLPT" },
  { path: "/sources", heading: "Nguồn dữ liệu và giấy phép" },
  { path: "/privacy", heading: "Chính sách quyền riêng tư" },
  { path: "/terms", heading: "Điều khoản sử dụng" },
];

test.describe("public pages", () => {
  for (const { path, heading } of PAGES) {
    test(`${path} renders, is accessible and has no errors`, async ({ page }) => {
      const errors = watchErrors(page);
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
      expect(await a11yViolations(page)).toEqual([]);
      expect(errors).toEqual([]);
    });
  }

  test("fit a phone screen", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    for (const { path } of PAGES) {
      await page.goto(path);
      await page.getByRole("heading", { level: 1 }).first().waitFor();
      await expectNoHorizontalOverflow(page);
    }
  });

  test("dark mode is accessible", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    for (const path of ["/", "/games", "/vocab/taberu", "/grammar"]) {
      await page.goto(path);
      await page.getByRole("heading", { level: 1 }).first().waitFor();
      expect(await a11yViolations(page), path).toEqual([]);
    }
  });

  test("vocabulary search finds a word by romaji", async ({ page }) => {
    await page.goto("/vocab");
    await page.getByRole("searchbox").fill("taberu");
    await page.getByRole("searchbox").press("Enter");
    await expect(page.getByRole("link", { name: /食 ?た ?べる/ }).first()).toBeVisible();
  });

  test("a guest can do a grammar exercise and is asked to sign in to save", async ({ page }) => {
    await page.goto("/grammar");
    await page.locator("main a[href^='/grammar/']").first().click();
    const groups = page.getByRole("radiogroup");
    await groups.first().waitFor();
    const count = await groups.count();
    for (let i = 0; i < count; i++) await groups.nth(i).getByRole("radio").first().click();
    await expect(page.getByText(/Đăng nhập/).first()).toBeVisible();
  });

  test("personal pages send guests to sign in", async ({ page }) => {
    await page.goto("/today");
    await expect(page).toHaveURL(/\/login\?next=%2Ftoday/);
  });

  test("unknown pages and items show the 404 page and are not indexed", async ({ page }) => {
    const response = await page.goto("/khong-co-trang-nay");
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1, name: "Không tìm thấy trang này" })).toBeVisible();
    // An item is looked up after the page starts streaming, so the status is already sent;
    // the page still says so and asks not to be indexed.
    await page.goto("/vocab/khong-co-tu-nay");
    await expect(page.getByRole("heading", { level: 1, name: "Không tìm thấy trang này" })).toBeVisible();
    await expect(page.locator('head meta[name="robots"]')).toHaveAttribute("content", /noindex/);
    expect(await a11yViolations(page)).toEqual([]);
  });

  test("robots, sitemap and manifest", async ({ request }) => {
    const robots = await (await request.get("/robots.txt")).text();
    expect(robots).toContain("Disallow: /admin");
    const sitemap = await (await request.get("/sitemap.xml")).text();
    expect(sitemap).toContain("/vocab/taberu</loc>");
    const manifest = await (await request.get("/manifest.webmanifest")).json();
    expect(manifest.icons).toHaveLength(2);
    expect((await request.get("/opengraph-image")).headers()["content-type"]).toBe("image/png");
  });
});
