# Kế hoạch tái cấu trúc Clean Architecture & UI Library cho `masterenglish-web` (Bản v5 — Đã thẩm định theo AGENTS.md)

> **Phạm vi:** Chỉ `masterenglish-web`. Không đổi hợp đồng API backend; giữ trọn bản sắc _Japanese Interactive Pastel & Adaptive Glassmorphism_ trong `docs/UI_STYLE_GUIDE.md`.  
> **Quy tắc thực thi:** Triển khai tuần tự từng PR nhỏ, độc lập theo chuẩn trong [AGENTS.md](../../AGENTS.md); chỉ commit, push, mở PR khi được giao.

**Mục tiêu:** Chấm dứt tình trạng "thư mục ngăn kéo" và mã phình to, thiết lập kiến trúc gọn nhẹ chuẩn **SOLID · KISS · DRY · YAGNI**, tích hợp `shadcn/ui` (Tailwind CSS v4 + Radix cài _Just-In-Time_), chuyển unit/component test sang Vitest + React Testing Library, và khóa đầu ra bằng **Ratchet + Contract Lock + Business Invariants**.

**Quyết định đã chốt:**

1. **Thư viện UI:** `shadcn/ui` trên nền Tailwind CSS v4 + CVA + `clsx` + `tailwind-merge`, ánh xạ 43 token `:root` qua `@theme inline`. Chỉ cài gói mở rộng đúng PR có màn hình dùng thật.
2. **`typing-shooter`:** Giữ nguyên là slice `src/features/vocabulary/typing-shooter/`, tổ chức lại 25 file bên trong thành 7 thư mục rõ trách nhiệm (`components/`, `hooks/`, `engine/`, `render/`, `audio/`, `api/`, `model/`).
3. **Test Runner:** Chuyển toàn bộ unit/component test trong `src/` sang **Vitest + `@testing-library/react` + `happy-dom`**, loại bỏ `react-test-renderer` (đã deprecated trên React 19.3) và harness `loadHook`/`loadModule`. Giữ `node --test` chỉ cho test hạ tầng trong `tests/` (`pages-proxy`, `pages-runtime`, `security-headers`, `backend-benchmark`, `backend-soak`).
4. **Thứ tự thực thi:** Khóa lưới an toàn (Pha 0) → Dựng nền tảng gọn nhẹ + Vitest + CSS Firewall + 8 nhóm Core UI (Pha 1 — **Mốc mở khóa ngay sau PR 4**) → Tái cấu trúc dứt điểm từng feature **1 đợt duy nhất** (Pha 2) → Khóa sổ & dọn tàn dư (Pha 3).

---

## 1. Đối chiếu mã nguồn & kiến trúc theo chuẩn SOLID · KISS · DRY · YAGNI

### 1.1. Áp dụng 5 nguyên tắc SOLID vào các điểm yếu thực tế của `masterenglish-web`

| Nguyên tắc                          | Vi phạm thực tế đã kiểm chứng trong mã nguồn                                                                                                                                                                                                                                                                                                                                                                                                                               | Thiết kế đích cụ thể                                                                                                                                                                                                                                                                    |
| ----------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **S — Single Responsibility (SRP)** | - `admin-import.tsx` (382L) ôm 11 `useState`, `window.history.replaceState`, 5 API, race tracker, RBAC và toàn bộ JSX.<br/>- `practice-page.tsx` (435L code) gộp `matchMedia`, `sessionStorage`, điều hướng unit, phím tắt, dialog và render.<br/>- `analytics-panel.tsx` (429L code) gộp 5 bảng dịch nhãn tiếng Việt, helper format và 3 biểu đồ.<br/>- `admin-client.ts` (361L code) và `auth-client.ts` (359L code) nhồi nhiều nhóm API rời rạc + xử lý lỗi vào 1 file. | Tách rõ 4 vai trò: **`*.model.ts` / `model/`** (logic thuần, schema, nhãn), **`*.api.ts` / `api/`** (chỉ I/O mạng), **`hooks/`** (điều phối state & side-effect), và **component** (trình bày UI). Mọi file code ≤ 300 dòng (khóa ESLint ≤ 350).                                        |
| **O — Open/Closed (OCP)**           | `draft-editor.tsx` (L46–120) dùng **4 khối `switch (type)`** cho 7 `ContentType`; `create-content-modal.tsx` (L27–120) lặp lại mảng `TYPES` + 7 nhánh render có điều kiện. Thêm loại nội dung mới (như `SPEAKING_PROMPT`) phải mở sửa 6+ file.                                                                                                                                                                                                                             | Áp dụng **Registry Pattern** (`content-type-registry.ts`, hợp đồng tách Create/Edit tại Mục 4.2): mỗi `ContentType` là 1 plugin độc lập; `DraftEditor` và `CreateContentModal` thành shell dùng chung ~60 dòng.                                                                         |
| **L — Liskov Substitution (LSP)**   | - 2 hệ nút bấm không thay thế nhau (`.button-dark/light/lime` vs `.btn-primary/lime/ghost/danger-soft`).<br/>- **5 kiểu kết quả API** khác nhau (`AdminResult`, `VocabularyResult`, `UserResult` [của `account` & `goal`], `AuthResult`/`RegistrationResult`/`VerificationResult`/`AuthActionResult` [dùng `postAuth` + `fieldViolations`], và `HttpOutcome`).                                                                                                             | - Mọi primitive trong `src/components/ui/` kế thừa đầy đủ `React.ComponentProps<T>` (`"button"`, `"input"`...), nhận `className` qua `cn()` và giữ trọn ARIA.<br/>- Toàn bộ client (cả `requestJson` lẫn `auth-client`) thống nhất về **1 hợp đồng duy nhất `ApiResult<T>`** (Mục 4.1). |
| **I — Interface Segregation (ISP)** | - `useCreateContent()` trả 1 object lớn chứa đồng thời state + patcher cho cả 7 loại nội dung.<br/>- `admin/types/admin.ts` nhốt chung `NavItem` (của shell) với `AdminOverviewAnalytics` (của overview).<br/>- `auth/index.ts` export > 30 định danh gom chung.                                                                                                                                                                                                           | - `useCreateContent` chỉ giữ state của đúng plugin `ContentType` đang chọn.<br/>- Type thuộc slice nào đặt tại slice đó (`NavItem` → `shell/`, `AdminOverviewAnalytics` → `overview/`).<br/>- Component chỉ nhận props tối thiểu cần dùng.                                              |
| **D — Dependency Inversion (DIP)**  | Component/hook gắn cứng với client cụ thể + `window.history` + DOM (`AdminImport`, `useLoginForm`), trộn validation thuần với `fetch` trong `lib/`. Hệ quả phải dùng **10 bộ transpile tự chế (`loadHook`, `loadModule`, inline `ts.transpileModule`)** để tráo import khi test.                                                                                                                                                                                           | Phụ thuộc 1 chiều `UI → Hooks → Api/Model`: **`**/model/**` và `**/*.{model,schema,rules}.ts` cấm import `react`, `react-dom`, `next/*`, `*.api*`** (khóa ESLint); UI phụ thuộc `components/ui/`; Vitest + RTL mock sạch ở ranh giới HTTP/API client.                                   |

