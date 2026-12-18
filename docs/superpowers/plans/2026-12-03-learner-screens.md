# Kế hoạch làm các màn hình còn thiếu (học viên trước, quản trị sau)

> **ĐÃ THAY THẾ, KHÔNG THỰC HIỆN THEO BẢN NÀY.** Phần lớn các màn đã có trên `NewFrontendForNewModule`. Dùng [2026-12-03-hop-nhat-va-hoan-thien-frontend.md](2026-12-03-hop-nhat-va-hoan-thien-frontend.md).

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Mục tiêu:** Nối các API backend mới nhất vào frontend bằng màn hình tương ứng, theo thứ tự ưu tiên người học dùng hằng ngày. Kế hoạch này là bản tổng; chỉ phần Giai đoạn 1 (Dashboard) có đủ bước chi tiết để thực hiện ngay. Mỗi giai đoạn sau sẽ được mở thành kế hoạch riêng khi đến lượt, theo đúng hợp đồng API của nó.

**Kiến trúc:** Mỗi tính năng có thư mục `src/features/<tên>/` gồm `types/`, `lib/<tên>-client.ts` (gọi API qua `requestJson` trong `src/lib/http.ts`), `hooks/`, `components/` và `index.ts`. Route chỉ ghép tính năng trong `src/app/`. Trang tĩnh (static export) là ràng buộc cứng, nên không dùng route động `[attemptId]`; dùng query string.

**Tech stack:** Next.js App Router (React, TypeScript strict), CSS module hiện có, `node --test` cho test client và logic thuần, Playwright cho e2e (sau này).

**Spec (hợp đồng đối chiếu):**

- Học viên: `docs/m02/01-dashboard-api-contract.md`, `docs/m10/03-api-contract.md`, `docs/notifications/CONTRACT.md`, `docs/m07/CONTRACT.md`, `docs/practice/CONTRACT.md` (mục 3 và 4), `docs/m06/01-api-contract.md`, `docs/grammar/CONTRACT.md` (mục 4 và 5).
- Quản trị: `docs/admin/CONTRACT.md` (mục 2) của backend, và `docs/ADMIN_API_CONTRACTS.md` của web. Hai tài liệu này cần đối chiếu với nhau trước khi làm Giai đoạn 8–12.

---

## Ràng buộc chung

- Mọi URL gọi API là tương đối `/api/...`. Không gọi trực tiếp backend từ trình duyệt.
- Mọi phản hồi JSON được kiểm tra hình dạng ở ranh giới client trước khi dùng (mẫu: `goal-validation.ts`). Dữ liệu không hợp lệ thành trạng thái lỗi, không render lệch.
- TypeScript `strict`. Không dùng `any` để vượt kiểm tra kiểu.
- Mọi POST/PUT qua client có sẵn để gửi CSRF. Các request tạo mới hoặc ghi đáp án gửi header `Idempotency-Key` (UUID, tạo bằng `crypto.randomUUID()`).
- Tiếng Việt có dấu cho mọi nhãn, thông báo và trạng thái. Giữ nguyên định danh kỹ thuật.
- Mỗi màn có đủ bốn trạng thái: tải, rỗng, lỗi (có nút thử lại) và có dữ liệu. Dùng `Skeleton`, `EmptyState`, `ErrorState` trong `src/components/` có sẵn.
- Phân quyền do backend quyết định. Frontend không dùng vai trò để quyết định hiển thị dữ liệu, chỉ để chọn nhánh UI.
- Giao diện theo `docs/UI_STYLE_GUIDE.md`. Kiểm tra màn hẹp (375px) và rộng (1280px), có thao tác bàn phím.
- Không commit, push hay mở PR khi chưa được yêu cầu. Mỗi giai đoạn kết thúc bằng một diff đã kiểm tra, sẵn sàng để bạn duyệt.

## Review Focus

Năm tình huống dễ gây lỗi với người dùng thật mà các task không bao phủ nếu không ghi ra:

