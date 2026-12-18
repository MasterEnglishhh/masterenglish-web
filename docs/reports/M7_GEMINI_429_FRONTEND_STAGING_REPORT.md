# Báo cáo triển khai hiển thị lỗi HTTP 429 cho M7 AI Tutor trên nhánh `staging` (Frontend)

- **Repository:** `MasterEnglishhh/masterenglish-web`
- **Branch hiện tại:** `staging` (tracking `origin/staging`)
- **Commit `HEAD` trước chỉnh sửa:** `2f99674e4eda260a44e0e71f181ffd9108d22493` (`Dev (#14)`)
- **Commit `HEAD` sau chỉnh sửa:** `2f99674e4eda260a44e0e71f181ffd9108d22493` (chưa tạo commit mới)
- **Trạng thái Git:** Đã sửa và kiểm thử cục bộ; **chưa commit, chưa push, chưa tạo PR, chưa merge, chưa deploy**.

---

## 1. Phạm vi và nguyên tắc tuân thủ

- Chỉ làm việc trên nhánh `staging` của `masterenglish-web`.
- Dùng đúng cơ chế ánh xạ mã lỗi hiện có của `AiExplain`, giữ nguyên toàn bộ mã lỗi đang có, giao diện, bố cục, màu sắc, kiểu chữ, nút bấm và API contract.
- Không thêm tự động retry khi gặp `AI_PROVIDER_RATE_LIMITED`.
- Không sửa cấu hình môi trường, không thêm API Key, không đụng các màn hình hoặc feature ngoài phạm vi M7 AI Explain.

---

## 2. Danh sách file đã sửa

| Trạng thái | Đường dẫn                                         | Mục đích                                                                                                                                                                                                                                                                                                                                     |
| ---------- | ------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Sửa        | `src/features/practice/components/ai-explain.tsx` | Bổ sung entry `AI_PROVIDER_RATE_LIMITED` vào bảng `ERROR_TEXT`: `"Chưa thể tạo giải thích AI. Dịch vụ AI đang nhận quá nhiều yêu cầu. Vui lòng thử lại sau ít phút."`.                                                                                                                                                                       |
| Sửa        | `src/features/practice/lib/ai-client.test.ts`     | Bổ sung kiểm tra `isTutorResult` chấp nhận payload `FAILED` với `errorCode: "AI_PROVIDER_RATE_LIMITED"`.                                                                                                                                                                                                                                     |
| Sửa        | `tests/ai-tutor-ui.test.mjs`                      | Bổ sung 2 ca kiểm thử: (1) mount `AttemptReview` và bấm hỏi AI khi API trả `FAILED` + `AI_PROVIDER_RATE_LIMITED`, xác minh thông báo tiếng Việt, chỉ gọi `/ai/explain-question` đúng 1 lần (không auto-retry) và vẫn giữ nguyên nội dung câu hỏi, đáp án, lời giải chuẩn; (2) xác minh 7 mã lỗi hiện có vẫn giữ nguyên thông báo tiếng Việt. |

Thống kê `git diff --stat`: `3 files changed, 182 insertions(+)`.

---

## 3. Hành vi trước và sau thay đổi

### Trước thay đổi

- `ERROR_TEXT` trong `src/features/practice/components/ai-explain.tsx` chỉ ánh xạ 7 mã: `AI_QUOTA_EXCEEDED`, `AI_DISABLED`, `AI_PROVIDER_UNAVAILABLE`, `AI_PROVIDER_TIMEOUT`, `AI_CONTENT_NOT_ALLOWED`, `AI_CONTEXT_UNAVAILABLE`, `AI_INVALID_OUTPUT`.
- Khi backend trả `FAILED` với `errorCode: "AI_PROVIDER_RATE_LIMITED"`, hàm `describeFailure(code)` rơi về nhánh mặc định (`"Chưa thể tạo giải thích AI."`), không giải thích rõ cho người học là dịch vụ AI đang nhận quá nhiều yêu cầu và nên thử lại sau ít phút.

### Sau thay đổi

