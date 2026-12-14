/**
 * Pure parts of mock test generation: one job per mondai of a level's blueprint, the hints each
 * job gets (words, grammar patterns, themes), and assembling the finished parts into a
 * content/mock-tests file.
 */
import type { MockPart, MockTestContent } from "../../../src/lib/content/schema";
import { KANJI_RE } from "../../../src/lib/japanese/chars";
import type { MockPartPlan } from "../../../src/lib/content/qa";

import {
  firstNumbers,
  mondaiKey,
  questionCount,
  totalMinutes,
  type Blueprint,
  type MondaiPlan,
  type PaperPlan,
} from "./mock-blueprints";
import type { Job } from "./generate";

export type LevelWord = { headword: string; reading: string; meaning_vi: string; pos?: string[] };

/** Everyday situations for short passages and conversations. */
const EVERYDAY_THEMES = [
  "đổi lịch hẹn khám bệnh",
  "chuẩn bị tiệc chia tay đồng nghiệp",
  "hỏi đường đến bảo tàng",
  "đăng ký lớp học bơi cho con",
  "mua quà sinh nhật cho mẹ",
  "trả sách thư viện quá hạn",
  "thuê căn hộ gần ga",
  "phân loại rác theo quy định của phường",
  "đặt bàn ở nhà hàng cho nhóm đông người",
  "làm thêm ở cửa hàng tiện lợi",
  "chuẩn bị cho chuyến dã ngoại của lớp",
  "sửa xe đạp bị hỏng",
  "gửi hành lý ở khách sạn",
  "đi khám vì bị cảm",
  "học nấu món ăn Nhật",
  "nhờ bạn chăm thú cưng khi đi xa",
  "mua vé tàu cao tốc",
  "chuyển nhà và thủ tục ở văn phòng phường",
  "họp nhóm làm bài tập",
  "phỏng vấn xin việc làm thêm",
  "đổi hàng bị lỗi ở cửa hàng điện máy",
  "tham gia lễ hội mùa hè của khu phố",
  "đăng ký câu lạc bộ ở trường",
  "chuẩn bị bài thuyết trình",
  "đi tham quan nhà máy",
  "lịch trực nhật dọn dẹp ký túc xá",
  "mượn phòng họp ở công ty",
  "mất đồ trên tàu điện",
  "sắp xếp lịch hẹn với khách hàng",
  "đi leo núi cuối tuần",
  "mở tài khoản ngân hàng",
  "học lái xe",
  "trồng rau ngoài ban công",
  "chọn quà lưu niệm cho đồng nghiệp",
  "báo nghỉ học vì ốm",
  "tổ chức buổi giao lưu với người nước ngoài",
  "dọn dẹp phòng trước khi trả nhà",
  "đặt hàng qua mạng nhưng giao trễ",
  "chuẩn bị ứng phó động đất ở nhà",
  "làm tình nguyện ở thư viện thiếu nhi",
] as const;

/** Questions people argue about, for essays, opinion pieces and lectures. */
const ISSUE_THEMES = [
  "làm việc từ xa và giao tiếp trong công ty",
  "trẻ em dùng điện thoại thông minh",
  "giảm rác thải nhựa trong đời sống",
  "người cao tuổi tiếp tục đi làm",
  "học ngoại ngữ bằng ứng dụng hay ở lớp",
  "đọc sách giấy và sách điện tử",
  "sống ở thành phố hay nông thôn",
  "du lịch đông khách và cuộc sống người dân địa phương",
  "thói quen ăn sáng và sức khỏe",
  "giá trị của thất bại khi còn trẻ",
  "quảng cáo nhắm vào trẻ em",
  "thời gian ngủ của người đi làm",
  "vai trò của bảo tàng trong thời đại số",
  "làm thêm khi còn là sinh viên",
  "trí tuệ nhân tạo trong giáo dục",
  "chia sẻ việc nhà giữa vợ và chồng",
  "đồ ăn sẵn và văn hóa nấu ăn gia đình",
  "tình nguyện và trách nhiệm xã hội",
  "phương tiện công cộng ở thành phố",
  "giữ gìn nghề thủ công truyền thống",
  "tiền mặt và thanh toán không tiền mặt",
  "nói chuyện trực tiếp và nhắn tin",
  "học sinh mặc đồng phục",
  "nuôi thú cưng trong chung cư",
] as const;