### 1.2. Áp dụng KISS · DRY · YAGNI

| Nguyên tắc                                              | Quy tắc khóa cứng trong thiết kế                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| ------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **KISS — Tầng dùng chung 2 lớp, 0 thư mục 1 file**      | - `src/components/` đúng **2 thư mục**: `ui/` (primitive design-system thuần) và `shared/` (8 khối mang bản sắc MasterEnglish để phẳng: `brand`, `mascot`, `empty-state`, `error-state`, `save-status`, `sample-tag`, `reveal`, `route-transition`).<br/>- `src/lib/` giữ **phẳng** cho file đơn (`session.ts`, `media-ticket.ts`, `cn.ts`), chỉ gom thư mục con cho nhóm ≥ 3 file (`src/lib/http/` gồm 5 file).                                                                                                                                                                                                                    |
| **KISS — Làm phẳng thích ứng (_Adaptive Flatness_)**    | 1. **1 file → để tại gốc feature** (`vocabulary/review-page.tsx`, `vocabulary/progress-page.tsx`).<br/>2. **Slice ≤ 8 file nguồn → để phẳng** trong thư mục slice (`admin/media/` gồm 3 file `media-page.tsx`, `media-card.tsx`, `media.api.ts`).<br/>3. **Slice > 8 file nguồn → chia thư mục con** (`components/`, `hooks/`, `api/`, `model/`).<br/>_Giới hạn `≤ 12` file/thư mục chỉ đếm file nguồn sản xuất (`*.ts`, `*.tsx`, không tính `*.test.*` / `*.spec.*`), khớp với cách `check-architecture.mjs` quét hiện tại._                                                                                                       |
| **YAGNI — Cài thư viện đúng lúc dùng (_Just-In-Time_)** | - **PR 4 (Mốc mở khóa):** chỉ cài `clsx`, `tailwind-merge`, `cva`, `zod` và dựng **8 nhóm primitive lõi không cần Radix** (`button`, `card`, `badge`, `dialog` trên native `<dialog>`, `input/textarea/field`, `skeleton`, `pagination`, `filter-bar`).<br/>- Mỗi gói mở rộng cài **đúng PR dùng thật**: `tabs` (PR 5), `@tanstack/react-table` + `switch` (PR 6b), `react-hook-form` + `@hookform/resolvers` + `select/popover/checkbox` (PR 6d), `dropdown-menu` (PR 8).<br/>- **Không cài** `@radix-ui/react-accordion` (`faq-section.tsx` đã dùng `<details>`) và **không thay** native `<dialog>` đang chạy ổn ở cả 8/8 modal. |
| **DRY — Quy tắc số 3 (tránh gộp ép)**                   | Gom **6 nhóm trùng lặp thật** (≥ 3 nơi): (1) 5 kiểu kết quả API → 1 `ApiResult<T>`, (2) 2 hệ nút → `<Button />`, (3) 4 bảng Admin → `<DataTable />`, (4) 3 filter bar → `<FilterBar />`, (5) 3 logic `Retry-After` ở `auth` → `useCooldown`, (6) các bảng dịch nhãn lặp (`CONTENT_TYPE_LABELS`, `REVISION_STATUS_LABELS`, `MODULE_LABELS`...) giữa `analytics-panel`, `content-preview-modal`, `content-status-badge`, `user-table` → `admin/shared/labels.model.ts`. **Không gộp ép** `AdminNotifications` với `LearnerNotifications`, không ép animation 3D `marketing.css` sang Tailwind.                                        |

---

## 2. Hiện trạng nhánh `fix/admin-source-select` & Các rào cản kỹ thuật đã xác minh

### 2.1. Baseline ngày 11/12/2026 (`fix/admin-source-select` trên `origin/dev` `2b191ef`)

- **Môi trường:** CI dùng Node.js 24 (`AGENTS.md`); máy kiểm tra cục bộ chạy Node `v26.13.0` / npm `11.20.0`.
- **Working tree:** **72 file sửa + 3 file untracked = 75 file chưa commit** (`+2186 / -514`) trên 14 khu vực (`features/admin` 21F + untracked `analytics-panel.tsx`, `features/practice` 11F, `features/vocabulary` 9F, `features/auth` 7F, `features/toeic` 4F + `difficulty.ts`, `features/learning` 4F + `learning-sidebar-toggle.tsx`, `features/results` 3F, `src/lib` `http.ts` & `session.ts`, `src/styles` 3F, `tests` 3F, `next.config.ts` thêm `'unsafe-eval'` dev CSP...).
- **Cổng kiểm tra đã chạy:**
  - `git diff --check`: sạch whitespace (5 cảnh báo LF/CRLF: `kpi-card.tsx`, `use-create-content.ts`, `login-form.tsx`, `use-countdown-clock.ts`, `countdown-clock.test.mjs`).
  - `npm exec -- tsc --noEmit`: **PASS (0 errors)**.
  - `npm run lint`: **PASS (0 errors, 6 warnings `max-lines` > 350L code)**: `practice-page.tsx` (435), `analytics-panel.tsx` (429), `admin-client.ts` (361), `auth-client.ts` (359), `content-preview-modal.tsx` (356), `admin-import.tsx` (353).
  - `npm test`: **436/437 pass** (1 fail ở `tests/pages-runtime.test.mjs:41` do `openssl.exe` bị sandbox chặn `\BaseNamedObjects`, `0xC0000022` — không phải lỗi mã nguồn).
  - **Thống kê thư mục `> 12` file nguồn hiện có (6 thư mục chính xác):** `admin/components/content` (24), `marketing/components` (22), `admin/components` (20), `vocabulary/components` (18 `.tsx`), `auth/components` (14), và `src/components` (13 `.tsx`). _(Các thư mục `admin/lib`, `practice/lib`, `vocabulary/lib`, `src/lib` có tổng ≤ 11 file nguồn sau khi trừ `*.test.ts`.)_
  - **Chưa xác minh:** `pages-runtime.test.mjs` ngoài sandbox, `npm run build:pages`, `npm run build` standalone, `npm run test:e2e`.

