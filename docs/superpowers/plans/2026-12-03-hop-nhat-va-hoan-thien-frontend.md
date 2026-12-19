# Kế hoạch hợp nhất và hoàn thiện frontend MasterEnglish

> **Cho người hoặc agent thực thi:** làm lần lượt từng task theo `superpowers:executing-plans`. Chính sách quản trị của máy chỉ cho giao việc lập trình cho agent khác qua `delegated_runner.py run`, nên không dùng `subagent-driven-development` theo mẫu mặc định. Các bước dùng checkbox (`- [ ]`). Chỉ commit, push, mở PR và deploy khi được giao.

**Mục tiêu:** đưa frontend trên `NewFrontendForNewModule` lên phát hành sau khi sửa lỗi hợp đồng, rồi lấp các khoảng trống so với API.

**Cách làm:** sửa lỗi ngay trên nhánh mới, hợp nhất, nghiệm thu với backend thật, phát hành API trước và web sau. Tính năng còn thiếu làm sau khi nền đã chạy thật.

**Công nghệ:** Next.js 16 App Router, React 19, TypeScript strict, Cloudflare Pages và standalone. API Java 21, Spring Boot/Modulith, PostgreSQL 17.

**Đặc tả:** `masterenglish-api/docs/m07/CONTRACT.md`, `masterenglish-api/docs/m10/03-api-contract.md`, `masterenglish-api/docs/m05/tasks/T6-brief-frontend-toeic-practice-ui.md`, `masterenglish-api/docs/admin/CONTRACT.md`.

Kế hoạch này thay cho `2026-12-03-learner-screens.md`. Bản đó giả định phần lớn màn chưa có, và giả định đó sai.

## 1. Hiện trạng ngày 03/12/2026

### Nhánh

| Repo       | Nhánh                     | Commit    | Ghi chú                                                                              |
| ---------- | ------------------------- | --------- | ------------------------------------------------------------------------------------ |
| web        | `NewFrontendForNewModule` | `5916811` | Chứa hầu hết các màn. Bằng `main` cộng 8 commit.                                     |
| web        | `main`                    | `63ec043` | Chỉ hơn nhánh mới một merge commit không đổi nội dung.                               |
| web        | `dev`                     | `89a6058` | Lịch sử tách rời do squash. Phần duy nhất `main` chưa có là `89a6058`.               |
| api        | `dev`                     | `483b790` | Hơn `main` 14 commit: vá bảo mật, M05 authoring, migration V35. Không thêm endpoint. |
| api        | `main`                    | `e2d3f25` |                                                                                      |
| ai-service | `main`                    | `31271aa` | Gần như trống. AI Tutor nằm trong module `aitutor` của API.                          |

### Cổng kiểm tra đã chạy (Node 26.13.0, CI dùng Node 24)

| Đối tượng                  | tsc, lint | `npm test` | build Pages, standalone | e2e mock                                                                          |
| -------------------------- | --------- | ---------- | ----------------------- | --------------------------------------------------------------------------------- |
| `NewFrontendForNewModule`  | đạt       | 293/293    | đạt                     | 89 đạt, 2 lỗi do test lỗi thời                                                    |
| Cây hợp nhất thử với `dev` | đạt       | 293/293    | đạt                     | 89 đạt, 2 ca chập chờn (`transitions.spec.ts:72`, `:155`), chạy lại 2 lần đều đạt |

Chưa chạy: test của API, e2e với backend thật.

### Độ phủ API

Backend có 124 endpoint khác nhau. Web gọi 113, đối chiếu theo đường dẫn. 11 endpoint chưa có người gọi:

| Nhóm                   | Endpoint                                                                                    | Task |
| ---------------------- | ------------------------------------------------------------------------------------------- | ---- |
| AI Tutor (4)           | `GET /ai/status`, `POST /ai/explain-question`, `GET /ai/requests/{id}`, `POST /ai/feedback` | 13   |
| Hạn mức thông báo (3)  | `GET`, `PUT /admin/notifications/policy`, `GET /admin/notifications/usage`                  | 14   |
| Hạn mức AI (3)         | `GET /admin/system/quotas/ai/config`, `GET`, `PUT /admin/system/quotas/ai/policy`           | 15   |
| Quyền AI của nguồn (1) | `PUT /admin/content/sources/{id}/ai-permission`                                             | 16   |

Có người gọi chưa có nghĩa là đúng. Các lỗi dưới đây đều nằm ở endpoint "đã phủ".

### Lỗi và khoảng trống

Tất cả lấy từ đọc mã, chưa tái hiện trên backend đang chạy.