1. **Hết phiên hoặc 401 giữa lúc làm bài:** đáp án đã chọn không được mất. Autosave phải thử lại sau khi làm mới phiên, không bỏ rơi thay đổi. Test: `practice-autosave.test.ts` (Giai đoạn 3).
2. **Mạng chập chờn khi bấm Nộp hoặc Bắt đầu:** gửi lại cùng `Idempotency-Key` và nhận kết quả cũ, không tạo bài thứ hai và không chấm lại. Test: `practice-client.test.ts` (Giai đoạn 3).
3. **Liên kết từ backend là URL nguy hiểm:** `recommendations[].url` chỉ được render khi là đường dẫn nội bộ bắt đầu bằng `/` và không bắt đầu bằng `//`. Các trường hợp `javascript:`, URL tuyệt đối hoặc `//host` bị bỏ. Test: `dashboard-client.test.ts` (Giai đoạn 1, Task 1.2).
4. **Dữ liệu chưa đủ mẫu hoặc chưa có baseline:** accuracy `null`, `INSUFFICIENT_DATA`, `NO_DATA`, `toeicTarget.currentScore = null` không được hiển thị như số `0%` hay điểm giả. Test: `dashboard-presentation.test.ts` (Giai đoạn 1, Task 1.3).
5. **Dịch vụ AI tắt hoặc vượt hạn mức:** `503 AI_DISABLED`, `429 AI_QUOTA_EXCEEDED`, phản hồi `202` kéo dài không được làm vòng quay vô hạn. Trang phải có trạng thái riêng và dừng hỏi lại sau số lần đã định. Test: `ai-tutor-client.test.ts` (Giai đoạn 7).

---

## Phân rã giai đoạn

Thứ tự dựa trên tần suất người học dùng và việc phụ thuộc giữa các API. Màn học viên đi trước; quản trị đi sau.

| Giai đoạn | Màn hình                          | Route                                                | API chính                                          | Chi tiết                     |
| --------- | --------------------------------- | ---------------------------------------------------- | -------------------------------------------------- | ---------------------------- |
| 1         | Tổng quan học tập (Dashboard)     | `/learn`                                             | `GET /api/v1/dashboard`                            | **Chi tiết đầy đủ bên dưới** |
| 2         | Thông báo và nhắc học             | chuông trên `learning-shell`, `/learn/notifications` | `/api/v1/notifications/*`                          | Dàn ý                        |
| 3         | Luyện TOEIC và làm bài            | `/learn/toeic`, `/learn/practice?attempt=`           | `/api/v1/practice-sets/*`, `/api/v1/attempts/*`    | Dàn ý                        |
| 4         | Kết quả, lịch sử, sổ lỗi          | `/learn/results`, `/learn/mistakes`                  | `/api/v1/attempts*`, `/api/v1/learning/mistakes`   | Dàn ý                        |
| 5         | Ngữ pháp                          | `/learn/grammar`                                     | `/api/v1/grammar/*`                                | Dàn ý                        |
| 6         | Theo dõi phiên học                | khung học viên                                       | `/api/v1/study-sessions/*`                         | Dàn ý                        |
| 7         | AI Tutor                          | `/learn/ai-tutor` (gọi từ kết quả)                   | `/api/v1/ai/*`                                     | Dàn ý                        |
| 8         | Quản trị: nội dung còn thiếu      | `/admin/content`                                     | `/api/v1/admin/content/*`                          | Dàn ý                        |
| 9         | Quản trị: nhập liệu hàng loạt     | `/admin/content` (tab Nhập)                          | `/api/v1/admin/import/jobs/*`                      | Dàn ý                        |
| 10        | Quản trị: media                   | `/admin/content` (tab Media)                         | `/api/v1/admin/media/*`                            | Dàn ý                        |
| 11        | Quản trị: thông báo và chính sách | `/admin/system`                                      | `/api/v1/admin/notifications/*`                    | Dàn ý                        |
| 12        | Quản trị: quota AI                | `/admin/system`                                      | `/api/v1/admin/system/quotas/ai*`, `feature-flags` | Dàn ý                        |

### Câu hỏi cần bạn xác nhận trước khi tới giai đoạn tương ứng

Các mục dưới không chặn Giai đoạn 1. Nhưng chúng cần quyết định trước khi làm giai đoạn tương ứng:

