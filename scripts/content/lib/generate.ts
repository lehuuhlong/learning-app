/**
 * Pure parts of the AI content pipeline: what each kind of request asks for, the system prompts,
 * the output schemas, and cost estimates. The CLI in ../generate.ts does the I/O.
 */
import { z } from "zod";

import { TOPIC_LABELS } from "../../../src/lib/content/labels";
import {
  grammarSchema,
  kanjiMnemonicSchema,
  kanjiViSchema,
  listeningSchema,
  mockPartSchema,
  readingSchema,
  wordExtraSchema,
  wordSchema,
} from "../../../src/lib/content/schema";
import {
  checkGrammar,
  checkKanjiMnemonic,
  checkKanjiVi,
  checkListening,
  checkMockPart,
  checkReading,
  checkWord,
  checkWordExtra,
  type MockPartPlan,
  type QaReport,
} from "../../../src/lib/content/qa";
import { priceFor } from "../../../src/lib/ai/pricing";

import { mockOutputTokens } from "./mock";
import type { Level } from "./open-data";

export const GENERATE_KINDS = ["kanji", "words", "grammar", "reading", "listening", "examples", "mnemonics", "mock"] as const;
export type GenerateKind = (typeof GENERATE_KINDS)[number];
export type Effort = "low" | "medium" | "high" | "xhigh" | "max";

/** One unit of work: what to write, as shown to the model. */
export type Job = { key: string; input: Record<string, unknown> };
/** One API request: a few jobs that share it. */
export type PlannedRequest = { id: string; jobs: Job[] };

type KindSpec = {
  /** Folder under content/. */
  dir: string;
  /** Name of the n-th output file of a run (default `N4-ai-01.json`). */
  outName?: (level: Level, n: number) => string;
  /** Jobs per request. Small items go together so the cached system prompt is reused more. */
  perRequest: number;
  /** Output budget per request, thinking included. */
  maxTokens: number;
  /** Rough output tokens per job, for the estimate. */
  outputPerJob: number;
  /** A better guess for one job, when jobs of a kind differ a lot in size. */
  outputFor?: (job: Job) => number;
  /** The shape the model must return for one request. */
  output: z.ZodType<{ items: unknown[] }>;
  /** Validates and checks one returned item against the job it answers. */
  check: (item: unknown, job: Job) => { item: unknown; report: QaReport } | { error: string };
  rules: string;
  /** Which input field becomes the item's key, so results can be matched to jobs. */
  keyOf: (item: Record<string, unknown>) => string;
};

function checker<T>(schema: z.ZodType<T>, qa: (value: T) => QaReport) {
  return (raw: unknown) => {
    const parsed = schema.safeParse(raw);
    if (!parsed.success) return { error: z.prettifyError(parsed.error) };
    return { item: parsed.data, report: qa(parsed.data) };
  };
}

const WORD_TOPICS = Object.keys(TOPIC_LABELS).join(", ");
const nn = (n: number) => String(n).padStart(2, "0");

const SHARED_RULES = `Bạn là biên tập viên giáo trình tiếng Nhật cho người Việt của Longtime, một trang học miễn phí.
Người học là người Việt tự học để thi JLPT. Mọi nội dung bạn viết sẽ được kiểm tra tự động rồi đăng trực tiếp, nên phải chính xác như sách in.

Quy ước bắt buộc:
- Tiếng Nhật viết bằng kana và kanji, không dùng romaji. Mọi chữ kanji trong câu tiếng Nhật phải có furigana theo cú pháp {漢字|かんじ}, ví dụ {食|た}べます, {日本語|にほんご}. Phần okurigana nằm ngoài ngoặc. Furigana chỉ gồm hiragana hoặc katakana.
- Câu ví dụ, bài đọc, bài nghe chỉ dùng từ vựng và ngữ pháp ở cấp độ được yêu cầu hoặc thấp hơn. Ở N5, N4 viết cách nhau giữa các cụm từ như sách cho người mới học khi cần cho dễ đọc.
- Nội dung là đời sống thường ngày ở Nhật và Việt Nam: học tập, công việc, gia đình, mua sắm, du lịch. Tránh chính trị, tôn giáo, bạo lực, chuyện nhạy cảm, tên người thật và thương hiệu có thật.
- Âm Hán Việt viết HOA, mỗi chữ kanji một âm tiết (ví dụ THỰC, NHẬT BẢN).

Về tiếng Việt (quan trọng nhất):
- Dịch tự nhiên như người Việt nói và viết, không dịch từng chữ. Chọn đại từ hợp ngữ cảnh (tôi, mình, bạn, anh, chị, em, cô, thầy…), giữ đúng sắc thái lịch sự hay thân mật của câu Nhật.
- Nghĩa ngắn gọn, đúng nghĩa thông dụng nhất trước. Không để sót tiếng Anh. Dùng dấu câu và chính tả tiếng Việt chuẩn.
- Giải thích rõ ràng, thân thiện, đi thẳng vào điều người học cần biết; nêu chỗ người Việt hay nhầm khi có.
- Không bịa đặt: nếu không chắc một chi tiết (nguồn gốc chữ, sắc thái hiếm), hãy viết điều chắc chắn hoặc bỏ qua.

Trả về đúng cấu trúc JSON được yêu cầu, giữ nguyên thứ tự các mục đầu vào.`;

