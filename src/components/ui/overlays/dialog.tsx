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
      className={cn(
        "dialog [margin:auto] [max-height:none] [width:min(100%_-_32px,_640px)] [max-width:none] [overflow:visible] border-0 bg-transparent p-0 [color:inherit] [&::backdrop]:[animation:dialog-fade_0.25s_ease-out] [&::backdrop]:[backdrop-filter:blur(4px)] [&::backdrop]:[-webkit-backdrop-filter:blur(4px)] [&::backdrop]:[background:rgba(32,_34,_59,_0.42)] [&[open]]:[animation:dialog-in_0.32s_var(--spring)] [@media(prefers-reduced-motion:reduce)]:[&::backdrop]:[animation:none]! [@media(prefers-reduced-motion:reduce)]:[&[open]]:[animation:none]!",
        className
      )}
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
        if (
          pressedOnBackdrop.current &&
          event.target === event.currentTarget &&
          !busy
        ) {
          onClose();
        }
        pressedOnBackdrop.current = false;
      }}
    >
      <div className="dialog-card flex [max-height:calc(100dvh_-_32px)] flex-col gap-[20px] [overflow-y:auto] [overscroll-behavior:contain] [border-radius:var(--radius-xl)] p-[28px] [box-shadow:0_30px_60px_-20px_rgba(57,_51,_168,_0.35),_0_2px_8px_rgba(32,_34,_59,_0.08)] [background:radial-gradient(60%_40%_at_0%_0%,_rgba(222,_219,_253,_0.7),_transparent_70%),_radial-gradient(50%_40%_at_100%_0%,_rgba(199,_242,_220,_0.55),_transparent_70%),_#fff] [border:1px_solid_var(--glass-line)]">
        <div>
          {kicker &&
            (kickerAside ? (
              <div className="dialog-kicker-row mb-[6px] flex items-center justify-between">
                <span className="dialog-kicker mb-[8px] block text-[12px] font-extrabold [letter-spacing:0.14em] [color:var(--indigo-deep)] uppercase">
                  {kicker}
                </span>
                {kickerAside}
              </div>
            ) : (
              <span className="dialog-kicker mb-[8px] block text-[12px] font-extrabold [letter-spacing:0.14em] [color:var(--indigo-deep)] uppercase">
                {kicker}
              </span>
            ))}
          <h2
            id={titleId}
            className="dialog-title m-0 [font-size:1.375rem] [line-height:1.3] font-black [color:var(--ink)]"
          >
            {title}
          </h2>
          {description}
        </div>
        {children}
      </div>
    </dialog>
  );
}
