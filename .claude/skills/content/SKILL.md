---
name: content
description: Use when adding, editing, generating, checking or loading Longtime's learning content in content/ (kanji, words, grammar, reading, listening, mock tests) or its line sources in content/sources, or when running npm run content:generate, content:lists, content:load or content:verify. Also for requests like "thêm/sửa từ vựng, ngữ pháp, bài đọc, bài nghe, đề thi thử", "nạp nội dung", "QA báo lỗi", furigana, âm Hán Việt.
---

# Nội dung học (`content/`)

Tệp trong `content/` là nguồn của mọi nội dung; DB chỉ là bản nạp từ các tệp đó. Sửa ở tệp, kiểm
bằng `--dry-run`, và chỉ nạp vào DB hoặc gọi API tốn tiền khi chủ dự án đã đồng ý.

## Đọc trước khi sửa

- `content/README.md`: quy ước và quy trình đầy đủ (mọi lệnh, tham số, định dạng tệp dòng).
- `src/lib/content/schema.ts`: hình dạng từng loại mục.
- `src/lib/content/qa.ts`: lỗi (mục bị gắn cờ, ẩn với người học) và cảnh báo mà QA bắt.
- `src/lib/content/labels.ts`: khoá hợp lệ của `topics` và `pos`.

## Sửa ở đâu

Một số tệp JSON được sinh từ tệp dòng. Sửa thẳng JSON đó thì lần build sau sẽ ghi đè mất.

| Muốn đổi | Sửa tệp | Rồi chạy |
|---|---|---|
| Từ vựng theo danh sách JLPT: `words/N5-02.json`, `words/N4.json`…`N1.json` | `sources/vocab/N?.vi*.txt` | `npm run content:lists -- build --review` |
| Từ vựng N5 soạn tay: `words/N5-01.json` | `sources/n5-*.txt` | `python3 scripts/content/words-from-text.py content/words/N5-01.json content/sources/n5-*.txt` |
| Kanji N3→N1: `kanji/N3.json`…`N1.json` | `sources/kanji/N?*.txt` (âm cho kanji ngoài danh sách: `extra.txt`) | `npm run content:lists -- kanji`, rồi `build` nếu âm Hán Việt đổi |
| Câu ví dụ của từ, mẹo nhớ kanji do AI viết | `sources/vocab/N?.examples*.json`, `sources/kanji/N?.mnemonics*.json` | `build` hoặc `kanji` như trên |
| Kanji N5, N4, ngữ pháp, bài đọc, bài nghe, đề thi thử | JSON trong `content/<loại>/` | không cần |

## Quy ước dễ sai

- Mọi kanji trong ví dụ, đề, đoạn văn và lời thoại có furigana `{漢字|かんじ}`. Lựa chọn không bắt
  buộc có furigana, chỉ cần đúng cú pháp.
- `kanji_reading`: từ được hỏi là `__漢字__` không furigana, các lựa chọn viết bằng kana.
  `orthography`: từ được hỏi viết bằng kana `__かんじ__`, các lựa chọn là cách viết bằng kanji. Đề của
  hai dạng này không bắt buộc furigana.
- `answer` là chỉ số đếm từ 0. Câu trong đề thi thử có đúng 4 lựa chọn, trừ `listening_expression` và
  `listening_response`: 3 lựa chọn và bắt buộc có `audio_script`.
- Chỗ trống là `（　）` toàn góc. Câu `sentence_order`: đúng một ô ★, số ô bằng số mảnh, `meta.order`
  là thứ tự đúng của các mảnh, `answer` là mảnh nằm ở ô ★.
- Âm Hán Việt viết HOA; với từ vựng, số âm tiết bằng số chữ kanji.
- Nghĩa (`meaning_vi`, `senses`) không chứa chữ Nhật. Mọi đoạn tiếng Việt viết có dấu, không để sót
  tiếng Anh.