| Mức   | Vấn đề                                                                                                                                                                                                                                              | Task |
| ----- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---- |
| P0    | Sửa nguồn trích dẫn trên UI xóa `sourceUrl`, `author`, `licenseUrl`, `permissionNote` và thường cả `attribution`, ép `sourceType` thành `EXTERNAL`, thu hồi quyền AI. Chỉ có trên nhánh mới.                                                        | 1, 2 |
| P1    | Màn import đọc `validRows`, `errorRows`, `errorMessage`; backend trả `successRows`, `failedRows`, `errors`. Không thấy số dòng và lỗi từng dòng. Nút xác nhận so với trạng thái `CONFIRMED` không tồn tại. Unit test dùng fixture sai nên vẫn xanh. | 3    |
| P1    | Client media dùng `stagedSizeBytes`, `stagedSha256`, `failureReason`; backend trả `sizeBytes`, `sha256Checksum`, `failureCode`.                                                                                                                     | 4    |
| P1    | Pages proxy chặn body trên 2 MiB, trong khi backend nhận import 5 MiB, ảnh 5 MiB, audio 20 MiB. Giới hạn này đã có trên `main`.                                                                                                                     | 5    |
| P2    | Hai e2e còn kiểm giao diện cũ.                                                                                                                                                                                                                      | 6    |
| Thiếu | Không có "luyện lại câu sai" (`source.type = MISTAKES`).                                                                                                                                                                                            | 10   |
| Thiếu | Không có đường vào bộ đề từ vựng; `fetchPracticeSets` gắn cứng `TOEIC`.                                                                                                                                                                             | 11   |
| Thiếu | Dashboard không hiện tiến độ Nghe/Đọc, Part yếu, xu hướng mục tiêu mà M02 đã trả.                                                                                                                                                                   | 12   |
| Thiếu | Form soạn không tạo được đề TOEIC đầy đủ: không gắn media, không nối câu với nhóm, không có `blank_key`, `insert_sentence`.                                                                                                                         | 17   |

## 2. Quyết định cần chốt trước khi làm

| #   | Câu hỏi                                                                    | Đề xuất                                                                                                 | Ảnh hưởng nếu chọn khác                                                  |
| --- | -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| Q1  | Hợp nhất theo đường nào?                                                   | Nhánh tích hợp từ nhánh mới, PR vào `main`, sau đó đưa `dev` về theo `main` (Task 7, 9).                | Merge thẳng nhánh mới vào `dev` bằng `git merge` thường gặp 98 xung đột. |
| Q2  | Phát hành API `dev` → `main` trước web?                                    | Có.                                                                                                     | Web chạy với API thiếu bản vá và thiếu M05 authoring.                    |
| Q3  | Web có cờ đánh dấu câu và route `/learn/practice?attempt=`, khác brief T6. | Giữ, cập nhật brief.                                                                                    | Phải bỏ cờ và đổi route, thêm một task.                                  |
| Q4  | Nới giới hạn body của Pages Function?                                      | Chỉ nới hai route upload. Giới hạn 2 MiB là quyết định có chủ đích ở plan `2026-11-28-web-api-sync.md`. | Upload trên 2 MiB tiếp tục hỏng trên Pages.                              |
| Q5  | Giáo viên soạn đề TOEIC bằng gì trong ngắn hạn?                            | Import JSON và sửa JSON ở hộp xem trước; làm form sau bằng đặc tả riêng.                                | Task 17 phải chuyển lên trước.                                           |
| Q6  | Làm UI AI Tutor ngay khi AI đang tắt mặc định?                             | Làm, ẩn khi `enabled = false`.                                                                          | Bỏ Task 13, 15, 16.                                                      |

## Ràng buộc chung

- Đọc `node_modules/next/dist/docs/` trước khi viết mã Next. Không dùng route động; dùng query string và `Suspense`.
- Mã tính năng ở `src/features/`. Phụ thuộc hiện có: `grammar → learning, practice`; `practice → learning`; `toeic → practice`; `results → practice, vocabulary`.
- Mọi response đi qua `requestJson` kèm `validate`. Validator phải kiểm các field mà UI hiển thị.
- Backend bật `fail-on-unknown-properties`: body chỉ gửi đúng field đã khai báo.
- Không dùng `dangerouslySetInnerHTML`. Không hiển thị điểm TOEIC suy ra hay thang 990. Nhãn trạng thái chỉ gồm "Đã có", "Đang mở dần", "Sắp ra mắt".
- Đổi API phải tương thích ngược; deploy API trước web.
- Cổng web: `npm exec -- tsc --noEmit`, `npm run lint`, `npm test`, `npm run build:pages`, `npm run build` (có `BACKEND_URL`), `npm run test:e2e`.
- Cổng API: `.\gradlew.bat spotlessCheck check bootJar` (cần Docker).
- Commit tiếng Việt dạng `<loại>(<phạm vi>): <mô tả>`, không ghi công agent.

## Trọng tâm review

