// Toàn bộ chữ trên landing nằm ở đây. Quy tắc trung thực: không số liệu người dùng,
// không đánh giá/lời chứng thực/logo đối tác; mọi giao diện mô phỏng gắn "Ví dụ minh họa".

import type { Status } from "@/components/shared/feedback/status-badge";

export const CTA_NOTE = "Miễn phí hoàn toàn · Đăng ký bằng email";

export const NAV_LINKS = [
  { href: "#cach-hoc", label: "Cách học" },
  { href: "#tinh-nang", label: "Tính năng" },
  { href: "#danh-cho-ai", label: "Dành cho ai" },
  { href: "#hoi-dap", label: "Hỏi đáp" },
];

export const HERO = {
  lead: "Miễn phí hoàn toàn. Luyện từ vựng nhớ đúng lúc và chuẩn bị cho hai kỹ năng Nghe – Đọc TOEIC, dành cho người ôn thi lẫn người học tiếng Anh mỗi ngày.",
  secondary: "Xem cách học",
};

export const WHY = {
  kicker: "01 / GIỚI THIỆU",
  body: "Bài thi đánh giá khả năng nghe và đọc hiểu tiếng Anh.",
  marquee: ["NGHE", "ĐỌC", "NHỚ"],
  pillars: [
    {
      name: "Nghe",
      note: "Luyện nghe Part 1–4 theo từng Part hoặc bài thi thử.",
      status: "available" as Status,
    },
    {
      name: "Đọc",
      note: "Luyện đọc Part 5–7 với phòng thi chia đôi và phiếu trả lời.",
      status: "available" as Status,
    },
    {
      name: "Nhớ",
      note: "Từ vựng, ôn tập ngắt quãng SRS và trò chơi Word Strike.",
      status: "available" as Status,
    },
  ],
};

export const AUDIENCE = {
  kicker: "02 / DÀNH CHO AI",
  cards: [
    {
      tag: "Người ôn thi TOEIC",
      title: "Có mục tiêu điểm số",
      points: [
        "Đặt điểm TOEIC mong muốn và ngày thi dự kiến.",
        "Chia lượng học theo số phút mỗi ngày, từ nay đến ngày thi.",
        "Tập trung từ vựng sát đề, rồi tới các Part Nghe – Đọc khi được mở.",
      ],
    },
    {
      tag: "Người học mỗi ngày",
      title: "Học ngắn, đều, không áp lực",
      points: [
        "Giữ nhịp học vài phút mỗi ngày.",
        "Lưu từ mới vào sổ tay ngay khi gặp.",
        "Ôn lại đúng lúc sắp quên thay vì học lại từ đầu.",
      ],
    },
  ],
};

export const HOW = {
  kicker: "03 / CÁCH HỌC",
  steps: [
    {
      n: "01",
      title: "Chọn điều muốn học",
      body: "Một bộ từ, hoặc những từ bạn đã lưu trong sổ tay.",
    },
    {
      n: "02",
      title: "Luyện trong ngữ cảnh",
      body: "Xem từ cùng ví dụ, nghe phát âm mẫu của từ.",
    },
    {
      n: "03",
      title: "Ôn lại đúng lúc sắp quên",
      body: "Bạn tự chấm Quên, Khó hoặc Đã nhớ; hệ thống xếp lịch ôn kế tiếp.",
    },
  ],
  demoHint: "Bấm vào thẻ để lật, rồi tự chấm.",
};

export interface SampleWord {
  lemma: string;
  ipa: string;
  pos: string;
  cefr: string;
  meaning: string;
  example: string;
}
export const SAMPLE_WORDS: SampleWord[] = [
  {
    lemma: "negotiate",
    ipa: "/nɪˈɡoʊʃieɪt/",
    pos: "v.",
    cefr: "B2",
    meaning: "đàm phán, thương lượng",
    example: "We need to negotiate the contract terms.",
  },
  {
    lemma: "deadline",
    ipa: "/ˈdedlaɪn/",
    pos: "n.",
    cefr: "B1",
    meaning: "hạn chót",
    example: "The deadline for the report is Friday.",
  },
  {
    lemma: "invoice",
    ipa: "/ˈɪnvɔɪs/",
    pos: "n.",
    cefr: "B2",
    meaning: "hóa đơn",
    example: "Please send the invoice by email.",
  },
  {
    lemma: "reliable",
    ipa: "/rɪˈlaɪəbəl/",
    pos: "adj.",
    cefr: "B1",
    meaning: "đáng tin cậy",
    example: "She is a reliable colleague.",
  },
];

