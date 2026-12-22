/** Player level from total XP. Each level needs 20 XP more than the one before: 40, 60, 80… */
export type PlayerLevel = { level: number; title: string; into: number; needed: number };

const TITLES: readonly [number, string][] = [
  [1, "Khách mới đến"],
  [3, "Khách dạo phố"],
  [6, "Người thắp đèn"],
  [10, "Tay trống phố hội"],
  [15, "Chủ gian hàng"],
  [22, "Nghệ nhân pháo hoa"],
  [30, "Trưởng hội lễ"],
];

export function playerLevel(totalXp: number): PlayerLevel {
  let level = 1;
  let into = Math.max(0, Math.floor(totalXp));
  let needed = 40;
  while (into >= needed) {
    into -= needed;
    level += 1;
    needed += 20;
  }
  const title = TITLES.filter(([from]) => from <= level).at(-1)![1];
  return { level, title, into, needed };
}

export type DayTotals = { reviews: number; new_cards: number; games: number; lessons: number; xp: number };
export type Quest = { key: string; name: string; value: number; goal: number; href: "/review" | "/games" | "/grammar"; done: boolean };

/** Today's three quests, worked out from what the day already recorded. */
export function dailyQuests(day: DayTotals): Quest[] {
  const quest = (key: string, name: string, value: number, goal: number, href: Quest["href"]): Quest => ({
    key,
    name,
    value: Math.min(value, goal),
    goal,
    href,
    done: value >= goal,
  });
  return [
    quest("cards", "Ôn hoặc học 10 thẻ", day.reviews + day.new_cards, 10, "/review"),
    quest("games", "Chơi 3 ván ở phố trò chơi", day.games, 3, "/games"),
    quest("lesson", "Làm xong 1 bài ngữ pháp, đọc hoặc nghe", day.lessons, 1, "/grammar"),
  ];
}
