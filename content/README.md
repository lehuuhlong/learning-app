# Nội dung học

Mọi nội dung tiếng Việt của Longtime nằm ở đây, dạng JSON, và được nạp vào Supabase bằng
`npm run content:load`. Dữ liệu mở (KANJIDIC2, KanjiVG, JMdict) không nằm ở đây: script đọc
trực tiếp từ gói `@johnmorrisdotca/jisho`.

| Thư mục | Nội dung | Schema |
|---|---|---|
| `kanji/N5.json`… | Lớp tiếng Việt cho kanji: âm Hán Việt, nghĩa, mẹo nhớ | `kanjiViSchema` |
| `words/N5-01.json`, `words/N4.json`… | Từ vựng: cách đọc, từ loại, nghĩa, Hán Việt, ví dụ | `wordSchema` |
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
   | `examples --level N3` | Từ đã có nghĩa nhưng chưa có câu ví dụ; ghi ra `sources/vocab/N3.examples-ai-NN.json`, gộp vào bằng `npm run content:lists -- build` |
   | `mnemonics --level N1` | Kanji chưa có mẹo nhớ; ghi ra `sources/kanji/N1.mnemonics-ai-NN.json`, gộp vào bằng `npm run content:lists -- kanji` |
   | `mock --level N3` | Một đề thi thử theo khung đề của cấp (N4 → N1), xem dưới |
   | `word-candidates --level N4` | Tạo danh sách từ thông dụng có kanji của cấp đó để lọc bớt rồi dùng cho `words` |

   Mặc định gửi qua Batch API (rẻ hơn 50%, thường xong trong vòng 1 giờ; dừng giữa chừng được,
   lấy kết quả sau bằng `--resume <batch_id>`). `--direct` gửi từng yêu cầu ngay. Đầu ra theo đúng
   schema nhờ structured outputs; yêu cầu bị mô hình từ chối hoặc bị cắt được gửi lại riêng với
   fallback phía máy chủ. Kết quả ghi vào tệp mới `<thư mục>/<cấp>-ai-NN.json` để xem lại trước khi nạp.
   `--limit` giới hạn số mục, `--effort` (mặc định `high`) và `--model` đổi cấu hình.
   **Đề thi thử** (`mock`): khung đề từng cấp nằm ở `scripts/content/lib/mock-blueprints.ts` (phần
   thi, số phút, số câu mỗi 問題, thang điểm và điểm liệt). Mỗi 問題 là một yêu cầu, kèm gợi ý từ vựng
   của cấp, mẫu ngữ pháp trong `sources/nX-grammar.txt` và chủ đề cho từng bài đọc, bài nghe. Phần
   nào qua QA (đúng số nhóm, số câu, dạng câu, chỗ gạch chân, chỗ trống ［n］, furigana, lời giải
   tiếng Việt) được giữ trong `.work/mock/N3-01.parts.json`; phần bị lỗi được soạn lại ở lần chạy
   sau với đúng lệnh đó. Khi đủ mọi phần, đề được ghép vào `mock-tests/N3-01.json` (slug
   `n3-de-01`). Chạy lại sau khi đã có đề sẽ soạn đề số tiếp theo; `--test 2` chọn số đề. Từ N3 trở
   lên, phần kiến thức ngôn ngữ và phần đọc hiểu được tính giờ riêng (tổng số phút như đề thật) để
   chấm hai phần độc lập.
2. Kiểm tra: `npm run content:load -- --dry-run --verbose`.
3. Nạp: `npm run content:load`. Mục nào không qua QA được lưu với trạng thái `flagged` và không
   hiển thị cho người học cho tới khi được sửa (trong trang quản trị `/admin`).
4. Mục đã sửa tay trong trang quản trị được đánh dấu và không bị lần nạp sau ghi đè; thêm
   `--force` khi muốn nạp lại từ tệp.

`sources/n5-*.txt` là bản nháp bộ từ vựng N5 soạn tay đầu tiên (có ví dụ và chủ đề), chuyển sang
JSON bằng `python3 scripts/content/words-from-text.py content/words/N5-01.json content/sources/n5-*.txt`.

## Từ vựng và kanji theo danh sách JLPT

Danh sách từ N5→N1 (7.849 từ) lấy từ danh sách JLPT của Jonathan Waller (bản CSV của
[open-anki-jlpt-decks](https://github.com/jamsinclair/open-anki-jlpt-decks)), đối chiếu cách đọc
và từ loại với JMdict. Lớp tiếng Việt viết tay trong các tệp dòng, rồi sinh JSON:

1. `npm run content:lists -- worksheet --from <open-anki-jlpt-decks>/src` tạo
   `sources/vocab/N?.tsv`: mỗi cấp một bảng (cách viết, cách đọc, từ loại, nghĩa tiếng Anh),
   từ thông dụng trước. Từ đã có trong `words/N5-01.json` bị bỏ qua.
2. Viết nghĩa vào `sources/vocab/N?.vi*.txt` (một cấp có thể chia nhiều tệp), mỗi dòng
   `cách viết[/cách đọc] ;; nghĩa [;; HÁN VIỆT]`. Chỉ ghi `/cách đọc` khi một cách viết có nhiều
   cách đọc trong cùng cấp. Âm Hán Việt tự ghép từ âm đầu tiên của từng kanji; chỉ ghi khi cần
   âm khác (長男 → TRƯỞNG NAM, 着陸 → TRƯỚC LỤC).
3. Kanji ngoài danh sách JLPT cần âm Hán Việt thì thêm vào `sources/kanji/extra.txt`
   (`字 ;; ÂM1,ÂM2 ;; nghĩa`). Lớp tiếng Việt của kanji N3→N1 nằm ở `sources/kanji/N?.txt`,
   chuyển sang `kanji/N?.json` bằng `npm run content:lists -- kanji`.
4. Chủ đề của từ nằm ở `sources/vocab/N?.topics.txt`, mỗi dòng `cách viết|cách đọc ;; chủ đề,chủ đề`
   (mã chủ đề trong `src/lib/content/labels.ts`). Phố trò chơi và bộ lọc ở `/vocab` dùng các chủ đề này.
   Đừng sửa `topics` thẳng trong `words/N?.json`: lần `build` sau sẽ ghi đè.
5. `npm run content:lists -- build --review` ghi `words/N?.json` (N5: `N5-02.json`), in số từ đã có
   nghĩa của mỗi cấp, kanji còn thiếu âm Hán Việt và các âm được đoán từ kanji nhiều âm để soát lại.

Các từ này chưa có câu ví dụ và mẹo nhớ (QA chỉ cảnh báo). Vài kanji không có âm Hán Việt
(chữ Nhật tự tạo như 躾, 雫, hoặc chưa rõ âm như 辿, 呟, 捗, 伜) nên từ chứa chúng để trống Hán Việt.