### 2.2. Sáu rào cản kỹ thuật đã kiểm chứng trực tiếp và khóa giải pháp

1. **11 file trong `tests/*.mjs` phụ thuộc vào `src/lib/*` hoặc `src/components/*`** (qua `loadHook`, `import`, hoặc mock key `@/components/*` / `@/lib/*` trong `loadModule`):
   - `principles-regressions`, `admin-components`, `admin-system`, `admin-users` (`latest-request.ts`)
   - `notifications-target` (`api-validation.ts`)
   - `api-resource`, `notifications-hooks` (`use-api-resource.ts`)
   - `ui-motion-css` (`use-sliding-indicator.ts`, cộng `readFileSync` 4 CSS file)
   - `practice-materials` (mock `@/components/dialog` & `@/lib/use-media-ticket`)
   - `admin-user-detail` (mock `@/components/error-state` & `@/components/empty-state`)
   - `admin-navigation-fixes` (mock `@/components/brand`, `@/components/mascot`, `@/components/route-transition`, `@/lib/use-sliding-indicator`)
     → **PR 2a phải cập nhật đủ cả 11 file này.** Còn việc chuyển đổi 31 `tests/*.mjs` dùng `loadHook`/`loadModule`/`inline transpile` sang Vitest sẽ làm **dứt điểm theo từng feature ở Pha 2** (không viết codemod vá mock tạm bợ).
2. **33 file `src/**/*.test.ts` tạo ra 86 import `../../../lib/*.ts` & Ràng buộc `tsconfig.json`:**
   - Trong toàn bộ `tests/*.mjs`, chỉ có **6 file pure leaf** được import ESM trực tiếp (`latest-request.ts`, `answer-queue.ts`, `redirect.ts`, `content-payloads.ts`, `draft-forms.ts`, `draft-edits.ts`). Không có file `tests/*.mjs` nào import `http.ts`.
   - Khi cài Vitest ở **PR 2b**, `tsconfig.json` đang include `"**/*.ts"` nên **bắt buộc** thêm `"**/*.spec.ts"`, `"**/*.spec.tsx"`, `"vitest.config.ts"` vào `"exclude"` của `tsconfig.json` (để `build` / `build:pages` không kéo types của Vitest/`happy-dom`) và tạo `tsconfig.test.json` kế thừa với `"exclude": ["node_modules"]`. Giữ đuôi `.ts` cho import nội bộ của 6 file pure leaf cho tới khi feature sở hữu chuyển sang Vitest (PR 6d, PR 8, PR 9, PR 12).
3. **Bẫy CSS Cascade trên `base.css` (10.317L CSS / 19 file, 0 `@layer`):** `base.css` trộn `:root` tokens (L1–45), element reset (L46–77), và component classes (L78–154: `.sr-only`, `.wrap`, `.site-shell`, `.brand`, `.app-pastel-bg`, `.glass-card`, `.reveal` — bị `ui.css:226` và `admin.css:909` ghi đè). Phải tách thành `tokens.css` (`:root`), `theme.css` (`@theme inline`), element reset (`@layer base`), và chuyển component classes lên đầu `@layer legacy` trước `ui.css`.
4. **Khác biệt Windows Webpack (`build:pages --webpack`) vs Linux Turbopack (`next.config.ts`) & 3 `.module.css`:** Bọc trực tiếp nội dung tất cả file CSS cũ (kể cả 3 file `.module.css` nằm ngoài `@tailwindcss/turbopack`) trong `@layer legacy { ... }`; kiểm chứng cả `build:pages` lẫn `build` standalone ở PR 3.
5. **Phụ thuộc chéo tạm thời vào `src/styles/study.css` & `tests/exam-question.test.mjs:49`:** `results-page.tsx` đang dùng `.study-card`, `.study-list`, `.study-actions` từ `study.css`, nên khi xóa `results.css` ở PR 5 phải chuyển phần JSX đó sang `<Card>` / Tailwind luôn, còn `study.css` giữ đến khi `grammar` (PR 7), `learning` (PR 8), `practice` (PR 9) hoàn tất. `tests/exam-question.test.mjs:49` đang assert regex `/practice-options-compact/` → chuyển sang assertion thuộc tính ngữ nghĩa (`data-compact` hoặc cấu trúc DOM) khi đưa sang RTL ở PR 9.
6. **Điều kiện chạy `npm run test:e2e:real` (`scripts/acceptance/run-frontend.mjs`):** Chỉ chạy được khi có sẵn Docker audit container `masterenglish-audit-9975` (PostgreSQL port `25433`), backend `127.0.0.1:28081`, frontend `127.0.0.1:3001`, và `.audit/runtime/backend/acceptance-credentials.json`. PR thường nhật luôn chạy `npm run test:e2e` (mocked); `test:e2e:real` chạy tại 3 mốc nghiệm thu (A/B/C) khi stack Docker audit sẵn sàng (thiếu stack thì ghi rõ ở mục `Chưa xác minh`).

---

## 3. Cấu trúc thư mục đích

```mermaid
flowchart TD
  A["src/app/<br/>Route, layout, metadata, fonts.ts"] --> F
  F["src/features/&lt;feature&gt;/<br/>Adaptive Vertical Slice (chỉ lộ qua index.ts)"] --> C
  F --> H
  C["src/components/<br/>ui/ (design system) · shared/ (app blocks)"] --> H
  C --> L
  H["src/hooks/<br/>Shared React hooks"] --> L
  L["src/lib/<br/>Pure TS: http/ · session.ts · media-ticket.ts · cn.ts"]
```

### 3.1. Tầng dùng chung (tối đa 2 cấp thư mục)

```text
src/
  app/
    fonts.ts                 # chuyển từ src/lib/fonts.ts (chỉ layout.tsx dùng)
    globals.css              # @layer theme, base, legacy, components, utilities;
  components/
    ui/                      # Primitive design-system thuần (0 nghiệp vụ app):
                             #   button, card, badge, dialog (native <dialog>), input,
                             #   textarea, field, skeleton, pagination, filter-bar
                             #   (+ tabs, data-table, switch, select, popover, checkbox,
                             #      dropdown-menu cài Just-In-Time ở PR dùng thật)
    shared/                  # 8 khối dùng chung mang bản sắc MasterEnglish (phẳng):
                             #   brand, mascot, empty-state, error-state,
                             #   save-status, sample-tag, reveal, route-transition
                             #   (XÓA arrow-icon.tsx → ArrowRight của lucide-react)
  hooks/                     # use-api-resource.ts, use-media-ticket.ts, use-sliding-indicator.ts
  lib/
    http/                    # http.ts, result.ts, api-validation.ts, latest-request.ts, pagination.ts
    session.ts               # phẳng (1 file)
    media-ticket.ts          # phẳng (1 file)
    cn.ts                    # clsx + tailwind-merge (1 file)
  styles/                    # tokens.css, theme.css, base.css, ui.css, identity.css,
                             # dialog.css (xóa PR 12), study.css (xóa PR 12)
```

