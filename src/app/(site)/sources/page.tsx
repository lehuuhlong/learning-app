import type { Metadata } from "next";
import Link from "next/link";

import { LegalPage } from "@/components/legal/legal-page";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Nguồn dữ liệu và giấy phép",
  description: `Các bộ dữ liệu mở ${site.name} sử dụng (JMdict, KANJIDIC2, KanjiVG, danh sách kanji và từ vựng JLPT của Jonathan Waller), giấy phép của chúng và cách nội dung tiếng Việt được soạn.`,
  alternates: { canonical: "/sources" },
};

function Source({
  name,
  use,
  owner,
  license,
  links,
  notice,
}: {
  name: string;
  use: string;
  owner: string;
  license: string;
  links: { href: string; label: string }[];
  notice?: string;
}) {
  return (
    <section className="grid gap-2 rounded-2xl border p-5">
      <h3 className="!mt-0 text-lg">{name}</h3>
      <p>{use}</p>
      <dl className="grid gap-x-4 gap-y-1 text-sm sm:grid-cols-[8rem_1fr]">
        <dt className="text-muted-foreground">Chủ sở hữu</dt>
        <dd>{owner}</dd>
        <dt className="text-muted-foreground">Giấy phép</dt>
        <dd>{license}</dd>
        <dt className="text-muted-foreground">Liên kết</dt>
        <dd className="flex flex-wrap gap-x-4">
          {links.map((l) => (
            <a key={l.href} href={l.href} rel="noopener" target="_blank">
              {l.label}
            </a>
          ))}
        </dd>
      </dl>
      {notice && (
        <p lang="en" className="rounded-lg bg-muted/50 p-3 text-sm text-muted-foreground">
          {notice}
        </p>
      )}
    </section>
  );
}

