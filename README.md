<div align="center">

# MasterEnglish Web

**Next.js 16 & React 19 frontend for MasterEnglish — vocabulary flashcards, voice pronunciation recording, grammar, TOEIC practice, and admin review.**

[![Next.js](https://img.shields.io/badge/Next.js-16.4.6-000000?logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19.3.0-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Playwright](https://img.shields.io/badge/Playwright-E2E-2EAD33?logo=playwright&logoColor=white)](https://playwright.dev/)
[![Cloudflare Pages](https://img.shields.io/badge/Cloudflare%20Pages-Deploy-F38020?logo=cloudflarepages&logoColor=white)](https://pages.cloudflare.com/)

**English** | [Tiếng Việt](README.vi.md)

**[✨ Features](#features) • [🚀 Quick Start](#quick-start) • [📦 Architecture & Auth](#usage) • [❓ FAQ](#faq) • [🛠️ Tech Stack](#tech-stack)**

</div>

---

<a id="features"></a>
## ✨ Features

| Area | Capabilities |
| --- | --- |
| **Learning Workspace (`/learn`)** | Vocabulary (`/learn/vocabulary`), Review (`/learn/review`), Grammar (`/learn/grammar`), TOEIC (`/learn/toeic`), Shared Practice (`/learn/practice?attempt=<uuid>`), Results (`/learn/results`), AI Tutor placeholder (`/learn/ai-tutor`) |
| **Voice Pronunciation & Review** | Learner audio recording (15s auto-stop, 2 MiB max) in Word Detail & Flashcard, history tab (`?view=voices`), and `CONTENT_ADMIN` grading at `/admin/voice-reviews` |
| **Authentication & Security** | `/login`, `/register` (6-digit OTP), `/forgot-password` (3-step OTP reset), in-memory `AuthSessionProvider`, CSRF bootstrap, and Web Locks cross-tab refresh sync |
| **Cloudflare Pages Ready** | Static export (`npm run build:pages` → `out/`) with `functions/api/` proxy forwarding `/api/*` to `BACKEND_URL` while preserving cookies & CSRF |

---

<a id="quick-start"></a>
## 🚀 Quick Start

> [!IMPORTANT]
> Start `masterenglish-api` with the `local` profile first. Keep origin consistent (`127.0.0.1` or `localhost`) between frontend and backend so session/CSRF cookies work properly.

1. **Configure environment variables**

   ```powershell
   Copy-Item .env.example .env.local
   ```

   Set `BACKEND_URL=http://127.0.0.1:8080` inside `.env.local`.

2. **Install dependencies** (if not already installed)

   ```powershell
   npm install
   ```

3. **Run the development server**

   ```powershell
   npm run dev
   ```

4. **Open in browser**

   - App: `http://127.0.0.1:3000`
   - Local OTP inbox (Mailpit in API repo): `http://127.0.0.1:8025`

> [!TIP]
> Before integrating changes, run `npm run lint`, `npm run test`, and `npm run build` (or `npm run build:pages`). Check [UI_STYLE_GUIDE.md](docs/UI_STYLE_GUIDE.md) before editing any UI.

---

<a id="usage"></a>
## 📦 Architecture, Auth & Deployment

### Source Layout & Dependency Rules

```text
src/
  app/                    Routes, layouts, metadata (thin: compose pages only, no state/API calls)
  components/             Shared business-agnostic UI (logo, icons, Dialog, status banners)
  lib/                    Shared infra: http (CSRF, session refresh), session, user-result
  styles/                 Shared CSS: base.css, ui.css, dialog.css
  features/<name>/        admin, auth, learning, marketing, toeic, vocabulary
    components/           Feature UI
    hooks/                State & actions (calling API clients)
    lib/                  API clients & pure logic (with co-located tests)
    types/ data/          TypeScript types and sample data
    styles/<name>.css     Feature-specific CSS
    index.ts              Public barrel for app/ and allowed cross-feature imports
tests/                    Integration tests (tests/helpers/load-hook.mjs for hooks)
public/                   Static assets
docs/                     Admin API contracts, UI style guide, Cloudflare Pages guide
```

- **Strict dependency direction** (`import/no-restricted-paths`): `app → features → components / lib`. Features can only import from themselves and `@/features/auth`; `components/` and `lib/` never import `features/` or `app/`.
- **Test & file-size rules**: Files run directly by `node --test` must use relative imports with `.ts` extensions. ESLint `max-lines` warns above 350 lines of code.
- **CSS cascade**: `src/app/globals.css` loads Tailwind (scanning `src/`), then `base.css`, `ui.css`, `dialog.css`, and must be imported before any feature CSS in `app/layout.tsx`.

### Commands

```powershell
npm run lint            # ESLint & architecture boundary checks
npm run test            # Unit & integration tests (node --test)
npm run build:pages     # Static export to out/ for Cloudflare Pages
npm run test:e2e        # Playwright browser tests (Edge default, or E2E_CHANNEL=chromium)
npm run format:check    # Prettier formatting check
```

### Authentication Flow (`/api/*` Proxy)

1. `GET /api/v1/auth/csrf` — Bootstraps CSRF token before auth mutations; reads the latest `XSRF-TOKEN` cookie and retries once on `403`.
2. `POST /api/v1/auth/login` — Authenticates and receives `UserProfileResponse`; access/refresh tokens stay strictly in `HttpOnly` cookies.
3. `GET /api/v1/users/me` — Restores session on load, tab focus, and every 5 minutes; deduplicates concurrent checks and refreshes once via `POST /api/v1/auth/refresh` on `401` using Web Locks.
4. `POST /api/v1/auth/logout` — Revokes session and clears cookies; preserves current state with retry on failure.

### Cloudflare Pages & Manual Docker

- **Production (Cloudflare Pages)**: Git integration builds with `npm run lint && npm test && npm run build:pages`, deploys `out/`, and bundles `functions/`.
- **Manual Docker check** (Node 24 Linux build; requires backend service named `api` on the same Docker network for API calls):

  ```powershell
  docker build --build-arg BACKEND_URL=http://api:8080 --tag masterenglish-web:local .
  docker run --rm --publish 127.0.0.1:3000:3000 masterenglish-web:local
  ```

---

<a id="faq"></a>
## ❓ FAQ

<details>
<summary><b>1. Where are JWT, OTP, and SMTP secrets configured?</b></summary>
<br/>

Only in `masterenglish-api` (`.env` locally). Never place secrets in `masterenglish-web` or `NEXT_PUBLIC_*` variables.
</details>

<details>
<summary><b>2. Why does changing BACKEND_URL in Docker require rebuilding the image?</b></summary>
<br/>

`BACKEND_URL` is a build argument baked into Next.js `/api/*` rewrites during `npm run build`. Updating it at container runtime does not change rewrite targets.
</details>

<details>
<summary><b>3. What are the password rules on /register?</b></summary>
<br/>

Passwords are NFC-normalized and require at least **15 Unicode code points** and at most **72 UTF-8 bytes** (no forced character-class rules; backend checks against common/breached passwords).
</details>

<details>
<summary><b>4. How do I run Playwright E2E tests without Microsoft Edge?</b></summary>
<br/>

Run `npx playwright install chromium` once, then run `E2E_CHANNEL=chromium npm run test:e2e`.
</details>

---

<a id="tech-stack"></a>
## 🛠️ Tech Stack

| Technology | Role |
| --- | --- |
| **Next.js 16.4.6 & React 19.3.0** | App Router UI, static Pages export, SSR/standalone build |
| **TypeScript 5** | Static typing across features, hooks, and API clients |
| **Tailwind CSS 4** | Utility styling combined with feature-scoped CSS |
| **Lucide React** | Iconography |
| **Playwright & `node --test`** | End-to-end browser verification and fast unit/proxy tests |
| **Cloudflare Pages & Functions** | Production static hosting and `/api/*` edge proxy |

---

<a id="security"></a>
## ⚠️ Security & Limitations

> [!NOTE]
> Client-side route guards on `/learn` and `/admin` only control navigation — `masterenglish-api` remains the source of truth for authentication and RBAC.

- `AuthSessionProvider` keeps user state in React memory only; tokens, passwords, and OTP challenges are never stored in `localStorage` or `sessionStorage`.
- AI Tutor (`/learn/ai-tutor`) currently displays an unimplemented status placeholder; landing page sample data is explicitly labeled.

---

<a id="docs"></a>
## 📚 Documentation

- **Frontend Guides**: [UI_STYLE_GUIDE.md](docs/UI_STYLE_GUIDE.md) • [CLOUDFLARE_PAGES.md](docs/CLOUDFLARE_PAGES.md) • [ADMIN_API_CONTRACTS.md](docs/ADMIN_API_CONTRACTS.md)
- **Backend Auth & Setup**: [REGISTRATION_SETUP.md](../masterenglish-api/docs/REGISTRATION_SETUP.md) • [PASSWORD_RESET_SETUP.md](../masterenglish-api/docs/PASSWORD_RESET_SETUP.md)
