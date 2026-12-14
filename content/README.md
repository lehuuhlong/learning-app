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

1. Soạn hoặc sinh nội dung (`npm run content:generate`, cần `ANTHROPIC_API_KEY`).
2. Kiểm tra: `npm run content:load -- --dry-run --verbose`.
3. Nạp: `npm run content:load`. Mục nào không qua QA được lưu với trạng thái `flagged` và không
   hiển thị cho người học cho tới khi được sửa.

`sources/*.txt` là bản nháp từ vựng N5 dạng dòng (`từ ;; cách đọc ;; …`), chuyển sang JSON bằng
`python3 scripts/content/words-from-text.py content/words/N5.json content/sources/n5-*.txt`.