- `slug` khớp `^[a-z0-9-]+$` và không trùng với mục đã có (tìm bằng grep trước khi thêm). Tên tệp bắt
  đầu bằng cấp độ (`N4-07.json`).
- Rải đều vị trí đáp án đúng trong một nhóm câu. Khi sinh đề thi thử, QA cảnh báo nếu hơn 60% câu
  của một 問題 có đáp án ở cùng một vị trí.

## Đáp án phải đúng: QA không kiểm được

QA chỉ kiểm hình thức. Với mỗi câu trắc nghiệm bạn viết hoặc sửa, che `answer` và tự giải. Câu chỉ
đạt khi đúng một lựa chọn đúng, các lựa chọn còn lại sai rõ ràng ở cấp đó, và `explanation_vi` giải
thích đúng lựa chọn mà `answer` trỏ tới.

Nếu `package.json` có script `content:verify` thì có thể nhờ Claude giải lại hàng loạt. Lệnh này
gọi API tốn tiền, nên áp dụng quy tắc ở mục "Hỏi trước khi chạy".

## Kiểm tra sau khi sửa

1. Trước khi sửa, chạy `npm run content:load -- --dry-run --only <loại>` và ghi lại số cảnh báo.
   `<loại>` là `kanji`, `words`, `grammar`, `reading`, `listening` hoặc `mock`, cách nhau bằng dấu phẩy.
2. Sau khi sửa, chạy lại với `--verbose`. Kết quả phải có `0 bị gắn cờ`, và số cảnh báo không tăng
   do mục bạn thêm. Lệnh này không cần DB và không ghi gì.
3. Lỗi schema dừng cả lần chạy và chỉ ra vị trí (`grammar/N4-01.json #3: …`). Lỗi QA chỉ gắn cờ mục
   đó. Sửa cả hai loại.
4. Nếu có sửa `scripts/content/` hoặc `src/lib/content/`: chạy `npm test` và `npm run typecheck`.

## Hỏi trước khi chạy

Các lệnh sau tốn tiền hoặc thay đổi dữ liệu thật. Không chạy khi chủ dự án chưa đồng ý cho đúng
lần chạy đó:

| Lệnh | Vì sao |
|---|---|
| `content:generate … --yes`, `content:verify … --yes` | Gọi Anthropic API, tốn tiền. Chạy trước không có `--yes` để in kế hoạch và ước tính chi phí, rồi đưa số đó cho chủ dự án. |
| `content:load` không có `--dry-run` | Ghi vào DB ở `NEXT_PUBLIC_SUPABASE_URL` trong `.env.local`. Nếu địa chỉ đó không phải `127.0.0.1`/`localhost` thì đó là DB trên mạng mà người học đang dùng. |
| `content:load --force` | Ghi đè những mục đã được sửa tay trong `/admin`. |

## Tệp do AI sinh

`content:generate` ghi ra tệp mới `content/<loại>/<cấp>-ai-NN.json`. `content:load` đọc **mọi** tệp
`.json` trong thư mục, nên tệp AI chưa xem cũng sẽ được nạp. Xem lại từng mục (kể cả tự giải từng
câu hỏi như trên), sửa, rồi đổi tên theo dãy số của cấp (`N3-13.json`) hoặc xoá tệp trước khi nạp.

## Nguồn và bản quyền

Nội dung theo CC BY-SA 4.0 (`content/LICENSE.md`). Chỉ dùng nội dung tự soạn hoặc dữ liệu mở đã ghi
nguồn ở đó. Không chép câu hỏi từ đề JLPT thật hay từ sách luyện thi; đề thi thử phải là đề tự soạn
theo cấu trúc JLPT.

## Commit

Một loại nội dung, một cấp mỗi commit, theo kiểu đã có:
`content: N2 grammar 41-70 (〜たところ … 〜に沿って)`, `content: N3 reading, 15 passages`.
Khi số lượng nội dung thay đổi, cập nhật các con số trong `docs/ROADMAP.md` (dòng "Nội dung") và
`content/README.md`.
