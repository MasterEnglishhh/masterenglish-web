<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# AGENTS.md — MasterEnglish Web

Nếu có [hướng dẫn chung ở workspace](../AGENTS.md), đọc cùng tệp này. Dùng phiên bản Node.js 24 của CI và dependency đã khóa trong `package-lock.json`. Khi thay đổi hành vi Next.js, áp dụng khối hướng dẫn Next.js ở trên.

## Ranh giới frontend hiện hành

- Giữ `src/app/` cho route, layout, metadata và ghép tính năng. Đặt UI, hook, client và type theo tính năng trong `src/features/`. Hiện có **10 feature**: `admin`, `auth`, `grammar`, `learning`, `marketing`, `notifications`, `practice`, `results`, `toeic`, `vocabulary`. Chỉ đưa thành phần dùng chung giữa nhiều feature vào tầng dùng chung (`src/components/`, `src/hooks/`, `src/lib/`).
- Ranh giới phụ thuộc một chiều hiện khóa trong `eslint.config.mjs` (`import/no-restricted-paths`) và `scripts/check-architecture.mjs`: `src/app/` và các feature chỉ được import feature khác qua `@/features/<tên>` (`index.ts`), không vòng phụ thuộc; `src/components/`, `src/hooks/` và `src/lib/` tuyệt đối không import `features/` hay `app/`.
- Dùng component, hook và style hiện có; bám [UI_STYLE_GUIDE.md](docs/UI_STYLE_GUIDE.md). Hook giữ trạng thái và điều phối hành động, component lo trình bày UI. Đặt `"use client"` tại ranh giới tối thiểu cần state, event hoặc browser API.
- Gọi API qua URL tương đối `/api/*` và validate JSON ở ranh giới client trước khi dùng. Khi sửa proxy hoặc auth, soát cookie, CSRF, redirect an toàn, refresh phiên (`navigator.locks`) và cache. Backend sở hữu phân quyền.
- Tính năng phải tương thích static export của Pages (`out/`): đối chiếu `next.config.ts`, `generateStaticParams`, bọc `<Suspense>` quanh `useSearchParams()`, và kết quả `npm run build:pages`.
- Khi đổi giao diện hoặc form, kiểm tra đủ 4 mốc (`1440 / 850 / 600 / 360px`), focus, thao tác bàn phím, trạng thái tải/rỗng/lỗi/retry và giữ ngân sách JS riêng của Landing `<= 30 KB` gzip so với `/privacy` (đo tự động qua `npm run check:build`).

## Chuẩn Clean Architecture & Thiết kế mới

Áp dụng cho mã mới và khi tái cấu trúc. Về tổ chức thư mục, dùng [kế hoạch ngày 14/12/2026](docs/superpowers/plans/2026-12-14-frontend-folder-structure.md) cùng quy tắc dưới đây thay cho phần tương ứng trong [kế hoạch Clean Architecture](docs/superpowers/plans/2026-12-11-frontend-clean-architecture.md).

- **SOLID (SRP · OCP · LSP · ISP · DIP):**
  - Tách 4 vai trò rõ ràng: UI trình bày / Hook điều phối / `*.api.ts` (chỉ I/O `/api/*`) / `*.model.ts` (pure TS: types, schema, logic thuần — **cấm import `react`, `react-dom`, `next/*`, `*.api*`, `hooks/`, `components/`, `session`**). Giữ file code `<= 300` dòng (khóa lỗi ESLint ở `350` dòng code, mức `error`).
  - Với nhiều biến thể cùng loại, ưu tiên Registry hoặc bảng ánh xạ thay cho nhiều khối `switch` lặp lại; truyền đúng props tối thiểu và giữ type ở đúng slice sở hữu.