1. Đổi tên một nguồn đã đủ giấy phép: mọi field khác và quyền AI giữ nguyên (Task 1, 2).
2. Tệp import toàn dòng lỗi: hiện lý do và lỗi từng dòng, nút xác nhận bị khóa (Task 3).
3. Audio 19 MiB qua Pages lên được; 21 MiB bị chặn trước khi gửi, có thông báo rõ (Task 4, 5).
4. Mất mạng khi đang chờ AI: thử lại dùng cùng `Idempotency-Key`, không trừ lượt hai lần (Task 13).
5. Sổ lỗi sai trộn phân hệ hoặc hơn 100 câu: không gửi request chắc chắn bị 400 (Task 10).

## 3. Đợt 1: sửa lỗi trước khi hợp nhất

Task 1 làm trên API `dev`. Task 2 đến 6 làm trên nhánh tách từ `origin/NewFrontendForNewModule`.

### Task 1: API trả đủ metadata của nguồn (P0, cỡ S)

**Files** (gốc `masterenglish-api/src/main/java/com/masterenglish/api/`):

- Sửa: `common/events/ContentEvents.java` (record `SourceView`)
- Sửa: `modules/content/dto/response/ContentSourceResponse.java`
- Sửa: `modules/content/service/impl/ContentAuthoringServiceImpl.java` (nơi tạo `ContentSourceResponse`)
- Sửa: `modules/content/service/impl/ContentAdminServiceImpl.java` (ba nơi tạo `SourceView`)
- Sửa: `modules/admin/dto/response/ContentSourceDto.java`, `modules/admin/service/impl/AdminContentServiceImpl.java` (`toSourceView`)
- Sửa: `docs/admin/CONTRACT.md`
- Test: `src/test/java/com/masterenglish/api/modules/admin/controller/ContentEditingIntegrationTests.java`; cập nhật `AdminControllerUnitTests` nếu không biên dịch

**Interfaces:**

- Tạo ra: `GET`, `POST`, `PUT /api/v1/admin/content/sources` trả thêm `licenseUrl`, `attribution`, `permissionNote` (chuỗi hoặc null) và `aiProcessingAllowed` (boolean), nối sau `createdAt`.

- [ ] **Bước 1:** viết test tích hợp: tạo nguồn có đủ tám field đầu vào; `GET` trả lại đúng `sourceUrl`, `author`, `licenseUrl`, `attribution`, `permissionNote`. Cấp quyền AI, `PUT` chỉ đổi `title` và giữ các field khác: `aiProcessingAllowed` vẫn `true`.
- [ ] **Bước 2:** chạy `.\gradlew.bat test --tests '*ContentEditingIntegrationTests'`, thấy fail vì thiếu field.
- [ ] **Bước 3:** thêm bốn field qua cả ba tầng record.
- [ ] **Bước 4:** chạy `.\gradlew.bat test --tests '*ContentEditingIntegrationTests' --tests '*AdminApiIntegrationTests' --tests '*AdminControllerUnitTests' --tests '*AiTutorIntegrationTests' --tests '*ArchitectureTests'`, tất cả đạt.
- [ ] **Bước 5:** commit `fix(content): trả đủ metadata giấy phép của nguồn trích dẫn`.

### Task 2: sửa nguồn không làm mất dữ liệu (P0, cỡ S)

**Files:**

- Sửa: `src/features/admin/lib/content-lookup-client.ts`
- Sửa: `src/features/admin/components/content/source-select.tsx`
- Test: `src/features/admin/lib/content-lookup-client.test.ts`

**Interfaces:**

- Dùng: bốn field mới của Task 1.
- Tạo ra: `toUpdatePayload(source: ContentSource, draft: { title: string; licenseCode: string; attribution: string }): UpdateSourcePayload` và `canEditSource(source: ContentSource): boolean` (đúng khi object có key `attribution`).

- [ ] **Bước 1:** viết test:

```ts
const full = {
  id: SOURCE,
  title: "Cũ",
  sourceType: "SELF_AUTHORED",
  sourceUrl: "https://a.example/x",
  author: "Tác giả A",
  licenseCode: "CC-BY",
  licenseUrl: "https://a.example/l",
  attribution: "Ghi công A",
  permissionNote: "Đã xin phép",
  status: "ACTIVE",
} as ContentSource;
assert.deepEqual(
  toUpdatePayload(full, {
    title: "Mới",
    licenseCode: "CC-BY",
    attribution: "Ghi công A",
  }),
  {
    title: "Mới",
    sourceType: "SELF_AUTHORED",
    sourceUrl: "https://a.example/x",
    author: "Tác giả A",
    licenseCode: "CC-BY",
    licenseUrl: "https://a.example/l",
    attribution: "Ghi công A",
    permissionNote: "Đã xin phép",
    status: "ACTIVE",
  }
);
const { attribution: _, ...oldApi } = full;
assert.equal(canEditSource(oldApi as ContentSource), false);
```

