export interface NavItem {
  href: string;
  label: string;
  kicker: string;
  iconName: string;
  badge?: string;
}

export interface AdminKPI {
  id: string;
  title: string;
  value: string;
  subValue?: string | null;
  changePercent?: number | null;
  trendText?: string | null;
  trendDirection?: "up" | "down" | "neutral" | null;
  iconName: "users" | "book-open" | "database" | "shield-check" | "cpu" | "sparkles";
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
