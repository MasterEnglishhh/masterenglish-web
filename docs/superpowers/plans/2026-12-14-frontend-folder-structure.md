# Kế hoạch triển khai tái cấu trúc thư mục MasterEnglish Web

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans or superpowers:subagent-driven-development to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Mục tiêu** — Giảm từ 17 xuống 0 thư mục vượt 8 file TypeScript trực tiếp trong `src/`, tính cả test. Ưu tiên 3–6 file khi có nhóm nghiệp vụ rõ ràng.

**Kiến trúc** — Chia theo chức năng trước, rồi nhóm UI, hook và logic khi cụm lớn. Giữ cạnh nhau những file thường sửa cùng lúc. Giữ nguyên các export công khai tại `src/features/<feature>/index.ts`.

**Công nghệ** — Next.js 16.4.6, TypeScript strict, Vitest, Node Test, Playwright. Dùng Node.js 24 theo CI.

**Đặc tả** — Phương án người dùng duyệt ngày 14/12/2026 và [AGENTS.md](../../../AGENTS.md). Áp dụng giới hạn 8 file theo từng đợt như quy định trong AGENTS.md. Bật kiểm tra tự động mới sau khi cả 17 thư mục đã đạt. [Kế hoạch kiến trúc trước](2026-12-11-frontend-clean-architecture.md) là tài liệu lịch sử.

## Kết quả triển khai ngày 14/12/2026

- Đã chuyển 135 file qua ba đợt (59, 64, 12). Số thư mục vượt ngưỡng giảm từ 17 xuống 13, 2 rồi 0. Đã bật quy tắc 8 file gồm test và gỡ hướng dẫn chuyển tiếp.
- Trên Windows, Node.js 26.13.0, kiểm tra kiểu ứng dụng và test, lint, 435 Vitest và 39 Node Test đều đạt. Ca giới hạn thư mục thất bại đúng với luật cũ và đạt sau khi sửa.
- Hai build đạt, Pages đủ 29 route, Landing tăng 5,49 KB gzip. Đã chạy cả bộ thay cho từng lệnh lọc riêng. Playwright Chromium đạt 97 ca với API giả lập sau khi lượt Edge bị treo.
- Đợt hoàn thiện trước PR đã chuẩn hóa định dạng các file thay đổi. Sau khi Prettier chạy, ESLint báo 352 dòng trong grammar-page, 375 dòng trong questions và 367 dòng trong results-page. Đã tách Topic, Questions và GrammarStatistics thành ba component cùng thư mục với nơi sử dụng, giữ nguyên giới hạn 350 dòng và 8 file. TypeScript, lint, kiểm tra kiến trúc, 474 test và hai bản build đều đạt trên Windows. Chưa xác minh trên CI Linux Node 24.

## Ràng buộc chung

- Mốc khảo sát `staging` tại `ece63ff`. 17 thư mục chứa tổng cộng 222 file, chỉ di chuyển những file cần gom nhóm. Lần kiểm tra trước trên Node 26.13.0 đạt 435 Vitest, 38 Node Test, typecheck ứng dụng và lint đạt. Đo lại trên Node 24 trước khi di chuyển.
- Chỉ sửa Web. Giữ nguyên route, UI, CSS và thứ tự `@layer`, hợp đồng API, xác thực, phân quyền, cấu hình build và dependency. Không tạo barrel mới hay đổi tên file.
- Dùng `git mv` từng nhóm, sửa import tương đối, alias, dynamic import, re-export và mock trong cùng đợt. Không thay logic, assertion nghiệp vụ hoặc giảm ngưỡng test. Chỉ commit khi được giao.
- Trong bảng, đường dẫn tương đối với `src/features/` trừ hai dòng ghi rõ `src/components/`. Tên rút gọn bỏ đuôi TS/TSX. Test đi theo file nguồn trừ khi có chỉ dẫn riêng. File còn lại giữ tại chỗ. Không tạo thư mục rỗng.

## Năm điểm cần soát