- `ERROR_TEXT["AI_PROVIDER_RATE_LIMITED"]` trả về:
  `"Chưa thể tạo giải thích AI. Dịch vụ AI đang nhận quá nhiều yêu cầu. Vui lòng thử lại sau ít phút."`
  (Kết hợp tiêu đề và nội dung vào một chuỗi trong `ERROR_TEXT` để hiển thị trực tiếp trong `<p role="alert">{phase.message}</p>` theo đúng cấu trúc UI sẵn có, ngay phía trên dòng nhắc `"Lời giải chuẩn vẫn hiển thị trong phần đánh giá bên dưới."`, không thay đổi JSX hay CSS).
- Người học vẫn nhìn thấy đầy đủ câu hỏi, các lựa chọn, đáp án đã chọn, đáp án đúng và lời giải chuẩn trong `AttemptReview`.
- Không tự động gửi lại request `/ai/explain-question`; các mã lỗi cũ không thay đổi nội dung.

---

## 4. Kiểm thử, lint, typecheck và build sau chỉnh sửa cuối cùng

Tất cả các bước sau đều chạy **sau lần định dạng Prettier cuối cùng trên `tests/ai-tutor-ui.test.mjs`**:

1. **ESLint (`npm --prefix masterenglish-web run lint`):**
   - Kết quả: Exit code `0`, không có lỗi hoặc cảnh báo ESLint.
2. **Prettier check (trong `masterenglish-web`):**
   - Lệnh: `.\node_modules\.bin\prettier.cmd --check --end-of-line auto src\features\practice\components\ai-explain.tsx tests\ai-tutor-ui.test.mjs`
   - Kết quả: Exit code `0` (`All matched files use Prettier code style!`).
   - Ghi chú: File `src/features/practice/lib/ai-client.test.ts` đã có cảnh báo Prettier ở các dòng cũ ngay tại commit `HEAD`; 4 dòng mới giữ nguyên định dạng đồng bộ với assertion kề trên để tránh xáo trộn diff ngoài phạm vi.
3. **TypeScript (`.\masterenglish-web\node_modules\.bin\tsc.cmd -p masterenglish-web\tsconfig.json --noEmit`):**
   - Kết quả: Exit code `0`, 0 lỗi type.
4. **Toàn bộ unit/UI test suite (`npm --prefix masterenglish-web test`):**
   - Kết quả: Exit code `0` — `tests 386, suites 1, pass 386, fail 0, cancelled 0, skipped 0, todo 0`.
   - Lưu ý môi trường Windows: Khi chạy bên trong môi trường sandbox hạn chế quyền tạo đối tượng hệ thống MSYS2, bài test `tests/pages-runtime.test.mjs` gặp lỗi `0xC0000022` khi gọi `openssl.exe`; khi chạy trực tiếp trên môi trường host Windows chuẩn, toàn bộ `386/386` test đều pass.
5. **Chạy riêng bộ test AI Tutor đã sửa/bổ sung (`node --test src/features/practice/lib/ai-client.test.ts tests/ai-tutor-ui.test.mjs`):**
   - Kết quả: Exit code `0` — `tests 15, pass 15, fail 0, skipped 0`.
6. **Production static export build (`npm --prefix masterenglish-web run build:pages`):**
   - Kết quả: Exit code `0`, Next.js `16.4.6 (webpack)` biên dịch thành công, kiểm tra TypeScript xong và sinh đủ `25/25` trang tĩnh (`○ (Static)`).
7. **Vệ sinh diff (`git -C masterenglish-web diff --check`):**
   - Kết quả: Exit code `0`, không có lỗi trailing whitespace hay ký tự thừa.

---

## 5. Vấn đề tồn đọng hoặc lưu ý

- Không phát sinh lỗi hoặc thay đổi ngoài phạm vi trên frontend.
- Các thư mục build tạm (`.next/`, `out/`) nằm trong `.gitignore`, working tree chỉ chứa 3 file được sửa theo yêu cầu.

---

## 6. Trạng thái Git hiện tại

- Nhánh: `staging` (`origin/staging`)
- Chưa commit, chưa push, chưa tạo PR, chưa merge, chưa deploy. Đang dừng để chờ chủ dự án rà soát diff.