/** A small seeded generator, so the same test number always gets the same hints. */
function random(seed: string): () => number {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
}

export function shuffled<T>(items: readonly T[], seed: string): T[] {
  const next = random(seed);
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

/** Parts of speech that JLPT vocabulary mondai do not ask about. */
const FUNCTION_POS = new Set(["particle", "conjunction", "pronoun", "interjection", "prefix", "suffix", "counter", "expression"]);

function usesIssues(level: string, m: MondaiPlan): boolean {
  const f = m.passage?.format;
  if (f === "integrated" || f === "opinion" || f === "long" || f === "summary") return true;
  return f === "medium" && (level === "N2" || level === "N1");
}

/** Hint words for a vocabulary mondai: a few times more than it needs, so the model can choose. */
function wordHints(words: LevelWord[], m: MondaiPlan, seed: string): string[] | undefined {
  if (m.section !== "vocabulary") return undefined;
  const need = m.groups.reduce((a, b) => a + b, 0) * 3;
  const content = words.filter((w) => !w.pos?.length || !w.pos.every((p) => FUNCTION_POS.has(p)));
  const pool =
    m.mondai_type === "kanji_reading" || m.mondai_type === "orthography"
      ? content.filter((w) => KANJI_RE.test(w.headword) && !/[ァ-ヺ]/u.test(w.headword))
      : content;
  return shuffled(pool, seed)
    .slice(0, need)
    .map((w) => (w.headword === w.reading ? `${w.headword} ${w.meaning_vi}` : `${w.headword}（${w.reading}）${w.meaning_vi}`));
}

function grammarHints(patterns: string[], m: MondaiPlan, seed: string): string[] | undefined {
  if (m.section !== "grammar" || !patterns.length) return undefined;
  const need = m.mondai_type === "text_grammar" ? 8 : m.groups.reduce((a, b) => a + b, 0) * 2;
  return shuffled(patterns, seed).slice(0, need);
}

export type MockJobInput = MockPartPlan & {
  part: string;
  level: string;
  passage?: { kind: "reading" | "listening"; format: string } | null;
  themes?: string[];
  words?: string[];
  grammar?: string[];
};

/**
 * One job per mondai, in paper order, skipping mondai already in `done`. Themes are dealt from
 * one shuffled list per test, so passages within a test do not repeat a situation.
 */
export function mockJobs(
  bp: Blueprint,
  test: number,
  hints: { words: LevelWord[]; grammar: string[] },
  done: ReadonlySet<string> = new Set(),
): Job[] {
  const seed = `${bp.level}-${test}`;
  const everyday = shuffled(EVERYDAY_THEMES, `${seed}-everyday`);
  const issues = shuffled(ISSUE_THEMES, `${seed}-issues`);
  const jobs: Job[] = [];
  for (const paper of bp.papers) {
    const first = firstNumbers(paper);
    paper.mondai.forEach((m, mi) => {
      const key = mondaiKey(paper, m);
      let themes: string[] | undefined;
      if (m.passage) {
        const list = usesIssues(bp.level, m) ? issues : everyday;
        themes = list.splice(0, m.groups.length);
      }
      if (done.has(key)) return;
      const count = m.groups.reduce((a, b) => a + b, 0);
      const words = wordHints(hints.words, m, `${seed}-${key}`);
      const grammar = grammarHints(hints.grammar, m, `${seed}-${key}`);
      const input: MockJobInput = {
        part: `問題${m.mondai} ${m.name_vi}`,
        level: bp.level,
        mondai_type: m.mondai_type,
        groups: m.groups,
        passage: m.passage ?? null,
        ...(m.mondai_type === "text_grammar" ? { blanks: Array.from({ length: count }, (_, i) => first[mi]! + i) } : {}),
        ...(themes?.length ? { themes } : {}),
        ...(words ? { words } : {}),
        ...(grammar ? { grammar } : {}),
      };
      jobs.push({ key, input });
    });
  }
  return jobs;
}

/** Output tokens one mondai is likely to need: questions plus passages with their translations. */
export function mockOutputTokens(input: Record<string, unknown>): number {
  const groups = (input.groups as number[] | undefined) ?? [];
  const questions = groups.reduce((a, b) => a + b, 0);
  const passage = input.passage as { kind: string; format: string } | null | undefined;
  const hard = input.level === "N2" || input.level === "N1";
  const PASSAGE: Record<string, number> = {
    text: 1000,
    short: hard ? 900 : 700,
    medium: hard ? 1800 : 1400,
    long: hard ? 3400 : 2600,
    integrated: 2600,
    opinion: 3000,
    info: 1100,
    task: 1000,
    point: 1000,
    summary: 900,
  };
  const perPassage = passage ? (passage.kind === "listening" && passage.format === "integrated" ? 2000 : (PASSAGE[passage.format] ?? 1200)) : 0;
  const perQuestion = String(input.mondai_type).startsWith("listening_") && !passage ? 300 : 230;
  return questions * perQuestion + perPassage * (passage ? groups.length : 0);
}

export function mockSlug(bp: Blueprint, test: number): string {
  return `${bp.level.toLowerCase()}-de-${String(test).padStart(2, "0")}`;
}

/** Every mondai key of a blueprint, in paper order. */
export function mockKeys(bp: Blueprint): string[] {
  return bp.papers.flatMap((p) => p.mondai.map((m) => mondaiKey(p, m)));
}

function groupsOf(paper: PaperPlan, m: MondaiPlan, start: number, part: MockPart): MockTestContent["sections"][number]["groups"] {
  const count = m.groups.reduce((a, b) => a + b, 0);
  const instructions = m.instructions_vi.replace("{blanks}", `［${start}］～［${start + count - 1}］`);
  return part.groups.map((g, gi) => ({
    title: `問題${m.mondai} ${m.name_vi}`,
    instructions_vi: instructions,
    section: m.section,
    ...(m.passage && g.passage
      ? {
          passage:
            m.passage.kind === "reading"
              ? { kind: "reading" as const, title: g.passage.title, paragraphs: g.passage.paragraphs ?? [], translation_vi: g.passage.translation_vi }
              : { kind: "listening" as const, title: `${gi + 1}番`, lines: g.passage.lines ?? [], translation_vi: g.passage.translation_vi },
        }
      : {}),
    questions: g.questions,
  }));
}

/** The full test, once every mondai has a part. Returns the missing keys otherwise. */
export function assembleMockTest(
  bp: Blueprint,
  test: number,
  parts: Readonly<Record<string, MockPart>>,
): { test: MockTestContent } | { missing: string[] } {
  const missing = mockKeys(bp).filter((k) => !parts[k]);
  if (missing.length) return { missing };
  const split = "language" in bp.scoring.sections;
  const description =
    `Đề theo cấu trúc JLPT ${bp.level}: ${questionCount(bp)} câu trong ${totalMinutes(bp)} phút. ` +
    `Chấm điểm theo thang 180, đỗ từ ${bp.scoring.pass_total} điểm và không phần nào dưới điểm liệt.` +
    (split ? " Phần kiến thức ngôn ngữ và phần đọc hiểu được tính giờ riêng để chấm từng phần như kỳ thi thật." : "");
  return {
    test: {
      slug: mockSlug(bp, test),
      level: bp.level,
      title: `Đề thi thử JLPT ${bp.level} số ${test}`,
      description,
      scoring: bp.scoring,
      sections: bp.papers.map((paper) => {
        const first = firstNumbers(paper);
        return {
          key: paper.key,
          title: paper.title,
          minutes: paper.minutes,
          scoring_section: paper.scoring_section,
          groups: paper.mondai.flatMap((m, mi) => groupsOf(paper, m, first[mi]!, parts[mondaiKey(paper, m)]!)),
        };
      }),
    },
  };
}