- **Tổ chức thư mục trong `src/`**
  - Nhóm theo chức năng trước. Trong cụm lớn, tách theo trách nhiệm như `components/`, `hooks/`, `api/`, `model/`. Có thể tách sớm khi các luồng độc lập. Giữ các file TS và TSX thường sửa cùng nhau ở gần nhau. Đặt test cạnh nguồn hoặc trong `__tests__/` của cụm lớn.
  - Mỗi thư mục chứa tối đa **8 file trực tiếp** có đuôi `.ts` hoặc `.tsx`, gồm cả `*.spec.*` và `*.test.*`. Đếm riêng từng thư mục con. Mốc 3–6 file là gợi ý. Giữ nguyên cấu trúc route của `src/app/`.
  - Giữ `src/components/ui/` và `src/components/shared/` cho UI dùng chung. Trong `src/lib/`, chỉ tạo nhóm con khi có ít nhất 3 file gắn kết. Tránh thư mục chỉ có một file. Thư mục lá ngay dưới `src/lib/` hoặc `src/features/<feature>/` không được chỉ có một file nguồn, dù có test đi kèm.
- **YAGNI & DRY:**
  - Cài dependency/Radix/form/table đúng lúc có màn hình dùng thật (_Just-In-Time_); ưu tiên phần tử gốc ổn định (`<dialog>`, `<details>`) thay vì bọc thêm thư viện thừa.
  - Chỉ gom logic trùng lặp khi xuất hiện `>= 3` nơi cùng bản chất; không gộp ép các luồng khác vòng đời hay bỏ hiệu ứng CSS đặc thù làm nặng JS Landing.
- **CSS Cascade & `shadcn/ui`:** Khi đưa Tailwind utility + `shadcn/ui` vào dùng, phải giữ thứ tự `@layer theme, base, legacy, components, utilities;` trong `globals.css` (element reset ở `@layer base`, CSS/CSS Module cũ bọc trong `@layer legacy`) để CSS cũ không đè utility class; không tạo `.css` mới trong `src/features/**` sau khi Cascade Firewall có hiệu lực.

## Giao thức phân tích & kiểm soát đầu ra

Bắt buộc áp dụng trước khi lập kế hoạch, tái cấu trúc hoặc sửa nhiều tệp:

1. **Evidence-First (không suy đoán):** Đọc trực tiếp `package.json`, `next.config.ts`, `eslint.config.mjs`, `tsconfig.json`, `.github/workflows/ci.yml` và chạy kiểm chứng baseline (`tsc`, `lint`, `npm test`) trước khi đề xuất. Mọi giả định về tác động phải kiểm chứng qua caller, custom test loader (`tests/*.mjs`), mock specifier `@/...`, `readFileSync` và xung đột CSS `@layer`.
2. **Tự phản biện 5 lăng kính trước khi chốt phương án:**
   - **Build & Runtime:** xét cả `build:pages` (Windows `--webpack` static export `out/`) và `build` (`standalone`), CSP, `useSearchParams()`/`Suspense`, bundle budget.
   - **Test & Loader:** xét cả `src/**/*.test.*` / `*.spec.*`, `tests/*.mjs` (kể cả inline `ts.transpileModule`), và `e2e/`.
   - **SOLID · KISS · DRY · YAGNI:** bắt file phình to, nhánh lặp, lồng thư mục thừa và dependency cài sớm.
   - **Contracts & Business Invariants:** khóa chữ ký TypeScript lõi và liệt kê bất biến nghiệp vụ không được vỡ (cookie/CSRF, `<Dialog busy>`, RBAC, SM-2, `AnswerQueue`, fallback JSON raw...).
   - **DoD định lượng:** mọi tiêu chí nghiệm thu gắn với lệnh kiểm tra máy cụ thể và chỉ số đo được.
3. **Kiểm soát đầu ra (Ratchet & Contract Lock):**
   - Khi dùng `git mv`, cập nhật cùng đợt các import, re-export, mock và đường dẫn đọc file bị ảnh hưởng. Giữ nguyên API công khai, hành vi và assertion. Tách riêng sửa logic/UI. Chỉ tạo commit hoặc PR khi được giao.
   - Giữ cơ chế **Ratchet (cấm đi lùi)**: không tăng ESLint warnings, không giảm tổng số test pass, không mất route tĩnh trong `out/`, giữ `e2e/` làm nguồn sự thật độc lập (không tự sửa assertion cho khớp bug).
   - Khi chuyển test từ harness tự chế sang Vitest + React Testing Library, phải lập bảng đối chiếu ca kiểm thử 1-to-1 và xác nhận test mới fail khi logic sai (Red-before-Green) trước khi xóa test cũ.

