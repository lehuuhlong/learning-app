import { expect, test } from "@playwright/test";

import { a11yViolations, adminDb, expectNoHorizontalOverflow, signUp, watchErrors } from "./helpers";

test.describe.configure({ mode: "serial" });

test("a new learner studies words, earns a badge and sees progress", async ({ page }) => {
  const errors = watchErrors(page);
  const { userId } = await signUp(page, "Học viên E2E");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  expect(await a11yViolations(page), "/today").toEqual([]);

  // Learn new words: flip and grade until the session ends.
  await page.goto("/review?learn=words&level=N5");
  await page.getByRole("button", { name: /Bắt đầu học 10 từ/ }).click();
  const flip = page.getByRole("button", { name: /Lật thẻ/ });
  await flip.waitFor();
  expect(await a11yViolations(page), "review card").toEqual([]);
  let first = true;
  for (let i = 0; i < 40; i++) {
    if (await page.getByText("Hoàn thành phiên ôn tập!").isVisible()) break;
    await flip.click();
    await page.getByRole("button", { name: /Dễ/ }).click();
    if (first) {
      await expect(page.getByText("Huy hiệu mới: Bước đầu tiên")).toBeVisible();
      first = false;
    }
  }
  await expect(page.getByText("Hoàn thành phiên ôn tập!")).toBeVisible();

  // The server recorded the reviews and the badge exactly once.
  const db = adminDb();
  // Grades are saved in the background, so the last one may land after the summary shows.
  await expect
    .poll(async () => {
      const { data } = await db.from("srs_cards").select("state").eq("user_id", userId);
      return `${data?.length} cards, ${data?.filter((c) => c.state !== 0).length} studied`;
    })
    .toBe("10 cards, 10 studied");
  const { data: badges } = await db.from("user_badges").select("badge").eq("user_id", userId);
  expect(badges?.map((b) => b.badge)).toEqual(["first-step"]);

  await page.goto("/today");
  await expect(page.getByText("XP hôm nay")).toBeVisible();

  await page.goto("/profile");
  await expect(page.getByRole("heading", { name: /Huy hiệu · 1\/\d+/ })).toBeVisible();
  expect(await a11yViolations(page), "/profile").toEqual([]);
  await page.setViewportSize({ width: 375, height: 812 });
  await expectNoHorizontalOverflow(page);

  await page.goto("/settings");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  expect(await a11yViolations(page), "/settings").toEqual([]);

  expect(errors).toEqual([]);
});

test("a completed lesson counts once", async ({ page }) => {
  const open = new Map<import("@playwright/test").Request, number>();
  page.on("request", (r) => open.set(r, Date.now()));
  page.on("requestfinished", (r) => open.delete(r));
  page.on("requestfailed", (r) => open.delete(r));
  const log: string[] = [];
  page.on("request", (r) => log.push(`${Date.now() % 100000} ${r.method()} ${r.url()} ${JSON.stringify(r.headers()["next-router-prefetch"] ?? r.headers()["rsc"] ?? "")}`));
  const { userId } = await signUp(page);
  const db = adminDb();
  const { data: grammar } = await db
    .from("grammar_points")
    .select("slug, questions!inner(id)")
    .eq("status", "published")
    .eq("questions.status", "published")
    .limit(1)
    .single();
  expect(grammar).toBeTruthy();

  for (let round = 0; round < 2; round++) {
    await page.goto(`/grammar/${grammar!.slug}`);
    const groups = page.getByRole("radiogroup");
    await groups.first().waitFor();
    const count = await groups.count();
    for (let i = 0; i < count; i++) await groups.nth(i).getByRole("radio").first().click();
    await expect(page.getByText(/Đúng \d+\/\d+ câu/)).toBeVisible();
    log.length = 0;
    try {
      await page.waitForLoadState("networkidle", { timeout: 8000 });
    } catch (e) {
      console.log("DEBUG round", round, "pending:", [...open.entries()].map(([r, t]) => `${r.method()} ${r.url()} ${Date.now() - t}ms`));
      console.log("DEBUG requests after result:\n" + log.slice(0, 80).join("\n"));
      throw e;
    }
  }
  const { data: activity } = await db.from("daily_activity").select("lessons").eq("user_id", userId);
  expect(activity?.reduce((n, r) => n + r.lessons, 0)).toBe(1);
});
