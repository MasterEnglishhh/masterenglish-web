"use client";

import { useCallback, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuthSession } from "../../session/use-auth-session";

/** Trạng thái của menu tài khoản: mở/đóng (Radix DropdownMenu quản lý Esc/focus) và đăng xuất. */
export function useAccountMenu() {
  const { user, isLoading, logout } = useAuthSession();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [logoutError, setLogoutError] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const close = useCallback((restoreFocus = false) => {
    setOpen(false);
    if (restoreFocus) triggerRef.current?.focus();
  }, []);

  async function handleLogout() {
    setIsSigningOut(true);
    setLogoutError(false);
    const ok = await logout();
    setIsSigningOut(false);
    if (ok) {
      setOpen(false);
      router.replace("/login");
      router.refresh();
    } else {
      setLogoutError(true);
    }
  }

  return {
    user,
    isLoading,
    open,
    setOpen,
    toggle: () => setOpen((value) => !value),
    close,
    triggerRef,
    isSigningOut,
    logoutError,
    handleLogout,
  };
}