### 3.2. Cấu trúc đích trong `src/features/` (mỗi thư mục ≤ 12 file nguồn)

- **Feature nhỏ (< 15F — phẳng, bỏ `lib/`):** `grammar/`, `results/`, `toeic/` (`components/` + `hooks/` + `*.api.ts` + `*.model.ts`).
- **`admin/` (91F → 7 slice + `shared/`):**
  - `shell/` _(7F — phẳng)_, `overview/` _(8F — phẳng)_, `media/` _(3F — phẳng)_, `import/` _(9F — thêm `use-import-job.ts`)_, `users/` _(9F)_, `system/` _(9F)_, `shared/` (`admin-filter-bar`, `labels.model.ts`).
  - `content/` _(giải tỏa 24F → các nhóm ≤ 11F)_: `components/` _(7F)_, `drafts/` _(11F: `draft-editor`, `draft-field`, `content-type-registry.ts`, `word-draft-fields`, `deck-draft-fields`, `grammar-draft-fields`, `group-draft-fields`, `group-edit-fields`, `practice-draft-fields`, `practice-set-draft-fields`, `part7-documents-field`)_, `pickers/` _(8F: chuyển `deck-sense-picker` vào cùng `media-picker`, `media-preview`, `media-upload-count`, `source-select`, `source-permissions`, `topic-select`, `set-item-picker`)_, `hooks/` _(6F)_, `api/` _(3F)_, `model/` _(3F)_.
- **`vocabulary/` (58F):**
  - Tại gốc: `review-page.tsx`, `progress-page.tsx` _(không tạo thư mục 1 file)_.
  - `catalog/` _(8F — phẳng)_, `decks/` _(5F — phẳng)_, `flashcards/` _(5F — phẳng)_, `shared/` _(7F: `vocabulary-page`, `vocabulary-view`, `vocabulary-status`, `pronunciation-player`, `vocabulary.api.ts`, `vocabulary.model.ts`)_.
  - **`typing-shooter/` (25F → 7 thư mục rõ trách nhiệm, mỗi thư mục 1–5 file nguồn):**
    ```text
    features/vocabulary/typing-shooter/
      components/   typing-shooter-page, shooter-canvas (tách canvas-loop → <220L),
                    shooter-hud, shooter-lobby (tách deck-theme-picker → <240L),
                    shooter-summary, typing-shooter.module.css
      hooks/        use-typing-shooter (tách use-shooter-session → <240L),
                    use-typing-shooter-keys, use-shooter-deck-source
      engine/       engine (tách engine-rules → <240L), engine.spec.ts, spawner, utils   [0 React/DOM/Canvas]
      render/       effects, hud-renderer, themes/{index,types,ocean-net,other-themes,wildlife-sprites} [0 React]
      audio/        audio-manager (tách preloader → <240L), synth
      api/          typing-shooter.api.ts, typing-shooter.api.spec.ts
      model/        typing-shooter.model.ts
    ```
- **`practice/` (31F):** `attempt/` (tách `practice-page.tsx`), `review/` _(4F — phẳng)_, `shared/` _(4F — phẳng)_.
- **`auth/` (34F):** `session/` _(tách `auth-client.ts` thành `session.api.ts`, `registration.api.ts`, `password-reset.api.ts`)_, `sign-in/` _(thêm `use-cooldown.ts`)_, `account/`.
- **`learning/` (27F):** `shell/` _(5F)_, `dashboard/` _(5F)_, `goal/` _(9F)_, `use-study-session.ts` + `study-session.api.ts` _(tại gốc `learning/`)_.
- **`notifications/` (17F):** `learner/` _(2F)_, `admin/` _(4F)_, `shared/` _(6F)_.
- **`marketing/` (26F):** `sections/` _(12F)_, `mocks/` _(5F)_, `effects/` _(5F)_, `content.data.ts`, `use-page-motion.ts`; bỏ re-export `Brand*` ở `index.ts`.

---

## 4. Hợp đồng kỹ thuật khóa cứng trước khi code

### 4.1. Hợp đồng kết quả API thống nhất (`src/lib/http/result.ts` — tạo ở PR 4)

Dùng **`ok: boolean`** nhất quán với `HttpOutcome<T>`, bao phủ cả `requestJson`-based clients lẫn `auth-client.ts` (sẽ chuyển nốt sang chuẩn này ở PR 8):

```ts
export interface ApiError {
  code: string;
  message: string;
  status: number;
  retryable: boolean;
  fieldErrors?: Record<string, string>;
  retryAfterSeconds?: number;
}

export type ApiResult<T> =
  { ok: true; data: T } | { ok: false; error: ApiError };

export function toApiResult<T>(
  outcome: HttpOutcome<T>,
  options?: {
    fieldLabels?: Record<string, string>;
    fallback5xxMessage?: string;
    statusMessages?: Partial<Record<number, string>>;
  }
): ApiResult<T>;
```

### 4.2. Hợp đồng Registry cho `admin/content` (`content-type-registry.ts` — tạo ở PR 6d)

Tách biệt kiểu **`TCreate`** (dùng cho `CreateContentModal`, ví dụ `QuestionDraft` có `speaker`/`audio`/`partNumber`, `DeckCreateDraft` có `deckSenses`) và **`TEdit`** (dùng cho `DraftEditor`, ví dụ `QuestionEdit` bảo toàn `option.id`), bảo toàn bất biến `fromSnapshot() === null` fallback JSON raw và `validateEdit(draft, snapshot)` cho `groupEditError`:

```ts
export interface ContentTypePlugin<TCreate, TEdit> {
  readonly type: ContentType;
  readonly label: string;
  // Create
  readonly createSchema: z.ZodType<TCreate>;
  createEmpty(): TCreate;
  toCreatePayload(draft: TCreate, sourceId: string): unknown;
  CreateFields: ComponentType<{
    control: Control<TCreate>;
    disabled?: boolean;
  }>;
  // Edit (optional JSON-only fallback khi snapshot có trường chưa hỗ trợ trên form)
  readonly editSchema: z.ZodType<TEdit>;
  fromSnapshot(snapshot: Record<string, unknown>): TEdit | null;
  validateEdit(draft: TEdit, snapshot: Record<string, unknown>): string | null;
  applyToSnapshot(
    snapshot: Record<string, unknown>,
    draft: TEdit
  ): Record<string, unknown>;
  EditFields: ComponentType<{
    control: Control<TEdit>;
    disabled?: boolean;
  }>;
  Preview: ComponentType<{ snapshot: Record<string, unknown> }>;
}
```

