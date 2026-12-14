"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useRef } from "react";
import { BrandLogo } from "@/components/shared/brand";
import { Mascot } from "@/components/shared/mascot";
import { RouteTransition } from "@/components/shared/route-transition";
import { useSlidingIndicator } from "@/hooks/use-sliding-indicator";
import { cn } from "@/lib/cn";
import type { AuthMode } from "../session/model/auth.model";
import { AuthStage } from "./auth-stage";

const copy: Record<
  AuthMode,
  { eyebrow: string; title: string; description: string }
> = {
  login: {
    eyebrow: "CHÀO MỪNG TRỞ LẠI",
    title: "Tiếp tục nhịp học của bạn.",
    description:
      "Đăng nhập để quay lại lộ trình, bài luyện và những điều bạn đang chinh phục.",
  },
  register: {
    eyebrow: "BẮT ĐẦU TỪ HÔM NAY",
    title: "Bắt đầu hành trình của riêng bạn.",
    description:
      "Một không gian cho tiếng Anh, một nhịp học dành riêng cho bạn.",
  },
  forgot: {
    eyebrow: "KHÔI PHỤC TÀI KHOẢN",
    title: "Mình cùng bắt đầu lại nhé.",
    description:
      "Xác minh email bằng mã OTP, rồi chọn một mật khẩu mới để quay lại nhịp học của bạn.",
  },
};

export interface AuthLayoutProps {
  children: React.ReactNode;
}

/** Thứ tự các trang để biết chiều trượt: đăng nhập, đăng ký, quên mật khẩu. */
const MODE_ORDER: Record<AuthMode, number> = {
  login: 0,
  register: 1,
  forgot: 2,
};

function modeFromPath(pathname: string): AuthMode {
  if (pathname.startsWith("/register")) return "register";
  if (pathname.startsWith("/forgot-password")) return "forgot";
  return "login";
}

/**
 * Khung của ba trang tài khoản, đặt ở layout nên không bị dựng lại khi đổi trang.
 * Chế độ lấy từ đường dẫn; thanh tab có khối nền trượt, tiêu đề và form trượt vào theo chiều chuyển trang.
 */
export function AuthLayout({ children }: AuthLayoutProps) {
  const mode = modeFromPath(usePathname());
  const tabsRef = useRef<HTMLElement>(null);
  const indicatorRef = useRef<HTMLSpanElement>(null);
  useSlidingIndicator(tabsRef, indicatorRef, mode);
  const searchParams = useSearchParams();
  const redirectParam = searchParams.get("redirect");
  const querySuffix = redirectParam
    ? `?redirect=${encodeURIComponent(redirectParam)}`
    : "";
  const current = copy[mode];

  return (
    <div
      className="app-pastel-bg grid min-h-screen grid-cols-1 min-[960px]:grid-cols-[minmax(380px,1fr)_minmax(460px,1.05fr)]"
      data-testid="auth-shell"
    >
      <AuthStage mode={mode} />

      <main className="mx-auto flex w-full max-w-[600px] flex-col justify-center gap-5 px-4 py-8 sm:px-8">
        <Link
          href="/"
          className="rounded-pill text-text-muted hover:text-indigo-deep inline-flex min-h-11 items-center self-start px-2 text-sm font-extrabold no-underline transition-colors"
        >
          ← Về trang chủ
        </Link>

        <section
          className={cn(
            "glass-card rounded-card-xl relative mx-auto grid w-full gap-5 p-6 sm:p-8",
            mode === "register" ? "max-w-[540px]" : "max-w-[480px]"
          )}
          data-testid="auth-card"
        >
          <div className="flex items-center justify-between gap-3">
            <Link
              href="/"
              className="brand inline-flex items-center no-underline"
              aria-label="masterenglish, về trang chủ"
            >
              <BrandLogo />
            </Link>
            <Mascot
              expression={
                mode === "register"
                  ? "celebrating"
                  : mode === "forgot"
                    ? "thinking"
                    : "happy"
              }
              idSuffix="-card"
              className="w-12 shrink-0 min-[960px]:hidden"
            />
          </div>

          <RouteTransition transitionKey={mode} order={MODE_ORDER[mode]}>
            <div className="grid gap-1.5">
              <span className="section-kicker">{current.eyebrow}</span>
              <h1 className="font-display text-ink m-0 text-[clamp(1.6rem,3vw,2.1rem)] leading-[1.15] font-black">
                {current.title}
              </h1>
              <p className="text-text-muted m-0 text-sm leading-relaxed font-semibold">
                {current.description}
              </p>
            </div>
          </RouteTransition>

          {mode !== "forgot" && (
            <nav
              ref={tabsRef}
              className="group rounded-pill relative mt-1 grid grid-cols-2 gap-1 bg-[rgba(222,219,253,0.6)] p-1"
              aria-label="Điều hướng tài khoản"
            >
              <span
                ref={indicatorRef}
                className="slide-indicator rounded-pill bg-indigo shadow-[0_8px_18px_-8px_var(--indigo-glow)]"
                data-slot="slide-indicator"
                aria-hidden="true"
              />
              <Link
                href={`/login${querySuffix}`}
                className={cn(
                  "rounded-pill relative z-[1] grid min-h-11 place-items-center text-sm font-extrabold no-underline transition-[background-color,color] duration-200",
                  mode === "login"
                    ? "bg-indigo text-white shadow-[0_8px_18px_-8px_var(--indigo-glow)] group-data-[slide=on]:bg-transparent group-data-[slide=on]:shadow-none"
                    : "text-ink hover:bg-white/70"
                )}
                aria-current={mode === "login" ? "page" : undefined}
              >
                Đăng nhập
              </Link>
              <Link
                href={`/register${querySuffix}`}
                className={cn(
                  "rounded-pill relative z-[1] grid min-h-11 place-items-center text-sm font-extrabold no-underline transition-[background-color,color] duration-200",
                  mode === "register"
                    ? "bg-indigo text-white shadow-[0_8px_18px_-8px_var(--indigo-glow)] group-data-[slide=on]:bg-transparent group-data-[slide=on]:shadow-none"
                    : "text-ink hover:bg-white/70"
                )}
                aria-current={mode === "register" ? "page" : undefined}
              >
                Tạo tài khoản
              </Link>
            </nav>
          )}

          <RouteTransition transitionKey={mode} order={MODE_ORDER[mode]}>
            <div className="grid gap-5">
              {children}

              <p className="text-text-muted m-0 pt-1 text-center text-sm font-semibold">
                {mode === "login" ? (
                  <>
                    Chưa có tài khoản?{" "}
                    <Link
                      href={`/register${querySuffix}`}
                      className="text-indigo inline-flex min-h-11 items-center font-extrabold hover:underline"
                    >
                      Bắt đầu tại đây
                    </Link>
                  </>
                ) : mode === "register" ? (
                  <>
                    Đã có tài khoản?{" "}
                    <Link
                      href={`/login${querySuffix}`}
                      className="text-indigo inline-flex min-h-11 items-center font-extrabold hover:underline"
                    >
                      Đăng nhập
                    </Link>
                  </>
                ) : (
                  <Link
                    href={`/login${querySuffix}`}
                    className="text-indigo inline-flex min-h-11 items-center font-extrabold hover:underline"
                  >
                    ← Quay lại đăng nhập
                  </Link>
                )}
              </p>
            </div>
          </RouteTransition>
        </section>

        <p className="text-text-muted m-0 text-center text-[13px] font-semibold">
          © 2026 MasterEnglish · Học theo nhịp của bạn.
        </p>
      </main>
    </div>
  );
}
