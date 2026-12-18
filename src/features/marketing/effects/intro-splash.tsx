"use client";
import { Button } from "@/components/ui/button";

import { useEffect, useRef } from "react";
import { Mascot } from "@/components/shared/mascot";

const SEEN_KEY = "me_intro_seen";
const DURATION_MS = 1200;

/**
 * Màn mở đầu ngắn, chỉ ở lần truy cập đầu. HTML tĩnh luôn mang thuộc tính `hidden`, nên công cụ tìm kiếm
 * và người dùng không bật JS vẫn thấy đủ nội dung; chỉ sau khi trang chạy ở trình duyệt mới bỏ `hidden`.
 * Bỏ qua khi giảm chuyển động hoặc khi không ghi được localStorage (không nhớ được thì không hiện, tránh lặp lại).
 */
export function IntroSplash() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let seen = true;
    try {
      seen = localStorage.getItem(SEEN_KEY) === "1";
      if (!seen) localStorage.setItem(SEEN_KEY, "1");
    } catch {
      seen = true;
    }
    if (seen || window.matchMedia("(prefers-reduced-motion: reduce)").matches)
      return;
    el.hidden = false;
    const timer = setTimeout(() => {
      el.hidden = true;
    }, DURATION_MS);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div ref={ref} className="lp-splash" hidden>
      <Mascot
        expression="celebrating"
        idSuffix="-splash"
        className="lp-splash-mascot"
      />
      <p className="lp-splash-word">
        master<span>english</span>
      </p>
      <Button
        variant="link"
        type="button"
        className="border-border-subtle text-ink absolute right-5 bottom-6 rounded-[999px_999px_999px_6px] border-[1.5px] bg-white font-black tracking-[0.06em] shadow-[var(--glass-shadow)]"
        onClick={() => {
          if (ref.current) ref.current.hidden = true;
        }}
      >
        SKIP ✳
      </Button>
    </div>
  );
}
