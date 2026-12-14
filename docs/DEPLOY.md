# Triển khai production

Hướng dẫn đưa Longtime lên Vercel + Supabase (cùng vùng Singapore cho gần người dùng Việt Nam).
Làm lần lượt; mỗi bước có cách kiểm tra.

## 1. Supabase

1. Tạo project ở vùng **Southeast Asia (Singapore)**. Nên dùng gói trả phí cho production: gói
   miễn phí tự tạm dừng khi lâu không có truy cập và không có bản sao lưu theo thời điểm.
2. Đẩy schema từ repo:

   ```bash
   npx supabase login
   npx supabase link --project-ref <project-ref>
   npx supabase db push            # chạy mọi tệp trong supabase/migrations
   ```

   Kiểm tra: Table Editor có `words`, `srs_cards`, `user_badges`…, và mọi bảng hiện "RLS enabled".
3. **Authentication → URL Configuration**
   - Site URL: `https://<tên-miền>`
   - Redirect URLs: `https://<tên-miền>/auth/callback` (thêm URL preview của Vercel nếu cần, ví dụ
     `https://*-<team>.vercel.app/auth/callback`).
4. **Authentication → Providers → Email**: bật *Confirm email*. App đã xử lý trường hợp này (báo
   người dùng mở hộp thư). Cấu hình **SMTP riêng** (Resend, SES, Postmark…) vì máy chủ email mặc
   định của Supabase chỉ gửi vài email mỗi giờ. Sửa mẫu email sang tiếng Việt nếu muốn.
5. Tuỳ chọn, **Google**: tạo OAuth client trên Google Cloud, điền Client ID/Secret vào
   *Providers → Google*, rồi đặt `NEXT_PUBLIC_AUTH_GOOGLE_ENABLED=true` ở Vercel.
6. Tuỳ chọn, **chống spam đăng ký**: bật CAPTCHA (Turnstile hoặc hCaptcha) trong *Attack Protection*.
   Cần thêm widget vào form đăng ký trước khi bật, nếu không đăng ký bằng email sẽ bị từ chối.
7. Lấy khoá ở **Project Settings → API Keys**: *publishable key* (công khai) và *secret key*
   (chỉ server).

## 2. Nạp nội dung

Từ máy của bạn, trỏ script vào project production bằng biến môi trường (chúng được ưu tiên hơn
`.env.local`):

```bash
NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co \
SUPABASE_SECRET_KEY=<secret key> \
npm run content:load
```

Lệnh in số mục đã nạp và số mục bị gắn cờ QA. Chạy lại sau mỗi lần thêm nội dung; mục đã sửa
trong trang quản trị được giữ nguyên.

## 3. Vercel

1. Import repo, framework Next.js. **Settings → Functions → Region**: `sin1` (Singapore), cùng vùng
   với Supabase.
2. Biến môi trường (Production, và Preview nếu dùng project Supabase riêng cho preview):

   | Biến | Giá trị |
   |---|---|
   | `NEXT_PUBLIC_SITE_URL` | `https://<tên-miền>` (dùng cho sitemap, link xem trước, email) |
   | `NEXT_PUBLIC_SUPABASE_URL` | `https://<project-ref>.supabase.co` |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | publishable key |
   | `SUPABASE_SECRET_KEY` | secret key (**không** đặt tiền tố `NEXT_PUBLIC_`) |
   | `NEXT_PUBLIC_CONTACT_EMAIL` | email liên hệ hiện trên trang Quyền riêng tư và Điều khoản |
   | `NEXT_PUBLIC_AUTH_GOOGLE_ENABLED` | `true` nếu đã bật Google |
   | `ANTHROPIC_API_KEY` | khoá Claude API; bỏ trống thì "Hỏi AI" tạm tắt |
   | `AI_MODEL` | mặc định `claude-opus-5-5` |
   | `AI_DAILY_REQUESTS_PER_USER` | số câu "Hỏi AI" mỗi người mỗi ngày (mặc định 5) |
   | `AI_DAILY_BUDGET_USD` | trần chi phí "Hỏi AI" toàn trang mỗi ngày, USD (mặc định 5) |

   Đổi biến `NEXT_PUBLIC_*` cần build lại; các biến còn lại có hiệu lực ở lần deploy kế tiếp.
3. Gắn tên miền ở **Settings → Domains**, rồi cập nhật Site URL và Redirect URLs ở Supabase cho khớp.

Build không cần kết nối DB: nội dung được đọc khi có yêu cầu rồi cache, và cache được làm mới
ngay khi biên tập viên lưu trong trang quản trị.

## 4. Tài khoản quản trị

Đăng ký một tài khoản trên trang thật, rồi trong Supabase **SQL Editor**:

```sql
update public.user_roles set role = 'admin'
where user_id = (select id from auth.users where email = '<email của bạn>');
```

`admin` xem được chi phí AI; `editor` chỉ sửa nội dung và xử lý báo lỗi.

## 5. Kiểm tra sau khi deploy

- [ ] `/` , `/vocab/taberu`, `/kanji/食`, một bài ngữ pháp, một bài đọc, `/mock-test` mở được.
- [ ] Đăng ký → nhận email xác nhận → bấm link → vào `/onboarding` → `/today`.
- [ ] Học vài từ ở `/review`, thấy thông báo huy hiệu "Bước đầu tiên"; `/profile` có tiến độ.
- [ ] "Hỏi AI" trả lời (nếu đã đặt khoá); `/admin` hiện chi phí trong ngày.
- [ ] `/robots.txt`, `/sitemap.xml` (đúng tên miền), `/manifest.webmanifest`, `/opengraph-image`.
- [ ] Dán link trang vào Zalo/Facebook để xem ảnh xem trước.
- [ ] Gửi sitemap trong Google Search Console.

## 6. Vận hành

- **Sao lưu**: bật Point-in-Time Recovery hoặc kiểm tra lịch backup hằng ngày của gói đang dùng.
- **Chi phí AI**: theo dõi ở `/admin` (30 ngày gần nhất) và trong Claude Console; đặt giới hạn chi
  tiêu ở Console như lớp bảo vệ thứ hai ngoài `AI_DAILY_BUDGET_USD`.
- **Báo lỗi nội dung**: người học bấm "Báo lỗi" → hiện ở `/admin/reports`.
- **Thay đổi schema**: thêm tệp migration mới, chạy `npm run test:db` và `npm run db:types` ở máy,
  merge, rồi `npx supabase db push` trước khi deploy code dùng schema mới.
- **Theo dõi lỗi** (chưa cài): có thể thêm Sentry hoặc dùng Vercel Observability.
