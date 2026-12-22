import type { Route } from "next";

import type { JlptLevel } from "@/lib/levels";

/**
 * The game street: six stalls, each a different way to recall the same words, and one lantern per
 * theme. A lantern brightens with the stars won on that theme across the stalls.
 */
export type GameKey = "goldfish" | "cards" | "taiko" | "shooting" | "daruma" | "fireworks";

export type Game = {
  key: GameKey;
  name: string;
  /** The stall's sign. */
  sign: string;
  /** What the learner practises, in a few words. */
  skill: string;
  how: string;
  /** Words in one round. */
  size: number;
};

export const GAMES: readonly Game[] = [
  {
    key: "goldfish",
    name: "Vớt cá vàng",
    sign: "金魚すくい",
    skill: "Nhìn nghĩa, tìm từ Nhật",
    how: "Mỗi con cá mang một từ tiếng Nhật. Đọc nghĩa ở trên rồi vớt đúng con cá. Vớt nhầm thì vợt giấy rách thêm một chút.",
    size: 10,
  },
  {
    key: "taiko",
    name: "Trống taiko",
    sign: "太鼓",
    skill: "Phản xạ đúng hay sai",
    how: "Một từ và một nghĩa hiện ra. Khớp nhau thì gõ Đúng, không khớp thì gõ Sai, trước khi hết nhịp. Trên bàn phím, dùng phím F và J.",
    size: 10,
  },
  {
    key: "shooting",
    name: "Bắn bia",
    sign: "射的",
    skill: "Nghe tiếng Nhật, chọn nghĩa",
    how: "Nghe từ được đọc lên rồi bắn món quà mang nghĩa đúng. Bấm nút loa để nghe lại bao nhiêu lần cũng được.",
    size: 10,
  },
  {
    key: "daruma",
    name: "Đập daruma",
    sign: "だるま落とし",
    skill: "Đọc kanji bằng âm Hán Việt",
    how: "Chọn âm Hán Việt của từ. Đúng thì một khối gỗ văng ra. Gõ hết các khối để daruma chạm đất mà không ngã.",
    size: 10,
  },
  {
    key: "cards",
    name: "Lật bài",
    sign: "絵合わせ",
    skill: "Ghép từ với nghĩa",
    how: "Lật hai lá mỗi lượt để tìm cặp từ và nghĩa. Nhớ vị trí các lá đã lật: chỉ bị tính sai khi bạn đã thấy lá kia rồi mà vẫn lật nhầm.",
    size: 6,
  },
  {
    key: "fireworks",
    name: "Pháo hoa",
    sign: "花火",
    skill: "Tự ghép cách đọc bằng kana",
    how: "Bấm các chữ kana theo thứ tự để ghép thành cách đọc của từ. Ghép xong, pháo hoa sẽ nổ.",
    size: 10,
  },
];

export type ThemeKey =
  | "mix"
  | "mine"
  | "food"
  | "home"
  | "city"
  | "people"
  | "body"
  | "nature"
  | "time"
  | "action"
  | "school"
  | "work"
  | "feelings"
  | "fun"
  | "society";

export type Theme = {
  key: ThemeKey;
  name: string;
  /** What the theme covers, for the heading once it is chosen. */
  about: string;
  /** One kanji painted on the lantern. */
  kanji: string;
  /** Word topics the theme gathers; null for the two that are not about a topic. */
  topics: readonly string[] | null;
};

