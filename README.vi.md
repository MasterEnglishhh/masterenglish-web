<div align="center">

# MasterEnglish Web

**Giao diện Next.js 16 & React 19 cho MasterEnglish — học từ vựng flashcard, thu âm chấm phát âm, ngữ pháp, luyện thi TOEIC và quản trị.**

[![Next.js](https://img.shields.io/badge/Next.js-16.4.6-000000?logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19.3.0-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Playwright](https://img.shields.io/badge/Playwright-E2E-2EAD33?logo=playwright&logoColor=white)](https://playwright.dev/)
[![Cloudflare Pages](https://img.shields.io/badge/Cloudflare%20Pages-Deploy-F38020?logo=cloudflarepages&logoColor=white)](https://pages.cloudflare.com/)

[English](README.md) | **Tiếng Việt**

**[✨ Tính năng](#features) • [🚀 Quick Start](#quick-start) • [📦 Kiến trúc & Xác thực](#usage) • [❓ FAQ](#faq) • [🛠️ Công nghệ](#tech-stack)**

</div>

---

<a id="features"></a>
## ✨ Tính năng

| Khu vực | Chức năng chính |
| --- | --- |
| **Không gian học (`/learn`)** | Từ vựng (`/learn/vocabulary`), Ôn tập (`/learn/review`), Ngữ pháp (`/learn/grammar`), Luyện TOEIC (`/learn/toeic`), Luyện tập chung (`/learn/practice?attempt=<uuid>`), Kết quả (`/learn/results`), AI Tutor placeholder (`/learn/ai-tutor`) |
| **Thu âm & Chấm phát âm** | Học viên thu âm (tự dừng 15s, tối đa 2 MiB) trong Chi tiết từ & Flashcard, tab lịch sử (`?view=voices`), giáo viên `CONTENT_ADMIN` chấm tại `/admin/voice-reviews` |
| **Xác thực & Bảo mật** | `/login`, `/register` (OTP 6 số), `/forgot-password` (đặt lại 3 bước qua OTP), `AuthSessionProvider` trong bộ nhớ, CSRF bootstrap và Web Locks đồng bộ đa tab |
| **Sẵn sàng Cloudflare Pages** | Static export (`npm run build:pages` → `out/`) kèm `functions/api/` chuyển tiếp `/api/*` tới `BACKEND_URL`, giữ nguyên cookie & CSRF |

---

<a id="quick-start"></a>
## 🚀 Quick Start

> [!IMPORTANT]
> Hãy chạy `masterenglish-api` với profile `local` trước. Dùng nhất quán `127.0.0.1` hoặc `localhost` ở cả frontend và backend để cookie phiên/CSRF hoạt động đúng.

1. **Cấu hình biến môi trường**

   ```powershell
   Copy-Item .env.example .env.local
   ```

   Đặt `BACKEND_URL=http://127.0.0.1:8080` trong `.env.local`.

2. **Cài đặt thư viện** (nếu chưa có `node_modules`)

   ```powershell
   npm install
   ```

3. **Chạy server phát triển**

   ```powershell
   npm run dev
   ```

4. **Mở trên trình duyệt**

   - Ứng dụng: `http://127.0.0.1:3000`
   - Hộp thư OTP local (Mailpit ở repo API): `http://127.0.0.1:8025`

> [!TIP]
> Trước khi tích hợp thay đổi, hãy chạy `npm run lint`, `npm run test` và `npm run build` (hoặc `npm run build:pages`). Đọc [UI_STYLE_GUIDE.md](docs/UI_STYLE_GUIDE.md) trước khi chỉnh sửa giao diện.

---

<a id="usage"></a>
## 📦 Kiến trúc, Xác thực & Triển khai

### Cấu trúc mã nguồn & Quy tắc phụ thuộc

```text
src/
  app/                    Đường dẫn, layout, metadata (mỏng: chỉ ghép trang, không state hay gọi API)
  components/             UI dùng chung, không biết nghiệp vụ (logo, icon, Dialog, dòng trạng thái)
  lib/                    Hạ tầng dùng chung: http (CSRF, làm mới phiên), session, user-result
  styles/                 CSS dùng chung: base.css, ui.css, dialog.css
  features/<tên>/         admin, auth, learning, marketing, toeic, vocabulary
    components/           Giao diện của feature
    hooks/                Trạng thái và hành động (gọi client API)
    lib/                  Client API và logic thuần (kèm test cạnh file)
    types/ data/          Kiểu dữ liệu và dữ liệu minh họa
    styles/<tên>.css      CSS riêng của feature
    index.ts              Cổng công khai cho app/ và các feature được phép
tests/                    Test tích hợp (tests/helpers/load-hook.mjs để nạp hook)
public/                   Tài nguyên tĩnh
docs/                     Hợp đồng API quản trị, hướng dẫn UI và Cloudflare Pages
```

- **Chiều phụ thuộc nghiêm ngặt** (`import/no-restricted-paths`): `app → features → components / lib`. Một feature chỉ dùng chính nó và `@/features/auth`; `components/` và `lib/` không import `features/` hay `app/`.
- **Quy ước test & độ dài file**: File chạy trực tiếp bằng `node --test` phải dùng đường dẫn tương đối kèm đuôi `.ts`. ESLint `max-lines` cảnh báo khi vượt 350 dòng code.
- **Thứ tự CSS**: `src/app/globals.css` nạp Tailwind (chỉ quét `src/`), rồi `base.css`, `ui.css`, `dialog.css` và phải đứng trước mọi import CSS feature trong `app/layout.tsx`.

### Các lệnh kiểm tra

```powershell
npm run lint            # Kiểm tra ESLint và ranh giới kiến trúc
npm run test            # Chạy unit & integration test (node --test)
npm run build:pages     # Xuất static build ra out/ cho Cloudflare Pages
npm run test:e2e        # Chạy Playwright E2E (mặc định Edge, hoặc E2E_CHANNEL=chromium)
npm run format:check    # Kiểm tra định dạng Prettier
```

### Luồng xác thực (`/api/*` Proxy)

1. `GET /api/v1/auth/csrf` — Bootstrap token CSRF trước các thao tác ghi; ưu tiên giá trị cuối của cookie `XSRF-TOKEN` và thử lại tối đa 1 lần nếu gặp `403`.
2. `POST /api/v1/auth/login` — Đăng nhập và nhận `UserProfileResponse`; access/refresh token chỉ nằm trong cookie `HttpOnly`.
3. `GET /api/v1/users/me` — Khôi phục phiên khi tải trang, quay lại tab và định kỳ 5 phút; gộp request đồng thời và tự làm mới 1 lần qua `POST /api/v1/auth/refresh` khi gặp `401` bằng Web Locks.
4. `POST /api/v1/auth/logout` — Thu hồi phiên và xóa cookie; giữ nguyên trạng thái kèm nút thử lại nếu lỗi.

### Cloudflare Pages & Docker chạy thử

- **Production (Cloudflare Pages)**: Git integration chạy `npm run lint && npm test && npm run build:pages`, deploy thư mục `out/` và đóng gói `functions/`.
- **Chạy thử Docker thủ công** (build trên Linux Node 24; cần backend cùng Docker network với hostname `api` để gọi API):

  ```powershell
  docker build --build-arg BACKEND_URL=http://api:8080 --tag masterenglish-web:local .
  docker run --rm --publish 127.0.0.1:3000:3000 masterenglish-web:local
  ```

---

<a id="faq"></a>
## ❓ FAQ

<details>
<summary><b>1. Khóa JWT, OTP và mật khẩu SMTP được cấu hình ở đâu?</b></summary>
<br/>

Chỉ cấu hình ở `masterenglish-api` (`.env` khi chạy local). Không đặt bí mật trong `masterenglish-web` hoặc biến `NEXT_PUBLIC_*`.
</details>

<details>
<summary><b>2. Tại sao đổi BACKEND_URL trong Docker phải build lại image?</b></summary>
<br/>

`BACKEND_URL` là build argument được ghi trực tiếp vào rewrite `/api/*` lúc chạy `npm run build`, nên đổi biến này khi chạy container sẽ không cập nhật đích rewrite.
</details>

<details>
<summary><b>3. Quy tắc mật khẩu ở trang /register là gì?</b></summary>
<br/>

Mật khẩu chuẩn hóa NFC cần tối thiểu **15 Unicode code point** và tối đa **72 byte UTF-8** (không ép chữ hoa/số/ký tự đặc biệt; backend kiểm tra mật khẩu phổ biến/đã lộ).
</details>

<details>
<summary><b>4. Làm sao chạy Playwright E2E nếu không dùng Microsoft Edge?</b></summary>
<br/>

Cài Chromium một lần bằng `npx playwright install chromium`, sau đó chạy `E2E_CHANNEL=chromium npm run test:e2e`.
</details>

---

<a id="tech-stack"></a>
## 🛠️ Công nghệ sử dụng

| Công nghệ | Vai trò |
| --- | --- |
| **Next.js 16.4.6 & React 19.3.0** | Giao diện App Router, static export Pages, SSR/standalone build |
| **TypeScript 5** | Kiểm tra kiểu tĩnh cho feature, hook và client API |
| **Tailwind CSS 4** | Utility CSS kết hợp với stylesheet riêng theo từng feature |
| **Lucide React** | Bộ icon giao diện |
| **Playwright & `node --test`** | Kiểm thử trình duyệt E2E và unit/proxy test tốc độ cao |
| **Cloudflare Pages & Functions** | Hosting static production và edge proxy `/api/*` |

---

<a id="security"></a>
## ⚠️ Bảo mật & Lưu ý

> [!NOTE]
> Chặn điều hướng ở `/learn` và `/admin` chỉ là kiểm soát phía client — `masterenglish-api` vẫn xác thực và phân quyền mọi API dữ liệu.

- `AuthSessionProvider` chỉ giữ thông tin người dùng trong bộ nhớ React; token, mật khẩu và OTP challenge không bao giờ lưu vào `localStorage` hoặc `sessionStorage`.
- AI Tutor (`/learn/ai-tutor`) hiện vẫn hiển thị trạng thái chưa triển khai; dữ liệu minh họa trên landing được gắn nhãn riêng.

---

<a id="docs"></a>
## 📚 Tài liệu liên quan

- **Hướng dẫn Frontend**: [UI_STYLE_GUIDE.md](docs/UI_STYLE_GUIDE.md) • [CLOUDFLARE_PAGES.md](docs/CLOUDFLARE_PAGES.md) • [ADMIN_API_CONTRACTS.md](docs/ADMIN_API_CONTRACTS.md)
- **Cấu hình Auth & Backend**: [REGISTRATION_SETUP.md](../masterenglish-api/docs/REGISTRATION_SETUP.md) • [PASSWORD_RESET_SETUP.md](../masterenglish-api/docs/PASSWORD_RESET_SETUP.md)
