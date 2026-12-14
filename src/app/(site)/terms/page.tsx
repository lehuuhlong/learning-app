import type { Metadata } from "next";
import Link from "next/link";

import { LegalPage } from "@/components/legal/legal-page";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Điều khoản sử dụng",
  description: `Điều khoản khi dùng ${site.name}, trang học tiếng Nhật và luyện thi JLPT miễn phí.`,
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return (
    <LegalPage
      title="Điều khoản sử dụng"
      updated="14/12/2026"
      intro={`Khi dùng ${site.name}, bạn đồng ý với các điều khoản dưới đây. Chúng tôi viết ngắn gọn để bạn đọc hết được.`}
    >
      <h2>1. Dịch vụ</h2>
      <p>
        {site.name} là trang học tiếng Nhật miễn phí cho người Việt: từ vựng, kanji, ngữ pháp, đọc hiểu, nghe hiểu, đề thi thử và trợ lý
        Hỏi AI. Chúng tôi có thể thêm, đổi hoặc ngừng một tính năng, và sẽ cố gắng báo trước khi thay đổi ảnh hưởng tới dữ liệu học của bạn.
      </p>

      <h2>2. Tài khoản</h2>
      <ul>
        <li>Mỗi người một tài khoản. Hãy dùng email thật của bạn và giữ mật khẩu cẩn thận.</li>
        <li>Bạn chịu trách nhiệm về hoạt động trong tài khoản của mình.</li>
        <li>Bạn có thể xóa tài khoản bất cứ lúc nào trong Cài đặt.</li>
      </ul>

      <h2>3. Sử dụng hợp lý</h2>
      <p>Bạn không được:</p>
      <ul>
        <li>tấn công, dò lỗ hổng hay làm quá tải hệ thống, hoặc truy cập dữ liệu của người khác;</li>
        <li>tải hàng loạt nội dung bằng công cụ tự động thay vì dùng các nguồn dữ liệu mở ghi ở trang Nguồn dữ liệu;</li>
        <li>dùng Hỏi AI cho việc không liên quan tới học tiếng Nhật, hay để tạo nội dung trái pháp luật, gây hại hoặc xúc phạm;</li>
        <li>gửi báo lỗi có nội dung quấy rối hay quảng cáo.</li>
      </ul>
      <p>Chúng tôi có thể tạm khóa tài khoản vi phạm các điều trên.</p>

      <h2>4. Nội dung học và Hỏi AI</h2>
      <p>
        Nội dung tiếng Việt được soạn với sự hỗ trợ của AI và kiểm tra tự động trước khi đăng, nhưng vẫn có thể còn sai sót. Câu trả lời
        của Hỏi AI cũng có thể sai. Hãy đối chiếu với giáo trình hay từ điển khi cần chắc chắn, và bấm Báo lỗi khi thấy chỗ chưa đúng.
      </p>
      <p>
        Đề thi thử mô phỏng cấu trúc và cách chấm điểm của JLPT để bạn luyện tập. Điểm số chỉ để tham khảo, không dự báo kết quả thi thật.
        {site.name} không liên quan tới Japan Foundation hay Japan Educational Exchanges and Services.
      </p>

      <h2>5. Quyền với nội dung</h2>
      <p>
        Dữ liệu từ điển, kanji và nét viết đến từ các dự án dữ liệu mở và theo giấy phép của chúng, xem{" "}
        <Link href="/sources">Nguồn dữ liệu và giấy phép</Link>. Phần nội dung còn lại (bài ngữ pháp, bài đọc, bài nghe, đề thi thử, giao
        diện) thuộc về {site.name}; bạn được dùng cho việc học của mình và chia sẻ đường liên kết, nhưng không sao chép hàng loạt để đăng lại.
      </p>
      <p>Báo lỗi bạn gửi được dùng để sửa nội dung; bạn đồng ý để chúng tôi dùng góp ý đó mà không cần ghi tên.</p>

      <h2>6. Giới hạn trách nhiệm</h2>
      <p>
        Dịch vụ được cung cấp miễn phí và &ldquo;như hiện có&rdquo;. Trong phạm vi pháp luật cho phép, chúng tôi không chịu trách nhiệm cho
        thiệt hại phát sinh từ việc dùng hay không dùng được {site.name}, kể cả mất dữ liệu học, dù chúng tôi luôn cố gắng giữ dữ liệu an
        toàn.
      </p>

      <h2>7. Thay đổi và luật áp dụng</h2>
      <p>
        Khi điều khoản thay đổi, ngày cập nhật ở đầu trang sẽ đổi theo; tiếp tục dùng sau đó nghĩa là bạn đồng ý với bản mới. Điều khoản này
        theo pháp luật Việt Nam. Về dữ liệu cá nhân, xem <Link href="/privacy">Chính sách quyền riêng tư</Link>.
      </p>
    </LegalPage>
  );
}