const SPECS: Record<GenerateKind, KindSpec> = {
  kanji: {
    dir: "kanji",
    perRequest: 25,
    maxTokens: 24000,
    outputPerJob: 120,
    output: z.object({ items: z.array(kanjiViSchema) }),
    check: checker(kanjiViSchema, checkKanjiVi),
    keyOf: (item) => String(item.character ?? ""),
    rules: `Nhiệm vụ: soạn lớp tiếng Việt cho từng chữ kanji trong danh sách. Mỗi chữ có sẵn âm On, âm Kun và nghĩa tiếng Anh từ KANJIDIC2 để bạn đối chiếu.
- character: chép lại đúng chữ kanji.
- han_viet: các âm Hán Việt, âm thông dụng nhất trước, thường chỉ 1 âm; thêm âm thứ hai chỉ khi người học thực sự gặp.
- meaning_vi: nghĩa ngắn gọn (2 đến 6 từ, các nghĩa cách nhau bằng dấu phẩy), không có chữ Nhật.
- mnemonic_vi: một câu mẹo nhớ dựa trên hình dạng hoặc bộ thủ thật của chữ. Đây là mẹo nhớ, không phải từ nguyên; đừng khẳng định nguồn gốc lịch sử.`,
  },
  words: {
    dir: "words",
    perRequest: 20,
    maxTokens: 32000,
    outputPerJob: 260,
    output: z.object({ items: z.array(wordSchema) }),
    check: checker(wordSchema, checkWord),
    keyOf: (item) => `${String(item.headword ?? "")}|${String(item.reading ?? "")}`,
    rules: `Nhiệm vụ: soạn mục từ vựng cho từng từ trong danh sách. Mỗi từ có cách viết, cách đọc và (nếu có) nghĩa tiếng Anh từ JMdict để bạn đối chiếu.
- headword, reading: chép lại đúng như đầu vào.
- pos: từ loại, chọn trong noun, pronoun, verb-1, verb-2, verb-3, i-adj, na-adj, adverb, particle, conjunction, expression, counter, prefix, suffix, interjection.
- meaning_vi: nghĩa ngắn dùng trên thẻ học (tối đa khoảng 40 ký tự), nghĩa thông dụng nhất trước, các nghĩa cách nhau bằng dấu chấm phẩy.
- han_viet: âm Hán Việt của phần kanji, viết HOA, số âm tiết bằng số chữ kanji; để chuỗi rỗng nếu từ không có kanji.
- senses: chỉ điền khi từ có từ hai nghĩa khác nhau rõ rệt (mỗi nghĩa một mục, note là ghi chú cách dùng nếu cần); ngược lại để mảng rỗng.
- examples: 1 đến 2 câu ví dụ tự nhiên, ngắn, dùng đúng nghĩa chính, kèm bản dịch.
- topics: 1 đến 2 chủ đề trong danh sách: ${WORD_TOPICS}.`,
  },
  grammar: {
    dir: "grammar",
    perRequest: 1,
    maxTokens: 32000,
    outputPerJob: 2500,
    output: z.object({ items: z.array(grammarSchema) }),
    check: checker(grammarSchema, checkGrammar),
    keyOf: (item) => String(item.pattern ?? ""),
    rules: `Nhiệm vụ: soạn một bài ngữ pháp hoàn chỉnh cho mẫu được yêu cầu.
- slug: chữ thường không dấu nối bằng gạch ngang, bắt đầu bằng cấp độ, ví dụ n4-te-mo-ii.
- pattern: viết mẫu như sách (〜てもいい, Vて + も いい…); có thể dùng furigana.
- meaning_vi: nghĩa ngắn gọn của mẫu. formation: cách kết hợp với từng loại từ.
- explanation_md: giải thích bằng Markdown, ngắn, có in đậm chỗ quan trọng; nêu khi nào dùng, khi nào không.
- nuance_md: sắc thái, mức độ lịch sự, lỗi người Việt hay mắc.
- examples: 3 đến 5 câu ví dụ đa dạng tình huống, kèm bản dịch.
- confusables: các mẫu dễ nhầm cùng cấp hoặc thấp hơn (slug theo quy ước trên, pattern, note_vi so sánh ngắn); mảng rỗng nếu không có.
- exercises: 4 câu trắc nghiệm kiểu JLPT. Dùng mondai_type "grammar_form" (đề có chỗ trống （　）, 4 lựa chọn) cho hầu hết các câu; có thể thêm 1 câu "sentence_order" (đề có 4 ô ＿＿＿ trong đó đúng một ô ★, options là 4 mảnh, meta.order là thứ tự đúng của các mảnh, answer là mảnh nằm ở ô ★).
  answer là chỉ số (từ 0) của đáp án đúng; đặt đáp án đúng ở vị trí khác nhau giữa các câu; các lựa chọn sai phải hợp lý nhưng sai rõ ràng; explanation_vi giải thích vì sao đúng và dịch câu.`,
  },
  reading: {
    dir: "reading",
    perRequest: 1,
    maxTokens: 32000,
    outputPerJob: 2800,
    output: z.object({ items: z.array(readingSchema) }),
    check: checker(readingSchema, checkReading),
    keyOf: (item) => String(item.slug ?? ""),
    rules: `Nhiệm vụ: soạn một bài đọc hiểu theo dạng và chủ đề được yêu cầu, giống đề JLPT.
- slug: chữ thường không dấu nối bằng gạch ngang, bắt đầu bằng cấp độ và "doc", ví dụ n4-doc-thu-gui-ban.
- title: tiêu đề tiếng Nhật ngắn có furigana. topic: một chủ đề tiếng Anh viết thường (family, school, work, travel…). format: giữ đúng dạng được yêu cầu, một trong short, medium, long, integrated, opinion, info.
- Độ dài (số chữ tiếng Nhật, không tính furigana) theo cấp và dạng:
  N5, N4: short 80 đến 200, medium 250 đến 450, long 500 đến 700.
  N3: short 150 đến 250, medium 350 đến 550, long 700 đến 1000.
  N2: short 200 đến 250, medium 450 đến 550, opinion 900 đến 1100.
  N1: short 200 đến 300, medium 450 đến 600, long 1000 đến 1300, opinion 900 đến 1200.
  integrated (N2, N1): hai bài ngắn Ａ và Ｂ cùng chủ đề, mỗi bài 300 đến 450 chữ, quan điểm khác nhau; đoạn đầu tiên của mỗi bài bắt đầu bằng "Ａ" hoặc "Ｂ" trên một dòng riêng.
  info: thông báo, lịch, bảng giá có số liệu cụ thể (ngày, giờ, giá, điều kiện); có thể dùng dòng gạch đầu "・" và "　" để canh hàng.
- Văn phong theo cấp: N3 trở lên dùng thể thông thường (だ・である) cho bài luận và báo, thể lịch sự cho thư và thông báo. N2, N1 có lập luận, ví dụ, câu phức như đề thật; người viết có quan điểm rõ.
- paragraphs: các đoạn văn, mọi kanji có furigana.
- translation_vi: bản dịch trọn bài, tự nhiên, giữ chia đoạn (cách đoạn bằng dòng trống).
- questions: mondai_type "comprehension"; 4 lựa chọn; explanation_vi chỉ ra câu nào trong bài cho đáp án. Số câu: short 1; medium 2 đến 3; long 3 đến 4; integrated 2 (so sánh hai ý kiến: điểm chung, khác biệt, ý của Ａ/Ｂ); opinion 3 đến 4 (ý chính của người viết ở câu cuối); info 2.
- Câu hỏi hỏi ý nghĩa, lý do, ý định của người viết, nội dung một cụm từ được gạch chân (đánh dấu bằng 「」 trong câu hỏi); các lựa chọn sai dùng chi tiết có trong bài nhưng không trả lời đúng câu hỏi.
- estimated_minutes: số phút đọc hợp lý.`,
  },
  listening: {
    dir: "listening",
    perRequest: 1,
    maxTokens: 32000,
    outputPerJob: 2600,
    output: z.object({ items: z.array(listeningSchema) }),
    check: checker(listeningSchema, checkListening),
    keyOf: (item) => String(item.slug ?? ""),
    rules: `Nhiệm vụ: soạn một bài nghe (lời thoại để máy đọc) theo dạng và chủ đề được yêu cầu, giống đề JLPT.
- slug: chữ thường không dấu nối bằng gạch ngang, bắt đầu bằng cấp độ và "nghe", ví dụ n4-nghe-hen-gap.
- title: tiêu đề tiếng Nhật ngắn có furigana. topic: chủ đề tiếng Anh viết thường. format: giữ đúng dạng được yêu cầu, một trong task, point, summary, expression, response, integrated.
- lines: lời thoại theo thứ tự. Dòng đầu là ナレーター (voice "narrator") giới thiệu tình huống và nêu câu hỏi; dòng cuối ナレーター nhắc lại câu hỏi. Người nói đặt tên vai (男の人, 女の人, 先生, 学生, 店員…) với voice "male" hoặc "female" đúng giới tính. Hội thoại có thông tin gây nhiễu như đề thật (đổi ý, loại trừ).
- Độ dài và văn phong theo cấp: N5, N4 khoảng 6 đến 10 lượt lời ngắn; N3 khoảng 8 đến 12 lượt; N2, N1 khoảng 10 đến 16 lượt, câu dài hơn, có kính ngữ ở nơi làm việc, khẩu ngữ tự nhiên (けど, じゃない, っていう…) giữa bạn bè.
- translation_vi: bản dịch trọn lời thoại, mỗi lượt lời một dòng "Vai: lời".
- questions: mondai_type theo dạng: task → "listening_task", point → "listening_point", summary → "listening_summary", expression → "listening_expression", response → "listening_response", integrated → "listening_integrated". Dạng task, point, summary, integrated có 4 lựa chọn; expression có 3 câu nói để chọn; response có 3 câu đáp. explanation_vi dẫn lại câu thoại quyết định đáp án. Số câu: 1, riêng integrated 1 đến 2.
- Dạng summary: một người nói liên tục (bài nói, phát thanh, bài giảng), ナレーター không nêu câu hỏi trước mà chỉ hỏi ở cuối (ví dụ: 話のテーマは何ですか, 話した人は何について話していますか); các lựa chọn tóm tắt ý chính.
- Dạng expression: lời thoại chỉ gồm ナレーター mô tả tình huống và hỏi "何と言いますか". Dạng response: một người nói một câu, ナレーター không cần nhắc lại câu hỏi.
- Dạng integrated (N2, N1): ba người bàn bạc để chọn một phương án, hoặc ナレーター/một người giới thiệu 3 đến 4 lựa chọn rồi hai người nghe trao đổi; câu hỏi là họ chọn gì (với 2 câu: mỗi người chọn gì).
- estimated_minutes: thường 1 đến 3 (N2, N1 integrated có thể 4).`,
  },
  examples: {
    dir: "sources/vocab",
    outName: (level, n) => `${level}.examples-ai-${nn(n)}.json`,
    perRequest: 25,
    maxTokens: 24000,
    outputPerJob: 170,
    output: z.object({ items: z.array(wordExtraSchema) }),
    check: checker(wordExtraSchema, checkWordExtra),
    keyOf: (item) => `${String(item.headword ?? "")}|${String(item.reading ?? "")}`,
    rules: `Nhiệm vụ: viết câu ví dụ cho từng từ vựng đã có sẵn nghĩa tiếng Việt. Mỗi từ có cách viết, cách đọc, từ loại và nghĩa đã duyệt.
- headword, reading: chép lại đúng như đầu vào.
- examples: 1 câu ví dụ (2 câu nếu từ có hai nghĩa thường gặp khác nhau trong nghĩa đã cho). Câu ngắn (khoảng 8 đến 25 chữ), tự nhiên như người Nhật nói hoặc viết, có ngữ cảnh rõ để đoán được nghĩa. Câu phải chứa chính từ đó (được chia động từ, tính từ), dùng đúng nghĩa đã cho, không thay bằng từ đồng nghĩa hay cách viết khác. Từ có cách viết bằng kanji thì viết bằng kanji như đầu vào. Ngữ pháp và từ vựng xung quanh không khó hơn cấp độ của từ. vi là bản dịch tự nhiên.
- topics: 1 đến 2 chủ đề phù hợp nhất, chỉ chọn trong danh sách: ${WORD_TOPICS}.`,
  },
  mnemonics: {
    dir: "sources/kanji",
    outName: (level, n) => `${level}.mnemonics-ai-${nn(n)}.json`,
    perRequest: 30,
    maxTokens: 20000,
    outputPerJob: 90,
    output: z.object({ items: z.array(kanjiMnemonicSchema) }),
    check: checker(kanjiMnemonicSchema, checkKanjiMnemonic),
    keyOf: (item) => String(item.character ?? ""),
    rules: `Nhiệm vụ: viết mẹo nhớ cho từng chữ kanji đã có sẵn âm Hán Việt và nghĩa tiếng Việt. Mỗi chữ có kèm âm On, âm Kun và nghĩa tiếng Anh từ KANJIDIC2.
- character: chép lại đúng chữ kanji.
- mnemonic_vi: một câu tiếng Việt (tối đa khoảng 30 từ) giúp nhớ chữ, dựa trên các bộ phận thật của chữ (bộ thủ, chữ thành phần, có thể ghi kèm chữ Hán của bộ phận, ví dụ bộ Mộc 木) và nối với nghĩa hoặc âm Hán Việt. Không dùng kana. Đây là mẹo nhớ, không phải từ nguyên; đừng khẳng định nguồn gốc lịch sử. Nếu không chắc chữ gồm những bộ phận nào, hãy viết mẹo dựa trên nghĩa và một từ ghép thông dụng.`,
  },
  mock: {
    dir: "mock-tests",
    outName: (level, n) => `${level}-${nn(n)}.json`,
    perRequest: 1,
    maxTokens: 32000,
    outputPerJob: 3000,
    outputFor: (job) => mockOutputTokens(job.input),
    output: z.object({ items: z.array(mockPartSchema) }),
    check: (raw, job) => {
      const parsed = mockPartSchema.safeParse(raw);
      if (!parsed.success) return { error: z.prettifyError(parsed.error) };
      return { item: parsed.data, report: checkMockPart(parsed.data, job.input as MockPartPlan) };
    },
    keyOf: () => "",
    rules: `Nhiệm vụ: soạn một phần (問題) của đề thi thử JLPT, giống đề thật về dạng câu, độ khó và cách gây nhiễu. Đầu vào cho biết: part (tên phần), mondai_type, groups (số câu của từng nhóm; mỗi bài đọc hoặc bài nghe là một nhóm), passage (dạng bài đọc hoặc bài nghe đi kèm, null nếu không có), và có thể có themes (chủ đề cho từng nhóm theo thứ tự), words (từ vựng gợi ý), grammar (mẫu ngữ pháp gợi ý), blanks (số thứ tự các chỗ trống).
- Trả về items gồm đúng 1 phần tử { groups: [...] }: đúng số nhóm, mỗi nhóm đúng số câu đã cho, mọi câu giữ nguyên mondai_type của đầu vào. Nhóm có passage thì kèm passage, nhóm không có thì bỏ trống passage.
- Mỗi câu: stem (đề), options, answer (chỉ số từ 0 của đáp án đúng), explanation_vi (vì sao đáp án đúng, vì sao lựa chọn dễ nhầm nhất lại sai, kèm nghĩa tiếng Việt của câu hoặc chỗ quan trọng). Chỉ có đúng một đáp án đúng; lựa chọn sai phải hợp lý với người học ở cấp này nhưng sai rõ ràng khi đã hiểu. Rải đáp án đúng đều qua các vị trí.
- Không lặp lại từ được hỏi, mẫu ngữ pháp hay tình huống giữa các câu trong phần. Ưu tiên từ và mẫu gợi ý (không cần dùng hết), chọn những điểm đề thật hay hỏi ở cấp này. Bài đọc, bài nghe bám theo chủ đề trong themes.
- Ngoài từ được gạch chân ở kanji_reading và orthography, mọi kanji trong đề, lựa chọn, bài đọc, lời thoại đều có furigana.

Theo mondai_type:
- kanji_reading: stem là một câu có đúng một từ được gạch chân viết __từ__, từ đó viết bằng kanji và KHÔNG có furigana. 4 lựa chọn là cách đọc bằng hiragana; lựa chọn sai là cách đọc dễ nhầm (trường âm, âm đục, âm ngắt っ, âm On và Kun khác nhau).
- orthography: stem là một câu có đúng một từ được gạch chân viết bằng hiragana, __ひらがな__. 4 lựa chọn là cách viết bằng kanji, không furigana; lựa chọn sai dùng chữ giống hình hoặc cùng âm.
- context: stem là một câu có một chỗ trống （　）. 4 lựa chọn là từ cùng từ loại và cùng dạng; chỉ một từ hợp nghĩa và kết hợp từ.
- paraphrase: stem có phần được gạch chân __…__ (N5, N4: cả câu; N3 trở lên: một từ hoặc cụm từ). 4 lựa chọn là cách nói có thể thay vào; chỉ một lựa chọn gần nghĩa nhất.
- usage: stem chỉ gồm từ được hỏi (có furigana nếu có kanji), không thêm gì khác. 4 lựa chọn là 4 câu đều chứa từ đó; chỉ một câu dùng đúng nghĩa và kết hợp từ, ba câu kia dùng sai chỗ (lẽ ra phải dùng từ khác).
- grammar_form: stem có một chỗ trống （　）; hội thoại ngắn ghi người nói dạng A「…」 B「…」. 4 lựa chọn là mẫu ngữ pháp, trợ từ, dạng chia hoặc kính ngữ.
- sentence_order: stem có đúng 4 ô, ba ô ＿＿＿ và một ô ★ (ví dụ: {机|つくえ}の ＿＿＿ ＿＿＿ ★ ＿＿＿ あります。), options là 4 mảnh, meta.order là chỉ số các mảnh theo thứ tự đúng trong câu, answer là chỉ số của mảnh nằm ở ô ★.
- text_grammar: passage là một bài văn (bài viết của du học sinh, thư, bài báo ngắn) có các chỗ trống ［n］ với đúng các số trong blanks, theo thứ tự xuất hiện. Câu thứ i hỏi chỗ trống blanks[i], stem dạng "［n］に{入|はい}るものはどれですか。". Lựa chọn là từ nối, trợ từ, mẫu ngữ pháp, dạng chia, từ chỉ thị hợp mạch văn.
- comprehension, info_retrieval: câu hỏi về bài đọc của nhóm; hỏi ý chính, lý do, ý định của người viết, nội dung một cụm từ được trích trong 「」 (cụm đó có trong bài), hoặc (info) tìm thông tin theo điều kiện cho trước. Lựa chọn sai dùng chi tiết có trong bài nhưng không trả lời đúng câu hỏi.
- listening_task, listening_point, listening_summary, listening_integrated: passage.lines là lời thoại; stem là câu hỏi như ナレーター hỏi; 4 lựa chọn ngắn.
- listening_expression: không có passage. Mỗi câu có audio_script là lời ナレーター mô tả tình huống (đề thật có tranh, ở đây mô tả bằng lời) rồi hỏi "{何|なん}と{言|い}いますか"; stem là "{何|なん}と{言|い}いますか。"; 3 lựa chọn là 3 câu nói.
- listening_response: không có passage. Mỗi câu có audio_script là một câu nói của một người (voice đúng giới tính); stem là "いちばんいいへんじをえらんでください。"; 3 lựa chọn là 3 câu đáp; câu sai thường hiểu nhầm ý, sai kính ngữ hoặc lặp lại từ trong câu nói.

Bài đọc (passage kind reading): title là tiêu đề tiếng Nhật ngắn có furigana; paragraphs là các đoạn văn; translation_vi là bản dịch trọn bài, tự nhiên, giữ chia đoạn (cách đoạn bằng dòng trống).
- Độ dài theo cấp và dạng (số chữ tiếng Nhật, không tính furigana):
  text: N4 200 đến 300, N3 250 đến 400, N2 và N1 350 đến 500.
  N4: short 100 đến 200, medium 300 đến 450, info là thông báo, bảng giá, lịch.
  N3: short 150 đến 250, medium 350 đến 450, long 700 đến 900.
  N2: short 200 đến 250, medium 450 đến 550, opinion 900 đến 1100.
  N1: short 200 đến 300, medium 450 đến 600, long 1000 đến 1300, opinion 900 đến 1200.
  integrated (N2, N1): hai bài Ａ và Ｂ cùng chủ đề, mỗi bài 300 đến 450 chữ, quan điểm khác nhau; đoạn đầu tiên của mỗi bài bắt đầu bằng "Ａ" hoặc "Ｂ" trên một dòng riêng; câu hỏi so sánh hai ý kiến (điểm chung, khác biệt, ý của Ａ hay Ｂ).
  info: thông báo, lịch, bảng giá có số liệu cụ thể (ngày, giờ, giá, điều kiện); dùng dòng gạch đầu "・" và "　" để canh hàng; câu hỏi đặt một người với điều kiện cụ thể cần tìm phương án phù hợp.
- Văn phong theo cấp: N3 trở lên dùng thể thông thường (だ・である) cho bài luận và báo, thể lịch sự cho thư và thông báo. N2, N1 có lập luận, ví dụ, câu phức như đề thật; người viết có quan điểm rõ (opinion: câu hỏi cuối hỏi ý chính của người viết).

Bài nghe (passage kind listening): title là tiêu đề tiếng Nhật ngắn; lines là lời thoại theo thứ tự; translation_vi là bản dịch trọn lời thoại, mỗi lượt lời một dòng "Vai: lời".
- Dòng đầu là ナレーター (voice "narrator") giới thiệu tình huống và nêu câu hỏi; dòng cuối ナレーター nhắc lại câu hỏi. Người nói đặt tên vai (男の人, 女の人, 先生, 学生, 店員…) với voice "male" hoặc "female" đúng giới tính. Có thông tin gây nhiễu như đề thật (đổi ý, loại trừ, điều kiện).
- task: người nghe phải biết người trong bài sẽ làm gì tiếp theo, trước tiên. point: hỏi lý do, điều quan trọng nhất, cảm nghĩ. summary: một người nói liên tục (bài nói, phát thanh, bài giảng), ナレーター không nêu câu hỏi trước mà chỉ hỏi ở cuối; lựa chọn tóm tắt ý chính. integrated (N2, N1): nhóm 1 câu là ba người bàn bạc để chọn một phương án; nhóm 2 câu là một người giới thiệu 3 đến 4 phương án rồi hai người nghe trao đổi, câu hỏi 1 và 2 hỏi mỗi người chọn gì, stem ghi rõ 質問1, 質問2.
- Độ dài: N4 khoảng 6 đến 10 lượt lời ngắn; N3 khoảng 8 đến 12 lượt; N2, N1 khoảng 10 đến 16 lượt, câu dài hơn, kính ngữ ở nơi làm việc, khẩu ngữ tự nhiên (けど, じゃない, っていう…) giữa bạn bè.`,
  },
};