- [ ] **Bước 2:** `node --test src/features/admin/lib/content-lookup-client.test.ts`, thấy fail.
- [ ] **Bước 3:** cài hai hàm. `openEdit` điền sẵn `attribution` từ nguồn. Nút "Sửa nguồn đang chọn" chỉ hiện khi `canEditSource` đúng, để web mới chạy với API cũ không ghi đè bằng null.
- [ ] **Bước 4:** chạy test, `tsc`, `lint`, đạt.
- [ ] **Bước 5:** commit `fix(admin): giữ nguyên metadata khi sửa nguồn trích dẫn`.

### Task 3: màn import đúng hợp đồng (P1, cỡ M)

**Files:**

- Sửa: `src/features/admin/lib/admin-import-client.ts`, `src/features/admin/components/admin-import.tsx`
- Test: `src/features/admin/lib/admin-import-client.test.ts`

**Interfaces:**

- `ImportJobView`: `id`, `importType`, `importNamespace`, `originalFilename`, `status`, `totalRows`, `successRows`, `failedRows`, `skippedRows`, `failureCode: string | null`, `createdAt`.
- `status`: `UPLOADING | DRY_RUN | READY | PROCESSING | COMPLETED | PARTIAL_SUCCESS | FAILED | EXPIRED`.
- `ImportJobRowView`: `rowNumber`, `externalKey`, `status` (`VALID | INVALID | PENDING | SUCCESS | FAILED | SKIPPED`), `errors: string | null`.
- `ConfirmImportJobResult`: `jobId`, `status`, `totalRows`, `successRows`, `failedRows`, `skippedRows`.
- Tạo ra: `rowErrors(errors: string | null): { field: string; message: string }[]` và `canConfirmImport(status: string): boolean`.

- [ ] **Bước 1:** thay fixture bằng đúng hình dạng trên và thêm test:

```ts
assert.deepEqual(rowErrors('[{"field":"lemma","message":"Bắt buộc"}]'), [
  { field: "lemma", message: "Bắt buộc" },
]);
assert.deepEqual(rowErrors(null), []);
assert.deepEqual(rowErrors("không phải JSON"), []);
// tệp toàn dòng lỗi cho job FAILED: không được phép xác nhận
assert.deepEqual(
  ["READY", "PROCESSING", "FAILED", "COMPLETED", "EXPIRED"].map(
    canConfirmImport
  ),
  [true, true, false, false, false]
);
// response theo hình dạng cũ phải bị validator từ chối
assert.equal((await fetchImportJob(JOB_OLD_SHAPE)).success, false);
```

- [ ] **Bước 2:** `node --test src/features/admin/lib/admin-import-client.test.ts`, thấy fail.
- [ ] **Bước 3:** sửa type; validator đòi bốn số đếm là number. Trên UI:
  - `READY`: "Hợp lệ" = `totalRows - failedRows`, "Lỗi" = `failedRows`.
  - Đã chạy xong: hiện `successRows`, `failedRows`, `skippedRows`.
  - `FAILED`: hiện `failureCode`. Khi là `ALL_ROWS_INVALID`, nói rõ không dòng nào hợp lệ.
  - Nút xác nhận chỉ bật khi `READY` hoặc `PROCESSING`. `PROCESSING` là đường chạy tiếp sau timeout; backend trả 409 khi lease 5 phút còn hạn, UI hiện "đang xử lý, thử lại sau".
  - Bộ lọc dòng thêm `SUCCESS`, `FAILED`, `SKIPPED`. Cột lỗi nối `field: message`.
- [ ] **Bước 4:** chạy test, `tsc`, `lint`, đạt.
- [ ] **Bước 5:** commit `fix(admin): đọc đúng số dòng và lỗi của lượt import`.

### Task 4: màn media đúng hợp đồng và kiểm cỡ tệp (P1, cỡ S)

**Files:** sửa `src/features/admin/lib/admin-media-client.ts`, `src/features/admin/components/admin-media.tsx`; test `admin-media-client.test.ts`.

**Interfaces:**

- `StageResult`: `uploadRequestId`, `mediaId`, `sizeBytes`, `sha256Checksum`, `status`.
- `UploadStatusView`: thay `failureReason` bằng `failureCode: string | null`.
- Tạo ra: `mediaSizeLimit(mimeType: string): number | null` trả `5 * 1024 * 1024` cho `image/*`, `20 * 1024 * 1024` cho `audio/*`, còn lại `null`.

- [ ] **Bước 1:** test `mediaSizeLimit("image/png") === 5242880`, `mediaSizeLimit("audio/mpeg") === 20971520`, `mediaSizeLimit("text/plain") === null`; fixture dùng tên field mới.
- [ ] **Bước 2:** chạy test, thấy fail.
- [ ] **Bước 3:** cài đặt; chặn trước bước đặt chỗ khi tệp quá cỡ hoặc sai loại; hiện `failureCode` khi khác null.
- [ ] **Bước 4:** chạy test, `tsc`, `lint`, đạt.
- [ ] **Bước 5:** commit `fix(admin): khớp hợp đồng upload media và kiểm cỡ tệp`.

### Task 5: Pages proxy giới hạn theo route (P1, cỡ S, cần Q4)