1. **Giai đoạn 3:** hợp đồng Practice đang ghi `PENDING FE REVIEW`. Kế hoạch giả định bạn duyệt hợp đồng như đang viết. Nếu có điều cần đổi, nói trước khi bắt đầu.
2. **Giai đoạn 5:** hợp đồng Grammar đánh dấu `[cần FE duyệt]` cho `GET /grammar/progress` và `/progress/topics`. Đồng thời `GET /grammar/topics` đã chuyển từ mảng sang `PageResponse`. Kế hoạch dùng `PageResponse` theo hợp đồng.
3. **Giai đoạn 1:** hợp đồng M02 nhắc `dashboard-client.ts` "hiện hành", nhưng file này chưa có trong repo web. Kế hoạch tạo mới, không giả định nó đã tồn tại.
4. **Giai đoạn 7:** cờ `ai_tutor_chat` có bật ở môi trường mục tiêu không. Kế hoạch vẫn xây trạng thái tắt để không phụ thuộc cờ này.
5. **Giai đoạn 8–12:** `docs/admin/CONTRACT.md` và `docs/ADMIN_API_CONTRACTS.md` có thể lệch nhau (ví dụ quyền `CONTENT_ADMIN` và `SYSTEM_ADMIN` cho `ai-permission`). Đối chiếu trước khi làm.
6. **Môi trường:** backend đang chạy trên nhánh nào và ở đâu, để kiểm thử thủ công và e2e. Kế hoạch dùng `BACKEND_URL` trong `.env.local`.

---

## Giai đoạn 1 — Tổng quan học tập (Dashboard, M02)

**Thay đổi:** `src/app/learn/page.tsx` hiện render `LearningHome` với dữ liệu tĩnh (ngoài thẻ mục tiêu lấy từ `goal-client`). Giai đoạn này thay phần nội dung bằng dữ liệu từ `GET /api/v1/dashboard`. Thẻ mục tiêu cũ giữ nguyên, vì nó đã nối API riêng.

**Hợp đồng dữ liệu:** `DashboardResponse` (backend `modules/dashboard/dto/response/DashboardResponse.java`) gồm: `overview`, `vocabularyProgress`, `todayReview`, `learningGoal`, `studyPlan` (có `goalProgress`), `practiceStatistics`, `weaknessAnalysis`, `recommendations`, `notificationSummary`. Các trường JSON là camelCase theo record Java.

### Cấu trúc file

- Create: `src/features/dashboard/types/dashboard.ts`. Kiểu dữ liệu, mỗi nhóm một kiểu, khớp các trường trong hợp đồng.
- Create: `src/features/dashboard/lib/dashboard-client.ts`. Hàm `fetchDashboard(signal?)`, kiểm tra hình dạng, trả kết quả có đầu `success`.
- Create: `src/features/dashboard/lib/dashboard-client.test.ts`.
- Create: `src/features/dashboard/lib/dashboard-presentation.ts`. Hàm thuần: định dạng accuracy, nhãn trạng thái mẫu, kiểm tra URL nội bộ, quyết định có đánh dấu điểm yếu không.
- Create: `src/features/dashboard/lib/dashboard-presentation.test.ts`.
- Create: `src/features/dashboard/hooks/use-dashboard.ts`. Trạng thái `loading | ready | error`, `retry()`, hủy bằng `AbortController`.
- Create: `src/features/dashboard/components/dashboard-view.tsx` và các thành phần con `practice-stats.tsx`, `recent-attempts.tsx`, `weakness-panel.tsx`, `goal-progress.tsx`, `recommendation-list.tsx`, `vocabulary-summary.tsx`.
- Create: `src/features/dashboard/index.ts`.
- Modify: `src/app/learn/page.tsx`. Ghép `DashboardView`. Giữ metadata.

### Interfaces

- Produces: `fetchDashboard(signal?: AbortSignal): Promise<DashboardResult>`, trong đó `DashboardResult = { success: true; data: Dashboard } | { success: false; error: DashboardError }`, `DashboardError = { code: string; message: string; status: number; retryable: boolean }`.
- Produces: `useDashboard(): { state: DashboardState; retry: () => void }`, `DashboardState = { status: "loading" } | { status: "ready"; data: Dashboard } | { status: "error"; error: DashboardError }`.
- Consumes: `requestJson` và `HttpOutcome` từ `src/lib/http.ts`; `PageResponse` không dùng ở đây.

