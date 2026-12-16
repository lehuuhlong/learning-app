# Kế hoạch phát triển: ra mắt và mùa thi JLPT 7/2027

> Lập ngày 16/12/2026, tiếp nối [REWRITE_PLAN.md](REWRITE_PLAN.md). Bản v2 đã code xong; kế hoạch này
> thay cho mục 8 (Lộ trình) và mục 11 (Việc làm ngay) ở đó. Đánh dấu từng ô khi xong, và cập nhật
> mục 1 ở đầu mỗi giai đoạn.

## 0. Tóm tắt

Code đã đủ, nội dung đã đủ về số lượng. Còn ba việc chặn ra mắt: **đáp án chưa được kiểm tra**,
**production chưa dựng xong**, và **chưa đo được người học có quay lại hay không**.

Kế hoạch: dựng production và kiểm tra đáp án trong ba tuần, mời 30–50 người dùng thử trước Tết, ra
mắt rộng ngay sau Tết, rồi dồn sức cho mùa ôn thi trước kỳ JLPT ngày **4/7/2027**. Gói Premium, app
mobile và giao diện tiếng Anh để sau kỳ thi, khi đã có số liệu.

## 1. Hiện trạng (16/12/2026)

| Phần | Tình trạng |
|---|---|
| Code | Đủ 6 giai đoạn của v2. CI xanh: typecheck, lint, unit, pgTAP, E2E kèm axe |
| Nội dung | Đã nạp vào project Supabase trên mạng: 7.849 từ, 2.211 kanji, 434 mẫu ngữ pháp, 70 bài đọc, 59 bài nghe, 5 đề thi thử |
| Đáp án | 1.662 câu bài tập ngữ pháp, 246 câu hỏi bài đọc và bài nghe, 451 câu trong đề thi thử. **Chưa câu nào được kiểm tra xem đáp án có đúng không**: trình nạp chỉ kiểm tra cấu trúc (furigana, số phương án, chỉ số đáp án). Bước "AI tự giải lại, so với đáp án" trong chính sách duyệt (REWRITE_PLAN mục 6.2) chưa được viết |
| Production | Chưa có Vercel và tên miền. Sentry và khoá Claude còn trống, các bước cấu hình Supabase trong DEPLOY.md chưa được đánh dấu. `.env.local` trỏ vào chính project Supabase đang chứa nội dung, nên `npm run dev` và mọi thao tác thử ở `/admin` ghi thẳng vào đó |
| Đo lường | Dữ liệu học đã được lưu (`daily_activity`, `review_logs`), nhưng `/admin` chưa hiện số người học, và chưa đo lượt truy cập |
| Giọng đọc | Dùng giọng có sẵn của trình duyệt. Máy không có giọng tiếng Nhật thì bài nghe và phần nghe của đề thi có thể không phát được hoặc đọc sai, mà giao diện không báo gì |
| Giữ chân | Chưa có nhắc học. Có manifest PWA nhưng chưa có service worker |

## 2. Mục tiêu đến kỳ thi 4/7/2027

Một nhóm người Việt ôn JLPT dùng Longtime hằng ngày, và bạn biết chắc họ có quay lại hay không.

| Chỉ số (xem ở `/admin`, việc 1.9) | Mục tiêu tạm, chỉnh lại sau 2 tuần có số liệu |
|---|---|
| Người học trong tuần (có ít nhất một ngày học) | 50 vào cuối tháng 3, 200 vào cuối tháng 6 |
| Giữ chân tuần 2 (người đăng ký còn học trong ngày thứ 8–14) | ≥ 20% |
| Đáp án sai đã biết mà chưa sửa, trong đề thi thử | 0 |
| Thời gian xử lý một báo lỗi nội dung | ≤ 3 ngày |

**Để sau kỳ thi** (không làm trước 7/2027): gói Premium và thanh toán, app mobile, giao diện tiếng Anh,
bảng xếp hạng, luyện viết kanji, nhập từ Anki.

## 3. Lộ trình