| Rủi ro                                                              | Bằng chứng cần có                                        |
| ------------------------------------------------------------------- | -------------------------------------------------------- |
| Mock trỏ nhầm module sau khi chuyển tài liệu đề thi                 | Đợt 1 chạy riêng questions và materials                  |
| Mất đáp án hoặc gửi trùng khi đổi đường dẫn hàng đợi                | Đợt 1 giữ đủ ca answer-queue và use-attempt-session      |
| Đổi luồng đăng nhập, OTP hoặc redirect theo vai trò                 | Đợt 1 và 2 chạy auth-flows và role-routing               |
| Nội dung nháp sai loại hoặc mất dữ liệu nhóm câu hỏi                | Đợt 1 chạy toàn bộ spec của drafts và đợt 2 chạy content |
| Thiếu route tĩnh, lỗi import phân biệt chữ hoa hoặc tăng JS Landing | Đợt 3 kiểm cả hai build và CI Linux trước khi tích hợp   |

## Chuẩn bị và kiểm tra từng đợt

- [x] Từ gốc Web chạy `git -C . status --short --branch`, `node -v`, ghi lại thay đổi có sẵn. Đối chiếu danh sách bên dưới bằng PowerShell trước và sau mỗi đợt.

```powershell
Get-ChildItem -LiteralPath src -Recurse -File | Where-Object { $_.Name -match '\.tsx? } |
  Group-Object DirectoryName |
  Where-Object Count -gt 8 | Sort-Object Name | Select-Object Count,Name
```

- [x] Đối chiếu cả tên và số file với bảng từng đợt, kể cả file chưa được Git theo dõi. Không thêm thư mục vượt 8 hoặc tăng số file ở thư mục đang chờ. Trước đợt 3, `dirsOver12: []` chỉ xác nhận giới hạn cũ.
- [x] Chạy bộ lệnh sau trước khi sửa và sau từng đợt. Mỗi lệnh phải thoát 0, lint không cảnh báo, không thêm vòng phụ thuộc và số test pass từng bộ không giảm so với trước khi sửa.

```powershell
npm.cmd exec -- tsc --noEmit
npm.cmd exec -- tsc -p tsconfig.test.json --noEmit
npm.cmd run lint
npm.cmd run check:tests
git diff --check
git diff --cached --check
git diff HEAD --stat
```

- [x] Trước mỗi lần chuyển, dùng `rg -n -F '<tên-file-bỏ-đuôi>' src tests e2e scripts eslint.config.mjs` để tìm bên gọi. Soát cả `vi.mock`, `readFileSync`, `transpileModule` và đường dẫn trong test loader. Giữ vị trí `tests/`, `e2e/` và glob Vitest. Khi chuyển vào `model/`, kiểm tra mọi file kể cả spec vì ESLint áp dụng luật import thuần cho cả thư mục. Soát diff đầy đủ với `git diff HEAD` kể cả phần đã stage bởi `git mv`. Kiểm tra riêng các file mới bằng `git status --short`.
- [ ] Nếu lỗi, dừng đợt kế tiếp, sửa đường dẫn hoặc đảo riêng các lần chuyển của nhóm vừa làm, giữ nguyên thay đổi có sẵn. Không dùng reset toàn repo.

## Đợt 1 — Practice, đăng nhập và nội dung nháp, 17 → 13

- [x] **Practice**. Chuyển hai nhóm dưới đây và cập nhật các module dùng chung trong practice. Trong `questions.spec.tsx`, đổi cả hai mock sang `../materials/materials` và `../materials/material-references`. Đổi đường dẫn `readFileSync` thành `src/features/practice/shared/questions/questions.tsx`, cập nhật import `AnswerSheet` và `ExamHeader` từ `../../attempt/components/` cùng type từ `../model/practice.model`. Giữ nguyên các assertion về giao diện.

