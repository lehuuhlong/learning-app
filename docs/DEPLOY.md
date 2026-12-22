# Triển khai production

Hướng dẫn đưa Longtime lên Vercel + Supabase (cùng vùng Singapore cho gần người dùng Việt Nam),
kèm Cloudflare Turnstile chống spam và Sentry theo dõi lỗi. Làm lần lượt từ trên xuống, đánh dấu
từng ô; mỗi bước có cách kiểm tra.

Cần sẵn: tài khoản GitHub (có repo này), Supabase, Vercel, Cloudflare (miễn phí, chỉ để lấy khoá
Turnstile, không cần chuyển tên miền), Sentry (gói Developer miễn phí), và Node 22 trên máy để chạy
lệnh `supabase` và `content:load`.

## 1. Supabase

- [ ] 1. Tạo project ở vùng **Southeast Asia (Singapore)**. Nên dùng gói trả phí cho production: gói
   miễn phí tự tạm dừng khi lâu không có truy cập và không có bản sao lưu theo thời điểm.
- [ ] 2. Đẩy schema từ repo:

   ```bash
   npx supabase login
   npx supabase link --project-ref <project-ref>
   npx supabase db push            # chạy mọi tệp trong supabase/migrations
   ```

   Kiểm tra: Table Editor có `words`, `srs_cards`, `user_badges`…, và mọi bảng hiện "RLS enabled".
- [ ] 3. **Authentication → URL Configuration**
   - Site URL: `https://<tên-miền>`
   - Redirect URLs: `https://<tên-miền>/auth/callback` (thêm URL preview của Vercel nếu cần, ví dụ
     `https://*-<team>.vercel.app/auth/callback`).
- [ ] 4. **Authentication → Providers → Email**: bật *Confirm email*. App đã xử lý trường hợp này (báo
   người dùng mở hộp thư). Cấu hình **SMTP riêng** (Resend, SES, Postmark…) vì máy chủ email mặc
   định của Supabase chỉ gửi vài email mỗi giờ. Sửa mẫu email sang tiếng Việt nếu muốn.
- [ ] 5. Tuỳ chọn, **Google**: tạo OAuth client trên Google Cloud, điền Client ID/Secret vào
   *Providers → Google*, rồi đặt `NEXT_PUBLIC_AUTH_GOOGLE_ENABLED=true` ở Vercel.
- [ ] 6. **Chống spam**: làm ở mục 3 (Turnstile), sau khi đã deploy.
- [ ] 7. Lấy khoá ở **Project Settings → API Keys**: *publishable key* (công khai) và *secret key*
   (chỉ server).

## 2. Nạp nội dung

- [ ] Nạp toàn bộ từ vựng, kanji, ngữ pháp, bài đọc, bài nghe và đề thi thử N5→N1.

Từ máy của bạn, trỏ script vào project production bằng biến môi trường (chúng được ưu tiên hơn
`.env.local`):

```bash
NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co \
SUPABASE_SECRET_KEY=<secret key> \
npm run content:load
```

Danh sách và số đếm nội dung được lưu ở bộ nhớ đệm chung của Vercel, nên nội dung nạp bằng lệnh này có
thể mất khoảng một giờ mới hiện trên trang đang chạy. Sửa trong trang quản trị thì hiện ngay.

Lệnh in số mục đã nạp và số mục bị gắn cờ QA. Chạy lại sau mỗi lần thêm nội dung; mục đã sửa
trong trang quản trị được giữ nguyên.

## 3. Cloudflare Turnstile (chống bot đăng ký)

Form đăng ký, đăng nhập và quên mật khẩu hiện widget Turnstile khi có site key; Supabase kiểm tra
token bằng secret key. Thứ tự quan trọng: **deploy widget trước, bật kiểm tra ở Supabase sau**, nếu
không mọi lần đăng nhập bằng email đều bị từ chối.

- [ ] 1. Cloudflare dashboard → **Turnstile → Add widget**. Hostname: tên miền thật (và
  `<project>.vercel.app` nếu muốn thử trên đó). Widget mode: **Managed**. Lưu lại *Site key* và
  *Secret key*.