### Task 1.1: Kiểu và client lấy dữ liệu

**Files:** Create `types/dashboard.ts`, `lib/dashboard-client.ts`, `lib/dashboard-client.test.ts`.

- [ ] **Bước 1: Viết test lỗi trước**

Test bằng `withFetch` (mẫu `goal-client.test.ts`), tên và khẳng định:

- `parses a full dashboard payload`: phản hồi 200 có đủ chín khối trả `success: true` và `data.practiceStatistics.categories` có ba mục VOCABULARY, GRAMMAR, TOEIC.
- `rejects a payload without the practiceStatistics block`: thiếu khối trả `success: false`, `error.code` khác rỗng, không trả dữ liệu dở dang.
- `a 401 response is handled by the shared session refresh`: không tự viết lại logic làm mới; khẳng định kết quả là lỗi phiên đã được báo đúng.
- `a 500 response shows a retryable error with no backend detail`: `retryable: true`, `message` không chứa chuỗi `detail` từ backend.

- [ ] **Bước 2: Chạy để thấy fail**

Run: `node --test src/features/dashboard/lib/dashboard-client.test.ts`
Expected: FAIL, module `./dashboard-client.ts` chưa tồn tại.

- [ ] **Bước 3: Viết kiểu và client**

`types/dashboard.ts` khai báo các kiểu theo hợp đồng. Trường có thể `null` khai báo rõ `| null` (ví dụ `accuracyPercent`, `toeicTarget.currentScore`, `goalProgress.listeningAccuracyPercent`). Enum trạng thái mẫu là union chuỗi: `"INSUFFICIENT_DATA" | "READY" | "NO_DATA"`.

`dashboard-client.ts` dùng `requestJson<unknown>("/api/v1/dashboard", { signal })` rồi chạy hàm `parseDashboard(raw: unknown): Dashboard | null` viết tay, theo mẫu `goal-validation.ts`. Hàm này kiểm tra sự tồn tại và kiểu của các khối bắt buộc. Trường thiếu hoặc sai kiểu làm toàn bộ phản hồi thành lỗi, không đoán giá trị.

Ánh xạ `HttpOutcome` sang `DashboardError` theo cùng cách `vocabulary-client.ts` làm, thông báo tiếng Việt cố định trong client.

- [ ] **Bước 4: Chạy để thấy pass**

Run: `node --test src/features/dashboard/lib/dashboard-client.test.ts`
Expected: PASS, 4 test.

- [ ] **Bước 5: Kiểm tra kiểu**

Run: `npm exec -- tsc --noEmit`
Expected: không lỗi.

### Task 1.2: Kiểm tra URL nội bộ và kiểu `recommendations`

**Files:** Create `lib/dashboard-presentation.ts`, `lib/dashboard-presentation.test.ts`. Modify `lib/dashboard-client.ts` để gọi hàm kiểm tra.

- [ ] **Bước 1: Viết test**

- `keeps internal paths and drops everything else`: `"/learn/toeic"` giữ; `"https://x.y"`, `"//evil.example"`, `"javascript:alert(1)"`, `""` bị bỏ.
- `caps recommendations at six and keeps unique URLs`: đầu vào bảy mục, hai mục trùng URL, kết quả còn tối đa sáu mục, không trùng.
- `preserves the backend order`: không sắp lại.

- [ ] **Bước 2: Chạy để thấy fail**

Run: `node --test src/features/dashboard/lib/dashboard-presentation.test.ts`
Expected: FAIL, hàm chưa có.

- [ ] **Bước 3: Viết hàm**

`isInternalPath(url: string): boolean` trả `true` khi `url` bắt đầu bằng `/` và không bắt đầu bằng `//`, không chứa ký tự khoảng trắng hay ký tự điều khiển. `filterRecommendations(items)` áp dụng hàm này, giới hạn sáu mục, khử trùng theo URL.

- [ ] **Bước 4: Chạy để thấy pass**

Run: `node --test src/features/dashboard/lib/dashboard-presentation.test.ts`
Expected: PASS.

