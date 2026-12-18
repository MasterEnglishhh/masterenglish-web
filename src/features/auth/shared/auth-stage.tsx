import { Mascot, type MascotExpression } from "@/components/shared/mascot";
import { RouteTransition } from "@/components/shared/route-transition";
import type { AuthMode } from "../session/model/auth.model";

const STAGE: Record<
  AuthMode,
  { expression: MascotExpression; lead: string; accent: string; body: string }
> = {
  login: {
    expression: "happy",
    lead: "Mỗi lần quay lại,",
    accent: "bạn tiến thêm một chút.",
    body: "Tiếng Anh không cần một bước nhảy thật lớn. Chỉ cần một nơi khiến bạn muốn học tiếp.",
  },
  register: {
    expression: "celebrating",
    lead: "Không cần giỏi",
    accent: "mới bắt đầu.",
    body: "Chỉ cần một chút tò mò, một mục tiêu của riêng bạn và một nơi để quay lại mỗi ngày.",
  },
  forgot: {
    expression: "thinking",
    lead: "Quên cũng không sao,",
    accent: "mình cùng bắt đầu lại.",
    body: "Xác minh email bằng mã OTP, rồi chọn một mật khẩu mới để quay lại nhịp học của bạn.",
  },
};

const MODE_ORDER: Record<AuthMode, number> = {
  login: 0,
  register: 1,
  forgot: 2,
};
const CHIP_POSITIONS = [
  "left-[9%] top-[12%] -rotate-6",
  "right-[8%] top-[20%] rotate-[5deg] [animation-delay:-1.6s]",
  "left-[14%] top-[55%] rotate-4 [animation-delay:-3.2s]",
] as const;
const CHIPS = ["Từ vựng", "Ôn đúng lúc", "Mục tiêu của bạn"] as const;

/** Sân khấu bên trái của các trang tài khoản (chỉ hiện ở màn rộng): linh vật đổi biểu cảm theo chế độ. */
export function AuthStage({ mode }: { mode: AuthMode }) {
  const stage = STAGE[mode];
  return (
    <aside
      className="hidden min-[960px]:sticky min-[960px]:top-0 min-[960px]:grid min-[960px]:h-screen min-[960px]:py-7 min-[960px]:pr-3 min-[960px]:pl-7"
      aria-hidden="true"
    >
      <div className="glass-card rounded-card-xl relative grid content-end overflow-hidden p-10">
        <span
          className="pointer-events-none absolute top-[4%] -left-[10%] aspect-square w-[70%] rounded-full opacity-90"
          style={{
            background:
              "radial-gradient(circle at 35% 35%, #dedbfd, rgba(222, 219, 253, 0))",
          }}
        />
        <span
          className="pointer-events-none absolute top-[22%] -right-[8%] aspect-square w-[62%] rounded-full opacity-90"
          style={{
            background:
              "radial-gradient(circle at 60% 40%, #c7f2dc, rgba(199, 242, 220, 0))",
          }}
        />
        {CHIPS.map((chip, i) => (
          <span
            key={chip}
            className={`rounded-pill text-ink absolute animate-[lp-bob_5s_ease-in-out_infinite] border border-[var(--glass-line)] bg-[var(--glass-bg-strong)] px-4 py-2 text-sm font-extrabold shadow-[var(--glass-shadow)] motion-reduce:animate-none ${CHIP_POSITIONS[i]}`}
          >
            {chip}
          </span>
        ))}
        <span className="text-indigo absolute top-[8%] right-[16%] animate-[lp-twinkle_3.4s_ease-in-out_infinite] text-[22px] motion-reduce:animate-none">
          ✳
        </span>
        <span className="absolute top-[52%] right-[12%] animate-[lp-twinkle_3.4s_ease-in-out_infinite] text-[30px] text-[#9fd14a] [animation-delay:-1.7s] motion-reduce:animate-none">
          ✳
        </span>
        <RouteTransition
          transitionKey={mode}
          order={MODE_ORDER[mode]}
          className="absolute inset-0 grid content-end p-10"
        >
          <Mascot
            expression={stage.expression}
            idSuffix="-auth"
            className="pointer-events-none absolute top-[30%] left-1/2 w-[min(54%,300px)] -translate-x-1/2 animate-[lp-bob_3.6s_ease-in-out_infinite] motion-reduce:animate-none"
          />
          <div className="relative max-w-[440px]">
            <h2 className="font-display text-ink m-0 mb-2 text-[clamp(1.75rem,2.8vw,2.4rem)] leading-[1.16] font-black">
              {stage.lead}{" "}
              <em className="text-indigo italic">{stage.accent}</em>
            </h2>
            <p className="text-text-muted m-0 leading-relaxed font-semibold">
              {stage.body}
            </p>
          </div>
        </RouteTransition>
      </div>
    </aside>
  );
}