**Files:** sửa `functions/api/[[path]].ts`, `docs/CLOUDFLARE_PAGES.md`; test `tests/pages-proxy.test.ts`, `tests/pages-runtime.test.mjs`.

**Interfaces:** `maxBodyBytes(method: string, pathname: string): number`.

| Method và đường dẫn                                    | Giới hạn                                    |
| ------------------------------------------------------ | ------------------------------------------- |
| `POST /api/v1/admin/import/jobs`                       | 6 MiB (bằng `max-request-size` của backend) |
| `PUT /api/v1/admin/media/upload-requests/{uuid}/bytes` | 20 MiB                                      |
| Mọi request khác                                       | 2 MiB                                       |

- [ ] **Bước 1:** thêm test: import 3 MiB được chuyển tiếp; bytes đúng 20 MiB được chuyển tiếp, 20 MiB + 1 trả 413; `PUT` cùng đường dẫn import và route khác vẫn 413 ở 2 MiB + 1; đường dẫn giả dạng (`.../bytes/extra`) nhận 2 MiB. Giữ nguyên hai test 2 MiB hiện có.
- [ ] **Bước 2:** `node --test tests/pages-proxy.test.ts`, thấy fail.
- [ ] **Bước 3:** so khớp trên đúng đường dẫn đã chuẩn hóa dùng để gọi upstream; câu thông báo 413 nêu giới hạn thực tế.
- [ ] **Bước 4:** `node --test tests/pages-proxy.test.ts` và `npm run build:pages`, đạt.
- [ ] **Bước 5:** commit `fix(pages): cho upload import và media theo giới hạn của backend`.

Proxy đọc cả body vào bộ nhớ trước khi backend xác thực, nên chỉ nới đúng hai route trên.

### Task 6: cập nhật hai e2e lỗi thời (P2, cỡ S)

**Files:** `e2e/role-routing.spec.ts`, `e2e/principles-regressions.spec.ts`.

- [ ] **Bước 1:** `role-routing.spec.ts:26`: `CONTENT_ADMIN` thấy 4 liên kết (Tổng quan, Nội dung, Import, Media), không phải 2. Khẳng định cả tên từng liên kết.
- [ ] **Bước 2:** `principles-regressions.spec.ts:82`: phiếu trả lời đã dùng `button`. Bỏ thao tác bấm link "Câu 1" và khẳng định hash; giữ nguyên khẳng định chặn Back khi chưa lưu và `restrictedRequests` rỗng.
- [ ] **Bước 3:** `npm run test:e2e`, đạt. Cổng 3000 đang bị tiến trình khác giữ thì đổi cổng tạm trong `playwright.config.ts` và không commit thay đổi đó.
- [ ] **Bước 4:** commit `test(e2e): cập nhật theo điều hướng quản trị và phiếu trả lời mới`.

## 4. Đợt 2: nhánh tích hợp

### Task 7: gộp `89a6058` vào nhánh mới (cỡ S)

- [ ] **Bước 1:** từ nhánh đã có Task 2 đến 6:

```bash
git fetch origin
git log --oneline 616e217..origin/dev     # phải đúng một dòng 89a6058; nhiều hơn thì dừng và xét từng commit
git switch -c tich-hop/frontend-moi
git cherry-pick 89a6058                   # một xung đột: e2e/helpers.ts
```

- [ ] **Bước 2:** giải xung đột: giữ cấu trúc `mockRoute`/`realBackend` của `dev`, thêm hai mock của nhánh mới (`**/api/v1/dashboard` với fixture `dashboard`, `**/api/v1/grammar/topics?**`) qua `mockRoute(page, ...)`.
- [ ] **Bước 3:** chạy đủ cổng web trên Node 24. Hai ca `transitions.spec.ts:72`, `:155` từng chập chờn: chạy lại riêng, ghi kết quả; lỗi lặp lại thì điều tra, không bỏ qua.
- [ ] **Bước 4:** `git diff --check`, soát diff, rồi `git cherry-pick --continue`.

Repo đang có hai harness chạy backend thật (`e2e/real` và biến `realBackend` của `89a6058`). Giữ cả hai ở đợt này.

## 5. Đợt 3: nghiệm thu và phát hành

### Task 8: nghiệm thu với backend thật (cỡ L)

**Chuẩn bị:** API chạy từ `dev` đã có Task 1, profile `local` theo `LOCAL_SETUP.md`; Docker 29.9.3 và JDK 21 có trên máy này. Dữ liệu giả từ script seed trong `masterenglish-api/scripts/m05/`. Ba tài khoản: `LEARNER`, `CONTENT_ADMIN`, `SYSTEM_ADMIN`.

**Files:** mở rộng `e2e/real/acceptance.spec.ts` (chạy bằng `npm run test:e2e:real`). Sáu kịch bản hiện có phủ ngữ pháp, TOEIC, thông báo, chặn rời bài, đổi tài khoản.