export default function SourcesPage() {
  return (
    <LegalPage
      title="Nguồn dữ liệu và giấy phép"
      updated="14/12/2026"
      intro={`${site.name} đứng trên vai những dự án dữ liệu mở. Trang này ghi rõ chúng tôi dùng gì, của ai và theo giấy phép nào.`}
    >
      <h2>Dữ liệu mở</h2>
      <p>
        Dữ liệu được lấy qua gói <a href="https://www.npmjs.com/package/@johnmorrisdotca/jisho" rel="noopener" target="_blank">@johnmorrisdotca/jisho</a>{" "}
        (mã nguồn MIT), gói kèm từng bộ dữ liệu với giấy phép gốc của nó. Những người và tổ chức nêu dưới đây không xem xét hay bảo
        trợ {site.name}.
      </p>

      <Source
        name="KANJIDIC2"
        use="Âm On, âm Kun, nghĩa tiếng Anh, số nét, cấp lớp và thứ hạng tần suất của kanji."
        owner="Electronic Dictionary Research and Development Group (EDRDG)"
        license="Creative Commons Attribution-ShareAlike 4.0 (CC BY-SA 4.0) và các điều kiện của EDRDG"
        links={[
          { href: "https://www.edrdg.org/wiki/index.php/KANJIDIC_Project", label: "Dự án KANJIDIC" },
          { href: "https://www.edrdg.org/edrdg/licence.html", label: "Giấy phép EDRDG" },
          { href: "https://creativecommons.org/licenses/by-sa/4.0/", label: "CC BY-SA 4.0" },
        ]}
        notice="Kanji data from KANJIDIC2, the property of the Electronic Dictionary Research and Development Group, used under the Group's licence (https://www.edrdg.org/edrdg/licence.html)."
      />
      <Source
        name="JMdict"
        use="Danh sách từ thông dụng, cách viết, cách đọc và nghĩa tiếng Anh dùng để đối chiếu khi soạn nghĩa tiếng Việt."
        owner="Electronic Dictionary Research and Development Group (EDRDG)"
        license="Creative Commons Attribution-ShareAlike 4.0 (CC BY-SA 4.0) và các điều kiện của EDRDG"
        links={[
          { href: "https://www.edrdg.org/wiki/index.php/JMdict-EDICT_Dictionary_Project", label: "Dự án JMdict" },
          { href: "https://www.edrdg.org/edrdg/licence.html", label: "Giấy phép EDRDG" },
        ]}
        notice="Words from JMdict, the property of the Electronic Dictionary Research and Development Group, used under the Group's licence (https://www.edrdg.org/edrdg/licence.html)."
      />
      <Source
        name="KanjiVG"
        use="Đường nét và thứ tự viết của từng chữ kanji trong phần luyện viết."
        owner="Ulrich Apel và những người đóng góp"
        license="Creative Commons Attribution-ShareAlike 3.0 (CC BY-SA 3.0)"
        links={[
          { href: "http://kanjivg.tagaini.net", label: "kanjivg.tagaini.net" },
          { href: "https://creativecommons.org/licenses/by-sa/3.0/", label: "CC BY-SA 3.0" },
        ]}
        notice="Stroke order from KanjiVG (Ulrich Apel and contributors, CC BY-SA 3.0, http://kanjivg.tagaini.net)."
      />
      <Source
        name="Danh sách kanji và từ vựng JLPT của Jonathan Waller"
        use="Phân cấp N5 đến N1 cho kanji và từ vựng. Kỳ thi JLPT không công bố danh sách chính thức từ năm 2010, nên mọi danh sách theo cấp đều là bản dựng lại."
        owner="Jonathan Waller, JLPT Resources"
        license="Creative Commons “BY” (tác giả không nêu phiên bản)"
        links={[{ href: "http://www.tanos.co.uk/jlpt/", label: "tanos.co.uk/jlpt" }]}
        notice="JLPT levels from Jonathan Waller's JLPT Resources (http://www.tanos.co.uk/jlpt/), CC BY."
      />
      <Source
        name="open-anki-jlpt-decks"
        use="Bản sao danh sách từ vựng JLPT của Jonathan Waller dưới dạng CSV, dùng để lấy danh sách từ theo cấp. Cách đọc và nghĩa tiếng Anh được đối chiếu lại với JMdict."
        owner="Jamie Sinclair; dữ liệu gốc từ dự án jlpt-anki-decks của chyyran"
        license="MIT (mã nguồn); dữ liệu danh sách theo giấy phép CC BY của Jonathan Waller"
        links={[
          { href: "https://github.com/jamsinclair/open-anki-jlpt-decks", label: "github.com/jamsinclair/open-anki-jlpt-decks" },
          { href: "https://github.com/chyyran/jlpt-anki-decks", label: "github.com/chyyran/jlpt-anki-decks" },
        ]}
      />

      <h2>Giấy phép của dữ liệu dẫn xuất</h2>
      <p>
        Phần dữ liệu {site.name} rút ra từ KANJIDIC2 và JMdict (âm đọc, nghĩa tiếng Anh, danh sách từ) được chia sẻ lại theo CC BY-SA
        4.0; phần rút ra từ KanjiVG theo CC BY-SA 3.0. Các mục từ vựng và kanji kèm lớp tiếng Việt vì vậy cũng theo CC BY-SA 4.0: bạn
        được dùng lại, kể cả cho mục đích thương mại, miễn là ghi nguồn và chia sẻ theo cùng giấy phép.
      </p>

      <h2>Nội dung tiếng Việt</h2>
      <p>
        Nghĩa tiếng Việt, âm Hán Việt, mẹo nhớ, câu ví dụ, bài ngữ pháp, bài đọc, bài nghe và đề thi thử do {site.name} biên soạn với
        sự hỗ trợ của mô hình AI Claude (Anthropic). Mỗi mục đều qua bộ kiểm tra tự động (furigana, cách đọc khớp chữ viết, số âm Hán
        Việt, đáp án hợp lệ…) trước khi đăng; mục không đạt bị ẩn cho tới khi được sửa. Nếu bạn thấy chỗ sai, hãy bấm{" "}
        <strong>Báo lỗi</strong> trên trang đó.
      </p>
      <p>
        Toàn bộ nội dung học này cũng được chia sẻ theo{" "}
        <a href="https://creativecommons.org/licenses/by-sa/4.0/" rel="noopener noreferrer" target="_blank">
          CC BY-SA 4.0
        </a>
        . Mã nguồn của {site.name} theo giấy phép MIT.
      </p>
      <p>
        Đề thi thử được soạn theo cấu trúc đề JLPT hiện hành nhưng không phải đề thi thật, và {site.name} không liên quan tới Japan
        Foundation hay Japan Educational Exchanges and Services, đơn vị tổ chức kỳ thi.
      </p>

      <h2>Hình ảnh</h2>
      <p>
        Ảnh tháp Yasaka ở Kyoto trên trang đăng nhập và đăng ký là của Roméo A., đăng trên{" "}
        <a href="https://unsplash.com/photos/pagoda-on-narrow-street-in-kyoto-SlIl9eZjWUc">Unsplash</a> theo giấy phép
        Unsplash.
      </p>

      <h2>Phần mềm</h2>
      <p>
        {site.name} được xây dựng bằng phần mềm mã nguồn mở, trong đó có Next.js, React, Supabase, ts-fsrs (thuật toán ôn tập FSRS),
        WanaKana và kuromoji.js (tách từ khi soạn bài đọc). Phông chữ Be Vietnam Pro và Noto Sans JP theo giấy phép SIL Open Font
        License. Âm thanh đọc tiếng Nhật do bộ đọc giọng nói có sẵn trên thiết bị của bạn tạo ra.
      </p>
      <p>
        Xem thêm <Link href="/terms">Điều khoản sử dụng</Link> và <Link href="/privacy">Chính sách quyền riêng tư</Link>.
      </p>
    </LegalPage>
  );
}
