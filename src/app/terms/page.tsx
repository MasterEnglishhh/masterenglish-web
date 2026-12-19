import type { Metadata } from "next";
import Link from "next/link";
import { BrandLogo } from "@/components/shared/brand";

export const metadata: Metadata = {
  title: "Điều khoản sử dụng",
  description:
    "Các điều khoản cơ bản khi sử dụng nền tảng học tiếng Anh và luyện thi TOEIC MasterEnglish.",
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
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
            Điều khoản sử dụng
          </h1>
          <p className="mt-2 text-sm text-[var(--text-muted)]">
            Cập nhật lần cuối: 06/12/2026
          </p>

          <div className="mt-8 space-y-6 text-base leading-relaxed text-[var(--ink)]">
            <section>
              <h2 className="text-lg font-bold text-[var(--indigo-deep)]">
                1. Phạm vi dịch vụ
              </h2>
              <p className="mt-2 text-[var(--text-muted)]">
                MasterEnglish là nền tảng học từ vựng, ngữ pháp và luyện tập
                TOEIC Nghe – Đọc miễn phí phục vụ mục đích học tập cá nhân.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-bold text-[var(--indigo-deep)]">
                2. Trách nhiệm tài khoản
              </h2>
              <p className="mt-2 text-[var(--text-muted)]">
                Bạn chịu trách nhiệm bảo mật thông tin đăng nhập và sử dụng địa
                chỉ email hợp lệ thuộc quyền sở hữu của mình khi tạo tài khoản.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-bold text-[var(--indigo-deep)]">
                3. Hành vi không được phép
              </h2>
              <p className="mt-2 text-[var(--text-muted)]">
                Không sử dụng công cụ tự động gửi yêu cầu hàng loạt, cố tình
                vượt giới hạn tốc độ (rate limit), khai thác lỗ hổng hoặc thu
                thập dữ liệu trái phép từ hệ thống. Các hành vi vi phạm có thể
                bị tạm khóa quyền truy cập.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-bold text-[var(--indigo-deep)]">
                4. Thay đổi và cập nhật
              </h2>
              <p className="mt-2 text-[var(--text-muted)]">
                Nội dung bài học, tính năng và điều khoản có thể được cập nhật
                theo lộ trình phát triển sản phẩm để cải thiện trải nghiệm học
                tập.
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
          <Link href="/privacy" className="hover:text-[var(--indigo-deep)]">
            Chính sách bảo mật
          </Link>
          <Link href="/terms" className="text-[var(--indigo-deep)]">
            Điều khoản sử dụng
          </Link>
        </nav>
      </footer>
    </div>
  );
}
