import type { Metadata } from "next";
import Link from "next/link";

import { LegalPage } from "@/components/legal/legal-page";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Chính sách quyền riêng tư",
  description: `${site.name} thu thập dữ liệu gì, dùng để làm gì, chia sẻ với ai và cách bạn xóa dữ liệu của mình.`,
  alternates: { canonical: "/privacy" },
};

function Contact() {
  if (site.contactEmail) {
    return (
      <p>
        Mọi câu hỏi về dữ liệu cá nhân, hãy viết cho chúng tôi qua <a href={`mailto:${site.contactEmail}`}>{site.contactEmail}</a>.
      </p>
    );
  }
  return <p>Mọi câu hỏi về dữ liệu cá nhân, hãy gửi qua nút Báo lỗi trên bất kỳ trang bài học nào; chúng tôi đọc tất cả.</p>;
}

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Chính sách quyền riêng tư"
      updated="15/12/2026"
      intro={`${site.name} là trang học tiếng Nhật miễn phí. Chúng tôi chỉ thu thập những gì cần để bạn học và theo dõi tiến độ, không bán dữ liệu, không chạy quảng cáo và không dùng công cụ phân tích hay theo dõi hành vi của bên thứ ba.`}
    >
      <h2>1. Dữ liệu chúng tôi lưu</h2>
      <ul>
        <li>
          <strong>Tài khoản:</strong> email, mật khẩu (chỉ lưu dạng băm, không ai đọc được), tên hiển thị. Nếu bạn đăng nhập bằng Google,
          chúng tôi nhận email và tên từ Google.
        </li>
        <li>
          <strong>Cài đặt học:</strong> cấp độ mục tiêu, số thẻ mới mỗi ngày, mục tiêu phút học, múi giờ, tốc độ đọc, bật hay tắt
          furigana.
        </li>
        <li>
          <strong>Tiến độ học:</strong> thẻ ôn tập và lịch sử ôn, bài đã học, điểm bài tập, bài thi thử và kết quả, kết quả trò
          chơi (sao, số ván), điểm kinh nghiệm và chuỗi ngày học.
        </li>
        <li>
          <strong>Hỏi AI:</strong> câu hỏi bạn gửi và câu trả lời, để bạn xem lại cuộc trò chuyện; cùng số lượt hỏi mỗi ngày để giới hạn
          lượt dùng.
        </li>
        <li>
          <strong>Báo lỗi nội dung:</strong> nội dung bạn báo và mục bị báo.
        </li>
      </ul>

      <h2>2. Cookie và bộ nhớ trình duyệt</h2>
      <p>
        Chúng tôi chỉ dùng cookie cần thiết để giữ bạn đăng nhập. Một vài tùy chọn hiển thị (giao diện sáng hay tối, bật tắt furigana,
        âm thanh trò chơi) và các từ bạn đã gặp trong trò chơi được lưu trong bộ nhớ của trình duyệt trên máy bạn và không gửi đi đâu. Không có cookie quảng cáo hay phân tích. Bước xác minh
        chống spam (mục 4) chỉ chạy trên trang đăng ký, đăng nhập và quên mật khẩu.
      </p>

      <h2>3. Chúng tôi dùng dữ liệu để làm gì</h2>
      <ul>
        <li>Cho bạn đăng nhập, lưu và đồng bộ tiến độ giữa các thiết bị.</li>
        <li>Lên lịch ôn tập, tính điểm thi thử, chuỗi ngày học.</li>
        <li>Trả lời câu hỏi khi bạn dùng tính năng Hỏi AI.</li>
        <li>Sửa lỗi nội dung theo báo cáo của người học.</li>
        <li>Gửi email cần thiết cho tài khoản, như xác nhận đăng ký hay đặt lại mật khẩu. Chúng tôi không gửi email quảng cáo.</li>
      </ul>

      <h2>4. Bên xử lý dữ liệu</h2>
      <ul>
        <li>
          <strong>Supabase</strong> lưu cơ sở dữ liệu và xử lý đăng nhập.
        </li>
        <li>
          <strong>Nhà cung cấp hosting</strong> chạy trang web và có thể ghi nhật ký truy cập kỹ thuật (địa chỉ IP, trình duyệt) để vận
          hành và chống tấn công.
        </li>
        <li>
          <strong>Anthropic</strong> (mô hình Claude) nhận câu hỏi của bạn trong tính năng Hỏi AI, kèm nội dung bài học bạn đang xem và
          các câu hỏi trước trong cùng cuộc trò chuyện, để soạn câu trả lời. Chúng tôi không gửi email hay tên của bạn. Đừng viết thông tin
          cá nhân vào câu hỏi.
        </li>
        <li>
          <strong>Bộ đọc giọng nói</strong> của trình duyệt hay hệ điều hành đọc câu tiếng Nhật; tùy thiết bị, giọng đọc có thể chạy trên
          máy chủ của hãng làm trình duyệt.
        </li>
        <li>
          <strong>Cloudflare Turnstile</strong> kiểm tra trình duyệt khi bạn đăng ký, đăng nhập hay xin đặt lại mật khẩu, để chặn bot tạo
          tài khoản rác. Việc kiểm tra cần địa chỉ IP và một số thông tin kỹ thuật của trình duyệt và thiết bị; Cloudflare không dùng chúng
          để quảng cáo.
        </li>
        <li>
          <strong>Sentry</strong> nhận báo cáo lỗi kỹ thuật khi trang gặp sự cố, để chúng tôi tìm và sửa lỗi: thông báo lỗi, đường dẫn
          trang (bỏ phần tham số), loại trình duyệt và hệ điều hành, các thao tác ngay trước lỗi như trang đã mở hay nút đã bấm. Báo cáo
          không chứa email, tên, nội dung bạn gõ hay cookie, và chúng tôi tắt việc lưu địa chỉ IP.
        </li>
      </ul>
      <p>Chúng tôi không bán hay cho thuê dữ liệu của bạn, và chỉ cung cấp cho cơ quan nhà nước khi pháp luật bắt buộc.</p>

      <h2>5. Thời gian lưu và xóa dữ liệu</h2>
      <p>
        Dữ liệu được giữ khi tài khoản còn hoạt động. Bạn có thể xóa từng cuộc trò chuyện Hỏi AI bất cứ lúc nào, và xóa toàn bộ tài khoản
        trong <Link href="/settings">Cài đặt</Link>. Khi xóa tài khoản, hồ sơ, tiến độ học, lịch sử Hỏi AI và bài thi thử bị xóa ngay; các
        báo lỗi bạn đã gửi được giữ lại nhưng không còn gắn với bạn. Bản sao lưu cơ sở dữ liệu tự hết hạn theo chu kỳ của nhà cung cấp.
      </p>

      <h2>6. Quyền của bạn</h2>
      <p>
        Bạn có quyền xem, sửa và xóa dữ liệu của mình, rút lại sự đồng ý bằng cách xóa tài khoản, và yêu cầu chúng tôi cung cấp bản sao dữ
        liệu. Hầu hết thao tác bạn tự làm được trong Cài đặt; với yêu cầu khác, hãy liên hệ theo mục 8.
      </p>

      <h2>7. Trẻ em</h2>
      <p>Nếu bạn dưới 16 tuổi, hãy dùng {site.name} khi có sự đồng ý của cha mẹ hoặc người giám hộ.</p>

      <h2>8. Liên hệ và thay đổi</h2>
      <Contact />
      <p>Khi chính sách này thay đổi, ngày cập nhật ở đầu trang sẽ đổi theo; thay đổi lớn sẽ được thông báo trên trang.</p>
    </LegalPage>
  );
}