| Giai đoạn | Thời gian | Xong khi |
|---|---|---|
| 1. Sẵn sàng ra mắt | 16/12 → 10/1 | Chạy trên tên miền thật; mọi đáp án đã qua kiểm tra; `/admin` có số người học |
| 2. Ra mắt hẹp | 11/1 → 3/2 | 30–50 người đã dùng thử 2 tuần; hết lỗi nặng; có nhắc học qua email |
| Tết | 4/2 → 14/2 | Chỉ theo dõi, không đưa thay đổi lớn lên |
| 3. Ra mắt rộng | 15/2 → 15/3 | Đã giới thiệu ở các cộng đồng; Google đã lập chỉ mục các trang nội dung |
| 4. Mùa ôn thi | 16/3 → 4/7 | Mỗi cấp có 3 đề thi thử; bài nghe có audio đọc sẵn |
| 5. Nhìn lại | sau 4/7 | Đã chọn hướng cho nửa sau 2027 dựa trên số liệu |

Ra mắt rộng ngay sau Tết (mùng 1 Tết là 6/2/2027), vì đầu năm là lúc nhiều người bắt đầu học, và người
thi kỳ 7/2027 bắt đầu ôn. Ra mắt hẹp trước Tết để lỗi nội dung lộ ra khi mới có ít người dùng, lúc bạn
còn xử lý kịp.

### Giai đoạn 1: Sẵn sàng ra mắt (16/12/2026 → 10/1/2027)

**Production** (làm theo [DEPLOY.md](DEPLOY.md)):

- [ ] 1.1. Chốt project Supabase hiện có (đã đủ nội dung) làm production. Đổi `.env.local` sang Supabase
  chạy trên máy (`npm run db:start`, rồi `npm run content:load`), để từ nay việc phát triển không đụng
  vào dữ liệu thật.
- [ ] 1.2. Nâng project production lên gói trả phí trước khi có người dùng thật, để có sao lưu và không
  bị tự tạm dừng.
- [ ] 1.3. Tên miền, Vercel vùng `sin1`, biến môi trường (DEPLOY.md mục 5).
- [ ] 1.4. SMTP riêng (ví dụ Resend), và mẫu email xác nhận, đặt lại mật khẩu bằng tiếng Việt. Việc này
  bắt buộc: máy chủ email mặc định của Supabase chỉ gửi được vài email mỗi giờ.
- [ ] 1.5. Đăng nhập bằng Google; Turnstile (site key đã có trong `.env.local`, kiểm tra xem đã bật ở
  Supabase chưa); Sentry; khoá Claude, kèm giới hạn chi tiêu tháng ở Claude Console.
- [ ] 1.6. Chạy hết DEPLOY.md mục 7 trên điện thoại thật: một iPhone (Safari), một máy Android (Chrome).

**Code:**

- [ ] 1.7. **Kiểm tra đáp án.** Đây là việc quan trọng nhất. Viết lệnh mới `npm run content:verify`: gửi
  từng câu hỏi (bài tập ngữ pháp, câu hỏi bài đọc và bài nghe, câu trong đề thi thử) **không kèm đáp án**
  cho Claude qua Batch API, nhận lại đáp án AI chọn, lý do ngắn và độ chắc chắn. Câu nào AI chọn khác
  đáp án, hoặc không chắc, được ghi vào một báo cáo. Giống `content:generate`, lệnh in ước tính chi phí
  trước và chỉ gửi khi có `--yes`. Ước tính 5–25 USD cho khoảng 2.400 câu.
- [ ] 1.8. Sửa từng câu trong báo cáo, theo thứ tự: đề thi thử trước, rồi từ N1 xuống N5. Câu chưa sửa
  kịp thì gắn `flagged` để ẩn. Từ nay, chạy lại 1.7 mỗi khi thêm câu hỏi.
- [ ] 1.9. Thêm mục **Số liệu** trong `/admin`: số người đăng ký mỗi ngày, số người học mỗi ngày và mỗi
  tuần, bảng giữ chân theo tuần đăng ký. Số liệu tính từ `daily_activity` và `auth.users`, chỉ admin xem được.
- [ ] 1.10. Đo lượt truy cập mà không dùng cookie (Cloudflare Web Analytics, miễn phí), và ghi việc này
  vào `/privacy`.
- [ ] 1.11. Báo "Máy chưa có giọng đọc tiếng Nhật" ở bài nghe, đề thi thử và nút phát âm, kèm cách khắc
  phục (dùng Chrome hoặc Edge, hoặc cài giọng tiếng Nhật trong cài đặt máy).