---

## 5. Hệ thống kiểm soát đầu ra 3 lớp

### Lớp 1 — Cổng khóa tự động & Cơ chế Ratchet

1. **Ratchet ESLint Warnings (`--max-warnings`):** Ngưỡng giảm dần bắt buộc trong `"lint"` & CI:
   `PR 1–5: 6` → `PR 6a: 5` → `PR 6c: 4` → `PR 6d: 2` → `PR 8: 1` → `PR 9–12: 0`.
2. **Ratchet Kiến trúc (`scripts/check-architecture.mjs`):**
   - `0` vòng phụ thuộc cấp feature & cấp slice; `0` deep-import xuyên feature; `**/model/**` và `**/*.{model,schema,rules}.ts` cấm import React/`next/*`/`*.api*`.
   - Allowlist thư mục `> 12` file nguồn giảm nghiêm ngặt: **6 (PR 1) → 5 (PR 2a) → 3 (PR 6d) → 2 (PR 8) → 1 (PR 10) → 0 (PR 11–12)**.
   - Từ **PR 3**: fail nếu tạo file `.css` mới trong `src/features/**`.
   - Từ **PR 4**: fail nếu còn chuỗi `\bbutton-(dark|light|lime)\b` trong `src/`.
3. **Ratchet Số lượng Test:** Tổng số test pass (`npm test` + `npm run test:unit`) không bao giờ giảm dưới baseline **437** (tính cả `pages-runtime` khi chạy ngoài sandbox).
4. **Khóa Read-Only cho `e2e/` từ PR 2 → PR 12:** Mọi diff chạm `e2e/*.spec.ts` là cờ đỏ cần người duyệt tường minh lý do (ngoại trừ cập nhật snapshot ở PR 3/PR 4 nếu cần bổ sung screenshot baseline).
5. **Khóa Static Export, Visual & Bundle Budget:** So khớp danh sách file `.html` trong `out/` với baseline PR 0; chạy Playwright `toHaveScreenshot` ở 4 mốc `1440/850/600/360px` cho Landing, Login, Learn, Admin tại các PR đụng CSS/UI; đo JS Landing `< 30 KB` gzip tại PR 4 & PR 11.

### Lớp 2 — Kiểm soát chất lượng Test khi chuyển 31 `tests/*.mjs` → Vitest

1. **Ma trận đối chiếu 1-to-1 bắt buộc:** Trước khi xóa bất kỳ `tests/<name>.test.mjs` nào, PR phải đính kèm bảng ánh xạ từng tiêu đề `test("...")` cũ ↔ `it("...")` mới trong `*.spec.ts(x)`.
2. **Red-before-Green (hoặc Mutation spot-check):** Với module nghiệp vụ lõi (`result.ts`, `content-type-registry.ts`, `answer-queue`, `use-vocabulary-practice`, `engine.ts`), tạm đảo ít nhất 1 điều kiện nghiệp vụ để xác nhận test Vitest mới **thật sự đỏ** trước khi xóa file cũ.
3. **3 mốc kiểm chứng Backend thật (`npm run test:e2e:real`):** Khi Docker audit stack (`masterenglish-audit-9975`) sẵn sàng, chạy sau **PR 4 (Mốc A)**, **PR 6d (Mốc B)**, và **PR 10 (Mốc C)**; khi thiếu stack audit, chạy đủ `npm run test:e2e` (mocked) và ghi rõ `test:e2e:real` ở mục `Chưa xác minh`.

### Lớp 3 — Danh sách Bất biến nghiệp vụ (_Non-Negotiable Business Invariants_)

|      PR      | Bất biến nghiệp vụ bắt buộc giữ nguyên 100%                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| :----------: | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
|   **PR 3**   | Mobile `< 768px` tắt `backdrop-filter`; `input/select/textarea` ở `<= 600px` có `font-size >= 16px`; touch target `>= 44×44px`; `prefers-reduced-motion: reduce` tắt mọi animation/slide; `scrollWidth <= innerWidth` ở `360px`.                                                                                                                                                                                                                                                                   |
|   **PR 4**   | `<Dialog busy>` chặn `Esc` và click backdrop; kéo chuột bôi đen từ trong input ra ngoài backdrop **không** đóng dialog; đóng dialog trả focus về `opener`.                                                                                                                                                                                                                                                                                                                                         |
| **PR 6a–6d** | RBAC đồng bộ giữa `AdminSidebar` & `AdminMobileNav` (ẩn `/admin/users`, `/admin/system`, `/admin/notifications` khi `!isSystemAdmin`; ẩn `/admin/import`, `/admin/media` khi `!isContentAdmin`; badge `"ADMIN"` vs `"GIẢNG VIÊN"`); đổi filter luôn reset `page = 1` và map UI 1-indexed ↔ Spring 0-indexed; `draft-editor` fallback JSON raw khi `fromSnapshot === null`; sửa nguồn `source-select` không ghi đè `null` lên metadata cũ; `CreateContentModal` khóa đóng khi `pendingUploads > 0`. |
|   **PR 8**   | CSRF bootstrap (`XSRF-TOKEN`), `credentials: "same-origin"`, `cache: "no-store"`, `navigator.locks` khi refresh, 0 lưu token/OTP/mật khẩu vào storage, kiểm mật khẩu NFC 15 ký tự – 72 byte UTF-8, `getSafeRedirectUrl` chặn open redirect, `Retry-After` 429 cooldown; `fetchLearningGoal()` khi `404` trả `{ ok: true, data: null }`; `GoalCard` không hiện form rỗng đè lên lỗi `GET`; `AccountMenu` hỗ trợ `Enter`/`Esc` + focus return.                                                       |
|   **PR 9**   | `AnswerQueue` tuần tự hóa ghi đáp án; `submitUncertain` (5xx/mạng) khóa chọn lại nhưng cho nộp lại; unmount giữa chừng không điều hướng nhầm phiên tiếp theo.                                                                                                                                                                                                                                                                                                                                      |
|  **PR 10**   | Flashcard 3D có `key={wordSenseId}` tránh lật ngược; SM-2 giữ `reviewRequestId` lũy đẳng khi lỗi mạng/5xx, không ép reload khi 429, `previewOnly` không ghi review; `PronunciationPlayer` khóa `currentAudio` chống phát chồng.                                                                                                                                                                                                                                                                    |
|  **PR 11**   | Luật Product Truthfulness (gắn `<SampleTag />`, 0 số liệu ảo); `IntroSplash` mặc định `hidden` trong HTML tĩnh; `CustomCursor` chỉ chạy trên `pointer: fine`; JS thêm Landing `< 30 KB` gzip.                                                                                                                                                                                                                                                                                                      |

