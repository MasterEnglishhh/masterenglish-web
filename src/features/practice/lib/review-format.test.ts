import test from "node:test";
import assert from "node:assert/strict";
import { formatExplanation, formatSpeakerLabel } from "./review-format.ts";

test("formatSpeakerLabel maps ETS speaker codes and keeps unknown/empty values safe", () => {
  assert.equal(formatSpeakerLabel("W-Am"), "Nữ (Mỹ)");
  assert.equal(formatSpeakerLabel("M-Am"), "Nam (Mỹ)");
  assert.equal(formatSpeakerLabel("W-Br"), "Nữ (Anh)");
  assert.equal(formatSpeakerLabel("M-Br"), "Nam (Anh)");
  assert.equal(formatSpeakerLabel("W-Cn"), "Nữ (Canada)");
  assert.equal(formatSpeakerLabel("M-Cn"), "Nam (Canada)");
  assert.equal(formatSpeakerLabel("W-Au"), "Nữ (Úc)");
  assert.equal(formatSpeakerLabel("M-Au"), "Nam (Úc)");
  assert.equal(formatSpeakerLabel("  Narrator  "), "Narrator");
  assert.equal(formatSpeakerLabel(""), "");
  assert.equal(formatSpeakerLabel(null), "");
});

test("formatExplanation merges hard PDF line wraps in Part 1 and splits options cleanly", () => {
  const raw =
    "(B) Anh ấy đang mang theo một xô\nsơn. (C) Anh ấy đang lau cửa sổ.\n(D) Anh ấy đang trèo xuống một chiếc\nthang.";
  assert.deepEqual(formatExplanation(raw), [
    "(B) Anh ấy đang mang theo một xô sơn.",
    "(C) Anh ấy đang lau cửa sổ.",
    "(D) Anh ấy đang trèo xuống một chiếc thang.",
  ]);
});

test("formatExplanation formats Part 2 question and choices", () => {
  const raw =
    "Bạn có muốn tôi đặt thêm danh thiếp\ncho bạn không?\n(A) Có, làm ơn đặt giúp tôi.\n(B) Ở tầng hai.";
  assert.deepEqual(formatExplanation(raw), [
    "Bạn có muốn tôi đặt thêm danh thiếp cho bạn không?",
    "(A) Có, làm ơn đặt giúp tôi.",
    "(B) Ở tầng hai.",
  ]);
});

test("formatExplanation preserves Part 5 word-by-word analysis lines while joining wrapped prose", () => {
  const raw =
    "She: thường là chủ ngữ đứng đầu câu → Sai\nngữ pháp\nHers: đại từ sở hữu phù hợp chỗ trống.";
  assert.deepEqual(formatExplanation(raw), [
    "She: thường là chủ ngữ đứng đầu câu → Sai ngữ pháp",
    "Hers: đại từ sở hữu phù hợp chỗ trống.",
  ]);
});

test("formatExplanation splits inline Part 6 ●/○ bullets onto separate blocks", () => {
  const raw =
    'Giải thích: dùng danh từ số nhiều để thay thế cho từ "crates". ● Phân tích đáp án sai:\n○ (A) desks: bàn làm việc. ○ (B) programs: chương trình. ○ (C) agencies: đại lý/cơ\nquan. ● Dịch: Chúng tôi cần thêm thùng chứa.';
  assert.deepEqual(formatExplanation(raw), [
    'Giải thích: dùng danh từ số nhiều để thay thế cho từ "crates".',
    "● Phân tích đáp án sai:",
    "○ (A) desks: bàn làm việc.",
    "○ (B) programs: chương trình.",
    "○ (C) agencies: đại lý/cơ quan.",
    "● Dịch: Chúng tôi cần thêm thùng chứa.",
  ]);
});

test("formatExplanation strips redundant leading answer letter and question number in Part 7", () => {
  const raw =
    "D\n147. Crystal Brothers đã vệ sinh loại tòa nhà nào?\n(A) Văn phòng\n(D) Khu căn hộ";
  assert.deepEqual(formatExplanation(raw), [
    "Crystal Brothers đã vệ sinh loại tòa nhà nào?",
    "(A) Văn phòng",
    "(D) Khu căn hộ",
  ]);
});
