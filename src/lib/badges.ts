import { z } from "zod";

/** Totals from the `badge_stats` database function. */
export const badgeStatsSchema = z.object({
  reviews: z.number(),
  xp: z.number(),
  longest_streak: z.number(),
  words: z.number(),
  kanji: z.number(),
  mature: z.number(),
  grammar: z.number(),
  reading: z.number(),
  listening: z.number(),
  mock_tests: z.number(),
  mock_passed: z.number(),
  games: z.number(),
  stars: z.number(),
});
export type BadgeStats = z.infer<typeof badgeStatsSchema>;

export const EMPTY_STATS: BadgeStats = {
  reviews: 0,
  xp: 0,
  longest_streak: 0,
  words: 0,
  kanji: 0,
  mature: 0,
  grammar: 0,
  reading: 0,
  listening: 0,
  mock_tests: 0,
  mock_passed: 0,
  games: 0,
  stars: 0,
};

export type BadgeIcon = "footprints" | "flame" | "repeat" | "book" | "kanji" | "brain" | "grammar" | "reading" | "listening" | "exam" | "trophy" | "game" | "star";

export type Badge = {
  key: string;
  name: string;
  description: string;
  icon: BadgeIcon;
  stat: keyof BadgeStats;
  goal: number;
};

/**
 * Every badge, in display order. Keys are stored in user_badges, so never rename one; a badge
 * earned stays earned even if its goal changes later.
 */
export const BADGES: readonly Badge[] = [
  { key: "first-step", name: "Bước đầu tiên", description: "Ôn hoặc học thẻ đầu tiên.", icon: "footprints", stat: "reviews", goal: 1 },
  { key: "streak-3", name: "Khởi động", description: "Học 3 ngày liên tiếp.", icon: "flame", stat: "longest_streak", goal: 3 },
  { key: "streak-7", name: "Một tuần bền bỉ", description: "Học 7 ngày liên tiếp.", icon: "flame", stat: "longest_streak", goal: 7 },
  { key: "streak-30", name: "Tháng không nghỉ", description: "Học 30 ngày liên tiếp.", icon: "flame", stat: "longest_streak", goal: 30 },
  { key: "streak-100", name: "Longtime", description: "Học 100 ngày liên tiếp.", icon: "flame", stat: "longest_streak", goal: 100 },
  { key: "reviews-100", name: "Trăm lượt ôn", description: "Ôn tập 100 lượt.", icon: "repeat", stat: "reviews", goal: 100 },
  { key: "reviews-1000", name: "Nghìn lượt ôn", description: "Ôn tập 1.000 lượt.", icon: "repeat", stat: "reviews", goal: 1000 },
  { key: "reviews-10000", name: "Vạn lượt ôn", description: "Ôn tập 10.000 lượt.", icon: "repeat", stat: "reviews", goal: 10000 },
  { key: "words-100", name: "Trăm từ", description: "Học 100 từ vựng.", icon: "book", stat: "words", goal: 100 },
  { key: "words-1000", name: "Nghìn từ", description: "Học 1.000 từ vựng.", icon: "book", stat: "words", goal: 1000 },
  { key: "kanji-50", name: "Nhập môn Hán tự", description: "Học 50 chữ kanji.", icon: "kanji", stat: "kanji", goal: 50 },
  { key: "kanji-500", name: "Năm trăm chữ", description: "Học 500 chữ kanji.", icon: "kanji", stat: "kanji", goal: 500 },
  { key: "mature-100", name: "Nhớ lâu", description: "100 thẻ nhớ ổn định từ 3 tuần trở lên.", icon: "brain", stat: "mature", goal: 100 },
  { key: "grammar-10", name: "Vững ngữ pháp", description: "Hoàn thành 10 bài ngữ pháp.", icon: "grammar", stat: "grammar", goal: 10 },
  { key: "grammar-50", name: "Bậc thầy mẫu câu", description: "Hoàn thành 50 bài ngữ pháp.", icon: "grammar", stat: "grammar", goal: 50 },
  { key: "reading-10", name: "Mọt sách", description: "Hoàn thành 10 bài đọc hiểu.", icon: "reading", stat: "reading", goal: 10 },
  { key: "listening-10", name: "Đôi tai thính", description: "Hoàn thành 10 bài nghe hiểu.", icon: "listening", stat: "listening", goal: 10 },
  { key: "mock-first", name: "Vào phòng thi", description: "Nộp bài thi thử đầu tiên.", icon: "exam", stat: "mock_tests", goal: 1 },
  { key: "mock-passed", name: "Đỗ thi thử", description: "Đạt điểm đỗ một đề thi thử.", icon: "trophy", stat: "mock_passed", goal: 1 },
  { key: "games-1", name: "Khách dạo phố", description: "Chơi xong ván trò chơi đầu tiên.", icon: "game", stat: "games", goal: 1 },
  { key: "games-50", name: "Khách quen", description: "Chơi xong 50 ván trò chơi.", icon: "game", stat: "games", goal: 50 },
  { key: "stars-18", name: "Thắp đèn", description: "Gom 18 sao ở phố trò chơi.", icon: "star", stat: "stars", goal: 18 },
  { key: "stars-100", name: "Phố sáng đèn", description: "Gom 100 sao ở phố trò chơi.", icon: "star", stat: "stars", goal: 100 },
];

const BY_KEY = new Map(BADGES.map((b) => [b.key, b]));

export function getBadge(key: string): Badge | undefined {
  return BY_KEY.get(key);
}

/** Badges whose goal the totals meet. */
export function qualifiedBadges(stats: BadgeStats): Badge[] {
  return BADGES.filter((b) => stats[b.stat] >= b.goal);
}

/** Progress toward a badge, capped at its goal. */
export function badgeProgress(badge: Badge, stats: BadgeStats): { value: number; goal: number } {
  return { value: Math.min(stats[badge.stat], badge.goal), goal: badge.goal };
}

/** What a server action returns about a badge just earned, for the celebration toast. */
export type EarnedBadge = Pick<Badge, "key" | "name" | "description">;

export function toEarned(badges: Badge[]): EarnedBadge[] {
  return badges.map(({ key, name, description }) => ({ key, name, description }));
}
