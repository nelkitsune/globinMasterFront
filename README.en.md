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
| 🎲 **Dice roller** | Formulas (`1d20+5`, `4d6kh3`) with named modifiers, history, group rolls and secret game master rolls. The backend computes them |
| ⚒️ **Crafting** | Wizards for crafting mundane and magic items (including custom ones with several effects), poisons, special materials, repairs and cursed items with the PF1 Core Rulebook rules. The server computes cost, time and checks, and every step cites its rule and page. Saved designs, crafter profiles, share link, JSON and printing; in a campaign, with GM approval, checks, charges and inventory |
| 📖 **Codex** | Spells, feats and rules by system and edition, with combinable filters and counts (books, class and level, domain or bloodline, school, descriptors, components, feat type, prerequisites, category and bonus). The search lives in the URL, so it can be shared |
| 🎯 **Detail pages** | Sources with book and page, prerequisites with their alternatives ("Meet one of"), ability bonus and caster level, and "No data" when the source doesn't provide a value |
| 🏰 **Campaigns** | Create one or join with a code; tabs for characters, treasury, experience, homebrew and players |
| 💰 **Treasury** | Character wallets and shared funds with physical coins (pp, gp, sp, cp), a server preview before confirming, a history with corrections, hidden game master thefts and live updates |
| 🛠️ **Homebrew** | Your own rules, feats, spells and items, enabled per campaign. A homebrew item can start from one in the book ("Duplicate") |
| 👑 **Admin** | A panel to manage official content |
| 🌐 **Spanish and English** | The interface in both languages, with the choice saved in the browser and in the profile. Official entries can be read in either one |

The data comes from the API in the **`GoblinMaster`** repository (Spring Boot). This project has no database of its own.

> The interface is available in Spanish and English. Routes keep their Spanish names in both languages.

## 🚀 Getting started

> **Requirements:** Node.js 20 or later, and the backend running (by default at `http://localhost:8080`). To see and upload images, also the image service (`GoblinMaster/image-service`, at `http://localhost:3100`). See the `GoblinMaster` README.

```bash
npm ci
cp .env.local.example .env.local
npm run dev
```

✅ The app runs at **http://localhost:3000**. The browser only talks to Next: `/api/*` and `/auth/*` are forwarded to the backend (`rewrites` in `next.config.ts`), so the session cookie is same-site. The backend still needs this origin in `CORS_ALLOWED_ORIGINS`: the proxy forwards the browser's `Origin`.

| Variable | Purpose | Example |
|---|---|---|
| `BACKEND_URL` | Backend origin, without a trailing `/api`. Used by the Next proxy and by server-side calls. It must be set **at build time and at start time** | `http://localhost:8080` |
| `NEXT_PUBLIC_SITE_URL` | Public origin of the site, for `robots.txt` and `sitemap.xml`. Fixed at build time | `https://goblinmaster.example` |
| `NEXT_PUBLIC_ADSENSE_CLIENT` | Google AdSense publisher ID. Empty (the default): no ads, no Google scripts and no `ads.txt`. Fixed at build time | `ca-pub-0000000000000000` |
| `NEXT_PUBLIC_ADSENSE_SLOT_COMPENDIUM`, `NEXT_PUBLIC_ADSENSE_SLOT_TOOLS` | Ad unit IDs for the compendium and the tools | `1234567890` |
| `IMAGE_SERVICE_URL` | Image service origin: the Next proxy forwards `/media/*` to it. Used **at build time and at start time**. In the production compose, Caddy handles `/media` before it reaches Next | `http://localhost:3100` |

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

Final audit results (2026-12-05): 77 Vitest tests, 29 E2E tests with no axe violations, and Lighthouse 100 in all four categories.

## 🗺️ Routes

🌐 public · 🔑 signed in · 👥 campaign member · 👑 ADMIN