- [ ] Chạy sáu kịch bản hiện có, ghi kết quả.
- [ ] Thêm và chạy từng kịch bản dưới đây ở màn rộng và hẹp:

| Vai trò       | Kịch bản                                                                                                | Đạt khi                                                                                |
| ------------- | ------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| LEARNER       | Dashboard; học từ vựng và ôn; sổ lỗi sai và kết quả                                                     | Không có lỗi validator; số liệu khớp API                                               |
| LEARNER       | Bài TOEIC có audio và ảnh                                                                               | Phát được; không lộ đáp án trước khi nộp                                               |
| CONTENT_ADMIN | Soạn, kiểm tra, gửi duyệt, duyệt, xuất bản đủ 7 loại nội dung                                           | Từng loại xuất bản được, hoặc ghi lại lỗi backend trả                                  |
| CONTENT_ADMIN | Bộ đề TOEIC `DYNAMIC` soạn từ form                                                                      | Chọn đúng Part. Form không gửi `partNumbers`, cần xác nhận                             |
| CONTENT_ADMIN | CSV hai dòng, một dòng lỗi; rồi tệp toàn lỗi                                                            | Số đếm và lỗi từng dòng đúng                                                           |
| CONTENT_ADMIN | Upload ảnh 4 MiB, audio 19 MiB qua standalone và Pages runtime (`scripts/acceptance/pages-runtime.mjs`) | Thành công; ghi thời gian `complete?sync=true` và confirm, phải dưới 30 giây của proxy |
| CONTENT_ADMIN | Sửa tên nguồn                                                                                           | Giấy phép và ghi công giữ nguyên                                                       |
| SYSTEM_ADMIN  | Đổi vai trò, khóa, mở khóa, thu hồi phiên                                                               | Người bị ảnh hưởng mất quyền đúng                                                      |

- [ ] Lỗi mới: viết test tái hiện trước, sửa, chạy lại kịch bản.

Next rewrite ở standalone có giới hạn body hay không **chưa xác minh**; kịch bản upload trả lời câu này.

### Task 9: phát hành (cỡ M, chỉ khi được giao)

- [ ] API: PR `dev` → `main`, cổng `spotlessCheck check bootJar` đạt, kiểm tra V35 trên DB đích, deploy, kiểm tra sức khỏe.
- [ ] Web: PR `tich-hop/frontend-moi` → `main`, CI đạt, merge bằng **merge commit**. Squash là nguyên nhân khiến `dev` và `main` tách nhau.
- [ ] Đưa `dev` về theo `main`:

```bash
git fetch origin
git log --oneline 616e217..origin/dev     # vẫn phải chỉ có 89a6058
git switch -c dong-bo/dev origin/main
git merge -s ours --no-ff origin/dev -m "chore(git): ghi nhận lịch sử dev vào main"
git diff --stat origin/main               # phải rỗng
```

Rồi PR `dong-bo/dev` → `dev`, merge commit. `-s ours` bỏ nội dung của `origin/dev`, nên chỉ chạy khi lệnh `git log` ở trên đúng và `89a6058` đã có trong `main`. Không force push.

- [ ] Sau khi web đã lên và `/learn/grammar?lesson=` cùng `?topic=&mode=practice` đã nghiệm thu: đặt `DASHBOARD_GRAMMAR_DEEP_LINKS_ENABLED=true` cho API.

## 6. Đợt 4: học viên

Mỗi task là một PR riêng từ `main`.

### Task 10: luyện lại câu sai (cỡ S)

**Files:** `src/features/practice/types/practice.ts`, `practice/lib/practice-validation.ts`, `src/features/results/lib/mistake-client.ts`, `results/components/mistakes-view.tsx`.

**Interfaces:**

- Thêm `{ type: "MISTAKES"; mistakeIds: string[] }` vào union nguồn của `StartAttemptInput`, thêm `"MISTAKES"` vào `Source.type` và validator.
- Tạo ra: `mistakeRetryInput(items: MistakeItem[], category: string): StartAttemptInput | null`.
- Backend: 1 đến 100 UUID khác nhau, cùng một phân hệ, không gửi `questionCount`.

- [ ] Test: 101 câu cho 100 id; chỉ lấy đúng `category`; bỏ `status === "RESOLVED"`; không còn câu nào thì `null`; kết quả không có key `questionCount`, `mode`.
- [ ] Đọc `ActiveAttemptMapper.java` quanh dòng 65 để biết `source` của lượt `MISTAKES`, thêm fixture đúng hình dạng cho validator.
- [ ] Nút "Luyện lại các câu này" chỉ bật khi đã chọn một phân hệ; dùng `useStartAttempt`; hiện lỗi khi có câu không còn khả dụng.
- [ ] Cổng web đạt; commit `feat(results): luyện lại câu đã làm sai`.

### Task 11: quiz từ vựng (cỡ M)

