# Đối chiếu kiểm thử V5 từ PR 10 đến PR 12

| Tệp cũ                                | Tệp mới                               | Tên ca giữ nguyên                                                                     |
| ------------------------------------- | ------------------------------------- | ------------------------------------------------------------------------------------- |
| tests/api-resource.test.mjs           | tests/api-resource.spec.mjs           | resource ignores stale responses and retries a failed load                            |
| tests/principles-regressions.test.mjs | tests/principles-regressions.spec.mjs | content returns to the last valid page after an item leaves the filter                |
| tests/principles-regressions.test.mjs | tests/principles-regressions.spec.mjs | a failed unread count does not block the feed                                         |
| tests/principles-regressions.test.mjs | tests/principles-regressions.spec.mjs | reloading grammar progress never sends a write                                        |
| tests/principles-regressions.test.mjs | tests/principles-regressions.spec.mjs | opening a new grammar lesson starts once; reload and completion do not restart it     |
| tests/principles-regressions.test.mjs | tests/principles-regressions.spec.mjs | a stopped heartbeat releases the study lock for another tab                           |
| tests/principles-regressions.test.mjs | tests/principles-regressions.spec.mjs | soak returns at the deadline even if a flow ignores abort                             |
| tests/vocabulary-practice.test.mjs    | tests/vocabulary-practice.spec.mjs    | selecting a deck after an initially empty list must display its fetched card          |
| tests/vocabulary-practice.test.mjs    | tests/vocabulary-practice.spec.mjs    | restarting must not submit the original null progress after a confirmed review        |
| tests/vocabulary-practice.test.mjs    | tests/vocabulary-practice.spec.mjs    | an uncertain network result must not reuse the key with a different rating            |
| tests/vocabulary-practice.test.mjs    | tests/vocabulary-practice.spec.mjs    | restarting is a preview and cannot create another review before due                   |
| tests/vocabulary-practice.test.mjs    | tests/vocabulary-practice.spec.mjs    | definitive conflict requires reloading rather than retrying a stale card              |
| tests/vocabulary-practice.test.mjs    | tests/vocabulary-practice.spec.mjs    | two rapid submissions are serialized and count one confirmed result                   |
| tests/vocabulary-practice.test.mjs    | tests/vocabulary-practice.spec.mjs    | retry preserves the confirmed rating even after the user flips back to the front      |
| tests/vocabulary-practice.test.mjs    | tests/vocabulary-practice.spec.mjs    | a rate-limited review can be rated again without reloading the queue                  |
| tests/word-list.test.mjs              | tests/word-list.spec.mjs              | a slow response for an old filter never overwrites the newer one                      |
| tests/word-list.test.mjs              | tests/word-list.spec.mjs              | a page past the end steps back to the last page instead of showing an empty list      |
| tests/word-list.test.mjs              | tests/word-list.spec.mjs              | saved mode reads the notebook and maps items to `saved`                               |
| tests/word-list.test.mjs              | tests/word-list.spec.mjs              | a failed request exposes the message and no data                                      |
| tests/ui-motion-css.test.mjs          | tests/sliding-indicator.spec.mjs      | useSlidingIndicator bọc scrollIntoView trong requestAnimationFrame và hủy khi unmount |

## Kết quả kiểm tra ngày 12/12/2026

Trên Windows với Node 24.22.1, cả hai cấu hình TypeScript, `npm run lint` và kiểm tra kiến trúc đều đạt. `npm test` đạt 31/31 và `npm run test:unit` đạt 428/428. Sau khi thử gây lỗi và khôi phục mã, 23 ca chọn lọc đều đạt.

- `npm run build` và `npm run build:pages` đều thành công. Danh sách 28 trang HTML khớp PR 0. Sau khi sửa đường dẫn trên Windows, đã kiểm tra 26 tệp tải trước.
- Bộ 93 ca E2E dùng dữ liệu giả đạt trên Next.js và trên bản Pages chạy cục bộ với máy chủ giả lập CSRF. Ở lần kiểm tra này chưa sửa các tệp trong `e2e/`.
- Đã so ảnh Landing, Login, Learn và Admin ở 1440, 850, 600 và 360 px với bản dựng lại từ PR 0 (`3cde1fd`). Cả 16 ảnh hiện tại đều không tràn ngang và không có lỗi JavaScript trên trang.

### Chưa xác minh hoặc chưa đạt