- [ ] 1.12. Nút **Góp ý** (email hoặc form) ở chân trang và trong menu người dùng, cho những góp ý không
  gắn với một mục nội dung cụ thể.

**Khác:**

- [ ] 1.13. Nhờ người có chuyên môn pháp lý đọc `/privacy` và `/terms`, đối chiếu với quy định hiện hành
  của Việt Nam về bảo vệ dữ liệu cá nhân.

### Giai đoạn 2: Ra mắt hẹp (11/1 → 3/2/2027)

- [ ] 2.1. Mời 30–50 người: bạn bè đang học tiếng Nhật, lớp học, một hai nhóm nhỏ. Nhờ họ học mỗi ngày
  trong 2 tuần và làm ít nhất một đề thi thử. Bật "Hỏi AI" với hạn mức mặc định (5 câu mỗi người mỗi
  ngày, trần 5 USD mỗi ngày) để biết chi phí thật trên mỗi người.
- [ ] 2.2. Nói chuyện 15 phút với 5 người: họ dùng phần nào, bỏ dở ở đâu, và Longtime còn thiếu gì so với
  cách họ đang học.
- [ ] 2.3. Mỗi ngày xem `/admin/reports` và Sentry; mỗi tuần sửa 1–2 vấn đề lớn nhất.
- [ ] 2.4. **Nhắc ôn tập qua email.** Người học tự bật trong Cài đặt và nhận mỗi ngày một email "Hôm nay
  bạn có N thẻ cần ôn" vào giờ họ chọn, có link huỷ đăng ký. Xong trước ra mắt rộng.
- [ ] 2.5. **Câu ví dụ cho 7.468 từ** và **mẹo nhớ cho 1.966 kanji N3 → N1**, soạn bằng `content:generate`.
  Chạy thử 25 mục trước (`--limit 25`) để đo chi phí thật và đọc chất lượng. Script ước tính 14–38 USD
  cho câu ví dụ và 2–6 USD cho mẹo nhớ, chưa tính token suy nghĩ.

### Giai đoạn 3: Ra mắt rộng (15/2 → 15/3/2027)

- [ ] 3.1. Gửi sitemap trong Google Search Console và theo dõi số trang được lập chỉ mục. Khoảng 10.600
  trang từ vựng, kanji và ngữ pháp có âm Hán Việt và nghĩa tiếng Việt là kênh thu hút người học miễn phí
  và lâu dài nhất.
- [ ] 3.2. Giới thiệu ở các nhóm Facebook và Zalo học tiếng Nhật, ôn JLPT. Nhấn vào những điểm khác biệt:
  miễn phí, không quảng cáo, có âm Hán Việt, đề thi thử có giải thích bằng tiếng Việt.
- [ ] 3.3. Đăng đều một dạng nội dung ngắn, ví dụ "mỗi ngày một kanji kèm âm Hán Việt", có link về trang
  của kanji đó.
- [ ] 3.4. Trang chủ và bài giới thiệu không dùng số liệu hay lời chứng thực bịa ra (PRODUCT.md).

### Giai đoạn 4: Mùa ôn thi (16/3 → 4/7/2027)

Thứ tự dưới đây chỉ là đề xuất; sắp xếp lại theo số liệu và góp ý thu được ở giai đoạn 2 và 3.

| # | Việc | Vì sao | Chi phí |
|---|---|---|---|
| 4.1 | Đề thi thử số 2 và số 3 cho mỗi cấp. Thêm khung đề N5 (generator hiện chỉ có N4 → N1). Mọi đề mới đều qua bước 1.7 | Tháng 4–6 người ôn thi cần làm nhiều đề, mà hiện mỗi cấp chỉ có một đề | 3–9 USD cho mỗi lượt 4 đề N4 → N1 |
| 4.2 | Audio đọc sẵn cho bài nghe và phần nghe của đề thi (cột `audio_path` đã có) | Giọng đọc của trình duyệt khác nhau theo máy, trong khi đề thi cần âm thanh giống nhau cho mọi người | Chọn dịch vụ đọc sau giai đoạn 2, dựa trên ý kiến người dùng thử về giọng đọc |
| 4.3 | Đếm ngược ngày thi trên `/today`: chọn kỳ thi, thấy còn bao nhiêu ngày và mỗi ngày nên học bao nhiêu | Gắn việc học hằng ngày với mục tiêu thi | Chỉ tốn công code |
| 4.4 | Bài kiểm tra xếp lớp khi mới bắt đầu | Người mới chưa biết nên chọn cấp nào | Code và nội dung |