export function specOf(kind: GenerateKind) {
  return SPECS[kind];
}

/** The cached part of every request of one kind and level. Deterministic: no dates or ids. */
export function systemPrompt(kind: GenerateKind, level: Level, styleExample: string | null): string {
  const parts = [SHARED_RULES, `Cấp độ: JLPT ${level}.`, SPECS[kind].rules];
  if (styleExample) {
    parts.push(`Một mục đã được duyệt để bạn tham khảo giọng văn và độ dài (đừng chép lại):\n${styleExample}`);
  }
  return parts.join("\n\n");
}

export function userPrompt(kind: GenerateKind, jobs: Job[]): string {
  const list = jobs.map((j) => JSON.stringify(j.input)).join("\n");
  const count = jobs.length === 1 ? "mục sau" : `${jobs.length} mục sau, theo đúng thứ tự`;
  return `Hãy soạn ${count}:\n${list}`;
}

export function planRequests(kind: GenerateKind, jobs: Job[], prefix: string): PlannedRequest[] {
  const size = SPECS[kind].perRequest;
  const out: PlannedRequest[] = [];
  for (let i = 0; i < jobs.length; i += size) {
    out.push({ id: `${prefix}-${String(out.length + 1).padStart(4, "0")}`, jobs: jobs.slice(i, i + size) });
  }
  return out;
}

