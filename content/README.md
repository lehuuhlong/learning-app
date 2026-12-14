# Nội dung học

Mọi nội dung tiếng Việt của Longtime nằm ở đây, dạng JSON, và được nạp vào Supabase bằng
`npm run content:load`. Dữ liệu mở (KANJIDIC2, KanjiVG, JMdict) không nằm ở đây: script đọc
trực tiếp từ gói `@johnmorrisdotca/jisho`.

| Thư mục | Nội dung | Schema |
|---|---|---|
| `kanji/N5.json`… | Lớp tiếng Việt cho kanji: âm Hán Việt, nghĩa, mẹo nhớ | `kanjiViSchema` |
| `words/N5.json`… | Từ vựng: cách đọc, từ loại, nghĩa, Hán Việt, ví dụ | `wordSchema` |
| `grammar/N5.json`… | Mẫu ngữ pháp, giải thích, ví dụ, bài tập | `grammarSchema` |
| `reading/N5.json`… | Bài đọc hiểu kèm câu hỏi | `readingSchema` |
| `listening/N5.json`… | Bài nghe (lời thoại) kèm câu hỏi | `listeningSchema` |
| `mock-tests/*.json` | Đề thi thử đầy đủ | `mockTestSchema` |

Schema nằm ở `src/lib/content/schema.ts`; bộ kiểm tra chất lượng tự động ở `src/lib/content/qa.ts`.
Tên tệp phải bắt đầu bằng cấp độ (N5, N4…).

## Quy ước

- Tiếng Nhật dùng furigana dạng `{漢字|かんじ}`. Mọi kanji trong ví dụ và bài đọc phải có furigana
  (QA sẽ báo lỗi nếu thiếu). Riêng câu hỏi dạng `kanji_reading`/`orthography`, từ cần hỏi được
  gạch dưới bằng `__漢字__` và không có furigana.
- Âm Hán Việt viết HOA; với từ vựng, số âm tiết phải bằng số chữ kanji.
- Câu hỏi trắc nghiệm: `answer` là chỉ số (bắt đầu từ 0) của đáp án đúng trong `options`.
- Đề thi thử: mỗi nhóm câu có thể kèm một bài đọc/bài nghe riêng (`passage`), được nạp với
  `format: "mock"` nên không hiện trong danh sách luyện tập. Câu hỏi đề thi không đọc được qua API
  công khai; máy chủ bỏ đáp án trước khi gửi đề tới trình duyệt. Với `listening_expression` và
  `listening_response`, các lựa chọn được đọc bằng giọng nói như đề thật, không in ra lúc làm bài.
  `scoring.pass_section_by` đặt điểm liệt riêng cho từng phần (N5: 38 và 19).

## Quy trình

1. Soạn tay, hoặc sinh bằng Claude với `npm run content:generate` (cần `ANTHROPIC_API_KEY` trong
   `.env.local`). Lệnh in kế hoạch và ước tính chi phí; chỉ gửi thật khi thêm `--yes`.

   | Lệnh | Đầu vào |
   |---|---|
   | `kanji --level N3` | Danh sách kanji JLPT trong dữ liệu mở; bỏ qua chữ đã có lớp tiếng Việt |
   | `words --level N4 --from <tệp>` | Mỗi dòng `cách viết ;; cách đọc ;; ghi chú`; nghĩa tiếng Anh JMdict được gửi kèm để đối chiếu |
   | `grammar --level N4 --from sources/n4-grammar.txt` | Mỗi dòng `mẫu ;; ghi chú` |
   | `reading` / `listening --level N4 --from …` | Mỗi dòng `dạng ;; chủ đề` |
   | `word-candidates --level N4` | Tạo danh sách từ thông dụng có kanji của cấp đó để lọc bớt rồi dùng cho `words` |

   Mặc định gửi qua Batch API (rẻ hơn 50%, thường xong trong vòng 1 giờ; dừng giữa chừng được,
   lấy kết quả sau bằng `--resume <batch_id>`). `--direct` gửi từng yêu cầu ngay. Đầu ra theo đúng
   schema nhờ structured outputs; yêu cầu bị mô hình từ chối hoặc bị cắt được gửi lại riêng với
   fallback phía máy chủ. Kết quả ghi vào tệp mới `<thư mục>/<cấp>-ai-NN.json` để xem lại trước khi nạp.
   `--limit` giới hạn số mục, `--effort` (mặc định `high`) và `--model` đổi cấu hình.
2. Kiểm tra: `npm run content:load -- --dry-run --verbose`.
3. Nạp: `npm run content:load`. Mục nào không qua QA được lưu với trạng thái `flagged` và không
   hiển thị cho người học cho tới khi được sửa (trong trang quản trị `/admin`).
4. Mục đã sửa tay trong trang quản trị được đánh dấu và không bị lần nạp sau ghi đè; thêm
   `--force` khi muốn nạp lại từ tệp.

`sources/*.txt` là bản nháp từ vựng N5 dạng dòng (`từ ;; cách đọc ;; …`), chuyển sang JSON bằng
`python3 scripts/content/words-from-text.py content/words/N5.json content/sources/n5-*.txt`.