export const THEMES: readonly Theme[] = [
  { key: "mix", name: "Tổng hợp", about: "Từ bất kỳ trong cả cấp độ", kanji: "祭", topics: null },
  { key: "food", name: "Ăn uống", about: "Món ăn, nguyên liệu, đồ uống", kanji: "食", topics: ["food", "drinks"] },
  { key: "home", name: "Nhà cửa", about: "Nhà ở, quần áo, đồ dùng", kanji: "家", topics: ["home", "clothes", "objects"] },
  { key: "city", name: "Phố xá", about: "Đi lại, du lịch, địa điểm", kanji: "駅", topics: ["transport", "travel", "places"] },
  { key: "people", name: "Con người", about: "Gia đình và những người quanh bạn", kanji: "人", topics: ["people", "family"] },
  { key: "body", name: "Cơ thể", about: "Cơ thể và sức khỏe", kanji: "体", topics: ["body", "health"] },
  { key: "nature", name: "Thiên nhiên", about: "Cây cỏ, thời tiết, con vật", kanji: "山", topics: ["nature", "weather", "animals"] },
  { key: "time", name: "Thời gian", about: "Ngày giờ và con số", kanji: "時", topics: ["time", "numbers"] },
  { key: "action", name: "Hành động", about: "Động từ hay dùng", kanji: "動", topics: ["verbs"] },
  { key: "school", name: "Trường học", about: "Học tập và ngôn ngữ", kanji: "学", topics: ["school", "language"] },
  { key: "work", name: "Công việc", about: "Nghề nghiệp, tiền bạc, mua bán", kanji: "働", topics: ["work", "economy", "shopping"] },
  { key: "feelings", name: "Cảm xúc", about: "Tâm trạng và tính từ", kanji: "心", topics: ["feelings", "adjectives"] },
  { key: "fun", name: "Vui chơi", about: "Sở thích và văn hóa", kanji: "遊", topics: ["hobbies", "culture"] },
  { key: "society", name: "Xã hội", about: "Xã hội, luật pháp, khoa học", kanji: "世", topics: ["society", "law", "science"] },
  { key: "mine", name: "Thẻ của bạn", about: "Từ trong bộ thẻ ôn tập, từ hay quên trước", kanji: "私", topics: null },
];

/** The fewest words a round can have; also enforced by record_game(). */
export const MIN_ROUND = 6;
/** Below this, a theme at a level repeats too much to be worth a lantern. */
export const MIN_THEME_WORDS = 12;
export const MAX_STARS_PER_THEME = GAMES.length * 3;
/** Most XP the games give in one day; the limit itself is in record_game(). */
export const DAILY_GAME_XP = 100;

const GAME_BY_KEY = new Map<string, Game>(GAMES.map((g) => [g.key, g]));
const THEME_BY_KEY = new Map<string, Theme>(THEMES.map((t) => [t.key, t]));

export function getGame(key: string | undefined): Game | undefined {
  return key ? GAME_BY_KEY.get(key) : undefined;
}

export function getTheme(key: string | undefined): Theme | undefined {
  return key ? THEME_BY_KEY.get(key) : undefined;
}

/** Same thresholds as record_game(): 60%, 80%, all correct. */
export function starsFor(correct: number, total: number): 0 | 1 | 2 | 3 {
  if (total <= 0) return 0;
  if (correct >= total) return 3;
  if (correct * 10 >= total * 8) return 2;
  return correct * 10 >= total * 6 ? 1 : 0;
}

export type GameRecord = { game: string; theme: string; stars: number };

export function starsByTheme(records: readonly GameRecord[]): Map<string, number> {
  const totals = new Map<string, number>();
  for (const r of records) totals.set(r.theme, (totals.get(r.theme) ?? 0) + r.stars);
  return totals;
}

/** A stall and a theme to suggest for a day: changes daily and goes round all of them. */
export function pickOfTheDay(day: string, themes: readonly ThemeKey[]): { game: Game; theme: Theme } {
  const n = Math.floor(Date.parse(`${day}T00:00:00Z`) / 86_400_000);
  const topical = THEMES.filter((t) => t.topics && themes.includes(t.key));
  const pool = topical.length > 0 ? topical : [THEMES[0]!];
  return { game: GAMES[n % GAMES.length]!, theme: pool[n % pool.length]! };
}

/** Typed routes only check dynamic paths where a link is written, hence the cast here. */
export function playHref(game: GameKey, theme?: ThemeKey, level?: JlptLevel): Route {
  return (theme && level ? `/games/${game}?level=${level}&theme=${theme}` : `/games/${game}`) as Route;
}