export type ItemResult =
  | { ok: true; key: string; item: unknown; report: QaReport }
  | { ok: false; key: string; error: string };

/**
 * Checks one response against the jobs it was asked for. Items are matched by key, so a missing
 * or extra item is reported instead of shifting every later item.
 */
export function readResponse(kind: GenerateKind, jobs: Job[], text: string): ItemResult[] {
  const spec = SPECS[kind];
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return jobs.map((j) => ({ ok: false, key: j.key, error: "Kết quả không phải JSON hợp lệ" }));
  }
  const items = raw && typeof raw === "object" && Array.isArray((raw as { items?: unknown }).items) ? (raw as { items: unknown[] }).items : null;
  if (!items) return jobs.map((j) => ({ ok: false, key: j.key, error: "Kết quả thiếu danh sách items" }));

  const byKey = new Map<string, unknown>();
  for (const item of items) {
    if (item && typeof item === "object") byKey.set(spec.keyOf(item as Record<string, unknown>), item);
  }
  // One-job requests (grammar, passages) produce keys the model chooses, such as the slug.
  const single = jobs.length === 1 && items.length === 1;
  return jobs.map((job) => {
    const found = single ? items[0] : byKey.get(job.key);
    if (found === undefined) return { ok: false, key: job.key, error: "Thiếu mục này trong kết quả" };
    const checked = spec.check(found, job);
    if ("error" in checked) return { ok: false, key: job.key, error: checked.error };
    return { ok: true, key: job.key, item: checked.item, report: checked.report };
  });
}