---

## 6. Lộ trình thực thi chi tiết (4 Pha — 13 PR, Mốc mở khóa ở PR 4)

```mermaid
flowchart LR
  P0["Pha 0 (PR 0–1)<br/>Chốt nhánh bẩn + Baseline<br/>E2E CI + Ratchet + ESLint DIP"] --> P1
  P1["Pha 1 (PR 2a–4)<br/>Shared 2 lớp + Vitest (33 tests)<br/>CSS Firewall + 8 Core UI + ApiResult"] --> M
  M(("MỐC MỞ KHÓA<br/>(Sau PR 4)<br/>Viết tính năng mới sạch 100%")) --> P2
  P2["Pha 2 (PR 5–11)<br/>Dứt điểm từng Feature (1 đợt/feature)<br/>Commit 1: git mv · Commit 2: SOLID+UI+Vitest"] --> P3
  P3["Pha 3 (PR 12)<br/>Gỡ loadHook/loadModule/react-test-renderer<br/>0 warnings · 0 thư mục >12F"]
```

### Pha 0 — Khóa nền & Lưới an toàn (PR 0 – PR 1)

- [ ] **PR 0 — Chốt nhánh `fix/admin-source-select` & Xuất hồ sơ Baseline**
  - **Hành động:** Review 75 file đang dở; nhóm thành các commit liên kết sạch sao cho mọi commit trung gian đều pass `tsc` + `lint` + `npm test`; chuẩn hóa LF cho 5 file CRLF; chạy đủ 5 cổng kiểm tra (kể cả `pages-runtime.test.mjs` ngoài sandbox) và merge về `dev`. Lưu hồ sơ baseline tạm tại `.audit/baseline-pre-refactor.json` (437 test, 6 ESLint warnings, danh sách `.html` trong `out/`, ảnh chụp E2E 4 mốc).
  - **DoD:** Working tree sạch trên nhánh mới từ `dev`; có đủ dữ liệu baseline.

- [ ] **PR 1 — Lưới an toàn E2E, Ratchet & Guardrails (`AGENTS.md` đã hoàn thành trước)**
  - **Hành động:**
    1. Thay toàn bộ **31 CSS locator** trong 8 file `e2e/` sang `getByRole`/`getByLabel`/`data-testid` (và gắn `data-testid`/`data-slot` tối thiểu nếu cần cho `transitions.spec.ts`); bật job Playwright mock trong `.github/workflows/ci.yml` (ghim SHA đầy đủ cho action bên thứ ba).
    2. Nâng cấp `eslint.config.mjs`: thêm `./src/hooks` vào zone cấm import `features/` & `app/`; cấm `**/model/**` và `**/*.{model,schema,rules}.ts` import `react`, `react-dom`, `next/*`, `*.api*`; thêm `--max-warnings=6` vào script `lint`.
    3. Mở rộng `scripts/check-architecture.mjs`: kiểm tra vòng phụ thuộc cấp slice + kiểm soát allowlist thư mục `> 12` file nguồn (`6` thư mục hiện có); gắn vào `"lint"` & CI.
  - **DoD:** `tsc`, `lint` (`--max-warnings=6` + `check-architecture`), `npm test` (437/437), `build:pages`, `test:e2e` xanh cả local lẫn CI; 0 CSS locator trong `e2e/`.

### Pha 1 — Nền tảng gọn nhẹ + Vitest + CSS Firewall + Core UI (PR 2a – PR 4 → **MỐC MỞ KHÓA**)

- [ ] **PR 2a — Dọn tầng dùng chung 2 lớp (`components/{ui,shared}`, `hooks/`, `lib/`)**
  - **Phạm vi cho phép:** `src/components/`, `src/hooks/`, `src/lib/`, `src/app/fonts.ts`, `src/styles/study.css`, cập nhật import trong `src/` + **đủ 11 file trong `tests/*.mjs`** (`principles-regressions`, `admin-components`, `admin-system`, `admin-users`, `notifications-target`, `api-resource`, `notifications-hooks`, `ui-motion-css`, `practice-materials`, `admin-user-detail`, `admin-navigation-fixes`). **Cấm sửa `e2e/`.**
  - **Hành động:** Commit 1 (`git mv`) theo Mục 3.1 (giữ đuôi `.ts` cho `../session.ts` & `./api-validation.ts` trong `lib/http/http.ts` tới PR 2b). Commit 2: xóa `arrow-icon.tsx`, thay 7 nơi dùng bằng `ArrowRight` (`lucide-react`).
  - **DoD:** `src/components/` đúng 2 thư mục `ui/` & `shared/`, 0 CSS; `src/lib/` 0 React; allowlist `> 12F` giảm `6 → 5`; xanh `build:pages`, `build` standalone, `test:e2e`, 437 test.

- [ ] **PR 2b — Cài Vitest + RTL & Chuyển trọn gói 33 `src/**/*.test.ts`**
  - **Dependencies mới:** `vitest`, `@vitejs/plugin-react`, `@testing-library/react`, `@testing-library/user-event`, `@testing-library/jest-dom`, `happy-dom`, `vite-tsconfig-paths`.
  - **Hành động:** Tạo `vitest.config.ts` (`src/**/*.spec.{ts,tsx}`, alias `@/*`, `happy-dom`); thêm `"**/*.spec.ts"`, `"**/*.spec.tsx"`, `"vitest.config.ts"` vào `"exclude"` của `tsconfig.json`; tạo `tsconfig.test.json` (`exclude: ["node_modules"]`); thêm `"test:unit": "vitest run"` vào `package.json` & CI. Chuyển toàn bộ 33 `src/**/*.test.ts` → `*.spec.ts` (`mock.fn` → `vi.fn`, giữ `node:assert/strict`); sửa `"test"` thành `node --test "tests/*.test.ts" "tests/*.test.mjs"`; đổi 86 import `../../../lib/*.ts` trong `src/` sang `@/lib/...` (trừ 6 file pure leaf).
  - **DoD:** Tổng test pass (`npm test` + `npm run test:unit`) **≥ 437**; `tsc --noEmit` + `tsc -p tsconfig.test.json --noEmit` + `build:pages` xanh; 0 cảnh báo `[MODULE_TYPELESS_PACKAGE_JSON]`.