### Task 1.3: Định dạng dữ liệu không đủ điều kiện

**Files:** Modify `lib/dashboard-presentation.ts` và test cùng file.

- [ ] **Bước 1: Viết test**

- `formats null accuracy as a no-data message`: `formatAccuracy(null)` trả `"Chưa đủ dữ liệu"`, không trả `"0%"`.
- `marks a part as weak only with at least 20 questions and below 70 percent`: `isWeakPart({ sampleSize: 19, accuracyPercent: 40 })` là `false`; `{ sampleSize: 20, accuracyPercent: 69 }` là `true`; `{ sampleSize: 20, accuracyPercent: 70 }` là `false`.
- `maps sample status to a Vietnamese label`: `INSUFFICIENT_DATA` và `NO_DATA` khác nhãn; `READY` là nhãn có dữ liệu.
- `shows the TOEIC target as not set when currentScore is null`: không hiển thị số.

- [ ] **Bước 2: Chạy để thấy fail**

Run: `node --test src/features/dashboard/lib/dashboard-presentation.test.ts`
Expected: FAIL.

- [ ] **Bước 3: Viết hàm thuần**

Các hàm `formatAccuracy`, `isWeakPart`, `sampleStatusLabel`, `formatTargetScore` nằm trong `dashboard-presentation.ts`. Ngưỡng 20 câu và 70% đọc từ hằng số có tên, ghi chú nguồn là hợp đồng M02 mục weaknessAnalysis, không đặt số ma thuật trong JSX.

- [ ] **Bước 4: Chạy để thấy pass**

Run: `node --test src/features/dashboard/lib/dashboard-presentation.test.ts`
Expected: PASS.

### Task 1.4: Hook và trạng thái màn

**Files:** Create `hooks/use-dashboard.ts`. Test bằng mẫu `goal-client.test.ts` cho hàm `fetchDashboard`, không cần test hook riêng nếu logic hook chỉ là ánh xạ trạng thái.

- [ ] **Bước 1: Viết test cho ánh xạ trạng thái**

Tách hàm thuần `reduceDashboardState(prev, event)` vào `hooks/use-dashboard.ts` hoặc `lib/`, test:

- `starts in loading`, `success moves to ready`, `failure moves to error`, `retry returns to loading`.

- [ ] **Bước 2: Chạy để thấy fail, viết hook, chạy để thấy pass**

Run: `node --test src/features/dashboard/`
Expected: PASS.

- [ ] **Bước 3: Hủy request khi unmount**

Trong `useEffect`, tạo `AbortController`, hủy khi cleanup. Khi bị hủy, không cập nhật state.

### Task 1.5: Thành phần giao diện

**Files:** Create các thành phần trong `components/`. Modify `src/app/learn/page.tsx`.

- [ ] **Bước 1: Viết các thành phần theo thứ tự**

- `practice-stats.tsx`: ba thẻ VOCABULARY, GRAMMAR, TOEIC với số attempt đã nộp, đang làm, accuracy có thể `null`, cỡ mẫu và trạng thái.
- `recent-attempts.tsx`: tối đa năm bài, hiển thị `category`, `partNumbers`, `accuracyPercent`, `effectiveFinishedAt`. Không hiển thị `score` cho TOEIC nếu hợp đồng ghi `null`.
- `weakness-panel.tsx`: `weakToeicParts` theo thứ tự đã được backend sắp (accuracy tăng dần, cỡ mẫu giảm dần, Part tăng dần). Không sắp lại.
- `goal-progress.tsx`: `studyPlan.goalProgress`, `daysRemaining` có thể `null`, so sánh hai kỳ 30 ngày với `changePercentagePoints` có thể `null`.
- `recommendation-list.tsx`: dùng `filterRecommendations`.
- `vocabulary-summary.tsx`: `vocabularyProgress` và `todayReview.dueDecks`.
- `dashboard-view.tsx`: ghép các khối, hiển thị `notificationSummary.available=false` như một dòng thông báo nhỏ, không che trang.

- [ ] **Bước 2: Ghép vào route**

`src/app/learn/page.tsx` render `DashboardView` và giữ phần thẻ mục tiêu. Giữ metadata và `learning-shell`.

