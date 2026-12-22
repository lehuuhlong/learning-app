# Kế hoạch viết lại web học tiếng Nhật (v2)

> Lập ngày 14/12/2026. Trạng thái: **code đủ 6 giai đoạn**; từ vựng, kanji, ngữ pháp, đọc, nghe và thi thử đủ N5 → N1. Xem [mục 12](#12-trạng-thái-triển-khai) để biết đã làm gì và còn gì. Kế hoạch tiếp theo, thay cho mục 8 và 11: [ROADMAP.md](ROADMAP.md).

## 0. Tóm tắt

Viết lại hoàn toàn web học tiếng Nhật thành **sản phẩm công khai cho người Việt học JLPT N5 → N1**. Bản này có 4 nhóm tính năng: Từ vựng + Kanji (ôn ngắt quãng), Ngữ pháp, Đọc hiểu & Nghe, Thi thử JLPT.
Nền tảng: **Next.js 16 + Supabase + Claude**. Nội dung lấy từ **dữ liệu mở**, được **AI soạn nháp** rồi **người duyệt** trước khi xuất bản.

Tên sản phẩm: **Longtime**. Miễn phí. Giao diện tiếng Việt trước. **Làm hoàn thiện đủ 4 nhóm tính năng rồi mới ra mắt**, không ra beta sớm. Nội dung do AI soạn, kiểm tra chất lượng tự động; người chỉ sửa khi có báo lỗi.

## 1. Quyết định đã chốt

| Hạng mục | Lựa chọn |
|---|---|
| Mục đích | Sản phẩm công khai, nhiều người dùng thật |
| Cách làm | Viết lại hoàn toàn (code cũ chỉ để tham khảo) |
| Cấp độ | N5 → N1 |
| Tính năng bản đầu | Từ vựng + Kanji (SRS), Ngữ pháp, Đọc hiểu & Nghe, Thi thử JLPT |
| Cơ sở dữ liệu | Supabase trọn gói (Postgres + Auth + Storage + RLS) |
| Nguồn nội dung | Dữ liệu mở + AI soạn + người duyệt |
| AI | Claude, dùng cả khi soạn nội dung lẫn khi người học hỏi |
| Nhân lực | 1 người, bán thời gian (10–20 giờ/tuần) |
| Kinh doanh | Miễn phí hoàn toàn (chưa thu phí); vẫn giới hạn lượt "Hỏi AI" để kiểm soát chi phí |
| Thương hiệu | **Longtime** (đặt ở một chỗ cấu hình, đổi dễ) |
| Repo | Viết lại trong repo này; code cũ giữ ở tag `v1-legacy` |
| Ngôn ngữ giao diện | Tiếng Việt trước, tiếng Anh sau |
| Dữ liệu cũ | Không có người dùng, không cần chuyển |
| Phát hành | Làm đủ rồi mới ra mắt |
| Model AI | Claude Opus 5.5 mặc định, đổi được bằng biến môi trường |
| Phát âm | Bản đầu dùng giọng đọc tiếng Nhật có sẵn trong trình duyệt (Web Speech API, miễn phí); cột `audio_path` để sau này thay bằng audio tạo sẵn |

## 2. Rút kinh nghiệm từ bản cũ

**Bỏ hẳn:**
- Schema `Vocabulary` có 2 bộ tên trường, và tiến độ học bị lưu ở 3 nơi (`Progress`, `User.progress.vocabLearned`, `SrsCard`).
- Quiz ngữ pháp viết cứng trong code (có lỗi gõ). Đọc hiểu phụ thuộc RSS NHK.
- Model AI đã ngừng hoạt động (`gemini-1.5-flash`, `claude-3-5-sonnet-20241022`), API key đặt trong URL.
- Các API admin và AI không kiểm tra quyền. Dashboard trả số liệu giả.
- Phần dịch giao diện tự viết, chỉ chạy phía trình duyệt. Hàm `toRomaji` tự viết (đang có lỗi).
- `scripts/n2_vocab_backup.json`: không rõ nguồn và giấy phép, không có nghĩa.

**Giữ lại ý tưởng:**
- Cache giải thích AI theo từng câu hỏi (bảng `Explanation`).
- EXP / streak / huy hiệu, và bước onboarding chọn cấp mục tiêu.
- Các chuỗi tiếng Việt trong `src/lib/translations.ts` (chép sang file message mới).
- Bố cục bento và giao diện tối, nếu vẫn thích.

Trước khi xoá, gắn tag `v1-legacy` cho trạng thái hiện tại để luôn xem lại được.

## 3. Phạm vi sản phẩm

### 3.1 Hành trình người học

1. **Đăng ký**: Google hoặc email. Onboarding hỏi cấp mục tiêu, số thẻ mới mỗi ngày và múi giờ.
2. **Vòng lặp mỗi ngày**: ôn các thẻ đến hạn → học thẻ mới → 1 bài ngữ pháp, đọc hoặc nghe → giữ streak.
3. **Kiểm tra định kỳ**: làm đề thi thử để biết mình đang ở đâu so với điểm đỗ.

### 3.2 Tính năng theo module

| Module | Bản đầu (bắt buộc) | Để sau |
|---|---|---|
| **Từ vựng** | Tra cứu theo cấp, chủ đề, từ khoá (gõ kana, kanji hoặc romaji). Thẻ SRS hai chiều: *nhận diện* (thấy từ → nhớ nghĩa và cách đọc) và *nhớ lại* (thấy nghĩa → gõ cách đọc). Có audio, câu ví dụ | Thẻ tự tạo, nhập từ Anki |
| **Kanji** | **Âm Hán Việt** (lợi thế lớn với người Việt), On/Kun, bộ thủ, số nét, hoạt hình thứ tự nét, các từ chứa kanji đó, thẻ SRS | Luyện viết tay có chấm |
| **Ngữ pháp** | Mỗi mẫu có: cấu trúc, cách nối, ý nghĩa, sắc thái, so sánh với mẫu dễ nhầm, ví dụ có furigana và audio. Bài tập chọn đáp án và sắp xếp câu (★). Đưa mẫu ngữ pháp vào SRS. Nút "Hỏi AI" | Bài tập viết câu được AI chữa |
| **Đọc hiểu** | Bài đọc tự soạn theo cấp và đúng dạng JLPT (đoản văn, trung văn, trường văn, tìm thông tin). Furigana bật/tắt. Chạm vào từ để tra. Câu hỏi có giải thích | Bài đọc theo chủ đề người dùng chọn |
| **Nghe** | Hội thoại và đoạn nghe tạo bằng TTS nhiều giọng. Chỉnh tốc độ, ẩn/hiện script. Câu hỏi theo dạng JLPT | Luyện shadowing, chấm phát âm |
| **Thi thử** | Đề theo cấu trúc từng cấp, bấm giờ từng phần, tự lưu bài khi mất mạng. Chấm điểm theo phần, so với điểm đỗ. Xem lại kèm giải thích, lưu lịch sử điểm | Đề sinh ngẫu nhiên từ ngân hàng câu hỏi |
| **Chung** | Dashboard, streak, mục tiêu ngày, EXP và huy hiệu ở mức nhẹ, nút báo lỗi nội dung, hồ sơ, cài đặt, xoá tài khoản | Bảng xếp hạng, PWA chạy offline |
| **Admin / CMS** | Nhập dữ liệu, chạy AI soạn theo lô, hàng đợi duyệt, xử lý báo lỗi, xem chi phí AI | Phân quyền nhiều biên tập viên |

**Ghi chú về thi thử.** Cấu trúc đề khác nhau theo cấp:
- N1–N3 có 3 phần điểm, mỗi phần 0–60.
- N4–N5 có 2 phần điểm: 0–120 và 0–60.
- Có điểm sàn cho từng phần.

Thời gian, số câu và điểm đỗ nên lưu thành **cấu hình** lấy từ jlpt.jp, để sửa được khi JLPT thay đổi. JLPT thật dùng điểm quy đổi (scaled score), nên điểm thi thử chỉ là **ước lượng**, và giao diện phải ghi rõ điều này.

## 4. Kiến trúc kỹ thuật

### 4.1 Stack

| Lớp | Chọn | Ghi chú |
|---|---|---|
| Framework | Next.js 16 (App Router), React 19, TypeScript strict | Mặc định dùng Server Components. Thay đổi dữ liệu bằng Server Actions. Route Handlers chỉ dùng cho stream AI và webhook |
| Cache | Cache Components (`cacheComponents: true`, `use cache`, `cacheLife`) | Trang nội dung công khai (từ, kanji, ngữ pháp) render tĩnh, revalidate khi xuất bản → nhanh và tốt cho SEO |
| UI | Tailwind 4 + shadcn/ui, thiết kế mobile-first | Font Noto Sans JP qua `next/font`. Furigana dùng thẻ `<ruby>` |
| Backend | Supabase: Postgres, Auth, Storage (audio, SVG), RLS | `@supabase/ssr` quản lý session bằng cookie. Migration là file SQL trong repo (Supabase CLI). Kiểu TypeScript sinh bằng `supabase gen types` |
| Validation | zod (+ react-hook-form cho form) | Dùng chung schema cho form, Server Action và structured output của AI |
| SRS | `ts-fsrs` (thuật toán FSRS, giấy phép MIT) | Tốt hơn SM-2. Lưu đủ lịch sử ôn để sau này tối ưu tham số theo từng người |
| Xử lý tiếng Nhật | `wanakana` (kana ↔ romaji, gõ kana), `kuromoji` (tách từ) | Chỉ tách từ **lúc soạn nội dung**, lưu kết quả vào DB. Lúc người học dùng không phải chạy lại |
| AI | `@anthropic-ai/sdk`, chỉ gọi từ server | Xem [mục 6.3](#63-ai-model-kỹ-thuật-và-chi-phí) |
| TTS | Bản đầu: giọng đọc tiếng Nhật của trình duyệt (Web Speech API), chỉnh được tốc độ | Bài nghe và đề thi đọc lời thoại bằng giọng máy. Cột `audio_path` có sẵn để thay bằng audio tạo trước (Azure, Google Cloud hoặc VOICEVOX) |
| Đa ngôn ngữ | Từ điển chuỗi có kiểu trong `src/i18n` (không dùng `next-intl`) | Chỉ tiếng Việt ở bản đầu, URL không có tiền tố ngôn ngữ. Thêm tiếng Anh: thêm tệp thoả `Messages`, rồi mới cân nhắc thư viện và tiền tố `/en` |
| Kiểm thử | Vitest (logic: SRS, chấm điểm, kana), Playwright (luồng chính), test RLS bằng 2 tài khoản | GitHub Actions chạy lint, typecheck, test, build cho mỗi PR |
| Theo dõi | Bảng chi phí AI trong `/admin`. Sentry cho lỗi máy chủ và trình duyệt, bật bằng `NEXT_PUBLIC_SENTRY_DSN`, đã lược bỏ dữ liệu cá nhân. Analytics: chưa cài | |
| Hosting | Vercel (vùng `sin1`) + Supabase vùng Singapore | Gần người dùng Việt Nam |

### 4.2 Cấu trúc thư mục

> Bản dựng thực tế gộp các trang vào nhóm `(site)` (có header, footer) và `(auth)`, đặt Server
> Actions trong `src/lib/<module>/actions.ts` thay cho `features/`. Cấu trúc hiện tại xem `README.md`.
> Sơ đồ dưới là bản dự kiến ban đầu.

```
src/
  app/
    (marketing)/          # landing, giới thiệu, bảng giá, ghi nguồn dữ liệu
    (auth)/               # đăng nhập, đăng ký, onboarding
    (app)/                # khu vực đã đăng nhập
      today/  review/  vocab/  kanji/  grammar/  reading/  listening/  mock-test/  profile/  settings/
    admin/                # CMS: nhập liệu, soạn AI, duyệt, báo lỗi, chi phí
    api/ai/               # route stream cho "Hỏi AI"
  features/<module>/      # components, actions, queries của từng module
  lib/
    supabase/             # client cho server, browser, admin (service role)
    dal/                  # Data Access Layer: mọi truy vấn và kiểm tra quyền đi qua đây
    ai/                   # client Claude, prompt, schema, quota
    srs/  japanese/  i18n/
  proxy.ts                # Next 16 (thay middleware): làm mới session, chuyển hướng
supabase/
  migrations/             # SQL có version
  seed/
scripts/content/          # import JMdict, KANJIDIC2, KanjiVG, Unihan, danh sách JLPT; chạy AI theo lô
docs/
```

### 4.3 Nguyên tắc

- **Xác thực theo khuyến nghị của Next 16.** `proxy.ts` chỉ kiểm tra "lạc quan": đọc cookie, làm mới session, chuyển hướng. Kiểm tra quyền thật nằm ở **DAL và RLS**, sát dữ liệu.
- **Vai trò và gói cước** (`user` / `editor` / `admin`, `free` / `premium`) để ở bảng riêng mà chỉ server ghi được. **Không** đặt trong `user_metadata` của Supabase, vì người dùng tự sửa được trường đó.
- **Service role key** chỉ dùng trong script và code admin chạy trên server, không bao giờ gửi xuống trình duyệt.
- **Mỗi bảng đều bật RLS** ngay trong migration tạo ra nó.

## 5. Mô hình dữ liệu (Postgres / Supabase)

```
-- ── NỘI DUNG ────────────────────────────────────────────────────────────────
-- Ai cũng đọc được khi status = 'published'; chỉ editor/admin được ghi.
-- Mỗi dòng có status (draft | ai_generated | flagged | reviewed | published)
-- và source + license để ghi nguồn đúng giấy phép.
enum jlpt_level: N5 N4 N3 N2 N1

words            (id, jmdict_id, headword, reading, jlpt_level, frequency_rank, pos[], status, source, license)
word_senses      (id, word_id, position, meaning_vi, meaning_en, note_vi)
kanji            (char PK, jlpt_level, strokes, radical, onyomi[], kunyomi[], han_viet[], meaning_vi, meaning_en, svg_path)
word_kanji       (word_id, kanji_char)
sentences        (id, ja, tokens jsonb, vi, en, audio_path, source, license)
word_sentences   (word_id, sentence_id)
grammar_points   (id, slug, pattern, jlpt_level, meaning_vi, formation, explanation_md, nuance_md, status)
grammar_examples (grammar_id, sentence_id)
grammar_relations(a_id, b_id, kind)              -- "dễ nhầm với", "tương tự"
passages         (id, kind: reading|listening, jlpt_level, title, tokens jsonb, transcript, audio_path, status)
questions        (id, jlpt_level, section, mondai_type, stem, options jsonb, answer, explanation_vi,
                  passage_id?, audio_path?, status)
mock_tests       (id, jlpt_level, title, structure jsonb, status)
mock_test_items  (test_id, section, position, question_id)

-- ── DỮ LIỆU NGƯỜI DÙNG ───────────────────────────────────────────────────────
-- RLS: mỗi người chỉ đọc/ghi dòng của chính mình (user_id = auth.uid()).
profiles         (id = auth.users.id, display_name, target_level, daily_new_cards, timezone)
user_roles       (user_id, role)                 -- chỉ server ghi
subscriptions    (user_id, plan, valid_until)    -- chỉ server ghi
srs_cards        (id, user_id, item_type: word|kanji|grammar, item_id, card_kind: recognition|recall,
                  due, stability, difficulty, reps, lapses, state, last_review)
review_logs      (id, card_id, user_id, rating, reviewed_at, elapsed_days, scheduled_days, duration_ms)
lesson_progress  (user_id, item_type, item_id, status, completed_at)
attempts         (id, user_id, kind: exercise|reading|listening|mock, ref_id, started_at, finished_at, score jsonb)
attempt_answers  (attempt_id, question_id, chosen, is_correct, time_ms)
daily_activity   (user_id, local_date, reviews, new_cards, minutes, xp)   -- streak tính theo múi giờ người dùng
user_badges      (user_id, badge_id, earned_at)
content_reports  (id, user_id, item_type, item_id, message, status)
ai_usage         (user_id, date, requests, input_tokens, output_tokens, cost_usd)
ai_messages      (id, user_id, context_type, context_id, role, content, created_at)
```

Ghi chú:
- **Chỉ có một nguồn sự thật cho tiến độ học**: `srs_cards` + `review_logs`. Mọi thống kê đều tính từ hai bảng này.
- **Streak** tính từ `daily_activity.local_date` theo múi giờ của người dùng. Bản cũ dùng ngày UTC nên streak sai với người ở Việt Nam.

## 6. Nội dung: nguồn, quy trình, AI

### 6.1 Nguồn dữ liệu mở

| Nguồn | Dùng cho | Giấy phép | Lưu ý |
|---|---|---|---|
| JMdict (EDRDG) | Từ vựng, cách đọc, nghĩa tiếng Anh, từ loại | CC BY-SA | Không có tiếng Việt. Nghĩa tiếng Việt dịch từ JMdict nên coi là bản phái sinh: giữ cùng giấy phép và ghi nguồn. Code của app không bị ảnh hưởng |
| KANJIDIC2 (EDRDG) | Kanji: On/Kun, số nét, bộ thủ | CC BY-SA | Cấp JLPT trong file là hệ 4 cấp cũ, không dùng trực tiếp |
| KanjiVG | SVG thứ tự nét | CC BY-SA 3.0 | Dùng cho hoạt hình nét viết |
| Danh sách JLPT của Jonathan Waller (tanos.co.uk), bản CSV của open-anki-jlpt-decks | Cấp N5–N1 cho **kanji và từ vựng** | CC BY (danh sách), MIT (repo CSV) | JLPT không công bố danh sách chính thức từ 2010, nên cấp độ chỉ là ước lượng |
| AI (Claude) | Âm Hán Việt, nghĩa tiếng Việt, câu ví dụ, ngữ pháp, bài đọc/nghe, câu hỏi | Nội dung của mình | Danh sách từ theo cấp lấy từ danh sách Waller; AI chỉ soạn lớp tiếng Việt |
| Tatoeba | Câu ví dụ Nhật–Anh (một số có tiếng Việt) | CC BY 2.0 FR | Chất lượng không đều, cần lọc |

Trong môi trường phát triển, các bộ dữ liệu trên được lấy qua gói npm `@johnmorrisdotca/jisho` (code MIT; dữ liệu giữ nguyên giấy phép gốc, có ghi nguồn chi tiết trong `NOTICE.md` của gói).

**Kiểm tra lại giấy phép ở thời điểm tải về**, và làm trang "Nguồn dữ liệu" ghi nguồn đầy đủ.

**Không được dùng:**
- Đề JLPT thật.
- Sách luyện thi (Mimikara, Soumatome, Shin Kanzen Master…).
- Bài báo NHK.
- Dữ liệu từ các từ điển Nhật–Việt thương mại.

### 6.2 Quy trình soạn nội dung

1. **Nhập dữ liệu thô** từ các nguồn mở vào bảng tạm, rồi chuẩn hoá và gán cấp JLPT.
2. **AI soạn theo lô**: dịch nghĩa tiếng Việt, viết câu ví dụ, soạn bài ngữ pháp, bài đọc, kịch bản nghe, câu hỏi và lời giải thích. Kết quả là JSON theo schema, trạng thái `ai_generated`.
3. **AI kiểm tra chéo**:
   - Với câu hỏi, một lượt gọi riêng **tự giải mà không biết đáp án**. Nếu kết quả khác đáp án → gắn `flagged`.
   - Với nghĩa tiếng Việt, đối chiếu với nghĩa tiếng Anh gốc.
4. **Tách từ** (kuromoji) cho bài đọc và câu ví dụ, nối từng từ với từ điển để người học chạm vào là tra được.
5. **Tạo audio** bằng TTS và lưu vào Storage.
6. **Người duyệt** trong CMS, ưu tiên mục `flagged` → `reviewed` → `published`.
7. **Người học báo lỗi** → mục đó quay lại hàng đợi duyệt.

**Chính sách duyệt (đã chốt):** nội dung do AI soạn được xuất bản khi **qua kiểm tra tự động** (đúng schema, AI tự giải lại khớp đáp án, nghĩa tiếng Việt khớp nghĩa gốc, văn phong tự nhiên). Người chỉ sửa khi có báo lỗi hoặc mục bị gắn cờ. Bảng dưới là phương án cũ, giữ để tham khảo:

| Loại nội dung | Mức duyệt |
|---|---|
| Câu hỏi, đề thi thử, bài ngữ pháp | Duyệt **100%** trước khi xuất bản |
| Từ vựng và kanji N5–N4 | Duyệt 100% |
| Từ vựng và kanji N3–N1 | Duyệt mọi mục bị gắn cờ, cộng thêm mẫu ngẫu nhiên 10–20%. Xuất bản kèm nhãn "nghĩa do AI soạn, có thể sai — báo lỗi giúp" |

**Khối lượng ước tính.** Đây là phần tốn thời gian nhất với một người:

| Loại | Số lượng (ước tính) | Thời gian duyệt |
|---|---|---|
| Từ vựng | 8.000–10.000 từ | ~1 phút/từ nếu duyệt hết, tức hơn 150 giờ → cần chính sách duyệt mẫu |
| Kanji | ~2.100 chữ | ~30–40 giờ |
| Mẫu ngữ pháp | 500–800 (tuỳ cách gộp) | ~10 phút/mẫu, tức 80–130 giờ |
| Bài đọc / bài nghe | Mục tiêu bản đầu: 15–20 bài mỗi cấp cho mỗi loại | ~15 phút/bài |
| Đề thi thử | 1 đề mỗi cấp, làm N5–N3 trước | Vài giờ mỗi đề |

→ Phát hành **theo từng cấp** (N5 → N4 → N3 → …). Về lâu dài, nên tìm thêm cộng tác viên có N1 để duyệt.

### 6.3 AI: model, kỹ thuật và chi phí

**Model.** Dùng mặc định **Claude Opus 5.5** (`claude-opus-5-5`): 4 USD / 1 triệu token đầu vào và 20 USD / 1 triệu token đầu ra.

Có hai lựa chọn rẻ hơn, nhưng chỉ nên chuyển sau khi đo chất lượng trên một bộ ~50 câu hỏi thật:
- **Sonnet 5.5** (`claude-sonnet-5-5`): 2 / 10 USD.
- **Haiku 5.5** (`claude-haiku-5-5`): 0,10 / 0,50 USD.

**Kỹ thuật:**
- **Structured outputs** (`output_config.format` hoặc `messages.parse` + zod) để AI luôn trả JSON đúng schema.
- **Batch API** cho mọi việc soạn hàng loạt: rẻ hơn 50%, chạy bất đồng bộ.
- **Prompt caching** cho system prompt dài và cố định (hướng dẫn soạn, ví dụ mẫu).
- **Đặt `output_config.effort` rõ ràng**, vì Opus 5.5 mặc định là `medium`:
  - `high` cho soạn ngữ pháp và đề thi.
  - `low` hoặc `medium` cho dịch nghĩa từ và cho "Hỏi AI".
- **Xử lý `stop_reason: "refusal"`** và bật `fallbacks: "default"` cho các lượt gọi lúc người học dùng. Batch API không nhận tham số này.
- **Stream** câu trả lời của "Hỏi AI".
- **Ghi `usage`** của mọi lượt gọi vào `ai_usage` để theo dõi chi phí.
- **Chống prompt injection**: nội dung người học gõ chỉ nằm ở lượt `user`. System prompt giới hạn chủ đề trong việc học tiếng Nhật.

**Chi phí soạn nội dung (một lần).** Ước tính **khoảng 100–400 USD** cho toàn bộ N5–N1, đã gồm lượt kiểm tra chéo và giảm giá batch. Phải **đo thật trên 100 từ N5** trước khi chạy hết, để có con số chính xác.

**Chi phí khi người học dùng:**
- **Giải thích đáp án được soạn sẵn và duyệt cho mọi câu hỏi**, nên phần này gần như không tốn tiền khi người học làm bài.
- AI chỉ chạy khi người học bấm **"Hỏi AI"** để hỏi thêm. Mỗi lượt tốn khoảng 2–3 cent với Opus 5.5.
- Kiểm soát chi phí bằng:
  - Hạn mức theo người mỗi ngày (ví dụ: free 3–5 lượt, premium nhiều hơn).
  - Giới hạn độ dài câu hỏi.
  - **Trần ngân sách toàn hệ thống mỗi ngày**: vượt trần thì tạm tắt "Hỏi AI".

## 7. Bảo mật, pháp lý, vận hành

**Bảo mật:**
- [x] RLS trên mọi bảng, có test tự động bằng 2 tài khoản khác nhau (pgTAP, `supabase/tests`).
- [x] Vai trò ở bảng chỉ server ghi được. Mọi trang và action trong `admin/` đều kiểm tra quyền ở DAL. (Chưa có gói cước.)
- [x] Endpoint AI bắt buộc đăng nhập, có hạn mức, giới hạn độ dài và trần ngân sách.
- [x] Captcha Cloudflare Turnstile ở đăng ký, đăng nhập và quên mật khẩu, Supabase Auth kiểm tra token (bật bằng `NEXT_PUBLIC_TURNSTILE_SITE_KEY` + secret trong Supabase). Giới hạn tần suất: dùng mặc định của Supabase Auth; các action ghi dữ liệu khác chưa có giới hạn riêng.
- [x] Secret chỉ để trong biến môi trường. Có `.env.example`. Service role key không bao giờ xuống trình duyệt.

**Pháp lý:**
- [x] Chính sách quyền riêng tư (`/privacy`) và điều khoản (`/terms`). Người dùng tự xoá tài khoản và toàn bộ dữ liệu trong Cài đặt. *(Nên nhờ người có chuyên môn pháp lý đọc lại trước khi ra mắt.)*
- [x] Trang "Nguồn dữ liệu" (`/sources`) ghi nguồn theo CC BY / BY-SA. Ghi rõ **không liên kết với Japan Foundation / JEES** (đơn vị tổ chức JLPT).

**Vận hành:**
- [ ] Supabase gói trả phí cho môi trường production (khoảng 25 USD/tháng, kiểm tra giá hiện hành). Gói miễn phí tự tạm dừng project khi lâu không có truy cập và không có backup đầy đủ.
- [ ] Tách hai môi trường dev và prod (hai project Supabase). Preview deploy cho mỗi PR.
- [x] Sentry theo dõi lỗi (mã lỗi hiện trên trang lỗi để đối chiếu). *(Theo dõi uptime chưa có; bảng chi phí AI ở `/admin`.)*

## 8. Lộ trình

Ước lượng theo nhịp **~15 giờ/tuần**. Mỗi giai đoạn có tiêu chí "xong" rõ ràng. Việc duyệt nội dung chạy song song suốt dự án.

| Giai đoạn | Thời gian | Nội dung | Xong khi |
|---|---|---|---|
| **0. Nền móng** | 1–2 tuần | Tag `v1-legacy`. Khởi tạo dự án mới, TS strict, ESLint, Vitest, Playwright, CI. Tạo 2 project Supabase. Auth (Google + email), `profiles`, onboarding. `proxy.ts` + DAL. Đa ngôn ngữ, design system cơ bản. README, `.env.example` | Đăng nhập được, onboarding lưu cấp mục tiêu, CI xanh, deploy preview chạy |
| **1. Dữ liệu nền** | 3–4 tuần | Schema nội dung. Script import JMdict, KANJIDIC2, KanjiVG, Unihan, danh sách JLPT. Pipeline AI theo lô (đo chi phí trên 100 từ trước). CMS duyệt tối thiểu. Trang "Nguồn dữ liệu" | Từ vựng và kanji N5–N4 có nghĩa tiếng Việt đã duyệt. N3–N1 có bản AI |
| **2. Từ vựng + Kanji + SRS** | 3–4 tuần | Trang tra từ và kanji (công khai, tốt cho SEO). Thẻ FSRS hai chiều, phiên ôn tập. Phát âm bằng Web Speech API. Hoạt hình nét viết. Dashboard: thẻ đến hạn, streak, mục tiêu ngày. Nút báo lỗi | Học và ôn từ vựng, kanji chạy trọn vẹn |
| **3. Ngữ pháp** | 4–5 tuần | Soạn và duyệt bài N5–N3 trước. Trang bài học, bài tập (chọn đáp án, sắp xếp ★), giải thích soạn sẵn. "Hỏi AI" đầu tiên, kèm hạn mức và trần ngân sách. Mẫu ngữ pháp vào SRS | Đủ ngữ pháp N5–N3 đã duyệt, "Hỏi AI" chạy có giới hạn |
| **4. Đọc hiểu & Nghe** | 5–6 tuần | Pipeline bài đọc (AI soạn → tách từ → nối từ điển → duyệt). Trình đọc (furigana, chạm để tra, câu hỏi). Pipeline nghe (kịch bản → TTS nhiều giọng → Storage). Trình nghe | 15–20 bài đọc và 15–20 bài nghe cho mỗi cấp N5–N3 |
| **5. Thi thử JLPT** | 4–5 tuần | Cấu hình cấu trúc đề từng cấp. Ngân hàng câu hỏi theo dạng đề. Chế độ thi bấm giờ, tự lưu bài. Chấm điểm theo phần và điểm sàn. Xem lại và giải thích. Lịch sử điểm | 1 đề thi thử đã duyệt cho mỗi cấp N5–N3 |
| **6. Hoàn thiện, ra mắt** | 2–3 tuần | EXP và huy hiệu, PWA, tối ưu hiệu năng, SEO, khả năng truy cập (a11y). Rà soát bảo mật. Chính sách, điều khoản | **🚀 Ra mắt chính thức** (khoảng tháng 5–7) |

**Sau ra mắt:**
- Nội dung N2–N1 cho ngữ pháp, đọc, nghe và thi thử.
- Gói Premium và thanh toán.
- Luyện viết kanji, bài kiểm tra xếp lớp, nhập từ Anki.
- App mobile.

## 9. Rủi ro và cách giảm

| Rủi ro | Cách giảm |
|---|---|
| Khối lượng duyệt nội dung quá lớn với 1 người | Phát hành theo cấp. Duyệt mẫu cho từ vựng N3–N1. Nút báo lỗi. Tìm cộng tác viên N1 |
| AI soạn sai, nhất là N2–N1 và đáp án đề thi | Kiểm tra chéo tự động, duyệt 100% câu hỏi và đề, gắn nhãn nội dung chưa duyệt |
| Chi phí AI khi người học dùng tăng đột biến | Giải thích soạn sẵn, hạn mức theo người, trần ngân sách ngày, bảng theo dõi chi phí |
| Vi phạm bản quyền hoặc giấy phép | Chỉ dùng nguồn mở, có trang ghi nguồn, không dùng đề, sách hay báo có bản quyền |
| Phình phạm vi, kiệt sức (làm một mình) | Ra beta sớm sau giai đoạn 2. Mỗi giai đoạn có tiêu chí "xong". Đẩy phần "để sau" ra khỏi bản đầu |
| Phụ thuộc vào Supabase | SQL chuẩn, migration nằm trong repo → chuyển sang Postgres khác được |
| TTS đọc sai cách đọc hoặc ngữ điệu | Nghe thử khi duyệt, sửa bằng SSML hoặc ghi đè cách đọc |

## 10. Quyết định bổ sung (ngày 14/12/2026)

Các câu hỏi dưới đây đã được trả lời; kết quả ghi ở [mục 1](#1-quyết-định-đã-chốt).

<details><summary>Câu hỏi ban đầu</summary>


1. **Mô hình kinh doanh**: miễn phí hoàn toàn, freemium (giới hạn "Hỏi AI" hoặc thi thử) hay trả phí? Câu trả lời quyết định hạn mức AI và thời điểm làm thanh toán (cổng nội địa như PayOS / VNPay / MoMo, hay quốc tế).
2. **Chính sách duyệt**: có chấp nhận xuất bản nghĩa từ vựng N3–N1 do AI soạn (kèm nhãn, duyệt mẫu) như mục 6.2 không?
3. **Model cho "Hỏi AI"**: giữ Opus 5.5, hay thử Sonnet 5.5 / Haiku 5.5 sau khi đo chất lượng?
4. **Thương hiệu**: tên và tên miền mới? Bản cũ là "JLPT Master". Nên tránh để chữ "JLPT" đứng như tên riêng của sản phẩm.
5. **Dữ liệu cũ**: bản cũ có người dùng thật cần chuyển dữ liệu không? Kế hoạch này giả định **không**.
6. **Giao diện tiếng Anh**: cần ngay ở bản đầu, hay chỉ tiếng Việt trước?
7. **Repo**: viết lại ngay trong repo này (tag `v1-legacy` rồi dọn sạch, khuyến nghị) hay tạo repo mới?
8. **Beta sớm**: ra beta sau giai đoạn 2 (chỉ có Từ vựng + Kanji) có ổn không?

</details>

## 11. Việc làm ngay (tuần 1)

- [x] Chốt các câu hỏi ở mục 10.
- [x] Gắn tag `v1-legacy` cho code hiện tại.
- [ ] Tạo project Supabase (production) và project Vercel. Hướng dẫn: `docs/DEPLOY.md`.
- [x] Khởi tạo Next.js 16 mới: TS strict, ESLint, Vitest, Playwright, GitHub Actions.
- [x] Viết migration đầu tiên: enum `jlpt_level`, `profiles`, `user_roles`, RLS.
- [x] Tải các nguồn dữ liệu mở, kiểm tra giấy phép, viết script import cho N5.
- [ ] Chạy AI soạn thử một lô nhỏ (ví dụ 25 kanji N3), đo chi phí và chất lượng. *(Cần khoá API và sự đồng ý chi tiền.)*

## 12. Trạng thái triển khai

Cập nhật ngày 22/12/2026.

**Đã xong (code):**

| Giai đoạn | Đã làm |
|---|---|
| 0. Nền móng | Next.js 16 (Cache Components, `proxy.ts`), Supabase local, đăng nhập email và Google, onboarding, DAL, CI (typecheck, lint, unit, build, pgTAP, E2E) |
| 1. Dữ liệu nền | Schema nội dung + RLS, nạp dữ liệu mở và nội dung tiếng Việt kèm QA tự động, pipeline soạn bằng Claude (Batch API, structured outputs, prompt caching, fallback phía máy chủ khi bị từ chối), CMS `/admin` (sửa nội dung, chặn xuất bản khi QA lỗi, xử lý báo lỗi, chi phí AI) |
| 2. Từ vựng + Kanji + SRS | Tra từ và kanji (âm Hán Việt, thứ tự nét KanjiVG), FSRS, phiên học và ôn, phát âm Web Speech, trang Hôm nay, hồ sơ với biểu đồ |
| 3. Ngữ pháp | Bài học, bài tập chọn đáp án và sắp xếp ★, đưa mẫu vào SRS, "Hỏi AI" có hạn mức theo người và trần ngân sách ngày |
| 4. Đọc hiểu & Nghe | Trình đọc (bật/tắt furigana, chạm để tra), trình nghe (giọng máy, chỉnh tốc độ, ẩn/hiện lời thoại), câu hỏi có giải thích |
| 5. Thi thử | Đề theo cấu trúc từng cấp, bấm giờ từng phần, tự lưu, chấm theo phần và điểm liệt, xem lại có giải thích, lịch sử điểm; đáp án không xuống trình duyệt trước khi nộp |
| 6. Hoàn thiện | Huy hiệu (23 loại), icon và manifest PWA, báo mất mạng và tự gửi lại thao tác, sitemap, robots, ảnh xem trước khi chia sẻ, URL chuẩn, trang 404 tiếng Việt, trang nguồn dữ liệu, quyền riêng tư, điều khoản, kiểm tra WCAG 2.1 AA bằng axe trong E2E (sáng, tối, màn hình điện thoại) |
| 7. Học qua trò chơi | Phố trò chơi `/games`: sáu trò (vớt cá vàng, trống taiko, bắn bia, đập daruma, lật bài, pháo hoa), 14 nhóm chủ đề và bộ thẻ của người học, N5 → N1; sao, cấp người chơi, nhiệm vụ hằng ngày, huy hiệu; trang chủ, Hôm nay và Hồ sơ theo chủ đề hội đêm; khách chơi được không cần tài khoản |

**Nội dung hiện có (đã qua QA, đang xuất bản):**

| Cấp | Từ vựng | Kanji | Ngữ pháp, đọc, nghe, thi thử |
|---|---|---|---|
| N5 | 740 | 79 | 40 mẫu, 10 bài đọc, 10 bài nghe, 1 đề |
| N4 | 648 | 166 | 56 mẫu, 15 bài đọc, 10 bài nghe, 1 đề (85 câu) |
| N3 | 2.068 | 367 | 113 mẫu, 15 bài đọc, 11 bài nghe, 1 đề (102 câu) |
| N2 | 1.713 | 367 | 114 mẫu, 15 bài đọc, 13 bài nghe, 1 đề (99 câu) |
| N1 | 2.680 | 1.232 | 111 mẫu, 15 bài đọc, 15 bài nghe, 1 đề (98 câu) |

Danh sách từ theo cấp lấy từ danh sách JLPT của Jonathan Waller, đối chiếu với JMdict; nghĩa tiếng
Việt và âm Hán Việt được soạn trong `content/sources/vocab` và `content/sources/kanji` (xem
`content/README.md`). Chủ đề của từ được xếp bằng quy tắc theo nghĩa và chữ Hán rồi lọc tay; những từ trừu tượng chưa có chủ đề
nhưng vẫn xuất hiện ở chủ đề "Tổng hợp". 381 từ N5 soạn tay đầu tiên có câu ví dụ; 7.468 từ còn lại **chưa có
câu ví dụ và mẹo nhớ** (soạn được bằng `npm run content:generate` khi chủ dự án đồng ý chi phí API).
Ngữ pháp, đọc, nghe và đề thi thử N4 → N1 không có nguồn mở dùng được nên được soạn tay theo danh
sách nguồn trong `content/sources/` và khung đề `scripts/content/lib/mock-blueprints.ts`, rồi qua QA
của trình nạp (furigana mọi kanji, số phương án, đáp án, bản dịch tiếng Việt). Phần này chưa có người
thứ hai đọc soát.

**Chưa làm (cố ý để sau hoặc cần chủ dự án quyết):**
- Câu ví dụ cho 7.468 từ và mẹo nhớ kanji (xem trên); người đọc soát nội dung ngữ pháp, đọc, nghe, đề N4 → N1.
- Analytics, theo dõi uptime.
- Audio tạo sẵn thay cho giọng đọc trình duyệt.
- Gói Premium, bảng xếp hạng, chạy offline hoàn toàn, giao diện tiếng Anh.