- Mốc C đã chạy thành công ở lần tiếp tục ngày 13/12/2026, xem kết quả bên dưới.
- Ảnh cả bốn màn hình còn khác PR 0. Landing giữ nguyên chiều cao nhưng số pixel khác RGB lần lượt là 2.042, 56.546, 37.405 và 2.050 theo thứ tự kích thước trên. Chưa xác định nguyên nhân toàn bộ chênh lệch. Ảnh cục bộ nằm trong `.audit/v5-pr0-visual/` và `.audit/v5-visual/`.

## Tiếp tục nghiệm thu ngày 13/12/2026

Đã dựng lại PostgreSQL audit riêng và backend tại cổng 28081, dùng dữ liệu và tài khoản giả. Sau khi người dùng duyệt ngoại lệ khóa E2E, cập nhật `e2e/real/acceptance.spec.ts` theo giao diện thực tế. Các kiểm tra idempotency, lưu bền vững, retry, CSRF và phân quyền được giữ. Bổ sung chờ tiến độ bài học tải xong, điều hướng giữa câu, mở đáp án sau khi nộp và khôi phục bài từ lịch sử.

E2E thật phát hiện và tái hiện lỗi bản nháp của A được ghi vào hồ sơ B sau khi đổi cookie. Bản API sửa kiểm tra `X-Session-User` tại `JwtAuthenticationFilter`, trả 403 và dừng yêu cầu ghi khi header khác người trong phiên. Test mới fail trước khi sửa và đạt sau khi sửa. 51 kiểm thử bảo mật liên quan đều đạt. Hợp đồng và thứ tự triển khai nằm trong `masterenglish-api/docs/identity/CONTRACT.md`. Triển khai API trước Web.

E2E thật cũng bắt lỗi các nút chuyển Part nằm ngoài khung nhìn ở 360 px. Đã cho nhóm nút xuống dòng và giữ nguyên assertion kiểm tra phần tử bị cắt.

- Bộ E2E thật đạt 12/12 trên Pages cục bộ, gồm 6 ca ở 1440 px và 6 ca ở 360 px. Bằng chứng trong `.audit/v5-real-e2e.log`.
- Bộ E2E dữ liệu giả đạt lại 93/93 trên bản Pages mới. Bằng chứng trong `.audit/v5-pages-wrap.log`.
- Hai cấu hình TypeScript, lint, kiểm tra kiến trúc, 4 ca unit liên quan, `build:pages` và `build` standalone đều đạt sau lần sửa này.
- Vòng `check bootJar` đầy đủ của API chưa đạt, với 7 kiểm thử thất bại được phân loại bên dưới.
- Yêu cầu ảnh khớp hoàn toàn PR 0 vẫn chưa đạt. Chưa được coi toàn bộ V5 đã nghiệm thu.

### Kết quả vòng API đầy đủ

`gradlew.bat check bootJar --no-daemon --console=plain` kết thúc sau 31 phút 28 giây. Tổng cộng 1.369 kiểm thử, 7 thất bại và 8 bỏ qua. Task `test` thất bại nên vòng `check` chưa đạt. Các kiểm thử `JwtAuthenticationFilter` đều đạt trong lần chạy đầy đủ này.

| Kiểm thử thất bại                        | Bằng chứng đã đọc                                                                                     |
| ---------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| ProductionReadinessValidatorTests        | Fixture tạo RegistrationProperties với MAIL_FROM rỗng bị constructor từ chối trước khi gọi validator. |
| SnapshotImmutabilityTests                | JSON trước và sau chỉ khác trường thời gian serverNow.                                                |
| AdminApiIntegrationTests                 | Assertion yêu cầu không có phần tử thứ tư, API trả thêm KPI storage-r2.                               |
| AdminQuestionBankImportIntegrationTests  | Import mong đợi 201, thực nhận 400.                                                                   |
| ToeicImportPublishIntegrationTests       | Import Excel trả 400 với thông báo không đọc được tệp Excel.                                          |
| MediaVerificationDualJvmIntegrationTests | Quá thời gian chờ IPC worker-1.                                                                       |
| MediaVerificationMinioIntegrationTests   | Thao tác được kỳ vọng ném ngoại lệ đã không ném ngoại lệ.                                             |

Chưa sửa 7 ca này và chưa chạy đối chứng toàn bộ API trên bản không có thay đổi bảo vệ phiên. Không kết luận tất cả lỗi đã tồn tại từ trước. Báo cáo chi tiết tại `masterenglish-api/build/reports/tests/test/index.html` và log cục bộ `.audit/v5-api-check.log`.

Danh sách 28 tệp HTML vẫn khớp PR 0 sau lần build cuối. `git diff --check` đạt trên cả hai repo. Không commit, push hoặc deploy, giữ nguyên 55 thao tác đổi tên đã stage từ trước.
