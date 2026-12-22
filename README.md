# Longtime

Web học tiếng Nhật miễn phí cho người Việt, luyện thi JLPT từ N5 đến N1: từ vựng và kanji ôn tập
ngắt quãng (FSRS), **phố trò chơi** với sáu trò học từ theo chủ đề, ngữ pháp có bài tập, đọc hiểu, nghe hiểu, đề thi thử tính giờ và "Hỏi AI".

Kế hoạch và các quyết định thiết kế: [`docs/REWRITE_PLAN.md`](docs/REWRITE_PLAN.md).
Kế hoạch phát triển tiếp theo (ra mắt, mùa thi 7/2027): [`docs/ROADMAP.md`](docs/ROADMAP.md).
Triển khai production: [`docs/DEPLOY.md`](docs/DEPLOY.md).
Soạn và nạp nội dung: [`content/README.md`](content/README.md).

## Công nghệ

- **Next.js 16** (App Router, Cache Components, Server Actions, `proxy.ts`), React 19, TypeScript strict.
- **Supabase**: Postgres với RLS trên mọi bảng, Auth (email và Google), migration SQL trong repo.
- **Claude** (`@anthropic-ai/sdk`): "Hỏi AI" khi học, và pipeline soạn nội dung qua Batch API.
- Tailwind CSS 4 + shadcn/ui, `ts-fsrs`, `wanakana`, `kuromoji` (chỉ lúc soạn nội dung).
- Vitest, pgTAP, Playwright + axe (WCAG 2.1 AA).

## Chạy trên máy

Cần Node 22 trở lên và Docker (cho Supabase local).

```bash
npm install
npm run db:start                 # Supabase local; in ra URL và các khoá
cp .env.example .env.local       # điền NEXT_PUBLIC_SUPABASE_URL, các khoá từ `npx supabase status`
npm run content:load             # nạp nội dung trong content/ (kèm kiểm tra chất lượng)
npm run dev                      # http://localhost:3000
```