- [ ] **Bước 3: Kiểm tra trực quan**

Với backend chạy: đăng nhập học viên, mở `/learn` ở 375px và 1280px. Kiểm tra từng trạng thái: tải, rỗng (tài khoản mới), lỗi (tắt backend tạm thời), có dữ liệu. Ghi kết quả vào báo cáo, không chỉ kết luận là đạt.

### Task 1.6: Kiểm tra vòng ngoài

- [ ] **Bước 1: Chạy tầng trong và giữa**

Run: `npm exec -- tsc --noEmit`
Run: `npm run lint`
Run: `npm test`
Expected: tất cả pass. Ghi lại output thực tế, không tóm tắt chung chung.

- [ ] **Bước 2: Chạy build Pages**

Run: `npm run build:pages`
Expected: static export thành công, `/learn` có trong `out/`.

- [ ] **Bước 3: Chạy build standalone khi thay đổi ảnh hưởng standalone**

Run: `npm run build` với `BACKEND_URL` đã cấu hình trong `.env.local`.
Expected: build thành công.

- [ ] **Bước 4: Soát diff và báo cáo**

Run: `git -C "d:/User/HUCE/HK1_2627/1. Server+/Codes/masterenglish-web" status --short`
Expected: chỉ có file thuộc Giai đoạn 1. Không stage hay commit khi chưa được yêu cầu.

---

## Dàn ý các giai đoạn sau

Mỗi mục dưới đây sẽ được mở thành kế hoạch chi tiết riêng trước khi thực hiện. Chúng nêu những gì cần xác định trước.

### Giai đoạn 2 — Thông báo và nhắc học (M10 học viên)

- Client: `list(type?, unreadOnly?, page, size)`, `unreadCount()`, `markRead(id)` (204), `readAll()` (204), `getPreferences()`, `savePreferences()`, `reminderHistory()`.
- Chuông và huy hiệu số chưa đọc trong `learning-shell`. Lấy khi mount và khi tab được focus lại. Không polling liên tục. Quyết định: chu kỳ làm mới.
- Trang `/learn/notifications` với bộ lọc loại và chỉ chưa đọc. Đổi bộ lọc thì về trang 0.
- Cài đặt nhắc: `PUT` thay toàn bộ cài đặt, nên gửi đủ mọi trường kể cả `contentNotificationsEnabled`. Lần `PUT` đầu có thể lỗi khóa chính khi đồng thời; tải lại cài đặt khi gặp lỗi đó.
- Test: `notifications-client.test.ts`, `feed-filter.test.ts`.

### Giai đoạn 3 — Luyện TOEIC và làm bài (M05)

- Client: `listPracticeSets(query)`, `getPracticeSet(id)`, `getAvailability(id)`, `startAttempt(body, key)` (201 tạo mới, 200 replay), `getAttempt(id)`, `saveAnswer(attemptId, snapshotId, body, key)`, `submitAttempt(id, key)`, `getResults(id)`.
- Ánh xạ mã lỗi theo bảng `docs/practice/CONTRACT.md` mục 4.3 (`VERSION_CONFLICT`, `ATTEMPT_NOT_OPEN`, `ATTEMPT_NOT_SUBMITTED`, mã giới hạn số attempt mở).
- Trang chọn bộ đề: thay `features/toeic/data/sample.ts`. Lọc theo `category` và `partNumber` (`0` là bộ nhiều Part).
- Trang làm bài `/learn/practice?attempt=<id>`. Dùng query string vì ràng buộc static export.
- Autosave: hàng đợi tuần tự, mỗi lần gửi dùng `expectedVersion`. `VERSION_CONFLICT` thì tải lại trạng thái rồi hiển thị. Hàm reducer hàng đợi là thuần, có test `practice-autosave.test.ts`.
- Đồng hồ đếm ngược theo `deadlineAt` từ server (nguồn sự thật), không tự tính từ lúc mở trang. Trạng thái `ABANDONED` khóa ô đáp án.
- Trang kết quả: `AttemptResultResponse`, theo Part, lời giải. Âm thanh qua `GET .../media/{mediaAssetId}`: phản hồi 302 tới URL ký 5 phút, nên yêu cầu lại khi phát, không lưu URL.