- [ ] 2. Đặt *Site key* vào Vercel: `NEXT_PUBLIC_TURNSTILE_SITE_KEY` (mục 5), rồi deploy.
- [ ] 3. Mở `/login` trên trang thật: thấy ô xác minh phía trên nút "Đăng nhập".
- [ ] 4. Supabase → **Authentication → Attack Protection** → bật *Enable Captcha protection*,
  provider **Turnstile**, dán *Secret key*, lưu.
- [ ] 5. Đăng nhập, đăng ký và quên mật khẩu đều chạy. Muốn tắt: tắt ở Supabase trước, rồi mới xoá
  biến ở Vercel.

Thử ở máy: site key thử `1x00000000000000000000AA` luôn qua; secret thử
`1x0000000000000000000000000000000AA`. Ở `supabase/config.jsonc` có khối `[auth.captcha]` để bật
với `SUPABASE_AUTH_CAPTCHA_SECRET`.

## 4. Sentry (theo dõi lỗi)

Không có DSN thì app không tải SDK và không gửi gì. Báo cáo đã lược bỏ email, cookie, tham số URL,
nội dung form và IP (xem `src/lib/observability/sentry.ts`).

- [ ] 1. Sentry → **Create project → Next.js**, đặt tên ví dụ `longtime`. Lấy **DSN** ở
  *Project Settings → Client Keys (DSN)*.
- [ ] 2. *Project Settings → Security & Privacy*: bật **Prevent Storing of IP Addresses** và
  **Data Scrubber** (lớp bảo vệ thứ hai, phòng khi phía app sót).
- [ ] 3. Đặt `NEXT_PUBLIC_SENTRY_DSN` ở Vercel (mục 5).
- [ ] 4. Tuỳ chọn, source map cho stack trace dễ đọc: tạo **Organization Auth Token** (*Settings →
  Auth Tokens*, quyền mặc định là đủ), đặt `SENTRY_AUTH_TOKEN`, `SENTRY_ORG` (slug tổ chức) và
  `SENTRY_PROJECT` ở Vercel. Không có token thì build vẫn chạy, chỉ bỏ qua bước tải lên; source
  map luôn bị xoá khỏi bản build nên không lộ mã nguồn.
- [ ] 5. *Alerts*: giữ cảnh báo mặc định "issue mới" gửi về email của bạn.

## 5. Vercel

- [ ] 1. Import repo, framework Next.js. Vùng chạy đã đặt sẵn là `sin1` (Singapore) trong `vercel.json`, cùng vùng
  với Supabase. Nếu Supabase ở vùng khác thì đổi cho khớp: máy chủ và database khác châu lục làm mỗi trang
  chậm thêm 1 đến 2 giây.
