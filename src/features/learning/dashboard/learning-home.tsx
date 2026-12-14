"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Mascot } from "@/components/shared/mascot";
import {
  StatusBadge,
  type Status,
} from "@/components/shared/feedback/status-badge";
import { buttonVariants } from "@/components/ui/button";
import { useAuthSession } from "@/features/auth";
import { GoalCard } from "../goal/components/goal-card";
import { DashboardPanel } from "./dashboard-panel";

const TONE_CLASS: Record<string, string> = {
  mint: "bg-mint text-success-ink",
  peach: "bg-amber-100 text-warning-ink",
  lavender: "bg-lavender text-indigo-deep",
};

const SHORTCUTS: {
  href: string;
  symbol: string;
  tone: string;
  title: string;
  body: string;
  status: Status;
}[] = [
  {
    href: "/learn/vocabulary",
    symbol: "Aa",
    tone: "mint",
    title: "Xây nền từ vựng",
    body: "Tra từ, lưu vào sổ tay và ôn đúng lúc sắp quên.",
    status: "available",
  },
  {
    href: "/learn/grammar",
    symbol: "{}",
    tone: "peach",
    title: "Hiểu rõ ngữ pháp",
    body: "Cấu trúc, ví dụ và cách dùng đặt cạnh nhau để dễ nhớ.",
    status: "available",
  },
  {
    href: "/learn/toeic",
    symbol: "▷",
    tone: "lavender",
    title: "Luyện TOEIC từng Part",
    body: "Chọn bộ luyện theo Part, làm bài và xem lại kết quả.",
    status: "available",
  },
];

/** Tên gọi thân mật: tên (từ cuối của họ tên tiếng Việt) nếu có, không thì bỏ trống lời chào. */
function greetingName(user: ReturnType<typeof useAuthSession>["user"]) {
  if (!user) return "";
  const full = user.displayName?.trim();
  return user.firstName || (full ? full.split(/\s+/).pop() : "") || "";
}

/** Trang tổng quan khu học: lời chào, gợi ý bắt đầu, lối tắt vào từng phần và thẻ mục tiêu. */
export function LearningHome() {
  const { user } = useAuthSession();
  const name = greetingName(user);
  const [goalRevision, setGoalRevision] = useState(0);

  return (
    <main className="learning-content">
      <header className="mb-6">
        <span className="section-kicker">TỔNG QUAN / BẮT ĐẦU TỪ ĐÂY</span>
        <h1 className="font-display text-ink mt-3 mb-2.5 text-[clamp(2rem,4.4vw,3.25rem)] leading-[1.15] font-black text-balance">
          {name ? `Chào ${name}, ` : "Chào bạn, "}
          <em className="text-indigo italic">sẵn sàng học chứ?</em>
        </h1>
        <p className="text-text-muted m-0 max-w-[56ch] font-semibold">
          Chọn một phần phù hợp với bạn hôm nay. Mục tiêu và tiến độ cá nhân nằm
          ngay bên dưới.
        </p>
      </header>

      <section
        className="glass-card rounded-card-xl relative mt-6 grid items-center gap-4 overflow-hidden p-6 sm:p-8 md:grid-cols-[1fr_auto]"
        style={{
          backgroundImage:
            "linear-gradient(120deg, rgba(222, 219, 253, 0.85), rgba(199, 242, 220, 0.7))",
        }}
      >
        <div>
          <span className="text-indigo-deep text-xs font-extrabold tracking-[0.14em] uppercase">
            GỢI Ý KHỞI ĐẦU
          </span>
          <h2 className="font-display text-ink mt-2 mb-2.5 text-[clamp(1.5rem,3vw,2.25rem)] leading-[1.2] font-black">
            Mỗi ngày một chút,{" "}
            <em className="text-indigo italic">vững vàng hơn.</em>
          </h2>
          <p className="text-text-muted mt-0 mb-4 max-w-[46ch] font-semibold">
            Bắt đầu bằng một phần ngắn: học vài từ mới, rồi ôn lại những từ sắp
            quên.
          </p>
          <Link
            className={buttonVariants({ variant: "lime" })}
            href="/learn/vocabulary"
          >
            Khám phá từ vựng <ArrowRight size={18} aria-hidden="true" />
          </Link>
        </div>
        <Mascot
          expression="happy"
          idSuffix="-home"
          className="w-32 justify-self-center md:w-36"
        />
      </section>

      <DashboardPanel key={goalRevision} />

      <section className="mt-6 grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="grid gap-3">
          <h2 className="font-display text-ink m-0 text-xl font-black">
            Học theo cách của bạn
          </h2>
          <div className="grid gap-3">
            {SHORTCUTS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="glass-card rounded-card-lg text-ink flex items-center gap-4 p-4.5 no-underline transition-transform duration-200 hover:-translate-y-0.5 sm:p-5"
              >
                <span
                  className={`grid size-12 shrink-0 place-items-center rounded-2xl text-lg font-black ${TONE_CLASS[item.tone]}`}
                  aria-hidden="true"
                >
                  {item.symbol}
                </span>
                <span className="grid min-w-0 flex-1 gap-1">
                  <strong className="text-ink font-extrabold">
                    {item.title}
                  </strong>
                  <small className="text-text-muted text-xs font-semibold">
                    {item.body}
                  </small>
                  <span className="pt-0.5">
                    <StatusBadge status={item.status} />
                  </span>
                </span>
                <ArrowRight
                  size={18}
                  aria-hidden="true"
                  className="text-text-muted shrink-0"
                />
              </Link>
            ))}
          </div>
        </div>
        <GoalCard onSaved={() => setGoalRevision((value) => value + 1)} />
      </section>
    </main>
  );
}