### Giai đoạn 4 — Kết quả, lịch sử và sổ lỗi (M06)

- `/learn/results` hiện đang dùng `ProgressView` của từ vựng. Chuyển sang lịch sử `GET /api/v1/attempts` với bộ lọc `category`, `partNumber`, `status`, `from`, `to`, `timezone` (lấy từ `Intl`), `page`, `size`.
- Thống kê: `statistics/overview`, `parts`, `topics`, `trends`. Giữ nguyên tiến độ từ vựng ở `/learn/vocabulary`.
- Sổ lỗi `/learn/mistakes`: `GET /api/v1/learning/mistakes`, và bắt đầu bài `MISTAKES` bằng `POST /api/v1/attempts` với `Idempotency-Key`.
- Lưu ý từ hợp đồng: `sourceAttempt` và `sourceSnapshot` là lần sai mới nhất, không phải attempt đang làm lại.

### Giai đoạn 5 — Ngữ pháp (M04)

- `/learn/grammar` thay `grammar-preview.tsx`. Danh sách chủ điểm `PageResponse` với `q`, `difficulty`, `sortBy`, `sortDirection`, `page`, `size`.
- Chủ điểm → bài học → chi tiết bài học. `body` là JSON block: chỉ render các loại block đã whitelist, không dùng HTML thô.
- Tiến độ: `PUT /grammar/lessons/{id}/progress` với `IN_PROGRESS` và `COMPLETED`. Huy hiệu `hasUpdate` khi bản công bố mới hơn bản đã hoàn thành.
- Dùng `GET /api/v1/grammar/progress/topics` cho tổng hợp theo chủ điểm.
- Chờ duyệt: xem câu hỏi số 2 ở trên.

### Giai đoạn 6 — Theo dõi phiên học (`study-sessions`)

- Không có tài liệu hợp đồng riêng. Đọc `StudySessionController` và các request DTO trong `modules/learning/dto/request` trước khi lập kế hoạch chi tiết.
- Bắt đầu phiên khi học viên vào khu học, heartbeat định kỳ khi tab hiển thị, đóng phiên khi rời đi.
- Quyết định cần làm rõ: `navigator.sendBeacon` không gửi được header CSRF, nên đóng phiên có thể dùng `fetch` với `keepalive: true` và chấp nhận khả năng không đóng được.

### Giai đoạn 7 — AI Tutor (M07)

- `/learn/ai-tutor` có hai đường vào: từ một câu đã nộp trong trang kết quả, truyền `attemptId` và `snapshotId`; và trang giới thiệu khi chưa có ngữ cảnh.
- `POST /api/v1/ai/explain-question` với `Idempotency-Key` UUID và body đúng bốn trường `attemptId`, `snapshotId`, `intent`, `language` (`"vi"`). `intent` là `EXPLAIN_MISTAKE`, `EXPLAIN_CORRECT`, `EXPLAIN_OPTIONS`, `EXPLAIN_CONCEPT`.
- Trạng thái `202` (`RESERVED`, `PROCESSING`): hỏi lại `GET /api/v1/ai/requests/{id}` với lùi dần (ví dụ 1s, 2s, 4s), tối đa số lần đã định, sau đó hiển thị "đang xử lý, thử lại sau". Trạng thái cuối `200` (`SUCCEEDED`, `FAILED`, `UNCERTAIN`) dừng vòng lặp.
- Lỗi: `503 AI_DISABLED` và `503 AI_PROVIDER_UNAVAILABLE` hiển thị trạng thái tắt; `429 AI_QUOTA_EXCEEDED` hiển thị hạn mức; `409 AI_CONTEXT_UNAVAILABLE` hiển thị không đủ ngữ cảnh.
- `POST /api/v1/ai/feedback` trả `204`, gửi `{requestId, helpful}`.
- `GET /api/v1/ai/status` lấy `enabled` và `remainingRequests`.

### Giai đoạn 8 — Quản trị: nội dung còn thiếu