- [ ] **PR 3 — CSS Cascade Firewall (`@layer`) & Token Bridge (`@theme inline`)**
  - **Dependencies mới:** `clsx`, `tailwind-merge`, `class-variance-authority`.
  - **Hành động:** Khai báo `@layer theme, base, legacy, components, utilities;` đầu `src/app/globals.css`; tách `base.css` thành `tokens.css` (`:root`), `theme.css` (`@theme inline`), element reset (`@layer base`), và component classes lên đầu `@layer legacy`; bọc trực tiếp nội dung các CSS cũ & 3 `.module.css` vào `@layer legacy { ... }`; tạo `src/lib/cn.ts`; khóa cấm tạo `.css` mới trong `src/features/**` qua `check-architecture.mjs`; cập nhật đường dẫn `tokens.css`/`base.css` trong `tests/ui-motion-css.test.mjs`.
  - **DoD:** Snapshot Playwright 4 mốc (`1440/850/600/360px`) **0 sai lệch pixel**; có test chứng minh utility Tailwind thắng `@layer legacy`; xanh cả `build:pages` (Webpack) lẫn `build` (Turbopack standalone); thỏa bất biến PR 3.

- [ ] **PR 4 — 8 nhóm Core Primitive `components/ui/` + `ApiResult` + `zod` _(Mốc mở khóa + Checkpoint Mốc A)_**
  - **Dependencies mới:** `zod`.
  - **Hành động:** Dựng `button`, `card`, `badge`, `dialog` (trên native `<dialog>`), `input/textarea/field`, `skeleton`, `pagination`, `filter-bar` trong `src/components/ui/`; thay 11 chỗ `.button-*` cũ sang `<Button />` và xóa `.button*` trong `ui.css` (+ khóa grep cấm `.button-dark|light|lime`); tạo `src/lib/http/result.ts` đúng hợp đồng Mục 4.1; viết unit test Vitest + RTL (`*.spec.tsx`) cho toàn bộ `ui/*` & `result.ts`; cập nhật `docs/UI_STYLE_GUIDE.md`.
  - **DoD:** 0 chỗ `.button-dark/light/lime`; thỏa bất biến PR 4; JS Landing `< 30 KB` gzip; `npm run test:e2e` xanh (+ `test:e2e:real` Mốc A nếu có Docker audit). **→ ĐẠT MỐC MỞ KHÓA.**

### Pha 2 — Tái cấu trúc dứt điểm từng Feature _(1 đợt/feature: Commit 1 `git mv`, Commit 2 SOLID + UI + Zod + Vitest)_

- [ ] **PR 5 — Pilot chuẩn trên `toeic` & `results` (18 file)**
  - **Just-In-Time:** `@radix-ui/react-tabs` → `ui/tabs.tsx`.
  - **Hành động:** `git mv` bỏ `lib/` → `*.api.ts` + `*.model.ts`; migrate UI (bao gồm phần `.study-*` bên trong `results`) sang `components/ui/` + Tailwind + `ApiResult<T>` + `zod`; xóa `toeic.css` (569L) & `results.css` (256L).
  - **DoD:** Giảm 825L CSS; 0 file CSS trong 2 feature; 4 mốc screenshot & `e2e/` xanh.

- [ ] **PR 6 (6a–6d) — Tái cấu trúc dứt điểm `admin` (91 file → 7 slice + Checkpoint Mốc B)**
  - `6a` (`shell/` + `overview/`): `git mv` phẳng; tách `overview.api.ts`, `overview.model.ts`, `shared/labels.model.ts`, `analytics-panel.tsx` (429L → 3 chart card); chuyển `admin-navigation-fixes.test.mjs` sang Vitest (1-to-1); ratchet `--max-warnings=5`.
  - `6b` (`users/` + `system/`): **Just-In-Time:** `@tanstack/react-table` + `@radix-ui/react-switch` → `ui/data-table.tsx`, `ui/switch.tsx`; `git mv`; tách `users.api.ts`, `system.api.ts`, `user-labels.model.ts`; chuyển 4 file test sang Vitest.
  - `6c` (`media/` + `import/`): `git mv` (`media/` phẳng 3F); tách `use-import-job.ts` khỏi `admin-import.tsx` (382L → ~180L); gắn `DataTable`; chuyển test media/import sang Vitest; ratchet `--max-warnings=4`.
  - `6d` (`content/`): **Just-In-Time:** `react-hook-form`, `@hookform/resolvers`, `@radix-ui/react-{select,popover,checkbox}` → `ui/{select,popover,checkbox}.tsx`; `git mv` chia `components/` (7F) + `drafts/` (11F) + `pickers/` (8F, gồm `deck-sense-picker`) + `hooks/` + `api/` + `model/`; cài **`content-type-registry.ts`** đúng hợp đồng Mục 4.2 + RHF + Zod; tách `content-preview-modal.tsx` (356L); xóa `admin-client.ts`, `admin-validation.ts` (358L), `admin.css` (1.621L) và toàn bộ `tests/admin-*.test.mjs` còn lại sang Vitest; ratchet `--max-warnings=2`; allowlist `> 12F` giảm `5 → 3`.
  - **DoD:** 0 thư mục > 12F & 0 warning trong `admin`; thỏa bất biến PR 6a–6d; `test:e2e` xanh (+ `test:e2e:real` Mốc B nếu có Docker audit).

- [ ] **PR 7 — `notifications` & `grammar` (27 file)**
  - **Hành động:** Chia `notifications/{learner,admin,shared}`, bỏ `grammar/lib/`; migrate UI + `zod` + Vitest (1-to-1); xóa `notifications.css` (196L) & `notification-validation.ts` (194L).
  - **DoD:** 0 file CSS & 0 test cũ của 2 feature; E2E `grammar-catalog` xanh.

- [ ] **PR 8 — `auth` & `learning` (61 file)**
  - **Just-In-Time:** `@radix-ui/react-dropdown-menu` → `ui/dropdown-menu.tsx`.
  - **Hành động:** Chia `auth/{session,sign-in,account}` & `learning/{shell,dashboard,goal}` (+ `use-study-session.ts`/`study-session.api.ts` tại gốc `learning/`); tách `auth-client.ts` (359L) thành 3 client chuẩn `ApiResult<T>`; tách `use-cooldown.ts` bỏ lặp 3 chỗ; `AccountMenu` dùng `DropdownMenu`, `GoalEditModal` dùng RHF + Zod; chuyển 8 file test sang Vitest (1-to-1); xóa `auth.css`, `account-menu.css`, `learning.css` (~1.731L); ratchet `--max-warnings=1`; allowlist `> 12F` giảm `3 → 2`.
  - **DoD:** Thỏa bất biến PR 8; xanh `build:pages`, `build` standalone và 5 spec E2E (`auth-flows`, `learning`, `role-routing`, `workspace-switcher`, `transitions`).