**Files:** `eslint.config.mjs` (thêm `vocabulary: ["practice"]`, không tạo vòng phụ thuộc), `practice/lib/practice-client.ts`, `vocabulary/components/deck-study.tsx`, `practice/components/attempt-review.tsx`.

**Interfaces:** `CatalogQuery` thêm `category?: "TOEIC" | "VOCABULARY"` và `deckId?: string`; mặc định vẫn `TOEIC`.

- [ ] Đọc validator của `PracticeSetQuery.java` về tổ hợp `category`, `deckId`, `partNumber`.
- [ ] Test: `{ category: "VOCABULARY", deckId }` sinh URL có cả hai tham số; không truyền gì vẫn `category=TOEIC`.
- [ ] Màn bộ thẻ liệt kê bộ đề của bộ đó, có trạng thái tải, rỗng, lỗi; bắt đầu bằng `useStartAttempt`.
- [ ] `attempt-review.tsx`: phân hệ `VOCABULARY` hiện "Luyện từ vựng" (hiện đang ghi "Luyện ngữ pháp") và nút quay lại dẫn về từ vựng.
- [ ] Cổng web đạt; commit `feat(vocabulary): làm quiz theo bộ thẻ`.

### Task 12: dashboard hiện tiến độ TOEIC (cỡ M)

**Files:** `learning/lib/dashboard-client.ts` và test, `learning/components/dashboard-panel.tsx`, fixture `dashboard` trong `e2e/helpers.ts`.

**Interfaces** (thêm vào `Dashboard`, tên lấy từ `DashboardResponse.java`):

- `practiceStatistics.toeicListening`, `.toeicReading`: `status`, `submittedAttempts`, `questionCount`, `correctCount`, `accuracyPercent: number | null`, `insufficientData`.
- `weaknessAnalysis.weaknessThresholdPercent`; `weaknessAnalysis.toeicListening.weakToeicParts`, `.toeicReading.weakToeicParts`: `partNumber`, `questionCount`, `correctCount`, `accuracyPercent`.
- `studyPlan.goalProgress: null | { activityDays, daysRemaining: number | null, completedPracticeAttempts, listeningAccuracyPercent: number | null, readingAccuracyPercent: number | null }`.

- [ ] Test: chấp nhận `goalProgress = null`; từ chối khi thiếu `weakToeicParts`; `accuracyPercent = null` được chấp nhận.
- [ ] Hiện Nghe và Đọc riêng. `null` hoặc `insufficientData` hiện "Chưa đủ dữ liệu", kèm ngưỡng mẫu lấy từ response. Không suy ra điểm.
- [ ] Cổng web đạt; commit `feat(learning): hiển thị tiến độ và Part TOEIC cần củng cố`.

### Task 13: AI Tutor sau khi nộp bài (cỡ L, cần Q6)

**Files:** tạo `practice/lib/ai-client.ts` (và test), `practice/components/ai-explain.tsx`; sửa `practice/components/attempt-review.tsx`, `learning/components/ai-tutor-preview.tsx`. Đặt trong `practice` để không thêm phụ thuộc mới.

**Interfaces:**

- `fetchAiStatus()`: `{ enabled, remainingRequests, dailyRequestLimit }`.
- `explainQuestion(body: { attemptId; snapshotId; intent; language: "vi" }, idempotencyKey: string)`; `intent`: `EXPLAIN_MISTAKE | EXPLAIN_CORRECT | EXPLAIN_OPTIONS | EXPLAIN_CONCEPT`.
- `fetchAiRequest(id)`; cả hai trả `{ id, status, answer, errorCode, relatedLessons: {id,title}[], relatedDecks: {id,title}[] }`.
- `status`: `RESERVED`, `PROCESSING` (HTTP 202); `SUCCEEDED`, `FAILED`, `UNCERTAIN` (HTTP 200). Chỉ `SUCCEEDED` có `answer`.
- `answer`: `summary`, `mistakeAnalysis`, `correctAnswerReason`, `optionAnalysis[{label,reason}]`, `keyConcepts[{name,explanation,example}]`, `evidenceReferences[{materialKey,anchor}]`, `learningTip`, `limitations`.
- `sendAiFeedback({ requestId, helpful })`: 204.

- [ ] Test: body đúng bốn field; header `Idempotency-Key` giữ nguyên khi thử lại cùng câu và cùng `intent`, khác khi đổi `intent`; validator từ chối `SUCCEEDED` không có `answer`.
- [ ] Ẩn toàn bộ khi `enabled = false`. Với 202, hỏi lại sau 1, 2, 4, 8, 15 giây rồi dừng và cho "Xem lại".
- [ ] Thông báo riêng cho `AI_QUOTA_EXCEEDED`, `AI_DISABLED`, `AI_PROVIDER_UNAVAILABLE`, `AI_PROVIDER_TIMEOUT`, `AI_CONTENT_NOT_ALLOWED`, `AI_CONTEXT_UNAVAILABLE`, `AI_INVALID_OUTPUT`. Lời giải chuẩn vẫn luôn hiện.
- [ ] Mọi nội dung AI hiển thị dạng text.
- [ ] Cổng web đạt; kiểm tra thủ công bằng provider giả ở local; commit `feat(practice): hỏi AI Tutor về câu đã nộp`.

