import Link from "next/link";
import { Suspense } from "react";
import { Brand } from "@/components/shared/brand";
import { Mascot } from "@/components/shared/mascot";
import { AccountActions } from "@/features/auth";
import { LearningContentTransition } from "./learning-content-transition";
import { LearningNav } from "./learning-nav";
import { LearningSidebarToggle } from "./learning-sidebar-toggle";
import "../styles/learning.css";

/**
 * Khung của khu học tập: thanh bên kính (màn rộng), thanh đầu kèm menu tài khoản, thanh điều hướng
 * cuộn ngang (màn hẹp) và chân trang.
 */
export function LearningShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="learning-shell app-pastel-bg" data-testid="learning-shell">
      <aside className="learning-sidebar glass-card" data-testid="learning-sidebar">
        <div className="learning-sidebar-head">
          <Brand />
          <LearningSidebarToggle />
        </div>
        <span className="sidebar-caption">KHÔNG GIAN HỌC</span>
        <Suspense fallback={null}>
          <LearningNav />
        </Suspense>
        <div className="sidebar-bottom">
          <div className="sidebar-note">
            <Mascot
              expression="happy"
              idSuffix="-side"
              className="side-mascot"
            />
            <strong>Cứ bắt đầu từ một bước nhỏ.</strong>
            <p>Mọi hành trình đều có điểm khởi đầu.</p>
          </div>
          <Link href="/" className="back-home" title="Về trang chủ" aria-label="Về trang chủ">
            <span className="back-home-label">← Về trang chủ</span>
            <span className="back-home-icon" aria-hidden="true">←</span>
          </Link>
        </div>
      </aside>

      <div className="learning-main" data-testid="learning-main">
        <header className="learning-topbar glass-card">
          <div className="mobile-brand">
            <Brand />
          </div>
          <span className="topbar-label">KHÔNG GIAN HỌC</span>
          <Suspense fallback={null}>
            <AccountActions />
          </Suspense>
        </header>

        <div className="mobile-learning-nav" data-testid="mobile-learning-nav">
          <Suspense fallback={null}>
            <LearningNav />
          </Suspense>
        </div>

        <Suspense fallback={<div className="learning-content inner-page" />}>
          <LearningContentTransition>{children}</LearningContentTransition>
        </Suspense>

        <footer className="learning-footer">
          <span>© 2026 MasterEnglish · Học theo nhịp của bạn.</span>
          <nav aria-label="Liên kết khu học tập">
            <Link href="/learn/vocabulary">Từ vựng</Link>
            <Link href="/learn/toeic">TOEIC</Link>
            <Link href="/">Trang chủ</Link>
          </nav>
        </footer>
      </div>
    </div>
  );
}