| Thư mục gốc           | Nhóm đích và file chuyển                                                                                                                                                                                                                                                                                                                                                                           |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| practice/shared (20)  | `materials/` nhận materials, material-media, material-references. `questions/` nhận questions và spec. `api/` nhận practice.api, practice-reports.api cùng hai spec tương ứng, mistake-attempt.spec và practice-catalog-query.spec vì cả hai import practice.api. `model/` nhận practice.model, attempt-validation.schema và exam-units. Giữ review-format và use-start-attempt cùng spec tại gốc. |
| practice/attempt (16) | `components/` nhận answer-sheet, attempt-controls, attempt-submit-dialog, exam-header. `hooks/` nhận năm use-*. `__tests__/` nhận cả năm spec. Giữ attempt-page và answer-queue tại gốc.                                                                                                                                                                                                           |

- [x] Chạy `npm.cmd run test:unit -- src/features/practice --reporter=verbose`. Xác nhận có các bộ questions, materials, answer-queue và use-attempt-session trong kết quả chi tiết.
- [x] **Auth**. Từ `auth/sign-in` (15) chuyển login-form và use-login-form sang `auth/login/`, register-form, registration-otp-form và use-register-form sang `auth/register/`, forgot-password-form và use-forgot-password-form sang `auth/forgot-password/`. Chuyển phần còn lại sang `auth/shared/` (7 file gồm auth-layout, auth-stage, form-validation, use-cooldown, use-countdown-clock và hai spec). Cập nhật `auth/index.ts`, giữ nguyên tên export và hướng phụ thuộc từ các form tới shared và session.
- [x] Chạy `npm.cmd run test:unit -- src/features/auth` và `npm.cmd run test:e2e -- e2e/auth-flows.spec.ts e2e/role-routing.spec.ts`. Các ca đang chạy phải đạt, không tăng số ca bỏ qua.
- [x] **Admin**. Trong `admin/content/drafts` (15), chuyển draft-editor, draft-field, create-content-modal và content-views vào `editor/`. Chuyển word-draft-fields và deck-draft-fields vào `vocabulary/`. Chuyển group-_, practice-_ và part7-documents-field vào `practice/`. Giữ grammar-draft-fields tại gốc. Kiểm tra cả import từ registry ngoài drafts.
- [x] Chạy `npm.cmd run test:unit -- src/features/admin/content/drafts` đủ ba bộ spec. Chạy lại bộ kiểm tra chung, xác nhận còn 13 thư mục.

## Đợt 2 — Các nhóm nghiệp vụ còn lại, 13 → 2

- [x] Xử lý lần lượt từng khối trong bảng. Sau mỗi khối chạy `npm.cmd run test:unit -- src/features/<feature>` cho feature tương ứng nếu có spec. Kiểm tra bằng E2E khi feature chỉ có test trình duyệt.

| Thư mục gốc                   | Nhóm đích và file chuyển                                                                                                                                                                                                                                |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| auth/session (15)             | `components/` nhận auth-field, password-checklist, auth-session-provider, require-auth. `model/` nhận auth.model, password-rules, redirect. Giữ session.api tại gốc để bảo toàn ngoại lệ theo đường dẫn trong ESLint và scripts/check-architecture.mjs. |
| auth/account (9)              | `menu/` nhận account-menu, use-account-menu và workspace-switcher.                                                                                                                                                                                      |
| learning/goal (13)            | `components/` nhận bốn file TSX nguồn. `hooks/` nhận ba use-*.                                                                                                                                                                                          |
| admin/users (14)              | `dialogs/` nhận revoke-sessions-dialog, user-lock-modal, user-role-modal, user-modals.spec và use-user-modal-save. `hooks/` nhận use-admin-users cùng spec.                                                                                             |
| admin/import (13)             | `components/` nhận import-history, import-prep-panel, import-review-actions, import-row-preview và import-rows-table. `hooks/` nhận hai use-*.                                                                                                          |
| admin/overview (12)           | `cards/` nhận content-users-cards, daily-trend-card, kpi-card và practice-breakdown-card.                                                                                                                                                               |
| admin/system (12)             | `panels/` nhận ai-quota-panel, feature-flags-panel, system-meters và system-section-status.                                                                                                                                                             |
| admin/shell (9)               | `navigation/` nhận admin-mobile-nav, admin-sidebar, admin-topbar và navigation.model.                                                                                                                                                                   |
| admin/content/components (11) | `preview/` nhận content-data-preview và content-preview-modal cùng spec.                                                                                                                                                                                |
| admin/content/model (10)      | `drafts/` nhận draft-edits.model, draft-forms.model và draft-schemas.                                                                                                                                                                                   |
| marketing/sections (12)       | `conversion/` nhận hero-section, final-cta-section và primary-cta. `layout/` nhận navbar-section và footer-section. Giữ home-page tại gốc.                                                                                                              |

