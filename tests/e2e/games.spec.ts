import { expect, test, type Page } from "@playwright/test";

import { shortMeaning } from "@/lib/games/round";
import { alignReading } from "@/lib/japanese/furigana";

import { a11yViolations, adminDb, expectNoHorizontalOverflow, signUp, watchErrors } from "./helpers";

// Fish keep still and nothing is timed, so a slow machine cannot change a result.
test.use({ contextOptions: { reducedMotion: "reduce" } });

const start = (page: Page) => page.getByRole("button", { name: "Bắt đầu chơi" }).click();
const done = (page: Page) => page.getByRole("button", { name: "Chơi ván nữa" });
const progress = (page: Page) => page.getByRole("progressbar", { name: "Tiến độ ván chơi" });

type Word = { headword: string; reading: string; meaning: string; hanViet: string };

/** The answers, by what a question shows. */
async function wordsOf(level: "N5" | "N4", topics: string[]): Promise<Word[]> {
  const { data, error } = await adminDb()
    .from("words")
    .select("headword, reading, meaning_vi, han_viet")
    .eq("jlpt_level", level)
    .overlaps("topics", topics)
    .limit(1000);
  if (error) throw error;
  return data.map((w) => ({
    headword: w.headword,
    reading: w.reading,
    meaning: shortMeaning(w.meaning_vi!),
    hanViet: w.han_viet ?? "",
  }));
}

test("a learner wins stars at the daruma stall, once per star, and lights a lantern", async ({ page }) => {
  const errors = watchErrors(page);
  const { userId } = await signUp(page, "Khách chơi hội");
  const words = await wordsOf("N4", ["nature", "weather", "animals"]);

  await page.goto("/games?level=N4&theme=nature");
  await expect(page.getByRole("heading", { name: "Thiên nhiên, cấp N4" })).toBeVisible();
  expect(await a11yViolations(page), "/games signed in").toEqual([]);
  await page.getByRole("link", { name: /Đập daruma/ }).click();
  await start(page);
  expect(await a11yViolations(page), "daruma").toEqual([]);

  for (let i = 0; i < 10; i++) {
    await expect(progress(page)).toHaveAttribute("aria-valuenow", String(i));
    const label = (await page.getByRole("group", { name: new RegExp(`^Câu ${i + 1}: âm Hán Việt`) }).getAttribute("aria-label"))!;
    const headword = label.split(" của ")[1]!;
    const answer = words.find((w) => w.headword === headword)!;
    await page.getByRole("button", { name: answer.hanViet, exact: true }).click();
  }
  await expect(page.getByText("Trọn ba sao!")).toBeVisible();
  await expect(page.getByText("+25 XP")).toBeVisible();
  await expect(page.getByText("Huy hiệu mới: Khách dạo phố")).toBeVisible();
  expect(await a11yViolations(page), "results").toEqual([]);

  await page.getByRole("link", { name: "Sang gian hàng khác" }).click();
  await expect(page.getByRole("link", { name: "Thiên nhiên, 3 trên 18 sao" })).toBeVisible();

  const { data } = await adminDb().from("game_records").select("game, theme, stars, best_combo").eq("user_id", userId);
  expect(data).toEqual([{ game: "daruma", theme: "nature", stars: 3, best_combo: 10 }]);

  await page.goto("/today");
  await expect(page.getByRole("link", { name: /Chơi 3 ván/ })).toContainText("1/3");
  await page.goto("/profile");
  await expect(page.getByText("3 sao", { exact: true })).toBeVisible();
  expect(errors).toEqual([]);
});

test("missed words go into the review deck, which then opens its own lantern", async ({ page }) => {
  const { userId } = await signUp(page);
  await page.goto("/games/taiko?level=N5&theme=food");
  await start(page);
  // Always "true": half of the beats are not.
  for (let i = 0; i < 10; i++) {
    await expect(progress(page)).toHaveAttribute("aria-valuenow", String(i));
    await page.keyboard.press("f");
    await expect(progress(page)).toHaveAttribute("aria-valuenow", String(i + 1));
    const next = page.getByRole("button", { name: "Tiếp tục" });
    if (await page.getByText("Chưa đúng", { exact: true }).isVisible()) await next.click();
    else await expect(page.getByText("Đúng rồi")).toBeHidden();
  }
  await expect(page.getByText("Đúng 5/10 từ")).toBeVisible();
  await page.getByRole("button", { name: "Thêm từ sai vào ôn tập" }).click();
  await expect(page.getByText("Đã thêm 5 từ vào bộ thẻ ôn tập.")).toBeVisible();
  const { data } = await adminDb().from("srs_cards").select("word_id").eq("user_id", userId);
  expect(data).toHaveLength(5);

  // One short of a round: the stall for the learner's own deck says so.
  await page.goto("/games?level=N5&theme=mine");
  await expect(page.getByText(/ít nhất 6 từ N5/).first()).toBeVisible();
});

