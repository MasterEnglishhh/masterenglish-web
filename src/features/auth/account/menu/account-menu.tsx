"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/overlays/dropdown-menu";
import { cn } from "@/lib/cn";
import type { AuthUser } from "../../session/model/auth.model";
import { useAccountMenu } from "./use-account-menu";
import { WorkspaceSwitcher } from "./workspace-switcher";

function displayName(user: AuthUser) {
  return (
    user.displayName ||
    [user.firstName, user.lastName].filter(Boolean).join(" ") ||
    user.email
  );
}

function roleOf(user: AuthUser) {
  if (user.roles.includes("SYSTEM_ADMIN")) {
    return { variant: "danger" as const, label: "Quản trị viên" };
  }
  if (user.roles.includes("CONTENT_ADMIN")) {
    return { variant: "lime" as const, label: "Giảng viên" };
  }
  return { variant: "indigo" as const, label: "Học viên" };
}

/** Menu tài khoản dạng thả xuống dùng Radix DropdownMenu. */
export function AccountMenu() {
  const pathname = usePathname();
  const {
    user,
    isLoading,
    open,
    setOpen,
    close,
    triggerRef,
    isSigningOut,
    logoutError,
    handleLogout,
  } = useAccountMenu();

  // Chiếm chỗ vô hình trong lúc tải phiên để thanh đầu trang không xô lệch.
  if (isLoading) {
    return (
      <span
        className="invisible inline-block h-11 w-11 shrink-0"
        aria-hidden="true"
      />
    );
  }
  if (!user) {
    return (
      <Link
        className={buttonVariants({ variant: "ghost", size: "sm" })}
        href="/login"
      >
        Đăng nhập
      </Link>
    );
  }

  const name = displayName(user);
  const role = roleOf(user);
  const isAdmin = user.roles.some(
    (r) => r === "SYSTEM_ADMIN" || r === "CONTENT_ADMIN"
  );
  const inAdmin = pathname === "/admin" || pathname.startsWith("/admin/");
  const inLearning = pathname === "/learn" || pathname.startsWith("/learn/");
  const accountHref =
    isAdmin && (inAdmin || !user.roles.includes("LEARNER"))
      ? "/admin/account"
      : "/learn/account";

  return (
    <DropdownMenu
      open={open}
      onOpenChange={(next) => {
        if (next) setOpen(true);
        else close(false);
      }}
    >
      <DropdownMenuTrigger asChild>
        <button
          ref={triggerRef}
          type="button"
          className="group rounded-pill text-ink focus-visible:outline-indigo inline-flex min-h-11 max-w-[220px] cursor-pointer items-center gap-2 border border-[var(--glass-line)] bg-white/80 py-1 pr-3 pl-1 font-extrabold transition-[transform,background-color] duration-200 hover:-translate-y-0.5 hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2"
          aria-label={`Tài khoản của ${name}`}
        >
          <span
            className="bg-indigo grid size-9 flex-none place-items-center rounded-full text-[15px] font-black text-white"
            aria-hidden="true"
          >
            {name.trim().charAt(0).toUpperCase()}
          </span>
          <span className="hidden min-w-0 truncate text-sm md:block">
            {name}
          </span>
          <span
            className={cn(
              "border-ink size-2 flex-none translate-y-[-2px] rotate-45 border-r-2 border-b-2 transition-transform duration-200",
              "group-data-[state=open]:translate-y-[2px] group-data-[state=open]:rotate-[225deg]"
            )}
            aria-hidden="true"
          />
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent data-testid="account-panel" align="end">
        <div className="border-line mb-1.5 grid gap-0.5 border-b px-2.5 pt-2 pb-3">
          <strong className="text-ink text-sm font-extrabold [overflow-wrap:anywhere]">
            {name}
          </strong>
          <small className="text-text-muted text-xs font-semibold [overflow-wrap:anywhere]">
            {user.email}
          </small>
          <div className="pt-1.5">
            <Badge variant={role.variant} size="md">
              {role.label}
            </Badge>
          </div>
        </div>
        <Link
          className="text-ink hover:bg-lavender focus-visible:bg-lavender focus-visible:outline-indigo flex min-h-11 w-full items-center rounded-[14px] px-3 text-left text-sm font-bold no-underline transition-colors outline-none focus-visible:outline-2"
          href={accountHref}
          onClick={() => close()}
        >
          Tài khoản của tôi
        </Link>
        {isAdmin && !inAdmin && !inLearning && (
          <Link
            className="text-ink hover:bg-lavender focus-visible:bg-lavender focus-visible:outline-indigo flex min-h-11 w-full items-center rounded-[14px] px-3 text-left text-sm font-bold no-underline transition-colors outline-none focus-visible:outline-2"
            href="/admin"
            onClick={() => close()}
          >
            Cổng quản trị ↗
          </Link>
        )}
        <DropdownMenuItem
          className="text-danger hover:bg-danger-soft focus:bg-danger-soft"
          disabled={isSigningOut}
          onSelect={(event) => {
            event.preventDefault();
            void handleLogout();
          }}
        >
          {isSigningOut ? "Đang đăng xuất..." : "Đăng xuất"}
        </DropdownMenuItem>
        {logoutError && (
          <p
            className="text-danger mx-2.5 mt-1 mb-0 text-[13px] font-bold"
            role="alert"
          >
            Chưa thể đăng xuất. Vui lòng thử lại.
          </p>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function AccountActions() {
  return (
    <div className="flex flex-none items-center gap-2">
      <WorkspaceSwitcher />
      <AccountMenu />
    </div>
  );
}
