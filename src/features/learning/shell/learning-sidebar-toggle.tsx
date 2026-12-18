"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";

const STORAGE_KEY = "learning-sidebar-collapsed";
const CHANGE_EVENT = "learning-sidebar-change";

function subscribe(onStoreChange: () => void) {
  window.addEventListener("storage", onStoreChange);
  window.addEventListener(CHANGE_EVENT, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener(CHANGE_EVENT, onStoreChange);
  };
}

function getSnapshot() {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

export function LearningSidebarToggle() {
  const btnRef = useRef<HTMLButtonElement>(null);
  const collapsed = useSyncExternalStore(subscribe, getSnapshot, () => false);

  useEffect(() => {
    const shell = btnRef.current?.closest(".learning-shell");
    if (!shell) return;
    if (collapsed) shell.setAttribute("data-sidebar", "collapsed");
    else shell.removeAttribute("data-sidebar");
  }, [collapsed]);

  function toggle() {
    try {
      if (collapsed) window.localStorage.removeItem(STORAGE_KEY);
      else window.localStorage.setItem(STORAGE_KEY, "1");
    } catch {
      // Bỏ qua lỗi hạn mức lưu trữ / chế độ riêng tư
    }
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }

  const label = collapsed
    ? "Mở rộng thanh điều hướng"
    : "Thu gọn thanh điều hướng";

  return (
    <button
      ref={btnRef}
      type="button"
      className="border-border-subtle text-text-muted hover:border-indigo hover:text-indigo grid size-9 flex-none cursor-pointer place-items-center rounded-xl border bg-[var(--glass-bg)] p-0 transition-colors hover:bg-white"
      onClick={toggle}
      aria-expanded={!collapsed}
      aria-label={label}
      title={label}
    >
      {collapsed ? (
        <PanelLeftOpen size={18} aria-hidden="true" />
      ) : (
        <PanelLeftClose size={18} aria-hidden="true" />
      )}
    </button>
  );
}
