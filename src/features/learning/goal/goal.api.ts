import { z } from "zod";
import { requestJson } from "@/lib/http/http";
import { toApiResult, type ApiResult } from "@/lib/http/result";

export interface LearningGoal {
  targetScore: number;
  dailyMinutes: number;
  targetDate: string | null;
  updatedAt?: string;
}

const learningGoalSchema = z.object({
  targetScore: z.number().finite(),
  dailyMinutes: z.number().finite(),
  targetDate: z.union([
    z.null(),
    z
      .string()
      .refine(
        (value) =>
          /^\d{4}-\d{2}-\d{2}$/.test(value) &&
          Number.isFinite(Date.parse(value))
      ),
  ]),
  updatedAt: z.string().optional(),
});

const fieldLabels: Record<string, string> = {
  targetScore: "Điểm mục tiêu từ 10 đến 990.",
  dailyMinutes: "Số phút mỗi ngày từ 5 đến 240.",
  targetDate: "Ngày mục tiêu không hợp lệ.",
};

const GOAL_PATH = "/api/v1/users/me/goal";
const isGoal = (value: unknown): value is LearningGoal =>
  learningGoalSchema.safeParse(value).success;

/** Trả `data: null` khi người học chưa thiết lập mục tiêu (404). */
export async function fetchLearningGoal(): Promise<
  ApiResult<LearningGoal | null>
> {
  const result = toApiResult(
    await requestJson<LearningGoal>(GOAL_PATH, { validate: isGoal }),
    {
      fieldLabels,
    }
  );
  if (!result.ok && result.error.status === 404)
    return { ok: true, data: null };
  return result;
}

export async function updateLearningGoal(
  goal: LearningGoal
): Promise<ApiResult<LearningGoal>> {
  return toApiResult(
    await requestJson<LearningGoal>(GOAL_PATH, {
      method: "PUT",
      validate: isGoal,
      body: {
        targetScore: goal.targetScore,
        dailyMinutes: goal.dailyMinutes,
        targetDate: goal.targetDate || null,
      },
    }),
    { fieldLabels }
  );
}