export const RATINGS = [
  { key: "1", label: "Quên" },
  { key: "2", label: "Khó" },
  { key: "3", label: "Đã nhớ" },
];

export const FEATURES = {
  kicker: "04 / TRONG SẢN PHẨM",
  lead: "Minh họa tương tác các màn hình chính. Bạn có thể bấm thử ngay bên dưới.",
  frames: [
    { id: "review", name: "Ôn tập ngắt quãng" },
    { id: "notebook", name: "Sổ tay từ vựng" },
    { id: "goal", name: "Mục tiêu cá nhân" },
    { id: "progress", name: "Tiến độ học tập" },
  ],
  progressStats: [
    ["Nghĩa đã học", 42],
    ["Đã thuộc (≥ 21 ngày)", 9],
    ["Đến hạn ôn", 6],
    ["Đã lưu", 18],
    ["Lượt ôn 7 ngày qua", 31],
    ["Tổng lượt ôn", 120],
  ] as [string, number][],
};

export const GOAL_LIMITS = {
  minScore: 10,
  maxScore: 990,
  stepScore: 5,
  minMinutes: 5,
  maxMinutes: 240,
};

export const ROADMAP = {
  kicker: "05 / LỘ TRÌNH SẢN PHẨM",
  body: "Tóm tắt rõ những tính năng đã sẵn sàng hôm nay và phần đang tiếp tục mở rộng.",
  items: [
    {
      name: "Luyện nghe & đọc TOEIC Part 1–7",
      note: "Đã có phòng thi chia đôi, luyện theo Part, chấm điểm và sổ lỗi sai để luyện lại.",
      status: "available" as Status,
    },
    {
      name: "Ngữ pháp & Từ vựng Arcade",
      note: "Đã có bài học ngữ pháp, ôn tập ngắt quãng SRS và trò chơi gõ từ Word Strike.",
      status: "available" as Status,
    },
    {
      name: "AI Tutor giải thích câu hỏi",
      note: "Hỗ trợ giải thích chi tiết các câu đã nộp bài theo hạn mức sử dụng.",
      status: "rolling" as Status,
    },
    {
      name: "Lịch học tự động & Luyện nói",
      note: "Chưa có. Hiện tập trung vào hai kỹ năng Nghe – Đọc và ghi nhớ từ vựng.",
      status: "soon" as Status,
    },
  ],
};

export const FAQ = {
  kicker: "06 / HỎI ĐÁP",
  items: [
    {
      q: "MasterEnglish miễn phí hoàn toàn không?",
      a: "Có. Bạn không phải trả phí để dùng những gì MasterEnglish đang có.",
    },
    {
      q: "Có luyện phát âm hay luyện nói không?",
      a: "Chưa. MasterEnglish tập trung vào Nghe và Đọc. Hiện chỉ có phát âm mẫu của từng từ vựng để bạn nghe cách đọc; chưa có chấm điểm phát âm hay luyện nói.",
    },
    {
      q: "Dùng được trên điện thoại không?",
      a: "Được. Trang chạy trên trình duyệt của điện thoại, máy tính bảng và máy tính, không cần cài ứng dụng.",
    },
    {
      q: "Nội dung TOEIC đã đủ chưa?",
      a: "Hệ thống đã hỗ trợ luyện Nghe Part 1–4, Đọc Part 5–7, ngữ pháp, từ vựng SRS, sổ lỗi sai và AI Tutor. Ngân hàng đề thi và bài học tiếp tục được bổ sung dần.",
    },
  ],
};

export const FINAL = {
  body: "Vài phút mỗi ngày, đúng thứ cần ôn. Tạo tài khoản bằng email là học được ngay.",
};

export const FOOTER_LINKS = {
  explore: NAV_LINKS,
  account: [
    { href: "/login", label: "Đăng nhập" },
    { href: "/register", label: "Đăng ký" },
  ],
  legal: [
    { href: "/privacy", label: "Chính sách bảo mật" },
    { href: "/terms", label: "Điều khoản sử dụng" },
  ],
};
