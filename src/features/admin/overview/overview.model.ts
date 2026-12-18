import { z } from "zod";

export interface AdminKPI {
  id: string;
  title: string;
  value: string;
  subValue?: string | null;
  changePercent?: number | null;
  trendText?: string | null;
  trendDirection?: "up" | "down" | "neutral" | null;
  iconName:
    "users" | "book-open" | "database" | "shield-check" | "cpu" | "sparkles";
}

export interface RecentActivity {
  id: string;
  actorEmail: string;
  actorName: string;
  action: string;
  target: string;
  module: "IDENTITY" | "CONTENT" | "SYSTEM" | "SECURITY";
  timestamp: string;
  status: "SUCCESS" | "WARNING" | "INFO";
}

export interface AdminLabelCount {
  key: string;
  count: number;
}

export interface AdminDailyCount {
  date: string;
  count: number;
}

export interface AdminCategoryAttemptStats {
  category: string;
  submittedCount: number;
  accuracyPercent: number | null;
}

export interface AdminDailyAttemptStats {
  date: string;
  submittedCount: number;
  accuracyPercent: number | null;
}

export interface AdminOverviewAnalytics {
  periodDays: number;
  timezone: string;
  users: {
    newUsersInPeriod: number;
    statusBreakdown: AdminLabelCount[];
    roleBreakdown: AdminLabelCount[];
    dailyRegistrations: AdminDailyCount[];
  };
  content: {
    totalActiveItems: number;
    publishedItems: number;
    inReviewItems: number;
    draftItems: number;
    archivedItems: number;
    typeBreakdown: AdminLabelCount[];
    statusBreakdown: AdminLabelCount[];
  };
  practice: {
    totalAttempts: number;
    submittedAttempts: number;
    inProgressAttempts: number;
    abandonedAttempts: number;
    averageAccuracyPercent: number | null;
    categoryBreakdown: AdminCategoryAttemptStats[];
    dailyAttempts: AdminDailyAttemptStats[];
  };
}

const nonNegativeInt = z.number().int().min(0);
const isoDateString = z.string().refine((v) => Number.isFinite(Date.parse(v)));

export const adminKpiListSchema: z.ZodType<AdminKPI[]> = z.array(
  z.object({
    id: z.string(),
    title: z.string(),
    value: z.string(),
    subValue: z.string().nullable().optional(),
    changePercent: z.number().finite().nullable().optional(),
    trendText: z.string().nullable().optional(),
    trendDirection: z.enum(["up", "down", "neutral"]).nullable().optional(),
    iconName: z.enum([
      "users",
      "book-open",
      "database",
      "shield-check",
      "cpu",
      "sparkles",
    ]),
  })
);

export const recentActivityListSchema: z.ZodType<RecentActivity[]> = z.array(
  z.object({
    id: z.string(),
    actorEmail: z.string(),
    actorName: z.string(),
    action: z.string(),
    target: z.string(),
    module: z.enum(["IDENTITY", "CONTENT", "SYSTEM", "SECURITY"]),
    timestamp: isoDateString,
    status: z.enum(["SUCCESS", "WARNING", "INFO"]),
  })
);

const labelCountSchema = z.object({ key: z.string(), count: nonNegativeInt });
const dailyCountSchema = z.object({ date: z.string(), count: nonNegativeInt });

export const adminOverviewAnalyticsSchema: z.ZodType<AdminOverviewAnalytics> =
  z.object({
    periodDays: nonNegativeInt,
    timezone: z.string(),
    users: z.object({
      newUsersInPeriod: nonNegativeInt,
      statusBreakdown: z.array(labelCountSchema),
      roleBreakdown: z.array(labelCountSchema),
      dailyRegistrations: z.array(dailyCountSchema),
    }),
    content: z.object({
      totalActiveItems: nonNegativeInt,
      publishedItems: nonNegativeInt,
      inReviewItems: nonNegativeInt,
      draftItems: nonNegativeInt,
      archivedItems: nonNegativeInt,
      typeBreakdown: z.array(labelCountSchema),
      statusBreakdown: z.array(labelCountSchema),
    }),
    practice: z.object({
      totalAttempts: nonNegativeInt,
      submittedAttempts: nonNegativeInt,
      inProgressAttempts: nonNegativeInt,
      abandonedAttempts: nonNegativeInt,
      averageAccuracyPercent: nonNegativeInt.nullable(),
      categoryBreakdown: z.array(
        z.object({
          category: z.string(),
          submittedCount: nonNegativeInt,
          accuracyPercent: nonNegativeInt.nullable(),
        })
      ),
      dailyAttempts: z.array(
        z.object({
          date: z.string(),
          submittedCount: nonNegativeInt,
          accuracyPercent: nonNegativeInt.nullable(),
        })
      ),
    }),
  });
