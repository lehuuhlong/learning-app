import { expect, test } from "@playwright/test";

import { a11yViolations, adminDb, signUp, watchErrors } from "./helpers";

const SLUG = "e2e-admin-draft";

test.beforeAll(async () => {
  const db = adminDb();
  await db.from("words").delete().eq("slug", SLUG);
  const { error } = await db
    .from("words")
    .insert({ slug: SLUG, headword: "試験", reading: "しけん", jlpt_level: "N4", status: "draft", meaning_vi: "kỳ thi" });
  if (error) throw error;
});

test.afterAll(async () => {
  await adminDb().from("words").delete().eq("slug", SLUG);
});

test("editors fix content in the CMS; learners cannot reach it", async ({ page }) => {
  const errors = watchErrors(page);
  const { userId } = await signUp(page, "Biên tập viên");

  // The role is checked while the page streams, so learners get the 404 page (status already sent).
  await page.goto(`/admin/content/words/${SLUG}`);
  await expect(page.getByRole("heading", { level: 1, name: "Không tìm thấy trang này" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Lưu thay đổi" })).toHaveCount(0);

  const { error } = await adminDb().from("user_roles").update({ role: "editor" }).eq("user_id", userId);
  expect(error).toBeNull();

  await page.goto("/admin");
  await expect(page.getByRole("heading", { name: "Quản trị nội dung" })).toBeVisible();
  expect(await a11yViolations(page), "/admin").toEqual([]);

  await page.goto(`/admin/content/words?q=${SLUG}`);
  await page.getByRole("link", { name: /試験/ }).first().click();
  await page.waitForURL(`**/admin/content/words/${SLUG}`);
  await expect(page.getByRole("heading", { level: 1, name: /試験/ })).toBeVisible();
  expect(await a11yViolations(page), "editor").toEqual([]);

  await page.getByLabel("Nghĩa tiếng Việt").fill("kỳ thi, bài kiểm tra");
  await page.getByRole("button", { name: "Lưu thay đổi" }).click();
  await expect(page.getByText(/Đã lưu/)).toBeVisible();

  const { data } = await adminDb().from("words").select("meaning_vi, ai_meta").eq("slug", SLUG).single();
  expect(data?.meaning_vi).toBe("kỳ thi, bài kiểm tra");
  expect(data?.ai_meta).toHaveProperty("edited");
  expect(errors).toEqual([]);
});