Tài khoản đầu tiên đăng ký là người học thường. Để vào trang quản trị `/admin`, nâng quyền trong
Supabase Studio (http://127.0.0.1:54323) hoặc bằng SQL:

```sql
update public.user_roles set role = 'admin'
where user_id = (select id from auth.users where email = 'ban@example.com');
```

"Hỏi AI" cần `ANTHROPIC_API_KEY` trong `.env.local`; không có khoá thì khung này báo đang tạm tắt.
Captcha Turnstile (`NEXT_PUBLIC_TURNSTILE_SITE_KEY`) và Sentry (`NEXT_PUBLIC_SENTRY_DSN`) cũng tắt khi
bỏ trống biến; xem [`docs/DEPLOY.md`](docs/DEPLOY.md) để bật trên production.

## Lệnh

| Lệnh | Việc |
|---|---|
| `npm run dev` / `build` / `start` | Chạy dev, build, chạy bản build |
| `npm run typecheck` / `lint` | Kiểm tra kiểu, ESLint |
| `npm test` | Unit test (Vitest) |
| `npm run test:db` | Test RLS và hàm SQL (pgTAP), cần Supabase local |
| `npm run test:e2e` | Playwright + axe; tự chạy `npm run start`, nên `npm run build` trước. Với server dev đang chạy: `E2E_NO_SERVER=1 npm run test:e2e` |
| `npm run db:reset` | Tạo lại DB local từ migration |
| `npm run db:types` | Sinh lại `src/lib/supabase/database.types.ts` sau khi đổi schema |
| `npm run content:load` | Nạp `content/` vào DB (`--dry-run --verbose` để chỉ kiểm tra) |
| `npm run content:generate` | Soạn nội dung bằng Claude (in ước tính chi phí; chỉ gửi khi có `--yes`) |

Test E2E ghi dữ liệu thử (tài khoản, thẻ ôn tập) và chỉ chạy với Supabase local.

## Cấu trúc

```
src/
  app/
    (site)/            trang có header/footer: công khai, người học, quản trị
    (auth)/            đăng nhập, đăng ký, quên mật khẩu
    api/ai/ask/        stream "Hỏi AI"
    icon.tsx, opengraph-image.tsx, manifest.ts, sitemap.ts, robots.ts
  components/          UI theo module (games, review, practice, passages, mock-test, admin, badges…)
  lib/
    dal/               Data Access Layer: mọi truy vấn dữ liệu người dùng và kiểm tra quyền
    content/           schema nội dung, QA, truy vấn công khai có cache
    games/             danh mục trò chơi và chủ đề, chọn từ, tạo câu hỏi, cấp người chơi
    srs/  lessons/  mock-tests/  admin/  profile/   Server Actions theo module
    ai/                cấu hình, prompt, hạn mức và chi phí của "Hỏi AI"
    supabase/          client server, browser, public (anon) và admin (service role)
    badges.ts  brand.tsx  seo.ts  site.ts
  i18n/                chuỗi giao diện dùng chung (tiếng Việt)
  proxy.ts             làm mới session, chuyển hướng trang cần đăng nhập
supabase/
  migrations/          schema, RLS, hàm SQL (submit_review, complete_lesson, submit_mock_test, record_game, badge_stats…)
  tests/               pgTAP
content/               nội dung tiếng Việt (JSON) và danh sách nguồn cho pipeline AI
scripts/content/       nạp nội dung, soạn bằng Claude
tests/e2e/             Playwright
```

## Phố trò chơi

`/games` có sáu gian hàng (vớt cá vàng, trống taiko, bắn bia, đập daruma, lật bài, pháo hoa), mỗi gian
luyện cùng một nhóm từ theo một cách khác. Đèn lồng là chủ đề; đèn sáng dần theo số sao đã giành được.

- Thêm trò: khai báo trong `src/lib/games/catalog.ts`, tạo câu hỏi trong `questions.ts`, vẽ sân chơi trong
  `src/components/games/play/` rồi nối vào `game-room.tsx`. Không đổi `key` đã dùng: kết quả lưu theo key.
- Thêm chủ đề: gom các `topics` của từ vựng (`src/lib/content/labels.ts`). Chủ đề có dưới 12 từ hợp với một
  gian ở một cấp thì gian đó tự đóng; muốn mở, thêm dòng vào `content/sources/vocab/N?.topics.txt`, chạy
  `npm run content:lists -- build` rồi nạp lại.
- Từ trả lời sai được nhớ trên máy (localStorage) và ván sau hỏi lại. Sao và XP lưu qua `record_game()`,
  tối đa 100 XP từ trò chơi mỗi ngày.

## Nguyên tắc

- Quyền được kiểm tra ở DAL và RLS, không dựa vào `proxy.ts`. Vai trò nằm trong bảng `user_roles`
  mà chỉ server ghi được.
- XP, điểm thi, huy hiệu chỉ được ghi qua hàm SQL gọi bằng service role từ Server Actions; trình
  duyệt không gửi điểm. Ngoại lệ là trò chơi: trình duyệt chấm từng từ, nên server kiểm tra từ có thuộc
  chủ đề và giới hạn XP mỗi ngày.
- Đáp án đề thi thử không bao giờ gửi xuống trình duyệt trước khi nộp bài.
- `SUPABASE_SECRET_KEY` và `ANTHROPIC_API_KEY` chỉ dùng phía server.

## Nguồn dữ liệu và giấy phép

- **Mã nguồn**: giấy phép MIT, xem [`LICENSE`](LICENSE).
- **Nội dung** trong `content/` (từ vựng, kanji, ngữ pháp, bài đọc, bài nghe, đề thi thử): CC BY-SA 4.0,
  xem [`content/LICENSE.md`](content/LICENSE.md). Phần này phái sinh từ JMdict và KANJIDIC2 nên phải
  giữ cùng giấy phép.
- **Dữ liệu mở** (JMdict, KANJIDIC2, KanjiVG, danh sách JLPT của Jonathan Waller) giữ giấy phép gốc;
  chi tiết ở trang `/sources`.
- Phông Be Vietnam Pro trong `assets/fonts` theo SIL Open Font License.
