"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { useAuthSession } from "../../session/use-auth-session";

/** Lối chuyển qua lại giữa /learn và /admin cho tài khoản có cả quyền học và quyền quản trị. */
export function WorkspaceSwitcher() {
  const pathname = usePathname();
  const { user, isLoading } = useAuthSession();
  if (isLoading || !user) return null;

  const canLearn = user.roles.includes("LEARNER");
  const canAdmin = user.roles.some(
    (r) => r === "SYSTEM_ADMIN" || r === "CONTENT_ADMIN"
  );
  if (!canLearn || !canAdmin) return null;

  const inAdmin = pathname === "/admin" || pathname.startsWith("/admin/");
  const inLearning = pathname === "/learn" || pathname.startsWith("/learn/");
  if (!inAdmin && !inLearning) return null;

  const href = inAdmin ? "/learn" : "/admin";
  const label = inAdmin ? "Về học tập" : "Sang quản trị";
  const shortLabel = inAdmin ? "Học tập" : "Quản trị";

  return (
    <Link
      href={href}
      className={cn(
        "workspace-switcher",
        buttonVariants({ variant: "ghost", size: "sm" }),
        "min-h-11 min-w-[104px] px-3 text-[13px] sm:min-w-[144px]"
      )}
      data-testid="workspace-switcher"
      aria-label={label}
    >
      <span className="hidden sm:inline">{label}</span>
      <span className="sm:hidden">{shortLabel}</span>
    </Link>
  );
}