/** Roughly 1 token per 3 characters for mixed Vietnamese/Japanese text. */
export function roughTokens(text: string): number {
  return Math.ceil(text.length / 3);
}

/**
 * A range for what a run may cost. Thinking tokens are unknown in advance, so the high end assumes
 * every request spends a quarter of its output budget on them. The Batch API halves both ends.
 */
export function estimateCost(opts: {
  kind: GenerateKind;
  model: string;
  requests: PlannedRequest[];
  systemTokens: number;
  batch: boolean;
}): { low: number; high: number; inputTokens: number; outputTokens: number } {
  const spec = SPECS[opts.kind];
  const price = priceFor(opts.model);
  const factor = opts.batch ? 0.5 : 1;
  let inputTokens = 0;
  let outputTokens = 0;
  let thinkingHigh = 0;
  for (const r of opts.requests) {
    inputTokens += opts.systemTokens + roughTokens(userPrompt(opts.kind, r.jobs));
    outputTokens += r.jobs.reduce((sum, j) => sum + (spec.outputFor?.(j) ?? spec.outputPerJob), 0);
    thinkingHigh += spec.maxTokens / 4;
  }
  const usd = (input: number, output: number) => ((input * price.input + output * price.output) / 1_000_000) * factor;
  return {
    low: usd(inputTokens, outputTokens),
    high: usd(inputTokens, outputTokens * 1.5 + thinkingHigh),
    inputTokens,
    outputTokens,
  };
}

/** Parses "a ;; b ;; c" lines, skipping blanks and # comments. */
export function readPlanLines(text: string): string[][] {
  return text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith("#"))
    .map((l) => l.split(";;").map((p) => p.trim()));
}