- Thiếu các form và lời gọi: tạo câu hỏi (`POST /questions`), nhóm câu hỏi (`POST /question-groups`), bộ luyện (`POST /practice-sets`), chủ điểm và bài học ngữ pháp (`POST /grammar/topics`, `/grammar/lessons`), sửa bản nháp (`PUT /revisions/{id}`), tạo bản mới từ mục đã công bố (`POST /items/{id}/revisions`), validate, unpublish, và bật/tắt quyền AI của nguồn (`PUT /sources/{id}/ai-permission`, chỉ `SYSTEM_ADMIN`).
- Trước khi làm, đối chiếu `docs/admin/CONTRACT.md` với `docs/ADMIN_API_CONTRACTS.md` (xem câu hỏi số 5).

### Giai đoạn 9 — Quản trị: nhập liệu hàng loạt (M08)

- `POST /api/v1/admin/import/jobs` multipart; giới hạn 5 MiB và 5.000 dòng mỗi job. Có chế độ dry run.
- Xem từng dòng `GET .../rows`, lỗi theo dòng và theo trường, xác nhận `POST .../confirm`. Kết quả thành công một phần là trạng thái bình thường, không phải lỗi.
- Chi tiết hợp đồng: `docs/admin/CONTRACT.md` mục 2.6.

### Giai đoạn 10 — Quản trị: media (M08)

- Ba bước: `POST /upload-requests`, `PUT /upload-requests/{id}/bytes`, `POST /upload-requests/{id}/complete`. Theo dõi bằng `GET /upload-requests/{id}`. Lưu trữ bằng `POST /assets/{id}/archive`.
- Đọc `docs/admin/CONTRACT.md` mục 2.5 trước khi thiết kế. Có quota theo `CONTENT_ADMIN`.

### Giai đoạn 11 — Quản trị: thông báo và chính sách (M10)

- `/admin/system` thêm tab: `GET/PUT /api/v1/admin/notifications/policy` (ba số nguyên, giới hạn công bố, lỗi 400 khi vượt), `GET /usage`, `GET /rules`, `PUT /rules/{id}`, `GET /deliveries`, `GET /history`.
- `FAILED` và `lastFailureCode` hiển thị bằng nhãn tiếng Việt, không hiển thị địa chỉ nhận (backend không trả).

### Giai đoạn 12 — Quản trị: quota AI

- `GET /api/v1/admin/system/quotas/ai/config` (bốn boolean, chỉ đọc), `GET/PUT /api/v1/admin/system/quotas/ai/policy` (tám số nguyên), `GET /api/v1/admin/system/quotas/ai` (sử dụng).
- Cờ `ai_tutor_chat` qua `PUT /api/v1/admin/system/feature-flags/ai_tutor_chat`. Lưu ý từ hợp đồng: một số cờ trả `409`; màn hình phải hiển thị thông báo của backend, không tự suy đoán.

---

## Trình tự triển khai khuyến nghị

1. Giai đoạn 1 (Dashboard) — ít phụ thuộc, chỉ đọc, rủi ro thấp; mở rộng cách làm việc với hợp đồng.
2. Giai đoạn 2 (Thông báo) — chuông trong shell dùng chung cho mọi màn học viên sau này.
3. Giai đoạn 3 (Practice) — lõi sản phẩm; cần duyệt hợp đồng trước.
4. Giai đoạn 4 (Kết quả) — dựa vào dữ liệu của giai đoạn 3.
5. Giai đoạn 5 (Ngữ pháp) — độc lập với 3–4, có thể làm song song nếu có người.
6. Giai đoạn 7 (AI Tutor) — cần kết quả của giai đoạn 4 để có `attemptId` và `snapshotId`.
7. Giai đoạn 6 và 8–12 — theo nhu cầu sản phẩm.

## Điều chưa xác minh trong kế hoạch này

- Chưa chạy bất kỳ test hay build nào. Kế hoạch chỉ dựa trên đọc hợp đồng, code controller/DTO và cấu trúc web.
- Chưa kiểm tra backend đang chạy ở đâu, và phiên bản nào trong `masterenglish-api` tương ứng với môi trường mục tiêu.
- Chưa xác nhận phản hồi thực tế của `GET /api/v1/dashboard` với dữ liệu thật. Task 1.1 cần kiểm tra bằng một phản hồi mẫu lấy từ backend đang chạy.
