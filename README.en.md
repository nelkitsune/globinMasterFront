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

✅ The app runs at **http://localhost:3000**. The backend accepts that origin by default (`CORS_ALLOWED_ORIGINS`).

| Variable | Purpose | Example |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | Backend origin, without a trailing `/api`. If you include it, it is stripped automatically | `http://localhost:8080` |

> [!WARNING]
> `NEXT_PUBLIC_*` variables are embedded in the bundle at build time. Never put secrets in them.

| Script | Action |
|---|---|
| `npm run dev` | Development server with Turbopack |
| `npm run build` | Production build (also checks types and lint) |
| `npm start` | Serves the production build |
| `npm run lint` | ESLint (Next config) |
| `npx tsc --noEmit` | Type check without building |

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
| `/login`, `/register` | 🌐 | Sign in and sign up. Accept `?next=` to return to the original page |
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
    H -- "Bearer token" --> B[Spring Boot API]
    H -. "401 → signs out" .-> S
```

- **Single client** (`src/lib/http.ts`): adds the `Bearer` token, retries GET requests on network failures and, on a `401`, signs the user out and redirects to `/login`.
- **Errors** (`src/lib/errors.ts`): parses the backend error format. `getErrorMessage` returns the message to display and `getFieldErrors` the per-field errors shown next to each input.
- **Session:** the token and user are stored in `localStorage` and revalidated with `/auth/me` when the app loads. The admin role comes only from the backend response.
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
├── hooks/            useAsync (stateful loading) and useDebouncedValue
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
NEXT_PUBLIC_API_URL=https://api.example.com npm run build
npm start
```

`next/image` only accepts remote images from `res.cloudinary.com`, as configured in `next.config.ts`.

---

<div align="center">
<sub>Made with ☕ and 🎲 for Pathfinder game masters.</sub>
</div>