- [ ] 2. Biến môi trường (Production, và Preview nếu dùng project Supabase riêng cho preview):

   | Biến | Giá trị |
   |---|---|
   | `NEXT_PUBLIC_SITE_URL` | `https://<tên-miền>` (dùng cho sitemap, link xem trước, email) |
   | `NEXT_PUBLIC_SUPABASE_URL` | `https://<project-ref>.supabase.co` |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | publishable key |
   | `SUPABASE_SECRET_KEY` | secret key (**không** đặt tiền tố `NEXT_PUBLIC_`) |
   | `NEXT_PUBLIC_CONTACT_EMAIL` | email liên hệ hiện trên trang Quyền riêng tư và Điều khoản |
   | `NEXT_PUBLIC_AUTH_GOOGLE_ENABLED` | `true` nếu đã bật Google |
   | `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | site key Turnstile (mục 3); bỏ trống thì không hiện ô xác minh |
   | `NEXT_PUBLIC_SENTRY_DSN` | DSN Sentry (mục 4); bỏ trống thì không gửi báo lỗi |
   | `SENTRY_AUTH_TOKEN`, `SENTRY_ORG`, `SENTRY_PROJECT` | tuỳ chọn, chỉ để tải source map lúc build |
   | `ANTHROPIC_API_KEY` | khoá Claude API; bỏ trống thì "Hỏi AI" tạm tắt |
   | `AI_MODEL` | mặc định `claude-opus-5-5` |
   | `AI_DAILY_REQUESTS_PER_USER` | số câu "Hỏi AI" mỗi người mỗi ngày (mặc định 5) |
   | `AI_DAILY_BUDGET_USD` | trần chi phí "Hỏi AI" toàn trang mỗi ngày, USD (mặc định 5) |

   Đổi biến `NEXT_PUBLIC_*` cần build lại; các biến còn lại có hiệu lực ở lần deploy kế tiếp.
- [ ] 3. Gắn tên miền ở **Settings → Domains**, rồi cập nhật Site URL và Redirect URLs ở Supabase cho khớp.

Build không cần kết nối DB: nội dung được đọc khi có yêu cầu rồi cache, và cache được làm mới
ngay khi biên tập viên lưu trong trang quản trị.

## 6. Tài khoản quản trị

- [ ] Cấp quyền admin cho tài khoản của bạn.

Đăng ký một tài khoản trên trang thật, rồi trong Supabase **SQL Editor**:

```sql
update public.user_roles set role = 'admin'
where user_id = (select id from auth.users where email = '<email của bạn>');
```

`admin` xem được chi phí AI; `editor` chỉ sửa nội dung và xử lý báo lỗi.

## 7. Kiểm tra sau khi deploy

- [ ] `/` , `/vocab/taberu`, `/kanji/食`, một bài ngữ pháp, một bài đọc, `/mock-test` mở được.
- [ ] Đăng ký → nhận email xác nhận → bấm link → vào `/onboarding` → `/today`.
- [ ] Ô xác minh Turnstile hiện ở `/register`, `/login`, `/forgot-password`; đăng nhập qua được.
- [ ] Sentry nhận lỗi: trong DevTools → Console của trang thật, chạy
      `setTimeout(() => { throw new Error("thu-sentry") })`; issue "thu-sentry" hiện trong Sentry sau
      vài phút, URL không có tham số, không có IP. Xoá issue đó sau khi xem.
- [ ] `/games`: chơi hết một ván ở một chủ đề, sao hiện trên gian hàng và đèn sáng lên. Đèn lồng chỉ có
      Tổng hợp nghĩa là chưa chạy lại `npm run content:load`.
- [ ] Học vài từ ở `/review`, thấy thông báo huy hiệu "Bước đầu tiên"; `/profile` có tiến độ.
- [ ] "Hỏi AI" trả lời (nếu đã đặt khoá); `/admin` hiện chi phí trong ngày.
- [ ] `/sources` ghi giấy phép MIT (mã) và CC BY-SA 4.0 (nội dung).
- [ ] `/robots.txt`, `/sitemap.xml` (đúng tên miền), `/manifest.webmanifest`, `/opengraph-image`.
- [ ] Dán link trang vào Zalo/Facebook để xem ảnh xem trước.
- [ ] Gửi sitemap trong Google Search Console.

## 8. Vận hành

- **Sao lưu**: bật Point-in-Time Recovery hoặc kiểm tra lịch backup hằng ngày của gói đang dùng.
- **Chi phí AI**: theo dõi ở `/admin` (30 ngày gần nhất) và trong Claude Console; đặt giới hạn chi
  tiêu ở Console như lớp bảo vệ thứ hai ngoài `AI_DAILY_BUDGET_USD`.
- **Báo lỗi nội dung**: người học bấm "Báo lỗi" → hiện ở `/admin/reports`.
- **Thay đổi schema**: thêm tệp migration mới, chạy `npm run test:db` và `npm run db:types` ở máy,
  merge, rồi `npx supabase db push` trước khi deploy code dùng schema mới.
- **Theo dõi lỗi**: Sentry (mục 4). Lỗi máy chủ và lỗi trình duyệt đều về một project; mỗi trang
  lỗi hiện *Mã lỗi* (digest) để đối chiếu khi người học báo lại.
- **Spam đăng ký**: nếu bot vẫn lọt, đổi widget Turnstile sang chế độ *Non-interactive* hoặc thêm
  giới hạn tần suất ở *Attack Protection → Rate Limits*.