test("missed words come back when a learner plays again, even in the biggest theme", async ({ page }) => {
  await signUp(page);
  await page.goto("/games/taiko?level=N1&theme=mix");
  await start(page);
  const play = async () => {
    const asked: string[] = [];
    const missed: string[] = [];
    for (let i = 0; i < 10; i++) {
      await expect(progress(page)).toHaveAttribute("aria-valuenow", String(i));
      const label = (await page.getByRole("group", { name: new RegExp(`^Câu ${i + 1}:`) }).getAttribute("aria-label"))!;
      const headword = label.replace(/^Câu \d+: /, "").split(" có nghĩa là ")[0]!;
      asked.push(headword);
      await page.keyboard.press("f");
      await expect(progress(page)).toHaveAttribute("aria-valuenow", String(i + 1));
      if (await page.getByText("Chưa đúng", { exact: true }).isVisible()) {
        missed.push(headword);
        await page.getByRole("button", { name: "Tiếp tục" }).click();
      } else await expect(page.getByText("Đúng rồi")).toBeHidden();
    }
    return { asked, missed };
  };
  const first = await play();
  expect(first.missed).toHaveLength(5);
  // Saving refreshes the page, which deals another part of the theme's words.
  await expect(page.getByText(/^\+\d+ XP$/)).toBeVisible();
  await done(page).click();
  expect((await play()).asked).toEqual(expect.arrayContaining(first.missed));
});

test("a guest plays the other stalls to the end", async ({ page }) => {
  test.setTimeout(120_000);
  const errors = watchErrors(page);
  await page.setViewportSize({ width: 375, height: 812 });
  const words = await wordsOf("N5", ["food", "drinks"]);
  const at = (game: string) => page.goto(`/games/${game}?level=N5&theme=food`);

  for (const game of ["goldfish", "shooting"]) {
    await at(game);
    await start(page);
    for (let i = 0; i < 10; i++) {
      await expect(progress(page)).toHaveAttribute("aria-valuenow", String(i));
      // The first option every time: some right, some wrong.
      await page.keyboard.press("1");
      await expect(progress(page)).toHaveAttribute("aria-valuenow", String(i + 1));
      if (i === 0) {
        await expectNoHorizontalOverflow(page);
        expect(await a11yViolations(page), game).toEqual([]);
      }
      if (await page.getByText("Chưa đúng", { exact: true }).isVisible()) await page.getByRole("button", { name: "Tiếp tục" }).click();
      else await expect(page.getByText("Đúng rồi")).toBeHidden();
    }
    await expect(done(page)).toBeVisible();
    await expect(page.getByText("để giữ sao, nhận XP")).toBeVisible();
  }

  await at("fireworks");
  await start(page);
  expect(await a11yViolations(page), "fireworks").toEqual([]);
  for (let i = 0; i < 10; i++) {
    await expect(progress(page)).toHaveAttribute("aria-valuenow", String(i));
    const label = (await page.getByRole("group", { name: new RegExp(`^Câu ${i + 1}: ghép`) }).getAttribute("aria-label"))!;
    const shown = label.replace(/^.*ghép cách đọc của /, "");
    const word = words.find((w) => shown === (w.headword === w.reading ? ` ${w.meaning}` : `${w.headword} ${w.meaning}`))!;
    for (const kana of word.reading) {
      await page.locator("button[lang=ja][aria-disabled=false]", { hasText: kana }).first().click();
    }
  }
  await expect(page.getByText("Trọn ba sao!")).toBeVisible();

  await at("cards");
  await start(page);
  expect(await a11yViolations(page), "cards").toEqual([]);
  // Turn every card over once, then match what was seen.
  const text = new Map<number, string>();
  const card = (n: number) => page.getByRole("button", { name: new RegExp(`^Lá ${n}[,:]`) });
  // A Japanese card reads as the word with its furigana after each kanji part.
  const face = (w: Word) => (alignReading(w.headword, w.reading).map((s) => s.text + (s.ruby ?? "")).join(""));
  const read = async (n: number) => (await card(n).textContent())!.replace(/^Lá \d+: /, "").replace(", đã ghép", "");
  for (let n = 1; n <= 12; n += 2) {
    for (const k of [n, n + 1]) {
      await expect(card(k)).toBeEnabled();
      if ((await card(k).getAttribute("aria-disabled")) === "false") await card(k).click();
      await expect(card(k)).toHaveText(/^Lá \d+: /);
      text.set(k, await read(k));
    }
    await expect(page.getByRole("button", { name: /^Lá \d+:(?!.*đã ghép)/ })).toHaveCount(0);
  }
  for (const [n, label] of text) {
    const word = words.find((w) => face(w) === label);
    if (!word || (await card(n).textContent())!.endsWith("đã ghép")) continue;
    const other = [...text].find(([, t]) => t === word.meaning)?.[0];
    if (!other) throw new Error(`no card for ${label} = ${word.meaning} among ${JSON.stringify([...text])}`);
    await card(n).click();
    await card(other).click();
    await expect(page.getByRole("button", { name: /^Lá \d+:(?!.*đã ghép)/ })).toHaveCount(0);
  }
  await expect(done(page)).toBeVisible();
  expect(errors).toEqual([]);
});

test("the home page pond is playable and leads to the street", async ({ page }) => {
  await page.goto("/");
  for (const word of ["花", "友達", "夏"]) {
    await page.getByRole("button", { name: new RegExp(`^${word}`) }).click();
    await expect(page.getByText("Đúng rồi")).toBeVisible();
    await expect(page.getByText("Đúng rồi")).toBeHidden();
  }
  await expect(page.getByText("Bạn vớt được 3/3 con cá")).toBeVisible();
  await page.getByRole("link", { name: "Dạo tiếp phố trò chơi" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Phố trò chơi" })).toBeVisible();
});
