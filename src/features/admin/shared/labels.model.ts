/** Mọi bảng nhãn tiếng Việt dùng chung trong cổng quản trị; mã lạ giữ nguyên văn. */

export const AUDIT_ENTITY_LABELS: Record<string, string> = {
  USER: "Người dùng",
  FEATURE_FLAG: "Cờ tính năng",
  AI_POLICY: "Hạn mức AI",
  NOTIFICATION_POLICY: "Hạn mức thông báo",
  REMINDER_RULE: "Quy tắc nhắc học",
  CONTENT_SOURCE: "Nguồn nội dung",
  CONTENT_REVISION: "Phiên bản nội dung",
  WORD: "Từ vựng",
  DECK: "Bộ thẻ",
  GRAMMAR_TOPIC: "Chủ điểm ngữ pháp",
  GRAMMAR_LESSON: "Bài ngữ pháp",
  QUESTION: "Câu hỏi",
  QUESTION_GROUP: "Nhóm câu hỏi",
  PRACTICE_SET: "Bộ đề luyện",
};

export const AUDIT_ACTION_LABELS: Record<string, string> = {
  USER_ROLES_UPDATED: "Đổi vai trò người dùng",
  USER_LOCKED: "Khóa tài khoản",
  USER_UNLOCKED: "Mở khóa tài khoản",
  SESSIONS_REVOKED: "Hủy phiên đăng nhập",
  UPDATE_FEATURE_FLAG: "Đổi cờ tính năng",
  UPDATE_AI_QUOTA: "Đổi hạn mức AI",
  NOTIFICATION_QUOTA_UPDATED: "Đổi hạn mức thông báo",
  REMINDER_RULE_UPDATED: "Đổi quy tắc nhắc học",
  CONTENT_SOURCE_UPDATED: "Sửa nguồn nội dung",
  CONTENT_SOURCE_AI_GRANTED: "Cho phép AI dùng nguồn",
  CONTENT_SOURCE_AI_REVOKED: "Thu hồi quyền AI dùng nguồn",
  CONTENT_DRAFT_CREATED: "Tạo bản nháp",
  CONTENT_DRAFT_UPDATED: "Sửa bản nháp",
  CONTENT_REVIEW_REQUESTED: "Gửi thẩm định",
  CONTENT_APPROVED: "Phê duyệt nội dung",
  CONTENT_REJECTED: "Từ chối nội dung",
  CONTENT_PUBLISHED: "Xuất bản nội dung",
  CONTENT_UNPUBLISHED: "Ngừng xuất bản",
  CONTENT_ARCHIVED: "Lưu trữ nội dung",
};

export const CONTENT_TYPE_LABELS: Record<string, string> = {
  WORD: "Từ vựng",
  DECK: "Bộ thẻ",
  GRAMMAR_TOPIC: "Chủ điểm ngữ pháp",
  GRAMMAR_LESSON: "Bài học ngữ pháp",
  QUESTION: "Câu hỏi lẻ",
  QUESTION_GROUP: "Nhóm câu hỏi",
  PRACTICE_SET: "Bộ đề luyện tập",
};

export type AdminBadgeVariant =
  "neutral" | "indigo" | "success" | "warning" | "danger" | "lime";

export const CONTENT_STATUS_META: Record<
  string,
  { label: string; tone: string; badgeVariant: AdminBadgeVariant }
> = {
  DRAFT: { label: "Bản nháp", tone: "lavender", badgeVariant: "indigo" },
  IN_REVIEW: { label: "Chờ duyệt", tone: "amber", badgeVariant: "warning" },
  APPROVED: { label: "Đã duyệt", tone: "mint", badgeVariant: "success" },
  REJECTED: { label: "Từ chối", tone: "rose", badgeVariant: "danger" },
  PUBLISHED: { label: "Đã xuất bản", tone: "mint", badgeVariant: "lime" },
  ARCHIVED: { label: "Lưu trữ", tone: "slate", badgeVariant: "neutral" },
};

export const REVISION_STATUS_LABELS: Record<string, string> = {
  DRAFT: "Bản nháp",
  IN_REVIEW: "Chờ thẩm định",
  APPROVED: "Đã duyệt",
  REJECTED: "Bị từ chối",
  PUBLISHED: "Đã xuất bản",
  ARCHIVED: "Lưu trữ",
};

export const MODULE_LABELS: Record<string, string> = {
  VOCABULARY: "Từ vựng",
  GRAMMAR: "Ngữ pháp",
  PRACTICE: "Luyện tập",
  TOEIC: "TOEIC",
};

export const USER_STATUS_LABELS: Record<string, string> = {
  ACTIVE: "Hoạt động",
  PENDING_VERIFICATION: "Chờ xác minh",
  LOCKED: "Đang khóa",
  DISABLED: "Vô hiệu hóa",
};

export const ROLE_LABELS: Record<string, string> = {
  LEARNER: "Học viên",
  CONTENT_ADMIN: "Quản trị nội dung",
  SYSTEM_ADMIN: "Quản trị hệ thống",
};

export const CATEGORY_LABELS: Record<string, string> = {
  TOEIC: "TOEIC",
  GRAMMAR: "Ngữ pháp",
  VOCABULARY: "Từ vựng",
};

export function formatShortDate(isoDate: string): string {
  const parts = isoDate.split("-");
  if (parts.length !== 3) return isoDate;
  return `${Number(parts[2])}/${Number(parts[1])}`;
}
