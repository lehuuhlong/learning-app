import { expect, test } from "@playwright/test";

import { a11yViolations, adminDb, signUp, watchErrors } from "./helpers";

// Headless browsers may have no voices; record what would be spoken instead.
const fakeSpeech = () => {
  let current: SpeechSynthesisUtterance | null = null;
  Object.defineProperty(window, "speechSynthesis", {
    configurable: true,
    value: {
      speak(u: SpeechSynthesisUtterance) {
        current = u;
        setTimeout(() => {
          if (current === u) current = null;
          u.onend?.(new Event("end") as SpeechSynthesisEvent);
        }, 30);
      },
      cancel() {
        current = null;
      },
      getVoices: () => [],
      addEventListener() {},
      removeEventListener() {},
    },
  });
};

test("a learner takes a mock test section by section and gets a scored result", async ({ page }) => {
  await page.addInitScript(fakeSpeech);
  const errors = watchErrors(page);

  await page.goto("/mock-test/n5-de-01");
  await expect(page.getByRole("link", { name: "Đăng nhập để làm bài" })).toBeVisible();

  const { userId } = await signUp(page, "Thí sinh");
  await page.goto("/mock-test/n5-de-01");
  await page.getByRole("button", { name: "Bắt đầu làm bài" }).click();
  await page.waitForURL("**/take");
  await expect(page.getByRole("timer")).toHaveText(/\d\d:\d\d/);
  expect(await a11yViolations(page), "test paper").toEqual([]);

  // The paper never carries the answers.
  const html = await page.content();
  expect(html).not.toMatch(/\\"answer\\":|explanation_vi/);

  // Answer the first question of each section, then move on.
  for (let section = 0; section < 5; section++) {
    await page.locator("#mock-paper fieldset").first().getByRole("radio").first().click();
    await expect(page.getByText("Đã lưu", { exact: true })).toBeVisible();
    const last = await page.getByRole("button", { name: "Nộp bài" }).count();
    await page.getByRole("button", { name: last ? "Nộp bài" : "Nộp phần này" }).first().click();
    await page.getByRole("dialog").getByRole("button", { name: last ? "Nộp bài" : "Chuyển phần" }).click();
    if (last) break;
    await expect(page.getByRole("dialog")).toBeHidden();
  }

  await page.waitForURL("**/mock-test/result/**");
  await expect(page.getByRole("heading", { level: 1, name: /Đỗ|Chưa đỗ/ })).toBeVisible();
  await expect(page.getByText("Huy hiệu mới:")).toContainText("Vào phòng thi");
  expect(await a11yViolations(page), "result").toEqual([]);

  const { data: attempts } = await adminDb().from("mock_test_attempts").select("status, result").eq("user_id", userId);
  expect(attempts).toHaveLength(1);
  expect(attempts![0]!.status).toBe("submitted");
  expect(attempts![0]!.result).toHaveProperty("total");
  expect(errors).toEqual([]);
});
