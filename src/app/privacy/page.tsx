import type { Metadata } from "next";
import Link from "next/link";
import { BrandLogo } from "@/components/shared/brand";

export const metadata: Metadata = {
  title: "Chính sách bảo mật",
  description:
    "Cách MasterEnglish thu thập, sử dụng và bảo vệ dữ liệu tài khoản cùng tiến độ học tập của bạn.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top_right,var(--lavender-wash),transparent_55%),radial-gradient(circle_at_bottom_left,var(--mint),transparent_45%),var(--paper)] text-[var(--ink)]">
      <header className="border-b border-[var(--lavender-line)] bg-[var(--glass-bg-strong)] backdrop-blur-md">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-6 py-4">
          <Link href="/" aria-label="MasterEnglish, về trang chủ">
            <BrandLogo />
          </Link>
          <Link
            href="/"
            className="text-sm font-bold text-[var(--indigo-deep)] hover:text-[var(--indigo-hover)] hover:underline"
          >
            Về trang chủ
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-6 py-12">
        <article className="rounded-[var(--radius-lg)] border border-[var(--glass-line)] bg-[var(--glass-bg)] p-6 shadow-[var(--glass-shadow)] backdrop-blur-md sm:p-10">
          <h1 className="font-serif text-3xl font-bold tracking-tight sm:text-4xl">
            Chính sách bảo mật
          </h1>
          <p className="mt-2 text-sm text-[var(--text-muted)]">
            Cập nhật lần cuối: 06/12/2026
          </p>

          <div className="mt-8 space-y-6 text-base leading-relaxed text-[var(--ink)]">
            <section>
              <h2 className="text-lg font-bold text-[var(--indigo-deep)]">
                1. Dữ liệu chúng tôi thu thập
              </h2>
              <p className="mt-2 text-[var(--text-muted)]">
                Khi bạn đăng ký và sử dụng MasterEnglish, hệ thống lưu trữ địa
                chỉ email, họ tên hiển thị, mật khẩu ở dạng đã băm một chiều
                cùng tiến độ học từ vựng, ngữ pháp, kết quả bài luyện TOEIC và
                các câu hỏi bạn gửi tới AI Tutor (nếu tính năng được bật).
              </p>
            </section>

            <section>
              <h2 className="text-lg font-bold text-[var(--indigo-deep)]">
                2. Mục đích sử dụng dữ liệu
              </h2>
              <p className="mt-2 text-[var(--text-muted)]">
                Dữ liệu được dùng để xác thực tài khoản, gửi mã OTP đăng ký hoặc
                khôi phục mật khẩu, xếp lịch ôn tập ngắt quãng (SRS), lưu sổ lỗi
                sai và hiển thị tiến độ học tập của riêng bạn. Chúng tôi không
                bán hay chia sẻ dữ liệu cá nhân cho bên thứ ba phục vụ quảng
                cáo.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-bold text-[var(--indigo-deep)]">
                3. Bảo mật phiên đăng nhập
              </h2>
              <p className="mt-2 text-[var(--text-muted)]">
                Phiên đăng nhập sử dụng cookie bảo mật <code>HttpOnly</code>,{" "}
                <code>Secure</code> kết hợp kiểm tra CSRF. Mật khẩu được kiểm
                tra độ an toàn và không lưu dưới dạng văn bản thuần.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-bold text-[var(--indigo-deep)]">
                4. Quyền của người dùng
              </h2>
              <p className="mt-2 text-[var(--text-muted)]">
                Bạn có thể cập nhật thông tin cá nhân, đổi mật khẩu hoặc tắt
                thông báo trong mục Tài khoản. Khi cần hỗ trợ xóa tài khoản hoặc
                xuất dữ liệu, vui lòng liên hệ quản trị viên của hệ thống.
              </p>
            </section>
          </div>
        </article>
      </main>
      <footer className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-4 px-6 pb-10 text-sm text-[var(--text-muted)]">
        <span>© 2026 MasterEnglish</span>
        <nav aria-label="Liên kết pháp lý" className="flex gap-5 font-semibold">
          <Link href="/" className="hover:text-[var(--indigo-deep)]">
            Trang chủ
          </Link>
          <Link href="/privacy" className="text-[var(--indigo-deep)]">
            Chính sách bảo mật
          </Link>
          <Link href="/terms" className="hover:text-[var(--indigo-deep)]">
            Điều khoản sử dụng
          </Link>
        </nav>
      </footer>
    </div>
  );
}