Bật AI trên môi trường thật còn cần khóa provider, hạn mức (Task 15), cờ `ai_tutor_chat` và quyền AI của nguồn (Task 16).

## 7. Đợt 5: quản trị

### Task 14: hạn mức và mức dùng thông báo (`SYSTEM_ADMIN`, cỡ S)

**Files:** `notifications/lib/notification-client.ts` (và test), `notifications/components/admin-notifications.tsx`.

**Interfaces:** `QuotaPolicy = { userDailyEmailLimit: 0..100; userDailyInAppLimit: 0..1000; globalDailyEmailLimit: 0..1000000 }`; `QuotaUsage = { utcDay: string; inAppCreated: number; emailDispatches: number }`.

- [ ] Test: `PUT` gửi đúng ba field; `101` email mỗi người bị chặn ở client, không có request.
- [ ] Thêm tab "Hạn mức"; ghi rõ ngày tính theo UTC.
- [ ] Cổng web đạt; commit `feat(notifications): quản lý hạn mức gửi thông báo`.

### Task 15: hạn mức AI (`SYSTEM_ADMIN`, cỡ S)

**Files:** `admin/lib/admin-client.ts` (và test), `admin/components/system/`, `admin/components/admin-system.tsx`.

**Interfaces:** config `{ masterEnabled, providerAvailable, budgetConfigured, flagEnabled }` (boolean). Policy tám số nguyên từ 0 đến 1e12, bắt buộc đủ: `userDailyRequests`, `globalDailyRequests`, `userDailyTokens`, `globalDailyTokens`, `userDailyCostMicros`, `globalDailyCostMicros`, `userConcurrency`, `globalConcurrency`.

- [ ] Test: `PUT` có đủ tám key; ô trống hoặc số âm bị chặn.
- [ ] Hiện bốn điều kiện bật AI; chi phí ghi rõ đơn vị micro-USD. Migration V33 đã seed sẵn một hàng (10 lượt mỗi người mỗi ngày, hai mức chi phí bằng 0), nên form luôn có giá trị ban đầu.
- [ ] Cổng web đạt; commit `feat(admin): cấu hình hạn mức AI`.

### Task 16: quyền dùng AI của nguồn (`SYSTEM_ADMIN`, cỡ S, sau Task 1)

**Files:** `admin/lib/content-lookup-client.ts` (và test), `admin/components/admin-content.tsx`.

**Interfaces:** `setAiPermission(sourceId: string, body: { allowed: boolean; reason: string }): 204`; `reason` 1 đến 500 ký tự.

- [ ] Test: lý do rỗng hoặc 501 ký tự không gửi request.
- [ ] Danh sách nguồn hiện `aiProcessingAllowed`; chỉ `SYSTEM_ADMIN` thấy nút cấp và thu hồi; nhắc rằng đổi metadata giấy phép sẽ tự thu hồi quyền.
- [ ] Cổng web đạt; commit `feat(admin): cấp và thu hồi quyền AI cho nguồn`.

### Task 17: soạn đề TOEIC đầy đủ (cần đặc tả riêng)

Chưa viết bước thực hiện vì còn phải quyết định trải nghiệm. Chạy `superpowers:brainstorming`, rồi viết plan riêng. Phạm vi tối thiểu:

- Chọn media (`AUDIO`, `IMAGE`) thay vì chép UUID.
- Nối câu hỏi với nhóm (`group`, `children`) cho Part 3, 4, 6, 7.
- `blank_key` cho Part 6, `insert_sentence` cho Part 7, `question_kind`.
- `deck_id`, `topic_id` cho bộ đề.

Backend đã nhận các field này (`ContentAuthoringServiceImpl`). Trong lúc chờ: import JSON hoặc sửa JSON ở hộp xem trước.

## 8. Ngoài phạm vi

- `MIXED_GRAMMAR`: backend hỗ trợ, chưa có UI; chưa ai yêu cầu.
- M09 còn lại (`system_settings`): cần làm backend trước.
- `masterenglish-ai-service`: không cần cho các task trên.

## Thứ tự và phụ thuộc

```
Q1..Q6
  └─ Task 1 (API) ─┬─ Task 2 ─┐
                   └─ Task 16 │
  Task 3, 4, 5, 6 ────────────┴─ Task 7 ─ Task 8 ─ Task 9
Task 9 ─┬─ Task 10, 11, 12  (độc lập nhau)
        ├─ Task 14, 15, 16 ─ Task 13 bật thật
        └─ Task 17 (đặc tả riêng)
```

Nên làm Task 10 và 12 trước trong đợt 4: nhỏ, chỉ cần API đã có, người học thấy ngay.