- [ ] **PR 9 — `practice` (31 file)**
  - **Hành động:** Chia `attempt/`, `review/` (phẳng), `shared/` (phẳng); tách `practice-page.tsx` (435L) → `attempt-page.tsx` + `use-responsive-sheet.ts` + `use-flagged-questions.ts`; chuyển `practice-*.test.mjs` & `exam-*.test.mjs` sang Vitest (thay regex `practice-options-compact` ở `exam-question` bằng kiểm tra ngữ nghĩa DOM/thuộc tính); chuyển assertion `practice.css` ở `ui-motion-css.test.mjs` sang Playwright/RTL; xóa `practice.css` (807L) & `practice-validation.ts` (322L); ratchet **`--max-warnings=0`**.
  - **DoD:** **0 ESLint warnings toàn repo**; thỏa bất biến PR 9.

- [ ] **PR 10 — `vocabulary` & Tái tổ chức `typing-shooter` (58 file + Checkpoint Mốc C)**
  - **Hành động:** Commit 1 (`git mv`): `review-page.tsx` & `progress-page.tsx` tại gốc `vocabulary/`; chia `catalog/`, `decks/`, `flashcards/`, `shared/` (phẳng); gom 25 file `typing-shooter` vào 7 thư mục theo Mục 3.2. Commit 2: hạ 5 file dài của `typing-shooter` xuống `< 260L`; migrate UI `catalog/decks/flashcards/review/progress` sang `ui/` + `ApiResult`/Zod; chuyển `vocabulary-practice` & `word-list` sang Vitest (1-to-1); xóa `vocabulary.module.css` (918L), `vocabulary.css` (105L), `VocabularyResult`; giữ animation canvas đặc thù của `typing-shooter`; allowlist `> 12F` giảm `2 → 1`.
  - **DoD:** Thỏa bất biến PR 10; `test:e2e` xanh (+ `test:e2e:real` Mốc C nếu có Docker audit).

- [ ] **PR 11 — `marketing` (26 file)**
  - **Hành động:** Chia `sections/` (12F), `mocks/` (5F), `effects/` (5F), `content.data.ts`, `use-page-motion.ts`; bỏ re-export `Brand*`; dùng `<Button />` & `<Badge />`; giữ animation 3D đặc thù trong CSS gọn ở `@layer legacy`; allowlist `> 12F` giảm **`1 → 0`**.
  - **DoD:** Thỏa bất biến PR 11; JS tăng thêm Landing `< 30 KB` gzip; 4 mốc screenshot Landing khớp baseline.

### Pha 3 — Khóa sổ & Dọn tàn dư (PR 12)

- [ ] **PR 12 — Gỡ hạ tầng cũ & Khóa cứng toàn bộ luật kiến trúc**
  - **Hành động:** Chuyển 2 test cuối (`principles-regressions`, `api-resource`) sang Vitest (giữ `tests/` chỉ còn 5 test hạ tầng + motion token); xóa `tests/helpers/load-hook.mjs`, `load-module.mjs`, gỡ `react-test-renderer`; xóa `src/styles/dialog.css`, `src/styles/study.css` và class thừa trong `ui.css`; xác nhận 0 import `../../../lib/*.ts` trong `src/`; khóa allowlist `> 12 file/thư mục` trong `check-architecture.mjs` về `[]` (chế độ **error**).
  - **DoD:** 0 ESLint warnings; tổng test ≥ 437; CSS app lõi (ngoài 3D Landing & Canvas game) `< 1.000L`; 0 `react-test-renderer` warning.

---

## 7. Bảng KPI đo lường thành công

| Chỉ số                                            |     Baseline (11/12/2026) |         Sau Pha 1 (PR 4) |        Sau Pha 3 (PR 12) |
| ------------------------------------------------- | ------------------------: | -----------------------: | -----------------------: |
| Số PR chờ tới Mốc mở khóa                         |                         — |                 **4 PR** |                        — |
| Số lần chạm mỗi feature lớn                       |                         — |                        — |       **1 đợt duy nhất** |
| Số thư mục trong `src/components/`                | 1 (phẳng 13 `.tsx` + CSS) | **2 (`ui/`, `shared/`)** | **2 (`ui/`, `shared/`)** |
| Thư mục chỉ có 1 file (over-nesting)              |                         — |                    **0** |                    **0** |
| Thư mục `> 12` file nguồn (Ratchet allowlist)     |                         6 |                    **5** |       **0 (khóa error)** |
| ESLint `--max-warnings` ratchet                   |                         6 |                        6 |       **0 (khóa error)** |
| E2E CSS locator (`.xxx`) / khóa `e2e/`            |                   31 / mở |        **0 / read-only** |                    **0** |
| Tổng test pass (`node` + `vitest`)                |                       437 |                **≥ 437** |    **≥ 437 (0 xóa lén)** |
| Import tương đối `../../../lib/*.ts` trong `src/` |                        86 |                   **~6** |                    **0** |
| Hệ nút bấm / Kiểu kết quả API                     |                     2 / 5 |         **1 / 1 (core)** |    **1 / 1 (toàn repo)** |
| CSS app lõi (ngoài 3D Landing & Canvas)           |  ~7.589L _(tổng 10.317L)_ |          `@layer legacy` |             **< 1.000L** |
| `react-test-renderer` / `loadHook` / `loadModule` |              31 file test |         Song song Vitest |             **Đã gỡ bỏ** |

---

## 8. Cổng kiểm tra bắt buộc cho mỗi PR

Chạy từ gốc `masterenglish-web`:

```powershell
npm exec -- tsc --noEmit
npm run lint
npm test
# Từ PR 2b trở đi thêm:
npm exec -- tsc -p tsconfig.test.json --noEmit
npm run test:unit
npm run build:pages
npm run test:e2e
```

- Bắt buộc chạy thêm `npm run build` (kèm `BACKEND_URL`) ở các PR đụng cấu hình, layout, auth hoặc CSS global (`PR 1`, `PR 2a`, `PR 3`, `PR 4`, `PR 8`).
- Tại 3 mốc nghiệm thu **Mốc A (PR 4)**, **Mốc B (PR 6d)**, **Mốc C (PR 10)**: chạy thêm `npm run test:e2e:real` khi có Docker audit stack (`masterenglish-audit-9975`); nếu môi trường thiếu stack audit thì ghi rõ vào mục **Chưa xác minh**.
- Với mỗi feature ở Pha 2: luôn tách **Commit 1 (`git mv`)** khỏi **Commit 2 (SOLID/UI/Zod/Vitest)**, đính kèm bảng đối chiếu test 1-to-1 khi xóa `tests/*.mjs`, và đối chiếu `git diff -M --stat` + danh sách `.html` trong `out/` với baseline PR 0.
