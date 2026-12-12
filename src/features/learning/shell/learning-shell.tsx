import Link from "next/link";
import { Suspense } from "react";
import { Brand } from "@/components/shared/brand";
import { Mascot } from "@/components/shared/mascot";
import { AccountActions } from "@/features/auth";
import { LearningContentTransition } from "./learning-content-transition";
import { LearningNav } from "./learning-nav";
import { LearningSidebarToggle } from "./learning-sidebar-toggle";

/**
 * Khung của khu học tập: thanh bên kính (màn rộng), thanh đầu kèm menu tài khoản, thanh điều hướng
 * cuộn ngang (màn hẹp) và chân trang.
 */
export function LearningShell({ children }: { children: React.ReactNode }) {
  return (
    <div
      className="learning-shell group/shell app-pastel-bg block lg:grid lg:grid-cols-[272px_minmax(0,1fr)] lg:transition-[grid-template-columns] lg:duration-200 lg:data-[sidebar=collapsed]:grid-cols-[84px_minmax(0,1fr)] lg:has-[.exam-page]:grid-cols-[minmax(0,1fr)]"
      data-testid="learning-shell"
    >
      <aside
        className="glass-card hidden rounded-card-xl lg:sticky lg:top-4 lg:my-4 lg:ml-4 lg:flex lg:h-[calc(100vh-32px)] lg:flex-col lg:gap-3.5 lg:overflow-y-auto lg:px-3.5 lg:py-5 lg:transition-[padding] lg:duration-200 lg:group-data-[sidebar=collapsed]/shell:items-center lg:group-data-[sidebar=collapsed]/shell:px-2.5 lg:group-data-[sidebar=collapsed]/shell:py-4 lg:group-has-[.exam-page]/shell:hidden"
        data-testid="learning-sidebar"
      >
        <div className="flex items-center justify-between gap-2 group-data-[sidebar=collapsed]/shell:flex-col group-data-[sidebar=collapsed]/shell:gap-2.5">
          <div className="min-w-0 pl-2 group-data-[sidebar=collapsed]/shell:flex group-data-[sidebar=collapsed]/shell:justify-center group-data-[sidebar=collapsed]/shell:pl-0 [&_.brand-logo-word]:group-data-[sidebar=collapsed]/shell:hidden">
            <Brand />
          </div>
          <LearningSidebarToggle />
        </div>
        <span className="px-2.5 text-[11px] font-extrabold tracking-[0.14em] text-text-muted group-data-[sidebar=collapsed]/shell:hidden">
          KHÔNG GIAN HỌC
        </span>
        <Suspense fallback={null}>
          <LearningNav layout="sidebar" />
        </Suspense>
        <div className="mt-auto grid gap-3 pt-2">
          <div className="grid gap-1 rounded-card-md border border-border-subtle bg-white/70 p-3.5 text-xs group-data-[sidebar=collapsed]/shell:hidden">
            <Mascot expression="happy" idSuffix="-side" className="mb-1 w-14" />
            <strong className="font-extrabold text-ink">Cứ bắt đầu từ một bước nhỏ.</strong>
            <p className="m-0 font-semibold text-text-muted">
              Mọi hành trình đều có điểm khởi đầu.
            </p>
          </div>
          <Link
            href="/"
            className="inline-flex min-h-11 items-center justify-center rounded-pill border border-border-subtle bg-white/80 px-3.5 text-xs font-extrabold text-text-muted no-underline transition-colors hover:border-indigo/40 hover:bg-white hover:text-indigo-deep"
            title="Về trang chủ"
            aria-label="Về trang chủ"
          >
            <span className="group-data-[sidebar=collapsed]/shell:hidden">← Về trang chủ</span>
            <span className="hidden group-data-[sidebar=collapsed]/shell:inline" aria-hidden="true">
              ←
            </span>
          </Link>
        </div>
      </aside>

      <div className="flex min-h-screen min-w-0 flex-1 flex-col" data-testid="learning-main">
        <header className="glass-card mx-4 mt-4 flex items-center justify-between gap-3 rounded-pill px-4 py-2 sm:mx-6 sm:px-5 max-[479px]:[&:has(.workspace-switcher)_.brand-logo-word]:hidden">
          <div className="lg:hidden">
            <Brand />
          </div>
          <span className="hidden text-xs font-extrabold tracking-[0.14em] text-text-muted lg:inline">
            KHÔNG GIAN HỌC
          </span>
          <Suspense fallback={null}>
            <AccountActions />
          </Suspense>
        </header>

        <div
          className="overflow-x-auto px-4 pt-3 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:hidden"
          data-testid="mobile-learning-nav"
        >
          <Suspense fallback={null}>
            <LearningNav layout="mobile" />
          </Suspense>
        </div>

        <Suspense fallback={<div className="learning-content inner-page" />}>
          <LearningContentTransition>{children}</LearningContentTransition>
        </Suspense>

        <footer className="learning-content mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle py-6 text-xs font-semibold text-text-muted">
          <span>© 2026 MasterEnglish · Học theo nhịp của bạn.</span>
          <nav className="flex flex-wrap gap-4" aria-label="Liên kết khu học tập">
            <Link href="/learn/vocabulary" className="hover:text-indigo">
              Từ vựng
            </Link>
            <Link href="/learn/toeic" className="hover:text-indigo">
              TOEIC
            </Link>
            <Link href="/" className="hover:text-indigo">
              Trang chủ
            </Link>
          </nav>
        </footer>
      </div>
    </div>
  );
}