### Giai đoạn 5: Nhìn lại (sau 4/7/2027)

Xem lại số liệu và góp ý, rồi chọn hướng cho nửa sau năm 2027 từ danh sách "để sau" ở mục 2. Gói
Premium chỉ đáng làm khi chi phí "Hỏi AI" hoặc nhu cầu thật của người học cho thấy cần.

## 4. Nhịp làm việc

Với 10–20 giờ mỗi tuần:

- **Mỗi ngày, 10 phút:** xem báo lỗi nội dung và lỗi mới trên Sentry.
- **Mỗi tuần, 1 giờ:** xem số liệu tuần và chi phí AI, chọn 1–2 việc cho tuần sau.
- **Mỗi việc code:** viết kế hoạch chi tiết (các bước và test) trước, làm trên nhánh riêng, chỉ merge
  khi CI xanh.
- **Đầu mỗi giai đoạn:** cập nhật mục 1 và đánh dấu các ô trong file này.

## 5. Ngân sách

| Khoản | Ước tính | Ghi chú |
|---|---|---|
| Supabase gói trả phí | ~25 USD/tháng | |
| Vercel Hobby | 0 | Chỉ dành cho dùng phi thương mại; khi có gói Premium thì phải lên gói Pro |
| Tên miền | ~10–15 USD/năm (.com) | |
| Resend (SMTP) | 0 lúc đầu | Gói miễn phí gửi được khoảng 100 email/ngày; khi số người nhận nhắc học vượt mức đó thì cần gói trả phí |
| Sentry, Turnstile, Cloudflare Web Analytics | 0 | Gói miễn phí |
| "Hỏi AI" | Tối đa `AI_DAILY_BUDGET_USD` × 30, tức mặc định 150 USD/tháng | Lúc đầu sẽ thấp hơn nhiều; đặt thêm giới hạn ở Claude Console |
| Soạn và kiểm tra nội dung, trả một lần | ~30–100 USD | Gồm 1.7, 2.5 và 4.1. Tuỳ lượng token suy nghĩ, nên đo bằng một lô nhỏ trước |

Chi phí cố định khoảng **25–30 USD/tháng**, cộng thêm chi phí "Hỏi AI". Giá trên là giá hiện biết;
kiểm tra lại trước khi trả tiền.

## 6. Rủi ro

| Rủi ro | Cách giảm |
|---|---|
| Đáp án sai trong đề thi thử làm người học mất lòng tin | Làm 1.7 trước ra mắt, ra mắt hẹp trước, xử lý báo lỗi trong 3 ngày |
| Ra mắt rồi nhưng người học không quay lại | Đo giữ chân từ ngày đầu (1.9), nói chuyện với người dùng thử, gửi email nhắc học (2.4) |
| Lỡ ghi vào dữ liệu thật trong lúc phát triển | Đổi `.env.local` sang local (1.1). E2E đã tự chặn database không phải local |
| Chi phí AI tăng đột biến | Có sẵn trần chi phí mỗi ngày, thêm giới hạn ở Claude Console |
| Bị spam đăng ký hoặc báo lỗi | Có Turnstile; nếu thấy spam báo lỗi thì thêm giới hạn tần suất |
| Làm một mình nên quá tải | Mỗi tuần chỉ làm 1–2 việc; mọi thứ trong danh sách "để sau" chờ qua 7/2027 |
| Người học đến từ Google chậm | Đợt đầu không trông vào Google, mà dựa vào cộng đồng (3.2, 3.3) |

## 7. Cần bạn quyết

1. Ngân sách: khoảng 25–30 USD/tháng cố định, trần chi phí "Hỏi AI" mỗi ngày, và 30–100 USD trả một
   lần cho nội dung.
2. Tên miền.
3. Danh sách người mời dùng thử.

## 8. Việc làm ngay (16 → 22/12/2026)

- [ ] 1.1: chốt project production, đổi `.env.local` sang Supabase local.
- [ ] 1.3: mua tên miền, tạo Vercel, deploy bản đầu (chưa công bố).
- [ ] 1.7: viết `content:verify`, chạy thử trên một đề thi thử trước khi chạy cho toàn bộ.