- [x] Chạy `npm.cmd run test:e2e -- e2e/auth-flows.spec.ts e2e/role-routing.spec.ts e2e/learning.spec.ts e2e/landing.spec.ts`. Kiểm tra chung, xác nhận chỉ còn hai thư mục trong src/components.

## Đợt 3 — UI dùng chung và giới hạn tự động, 2 → 0

- [x] Trong `src/components/ui` (16), chuyển dialog, dropdown-menu, popover vào `overlays/`, data-table, filter-bar, pagination vào `data-display/`. Giữ `forms/` và primitives.spec tại chỗ, cập nhật import xuyên toàn bộ src và mock tương ứng.
- [x] Trong `src/components/shared` (10), chuyển empty-state, error-state, save-status và status-badge vào `feedback/`. Chạy `npm.cmd run test:unit -- src/components` và kiểm kê lại, kết quả phải rỗng.
- [x] **Kiểm thử quy tắc mới trước khi sửa script.** Thêm ca vào `tests/harness-guards.test.mjs` dùng danh sách đường dẫn giả độc lập với repo. Tách phép đếm file trực tiếp thành hàm thuần có export, import hàm trong test. Dùng chữ ký `findOverfullDirs(paths: string[]): { dir: string, count: number }[]` trong `scripts/check-architecture.mjs`, nhận đường dẫn tương đối chuẩn hóa dấu /. Trước tiên chạy `node --test tests/harness-guards.test.mjs` với cách đếm cũ, xác nhận ca 9 file thất bại vì trả mảng rỗng.

```js
test("folder limit includes colocated tests and excludes child folders", () => {
  const files = Array.from({ length: 8 }, (_, i) => "src/demo/" + i + ".tsx");
  assert.deepEqual(
    findOverfullDirs([...files, "src/demo/a.css", "src/demo/sub/a.ts"]),
    []
  );
  for (const suffix of ["spec.ts", "test.tsx"]) {
    assert.deepEqual(findOverfullDirs([...files, "src/demo/a." + suffix]), [
      { dir: "src/demo", count: 9 },
    ]);
  }
});
```

- [x] Đặt `MAX_FILES_PER_DIR = 8`, đếm TS/TSX trước bước bỏ qua test trong vòng quét src, giữ test ngoài phân tích phụ thuộc và luật model. Thay phép đếm cũ bằng hàm trên, bỏ danh sách ngoại lệ 12 đang rỗng. Tìm mọi bên dùng `dirsOver12` trước khi đổi trường báo cáo thành `dirsOverLimit`. Giữ luật cấm thư mục lá chỉ có một file nguồn ở cấp hiện hành.
- [x] Chạy `node --test tests/harness-guards.test.mjs` và `node scripts/check-architecture.mjs`. Mong đợi ca mới đạt và `dirsOverLimit: []`. Gỡ đoạn chuyển tiếp trong `AGENTS.md` sau khi kiểm tra mới đạt. Giữ quy tắc 8 file và cách đặt test. Giữ nguyên mức sàn test hiện có, xác nhận có thêm ít nhất một ca Node Test.
- [x] Chạy kiểm tra chung trước khi bàn giao, rồi `npm.cmd run build:pages`, `npm.cmd run check:build`, `npm.cmd run build` với BACKEND_URL local hợp lệ và `npm.cmd run test:e2e`. Yêu cầu đủ route, JS Landing tăng tối đa 30 KB gzip so với /privacy, cả hai build đạt, không phát sinh lỗi E2E. Đối chiếu CI Linux khi có kết quả.
- [x] Bàn giao số thư mục vượt ngưỡng, số test đạt, diff, môi trường và phần chưa xác minh. Không push, deploy hoặc thay đổi backend trong phạm vi này.