## Hai build target

- **Standalone** dùng `npm run build`. `next.config.ts` đặt `output: "standalone"`, bật `cacheComponents` và dùng `rewrites()` cho `/api/*`. Local và standalone cần `BACKEND_URL`. Thiết lập `.env.local` từ `.env.example` theo [README](README.md).
- **Cloudflare Pages** dùng `npm run build:pages`. Script đặt `DEPLOY_TARGET=cloudflare-pages`, tạo static export ở `out/` và dùng `functions/api/[[path]].ts` cho API. Trên Windows, script thêm `--webpack` để tránh lỗi worker CSS của Turbopack trên toolchain này. Redirect cũ nằm trong `next.config.ts` cho standalone và `public/_redirects` cho Pages. Xem [hướng dẫn Pages](docs/CLOUDFLARE_PAGES.md).
- Với thay đổi cấu hình, auth, routing hoặc runtime dùng chung, build cả hai target. Khi chỉ sửa Pages Function, chạy test proxy và build Pages. Khi đổi cookie, CSRF hoặc rewrite, kiểm tra request qua đường bị ảnh hưởng.

## Vòng kiểm tra

Chạy từ gốc repo. Node.js 24 của CI hỗ trợ chạy test TypeScript trực tiếp (`npm test`). Nếu repo đã kích hoạt Vitest (`test:unit`) ở pha chuyển đổi, chạy kèm theo `package.json`.

| Tầng  | Lệnh                                                                                                                                                                                                                                                                                                                                                      |
| ----- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Trong | Một ca cụ thể bằng `node --test --test-name-pattern='keeps 401 and quota' tests/pages-proxy.test.ts`. Khi sửa kiểu, chạy `npm exec -- tsc --noEmit`.                                                                                                                                                                                                      |
| Giữa  | Chạy test theo file, ví dụ `node --test tests/pages-proxy.test.ts`, chạy `npm run lint` và `node scripts/check-architecture.mjs`.                                                                                                                                                                                                                         |
| Ngoài | `npm exec -- tsc --noEmit`, `npm exec -- tsc -p tsconfig.test.json --noEmit`, `npm run lint`, `npm run check:tests` (chạy đủ `npm test` + `npm run test:unit` kèm khóa sàn số lượng ca pass), `npm run build:pages`, `npm run check:build`, `npm run test:e2e`. Thêm `npm run build` với `BACKEND_URL` khi thay đổi ảnh hưởng standalone hoặc layout/CSS. |

[Frontend CI](.github/workflows/ci.yml) chạy `verify` trên `main`, `dev`, `staging` (Linux, Node.js 24) gồm typecheck app/test, `lint` + kiến trúc AST, `check:tests`, `build:pages` + `check:build`, `build` standalone, kiểm tra Prettier cho file thay đổi trên PR và cảnh báo PR Harness-Guard. Khi cần kiểm tra format cục bộ, dùng `npm exec -- prettier --check <file>`.

## Git và bàn giao

Giữ nguyên thay đổi có sẵn. Báo phạm vi, kết quả kiểm tra và phần chưa xác minh (ví dụ `tests/pages-runtime.test.mjs` khi thiếu quyền OpenSSL cục bộ hoặc `npm run test:e2e:real` khi thiếu Docker audit `masterenglish-audit-9975`). Trao đổi, báo cáo, PR và commit bằng tiếng Việt có dấu, giữ nguyên định danh kỹ thuật. Chỉ commit khi được yêu cầu, với tiêu đề dạng `fix(vocabulary): giữ bộ lọc khi đổi trang` và phạm vi tùy chọn. Dùng danh tính đã cấu hình và giữ commit/PR không có ghi công Claude. Trước commit, soát diff đã stage, thông điệp và danh tính. Sau commit, chạy `git show -s --format=fuller HEAD`.
