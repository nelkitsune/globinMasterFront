<div align="center">

# 🎲 Goblin Master

**A web assistant for _Pathfinder_ game masters.**
Combat initiative, a spell and feat compendium, campaigns and homebrew content, styled like a tabletop rulebook.

<a href="README.md">Español</a> · <b>English</b>

<br>

![Next.js](https://img.shields.io/badge/Next.js-15.5-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19.1-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![Zustand](https://img.shields.io/badge/Zustand-5-433E38?style=for-the-badge)
![Axios](https://img.shields.io/badge/Axios-1.12-5A29E4?style=for-the-badge&logo=axios&logoColor=white)
![next-intl](https://img.shields.io/badge/next--intl-ES_·_EN-2B6CB0?style=for-the-badge)

</div>

<!--
  Screenshots: add images under docs/ and uncomment this block.
  <p align="center">
    <img src="docs/home.png" width="49%" alt="Home">
    <img src="docs/iniciativa.png" width="49%" alt="Initiative tracker">
  </p>
-->

---

## ✨ Features

| | |
|---|---|
| ⚔️ **Initiative tracker** | Combatants, rolls, turns, rounds and hit points, all on screen during combat |
| 📖 **Spell compendium** | Search by name, and each class's spells grouped by level, with filters |
| 🎯 **Feats** | Search, type filter, pagination and detail pages with prerequisites |
| 📜 **Rules** | Official rules with their details |
| 🏰 **Campaigns** | Create one or join with a code; tabs for characters, experience, homebrew and players |
| 🛠️ **Homebrew** | Your own rules, feats and spells, enabled per campaign |
| 👑 **Admin** | A panel to manage official content |
| 🌐 **Spanish and English** | The interface in both languages, with the choice saved in the browser and in the profile. Official entries can be read in either one |

The data comes from the API in the **`GoblinMaster`** repository (Spring Boot). This project has no database of its own.

> The interface is available in Spanish and English. Routes keep their Spanish names in both languages.

## 🚀 Getting started

> **Requirements:** Node.js 20 or later, and the backend running (by default at `http://localhost:8080`). See the `GoblinMaster` README.

```bash
npm ci
cp .env.local.example .env.local
npm run dev
```

✅ The app runs at **http://localhost:3000**. The browser only talks to Next: `/api/*` and `/auth/*` are forwarded to the backend (`rewrites` in `next.config.ts`), so the session cookie is same-site. The backend still needs this origin in `CORS_ALLOWED_ORIGINS`: the proxy forwards the browser's `Origin`.

| Variable | Purpose | Example |
|---|---|---|
| `BACKEND_URL` | Backend origin, without a trailing `/api`. Used by the Next proxy and by server-side calls. It must be set **at build time and at start time** | `http://localhost:8080` |

> [!NOTE]
> `NEXT_PUBLIC_API_URL` is no longer used: the browser never calls the backend directly.

| Script | Action |
|---|---|
| `npm run dev` | Development server with Turbopack |
| `npm run build` | Production build (also checks types and lint) |
| `npm start` | Serves the production build |
| `npm run lint` | ESLint (Next config) |
| `npm run typecheck` | Type check without building |
| `npm test` / `npm run test:coverage` | Vitest (unit and component tests), optionally with coverage |
| `npm run test:e2e` | Playwright against the real backend; setup is in [`docs/testing.md`](docs/testing.md) (Spanish) |

## 🗺️ Routes

🌐 public · 🔑 signed in · 👥 campaign member · 👑 ADMIN

| Route | Access | Content |
|---|:---:|---|
| `/` | 🌐 | Landing page with links to the tools |
| `/iniciativa` | 🌐 | Initiative tracker |
| `/conjuros` | 🌐 | Search by name and list of caster classes |
| `/conjuros/clase/[id]` | 🌐 | A class's spells grouped by level, with filters |
| `/conjuros/[id]` | 🌐 | Spell detail |
| `/dotes`, `/dotes/[id]` | 🌐 | Feats with search, type filter and pagination; detail with prerequisites |
| `/reglas`, `/reglas/[id]` | 🌐 | Official rules and their details |
| `/login`, `/register` | 🌐 | Sign in and sign up. Accept `?next=` to return to the original page. Sign-up requires accepting the terms and the privacy policy |
| `/legal`, `/legal/[doc]` | 🌐 | Terms, privacy, cookies, intellectual property, community guidelines and account deletion (drafts, Spanish only) |
| `/campanas` | 🔑 | Your campaigns: filters, create, and join with a code |
| `/campanas/[id]` | 👥 | Detail with tabs: Characters, Experience, Homebrew and Players |
| `/reglas-caseras` | 🔑 | Your homebrew: rules, feats and spells |
| `/perfil` | 🔑 | Avatar, username, user code and language |
| `/admin` | 👑 | Official content: rules, feats and spells |

- The old routes (`/campaing`, `/gestorDeIniciativa`, `/miPerfil`, `/homerules/rules`, `/spells`, `/feats`, `/rules`, `/dashboard`, `/admin/*`) permanently redirect to the new ones. They are defined in `next.config.ts`.
- The initiative tracker keeps its state in memory only: reloading the page clears the combat. From a campaign you can build an encounter with its characters and open it in the tracker.

## 🏗️ Architecture

```mermaid
flowchart LR
    P[📄 Pages<br/>src/app] --> C[🧩 Components<br/>src/components]
    P --> S[(🗂️ zustand stores<br/>session · initiative)]
    P --> A[🔌 src/api<br/>one function per endpoint]
    A --> H[src/lib/http.ts<br/>axios client]
    H -- "/api · /auth (Next proxy, cookie)" --> B[Spring Boot API]
    H -. "401 → signs out" .-> S
```

- **Single client** (`src/lib/http.ts`): sends the cookies, copies `XSRF-TOKEN` into the `X-XSRF-TOKEN` header on writes, retries GET requests on network failures and, on a `401` with an open session, signs the user out and redirects to `/login`.
- **Errors** (`src/lib/errors.ts`): parses the backend error format. `getErrorMessage` returns the message to display and `getFieldErrors` the per-field errors shown next to each input.
- **Session:** the JWT lives in the `HttpOnly` cookie `gm_session`, which JavaScript cannot read. Nothing is stored in `localStorage`. When the app loads, `/auth/me` is requested if the `gm_auth` cookie exists. The admin role comes only from the backend response. `src/middleware.ts` sends anyone without a session who opens `/campanas`, `/perfil`, `/reglas-caseras` or `/admin` to the login page, server-side.
- **Server-rendered detail pages:** `/conjuros/[id]`, `/dotes/[id]` and `/reglas/[id]` fetch their data on the server with `src/lib/serverApi.ts` (which forwards the language and the session cookie) and generate their own `<title>` and description. The interactive part lives in the `*View.tsx` next to each page, which receives the initial data; if the server couldn't fetch it, the browser loads it as before.
- **Legal documents:** the text lives in `content/legal/es/<slug>.md` and the list in `src/lib/legalDocList.ts`. `src/lib/legalMarkdown.tsx` turns them into React elements, with no raw HTML. Missing data is written as `[COMPLETAR: …]` and notes for the lawyer as `> [!REVISAR]`. When you publish a new version, change the **Versión** date and `LEGAL_TERMS_VERSION` in the backend (a test checks that they match). The research and blockers are in `GoblinMaster/docs/legal.md` (Spanish).
- **Accessibility:** WCAG 2.2 AA checked with axe and with the keyboard (see [`docs/rendimiento-accesibilidad.md`](docs/rendimiento-accesibilidad.md), Spanish). While a modal is open, the rest of the page is `inert`. If you add a text color, check that it reaches 4.5:1 on the palette's surfaces.
- **Account:** `/perfil` has a "Danger zone" to delete the account (it asks for the password). In a campaign, a player can leave and the GM can generate a new invite code.
- **Security headers:** `src/middleware.ts` creates a nonce per request and sends a Content-Security-Policy (`src/lib/csp.ts`): only scripts with that nonce run, images come from the site itself or Cloudinary, and requests only go to the same origin. `next.config.ts` adds HSTS, `nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy` and `Cross-Origin-Opener-Policy`, and removes `X-Powered-By`. If you add an external script, font or image domain, allow it in `src/lib/csp.ts`. Details are in `GoblinMaster/docs/seguridad.md` (Spanish).
- **Permissions:** UI controls (owner buttons, admin link) are presentational only. The backend enforces the actual permissions.

<details>
<summary><b>📁 Folder structure</b></summary>

<br>

```
src
├── app/              routes (App Router), layout, not-found, error and loading
├── api/              one function per backend endpoint, grouped by resource
├── components/
│   ├── ui/           UI kit, exported from ui/index.ts
│   ├── layout/       NavBar, Footer, BrandMark and AuthCard
│   ├── campaigns/    campaign detail panels and modals
│   ├── content/      content manager for /reglas-caseras and /admin, ES/EN toggle and language tabs
│   ├── spells/       spell detail, list and form
│   ├── feats/        feat tags and form (with a prerequisite editor)
│   ├── rules/        rule form
│   └── initiative/   initiative tracker
├── hooks/            useAsync (stateful loading), useDebouncedValue and useCopyToClipboard
├── i18n/             next-intl setup: locales, cookie and message loading
├── lib/              HTTP client, error handling, validation and utilities
├── store/            zustand: session (useAuthStore) and initiative (useIniciativaStore)
└── types/            shared domain types
```

</details>

## 🌐 Languages

The interface is in **Spanish and English**, using [next-intl](https://next-intl.dev) **without a locale prefix in the routes** (`/conjuros` works for both).

- **Language choice:** the `NEXT_LOCALE` cookie; if missing, the browser's `Accept-Language`; otherwise `es`. `src/i18n/request.ts` resolves it.
- **Switcher:** `LanguageSwitcher` sits in the navigation bar, in the mobile menu and on `/perfil`. It saves the cookie and, when signed in, the profile too (`PATCH /api/users/me/preferences`). Signing in from another browser adopts the profile's language.
- **Texts:** `messages/es.json` and `messages/en.json` share the same keys, grouped by screen or component. Client components use `useTranslations` and server components use `getTranslations`. Plurals and variables use ICU format (`{count, plural, one {…} other {…}}`).
- **API data:** `src/lib/http.ts` sends `Accept-Language` from the cookie, and `useAsync` refetches when the language changes. Dates and numbers use `INTL_TAG` (`es-AR` / `en-US`).
- **Official entries:** `ContentLanguageToggle` shows **ES / EN** buttons when a spell, feat or rule exists in both languages (it requests the entry with `?lang=`). If it only exists in the other language, it says so.
- **Content forms:** spells, feats and rules have ES / EN tabs (`LanguageTabs`). Filling in one language is enough.

To add a text: add the key to **both** files in `messages/` and use it with `t("key")`.

## 🎨 Design system

The look is that of a tabletop rulebook: **parchment, ink, moss and brass.**

![parchment](https://img.shields.io/badge/parchment-%23ede8d3-ede8d3?style=flat-square)
![paper](https://img.shields.io/badge/paper-%23f7f4e6-f7f4e6?style=flat-square)
![vellum](https://img.shields.io/badge/vellum-%23fbf9f0-fbf9f0?style=flat-square)
![line](https://img.shields.io/badge/line-%23d8d0b3-d8d0b3?style=flat-square)
![ink](https://img.shields.io/badge/ink-%2326301a-26301a?style=flat-square)
![moss-600](https://img.shields.io/badge/moss--600-%235b6e1f-5b6e1f?style=flat-square)
![moss-300](https://img.shields.io/badge/moss--300-%23abb86e-abb86e?style=flat-square)
![brass](https://img.shields.io/badge/brass-%23a8822f-a8822f?style=flat-square)
![blood](https://img.shields.io/badge/blood-%238e2f25-8e2f25?style=flat-square)

The tokens live in `src/app/globals.css` (the `@theme` block) and generate Tailwind utilities such as `bg-paper`, `text-ink`, `border-line`, `bg-moss-600` or `text-brass`.

| Token | Use |
|---|---|
| `parchment` | Page background |
| `paper` / `vellum` | Surfaces: cards, inputs, modals |
| `ink`, `ink-soft`, `ink-faint` | Primary, secondary and supporting text |
| `line`, `line-strong` | Borders |
| `moss-50` … `moss-900` | Primary color: actions, focus, selection |
| `brass` | Reserved accent: active initiative turn and the campaign stripe |
| `blood` | Danger and errors |

- **Typography:** *Alegreya* for headings (`font-display`) and *Alegreya Sans* for body text and UI, loaded with `next/font/google`. Initiative, HP and XP numbers use tabular figures (`.tabular`).
- **Radii:** three, by hierarchy: controls (6 px), cards (10 px) and dialogs (14 px).
- **Shadows:** only on floating elements such as menus, modals and toasts.
- **Motion:** only in response to a user action, and disabled with `prefers-reduced-motion`.

<details>
<summary><b>🧩 UI kit (<code>src/components/ui</code>)</b></summary>

<br>

| Component | Purpose |
|---|---|
| `Button`, `ButtonLink`, `IconButton` | Actions. `primary`, `secondary`, `ghost`, `subtle` and `danger` variants, with a `loading` state |
| `Field`, `Input`, `Textarea`, `Select`, `Checkbox`, `SearchInput` | Forms with accessible labels, hints and errors |
| `Card`, `Section`, `Badge`, `DataItem` | Surfaces and data |
| `PageHeader`, `BackLink`, `Tabs`, `Pagination` | Page structure and navigation |
| `Modal`, `ConfirmDialog` | Dialogs with a focus trap and Esc to close. `ConfirmDialog` replaces `confirm()` |
| `toast` + `Toaster` | Short notices. Replaces `alert()` |
| `Spinner`, `Skeleton`, `LoadingState`, `EmptyState`, `ErrorState`, `Alert` | Loading, empty and error states |
| `Icon` | Inline SVG icons, no external dependencies |

Before writing custom styles, check whether the kit already covers the case.

</details>

## 📦 Production build

```bash
BACKEND_URL=http://internal-backend:8080 npm run build
BACKEND_URL=http://internal-backend:8080 npm start
```

**Docker image:** the `Dockerfile` builds in `standalone` mode (`NEXT_STANDALONE=1`) and runs as the unprivileged `node` user. `BACKEND_URL` is passed as a build argument (`--build-arg BACKEND_URL=http://api:8080`), because the `rewrites` are fixed at build time. The legal documents are copied into the image with `outputFileTracingIncludes`. The full deployment, with Caddy and HTTPS, is in [`GoblinMaster/docs/despliegue.md`](../GoblinMaster/docs/despliegue.md) (Spanish).

Images (`next/image`) don't go through Next's optimizer: `src/lib/cloudinaryLoader.ts` asks Cloudinary for each cover or avatar at the right width and in AVIF or WebP, served from its CDN.

`package.json` forces `postcss@^8.5.34` inside `next` (`overrides`), because Next 15.5 ships a version with known vulnerabilities. When upgrading Next, check whether it is still needed.

---

<div align="center">
<sub>Made with ☕ and 🎲 for Pathfinder game masters.</sub>
</div>