| Route | Access | Content |
|---|:---:|---|
| `/` | 🌐 / 🔑 | Without a session, the landing page. With a session, the **dashboard**: recently opened campaigns, active campaigns and the tools |
| `/herramientas` | 🌐 | Table tools index |
| `/herramientas/iniciativa` | 🌐 / 🔑 | Initiative tracker. With `?campana=<id>` it shows that campaign's saved combat (requires a session and only the game master can use it) |
| `/herramientas/tiradas` | 🌐 | Dice roller. With `?campana=` (🔑) it rolls in the campaign: players roll public rolls; the game master also secret and group rolls |
| `/herramientas/fabricacion` | 🌐 / 🔑 | Crafting: Calculate · Designs · Profiles · Custom · Rules tabs (Designs, Profiles and Custom need a session). With `?campana=` it uses that campaign's characters and rules |
| `/herramientas/fabricacion/compartido` | 🌐 | A shared calculation: the request travels in the URL fragment (`#d=…`), which never reaches the server. Not indexed |
| `/ventana/iniciativa`, `/ventana/tiradas`, `/ventana/fabricacion` | 🌐 / 🔑 | The tool alone, with no bar or footer, to use it in a separate browser window. They accept `?campana=` like the ones above |
| `/biblioteca` | 🌐 | Reference library by game system |
| `/biblioteca/pathfinder`, `/biblioteca/dnd` | 🌐 | Landing page of each system, with its editions |
| `/biblioteca/[edicion]/{conjuros,dotes,reglas}` | 🌐 | Codex: list with filters, chips, sorting and pagination. `[edicion]` is `pf1`, `pf2r`, `dnd5-2014` or `dnd5-2024`; an edition with no official content says so |
| `/biblioteca/[edicion]/{conjuros,dotes,reglas}/[id]` | 🌐 | Detail page, server-rendered. Core Rulebook feats carry Devir's text in Spanish, and Leadership and Improved Familiar draw their tables inside the benefit (`bookTables`) |
| `/biblioteca/[edicion]/conjuros/clase/[id]` | 🌐 | A class's spells grouped by level |
| `/biblioteca/pf1/{objetos,clases,razas,habilidades,aptitudes,plantillas,tablas}` | 🌐 | Full-PF1 Codex: list with its filters. Classes are split into tabs (`?seccion=`): character (default), prestige, NPC, mythic paths and other. In another edition, 404 (handled by the middleware) |
| `/biblioteca/pf1/{objetos,…,tablas}/[id]` | 🌐 | Detail page (`TypeView`): a class with its progression table, features by level and linked class skills, a race with modifiers and speeds, an item by category, a table with its linked results, a skill with its table 4-3 data and, in Spanish, the Core Rulebook text as blocks with its tables (`BookBlocks`) |
| `/biblioteca/pf1/habilidades/introduccion` | 🌐 | The Core Rulebook skills chapter introduction (`/api/codex/sections/PF1_SKILLS_INTRO`): ranks, checks, taking 10 and 20, and tables 4-1 to 4-3. An old rule page for a skill (`/reglas/[id]` with `skillId`) redirects to the skill |
| `/biblioteca/pf1/dotes/introduccion` | 🌐 | The feats chapter introduction (`PF1_FEATS_INTRO`): prerequisites, feat types and Table 5-1, with each row linked to its feat and indented as in the book. The introductions use `BookIntroView`; in another edition they return 404 |
| `/biblioteca/pf1/objetos/introduccion` | 🌐 | The equipment chapter introduction (`PF1_EQUIPMENT_INTRO`): wealth, weapons, armor, special materials and goods and services, with Tables 6-4 to 6-9; each row links to its item (or several, like barding) and the table's sections are header rows |
| `/biblioteca/otros-sistemas` | 🌐 | Systems with no content yet (coming soon) |
| `/login`, `/register` | 🌐 | Sign in and sign up. Accept `?next=` to return to the original page. Sign-up requires accepting the terms and the privacy policy |
| `/legal`, `/legal/[doc]` | 🌐 | Terms, privacy, cookies, intellectual property, licenses and credits (OGL with each book's section 15), community guidelines and account deletion (drafts, Spanish only) |
| `/acerca` | 🌐 | What Goblin Master is, where the content comes from, how it is funded and how to get in touch |
| `/ads.txt`, `/robots.txt`, `/sitemap.xml` | 🌐 | `ads.txt` only when AdSense is configured (404 otherwise). The sitemap lists the public pages and the compendium entries |
| `/campanas` | 🔑 | "My campaigns": active, archived and all (with their totals), search, create, and join with a code |
| `/campanas/[id]` | 👥 | Detail with tabs: Characters, Treasury, Crafting, Experience, Homebrew and Players. The tab goes in `?tab=` (`personajes`, `tesoreria`, `fabricacion`, `experiencia`, `contenido`, `jugadores`) |
| `/campanas/[id]/tesoreria/[walletId]` | 👥 | A wallet: balance, operations, who sees the balance and its history. It only opens if the viewer can see the balance |
| `/campanas/[id]/personajes/[characterId]` | 👥 | The character's sheet as seen from the campaign: data and image, attributes and notes. What can be seen and done is decided by the backend according to the role; a hidden NPC doesn't exist for players |
| `/biblioteca/contenido-casero` | 🔑 | Your homebrew: rules, feats, spells and items. `?duplicarObjeto=<id>` opens the form with a copy of that item |
| `/biblioteca/contenido-casero/objetos/[id]` | 🔑 | A homebrew item page (visible to its author and to members of the campaigns where it is enabled) |
| `/perfil` | 🔑 | Avatar, username, user code and language |
| `/admin` | 👑 | Official content: rules, feats and spells |

- Navigation is organized as **Home · My campaigns · Tools · Library** (the last two are dropdowns), plus the account menu. Every internal route comes from `src/lib/routes.ts`: a new game system is added there and in the Library section of `NavBar.tsx`.
- Old routes redirect permanently (308) and straight to the new one, with no chains: the library routes from before the redesign (`/conjuros…`, `/dotes…`, `/reglas…`, `/reglas-caseras`, `/iniciativa`) and the original front end's (`/campaing`, `/gestorDeIniciativa`, `/miPerfil`, `/homerules/rules`, `/spells`, `/feats`, `/rules`, `/dashboard`, `/admin/*`). `/biblioteca/pathfinder/…` goes to `/biblioteca/pf1/…` (the `/biblioteca/pathfinder` landing page stays). The list is `LEGACY_ROUTES` in `src/lib/routes.ts`.
- **Codex:** the search state lives in the URL, with Spanish keys (`clase`, `nivelmin`, `libros`, `modo`…) in canonical form; `useCodexQuery` updates it with `history.replaceState`, without requesting the page from the server. Each edition's filters are in `src/lib/codex/filters.ts` and their options come from `/api/codex/facets`; a value that no longer exists is flagged in a chip and not sent. A new edition is added in `src/lib/codex/editions.ts` (plus its filters, if it has its own data). On phones, the filters open in a modal. The full-PF1 types (`TYPE_KINDS`, PF1 only: `kindsOf`) take their options from `/api/codex/{type}/facets` (`facets.groups`); fixed values are translated with `codex.v.<param>.<code>`. An entry that only exists in English shows an "EN" badge in the list, and its page disables the "Español" button and shows a notice.
- **Homebrew items:** each edition's fields are in `src/lib/items/schema.ts` (`ITEM_SCHEMAS`, only PF1 for now), matching the backend's `ItemSchema`; an edition without a schema offers no homebrew items. Book items interleave their tables after the paragraph they name (`textWithTables`).
- **Tools in windows:** each tool opens on the page, in a **floating window** inside the app (it can be moved, resized and minimized, and stays open while navigating; the layout is saved in `localStorage`) or in a **separate browser window** (`/ventana/...`), which shares the session through the cookie and syncs with the others through `BroadcastChannel`. Details are in [`GoblinMaster/docs/arquitectura.md`](../GoblinMaster/docs/arquitectura.md#1-herramientas-en-ventanas) (Spanish).
- **Initiative tracker combat:** the one not linked to a campaign is kept in `sessionStorage` (it survives a reload, not closing the tab). A campaign's combat is stored by the backend (only the last one, `/api/campaigns/{id}/encounter`) and can be continued from another device or started over. "Prepare combat", in the campaign, builds it with its characters.
- **Roll history:** without a session it stays in `sessionStorage` (`gm:tiradas:local`, last 50) and is cleared on sign-out; with a session, in the account. A campaign's history refreshes every 10 s, and the user's own windows notify each other instantly through `BroadcastChannel("gm:tiradas")`. Secret rolls never reach a player: the backend filters them.
- **Treasury:** coins are shown as stored (`175 gp · 5 sp`), with their gold equivalent computed with `BigInt`. The front end doesn't compute change or exchanges: "Confirm" is enabled only with an up-to-date server preview, and each request carries its `Idempotency-Key` (the same request retried reuses the key). The GM can **steal** from a character's wallet: with an optional Perception roll, the theft stays hidden from the player (they see their balance drop, not the transaction) until the GM reveals it; if the player notices, the GM goes through with it or foils it. **Live:** `useTreasuryStream` listens to `/api/campaigns/{id}/treasury/stream` (SSE); if it drops, it polls every 30 s and reconnects on its own. Details are in [`GoblinMaster/docs/arquitectura.md`](../GoblinMaster/docs/arquitectura.md#4-tesorería) (Spanish).
- **Crafting:** the front end computes nothing: each wizard step (`components/crafting/`, with the `Stepper` from `components/ui`) asks the server for a preview and shows the steps with their rule and page; whatever the book doesn't say shows up as "can't be calculated". A design stores the request and the wizard state, and it is recalculated when opened. The share link and the exported JSON come from `src/lib/crafting/share.ts`. When printing, `@media print` (in `globals.css`) hides the bar, footer, tabs and buttons, leaving the `PrintSheet` with the rules used and the Paizo notice. The custom crafter (`components/crafting/custom/`) edits the GM's rulesets with a generic parameter editor, always flags removed rules and calculates with the same wizards: `lib/crafting/rulesetApi.tsx` swaps their endpoints through a context. In a campaign, the "Crafting" tab follows each project to the inventory; checks and charges carry an `Idempotency-Key`, like the treasury. Details in [`GoblinMaster/docs/arquitectura.md`](../GoblinMaster/docs/arquitectura.md#9-fabricación-de-objetos-pf1-libro-básico) (Spanish).
- **Characters:** the GM creates PCs (for a player) and NPCs, which start hidden until the GM shows them. Each player creates their own PCs, can have several, and can bring them to other campaigns. The sheet adds custom attributes (text, number or yes/no; the GM's can be secret) and notes with five visibilities: GM only, whole table, personal, players only, and player with GM. Details are in [`GoblinMaster/docs/arquitectura.md`](../GoblinMaster/docs/arquitectura.md#2-personajes-ficha-atributos-y-notas) (Spanish).
- **User switch and windows:** the browser remembers the id of the last signed-in user (`gm:sesion:usuario`, no token or email). If the previous session ended without signing out and someone else signs in, the campaign windows close and the previous user's local combat and rolls are cleared. Leaving a campaign closes its windows, and a language change reaches all of them through `gm:sesion`.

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
- **Session:** the JWT lives in the `HttpOnly` cookie `gm_session`, which JavaScript cannot read. Nothing is stored in `localStorage`. When the app loads, `/auth/me` is requested if the `gm_auth` cookie exists. The admin role comes only from the backend response. `src/middleware.ts` sends anyone without a session who opens `/campanas`, `/perfil`, `/biblioteca/contenido-casero` or `/admin` to the login page, server-side.
- **Server-rendered detail pages:** the spell, feat and rule detail pages (`/biblioteca/[edicion]/*/[id]`) fetch their data on the server with `src/lib/serverApi.ts` (which forwards the language and the session cookie) and generate their own `<title>` and description. The interactive part lives in the `*View.tsx` next to each page, which receives the initial data; if the server couldn't fetch it, the browser loads it as before.
- **Ads:** `src/lib/ads/config.ts` (variables and which routes carry ads: the compendium and the tools without `?campana=`), `components/ads/AdSlot.tsx` (fixed unit labelled "Publicidad", placed in `AppShell`, below the content; don't put it in section layouts) and `PrivacyChoicesButton` in the footer. With ads on, the CSP adds Google's domains (`buildCsp(nonce, dev, { ads })`). Everything stays off without `NEXT_PUBLIC_ADSENSE_CLIENT`.
- **Legal documents:** the text lives in `content/legal/es/<slug>.md` and the list in `src/lib/legalDocList.ts`. `src/lib/legalMarkdown.tsx` turns them into React elements, with no raw HTML. Missing data is written as `[COMPLETAR: …]` and notes for the lawyer as `> [!REVISAR]`. When you publish a new version, change the **Versión** date and `LEGAL_TERMS_VERSION` in the backend (a test checks that they match).
- **Accessibility:** WCAG 2.2 AA checked with axe and with the keyboard (see [`docs/rendimiento-accesibilidad.md`](docs/rendimiento-accesibilidad.md), Spanish). While a modal is open, the rest of the page is `inert`. If you add a text color, check that it reaches 4.5:1 on the palette's surfaces.
- **Images:** shown with `AppImage` (`src/components/ui/AppImage.tsx`), with a `fallback` (initial or icon) if they don't load. The `src/lib/mediaLoader.ts` loader picks the image service variant for the width needed (`thumb` 300, `standard` 1200, `large` 1920) and keeps the signature of character URLs. Uploads show progress with `UploadProgress`. Design in [`GoblinMaster/docs/arquitectura.md`](../GoblinMaster/docs/arquitectura.md#6-imágenes) (Spanish).
- **Account:** `/perfil` has a "Danger zone" to delete the account (it asks for the password). In a campaign, a player can leave and the GM can generate a new invite code.
- **Security headers:** `src/middleware.ts` creates a nonce per request and sends a Content-Security-Policy (`src/lib/csp.ts`): only scripts with that nonce run, images come from the site itself (`/media`), and requests only go to the same origin. `next.config.ts` adds HSTS, `nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy` and `Cross-Origin-Opener-Policy`, and removes `X-Powered-By`. If you add an external script, font or image domain, allow it in `src/lib/csp.ts`. Details are in `GoblinMaster/docs/seguridad.md` (Spanish).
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
│   ├── characters/   character sheet: attributes, notes and avatar
│   ├── content/      content manager for /biblioteca/contenido-casero and /admin, ES/EN toggle and language tabs
│   ├── codex/        Codex: list, filter panel, chips, cards, sources, prerequisites and full-PF1 pages (TypeView)
│   ├── items/        homebrew item form (ItemFormModal): fields by category, from lib/items/schema.ts
│   ├── spells/       spell detail, list and form
│   ├── feats/        feat tags and form (with a prerequisite editor)
│   ├── rules/        rule form
│   ├── initiative/   initiative tracker
│   ├── dice/         dice roller: forms, card and history
│   ├── crafting/     crafting: per-category wizards, explained result, campaign/ (campaign tab) standalone/ (designs, profiles, sharing and printing) and custom/ (custom crafter)
│   └── treasury/     treasury: cards, operation and theft dialogs, history and the "Live" indicator
├── hooks/            useAsync (stateful loading), useDebouncedValue, useCopyToClipboard, useTreasuryStream (SSE) and useCodexQuery (search in the URL)
├── i18n/             next-intl setup: locales, cookie and message loading
├── lib/              HTTP client, error handling, validation and utilities
├── store/            zustand: session (useAuthStore), initiative (useIniciativaStore) and floating windows (useWorkspaceStore)
└── types/            shared domain types
```

</details>

## 🌐 Languages

The interface is in **Spanish and English**, using [next-intl](https://next-intl.dev) **without a locale prefix in the routes** (`/biblioteca` works for both).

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

Images don't go through Next's optimizer: the image service already generates the WebP variants and `src/lib/mediaLoader.ts` requests the one that fits the width. In the `Dockerfile`, `IMAGE_SERVICE_URL` is also a build argument (default `http://images:3100`).

`package.json` forces `postcss@^8.5.34` inside `next` (`overrides`), because Next 15.5 ships a version with known vulnerabilities. When upgrading Next, check whether it is still needed.

---

<div align="center">
<sub>Made with ☕ and 🎲 for Pathfinder game masters.</sub>
</div>
