"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { cn } from "@/lib/cn";

interface DialogProps {
  title: ReactNode;
  /** Dòng nhãn nhỏ phía trên tiêu đề. */
  kicker?: string;
  /** Đặt cạnh nhãn (vd. huy hiệu trạng thái). */
  kickerAside?: ReactNode;
  description?: ReactNode;
  /** Đang gửi: Esc và nhấp nền không đóng được, để không mất kết quả. */
  busy?: boolean;
  onClose: () => void;
  className?: string;
  children: ReactNode;
}

/**
 * Hộp thoại modal dựng trên `<dialog>` gốc: trình duyệt lo Esc, giữ focus trong hộp thoại
 * và khoá trang phía sau. Mount là mở, unmount là đóng, nên nơi dùng chỉ cần render có điều kiện.
 */
export function Dialog({
  title,
  kicker,
  kickerAside,
  description,
  busy = false,
  onClose,
  className,
  children,
}: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const pressedOnBackdrop = useRef(false);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    const opener = document.activeElement as HTMLElement | null;
    if (!dialog.open && typeof dialog.showModal === "function") {
      dialog.showModal();
    } else if (!dialog.open) {
      dialog.setAttribute("open", "");
    }
    return () => {
      if (dialog.open && typeof dialog.close === "function") {
        dialog.close();
      } else {
        dialog.removeAttribute("open");
      }
      opener?.focus?.();
    };
  }, []);

  return (
    <dialog
      ref={ref}
      className={cn("dialog", className)}
      aria-labelledby={titleId}
      aria-modal="true"
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onClose();
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.preventDefault();
          if (!busy) onClose();
        }
      }}
      onPointerDown={(event) => {
        pressedOnBackdrop.current = event.target === event.currentTarget;
      }}
      onMouseDown={(event) => {
        pressedOnBackdrop.current = event.target === event.currentTarget;
      }}
      onClick={(event) => {
        if (pressedOnBackdrop.current && event.target === event.currentTarget && !busy) {
          onClose();
        }
        pressedOnBackdrop.current = false;
      }}
    >
      <div className="dialog-card">
        <div>
          {kicker &&
            (kickerAside ? (
              <div className="dialog-kicker-row">
                <span className="dialog-kicker">{kicker}</span>
                {kickerAside}
              </div>
            ) : (
              <span className="dialog-kicker">{kicker}</span>
            ))}
          <h2 id={titleId} className="dialog-title">
            {title}
          </h2>
          {description}
        </div>
        {children}
      </div>
    </dialog>
  );
}
