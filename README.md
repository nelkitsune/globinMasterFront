<div align="center">

# 🎲 Goblin Master

**Un asistente web para directores de juego de _Pathfinder_.**
Iniciativa en combate, compendio de conjuros y dotes, campañas y contenido casero, con la estética de un manual de juego.

<b>Español</b> · <a href="README.en.md">English</a>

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
  Capturas: agregá imágenes en docs/ y descomentá este bloque.
  <p align="center">
    <img src="docs/home.png" width="49%" alt="Inicio">
    <img src="docs/iniciativa.png" width="49%" alt="Gestor de iniciativa">
  </p>
-->

---

## ✨ Funcionalidades

| | |
|---|---|
| ⚔️ **Gestor de iniciativa** | Combatientes, tirada, turnos, rondas y puntos de golpe, todo en pantalla durante el combate |
| 📖 **Compendio de conjuros** | Búsqueda por nombre y conjuros de cada clase agrupados por nivel, con filtros |
| 🎯 **Dotes** | Búsqueda, filtro por tipo, paginación y fichas con sus prerrequisitos |
| 📜 **Reglas** | Reglas oficiales con su detalle |
| 🏰 **Campañas** | Crear o unirse con código; pestañas de personajes, experiencia, contenido casero y jugadores |
| 🛠️ **Contenido casero** | Reglas, dotes y conjuros propios, que se habilitan en cada campaña |
| 👑 **Administración** | Panel para gestionar el contenido oficial |
| 🌐 **Español e inglés** | Interfaz en los dos idiomas, con la elección guardada en el navegador y en el perfil. Las fichas oficiales se pueden leer en cualquiera de los dos |

Los datos vienen de la API del repositorio **`GoblinMaster`** (Spring Boot). Este proyecto no tiene base de datos propia.

## 🚀 Puesta en marcha

> **Requisitos:** Node.js 20 o superior, y el backend corriendo (por defecto en `http://localhost:8080`). Ver el README de `GoblinMaster`.

```bash
npm ci
cp .env.local.example .env.local
npm run dev
```

✅ La aplicación queda en **http://localhost:3000**. El backend acepta ese origen por defecto (`CORS_ALLOWED_ORIGINS`).

| Variable | Uso | Ejemplo |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | Origen del backend, sin `/api` al final. Si se lo incluís, se recorta automáticamente | `http://localhost:8080` |

> [!WARNING]
> Las variables `NEXT_PUBLIC_*` quedan embebidas en el bundle al hacer el build. No pongas secretos en ellas.

| Script | Acción |
|---|---|
| `npm run dev` | Servidor de desarrollo con Turbopack |
| `npm run build` | Build de producción (también valida tipos y lint) |
| `npm start` | Sirve el build de producción |
| `npm run lint` | ESLint (config de Next) |
| `npx tsc --noEmit` | Verificación de tipos sin compilar |

## 🗺️ Rutas

🌐 público · 🔑 con sesión · 👥 miembro de la campaña · 👑 ADMIN

| Ruta | Acceso | Contenido |
|---|:---:|---|
| `/` | 🌐 | Presentación y accesos a las herramientas |
| `/iniciativa` | 🌐 | Gestor de iniciativa |
| `/conjuros` | 🌐 | Búsqueda por nombre y listado de clases lanzadoras |
| `/conjuros/clase/[id]` | 🌐 | Conjuros de una clase agrupados por nivel, con filtros |
| `/conjuros/[id]` | 🌐 | Ficha del conjuro |
| `/dotes`, `/dotes/[id]` | 🌐 | Dotes con búsqueda, filtro por tipo y paginación; ficha con prerrequisitos |
| `/reglas`, `/reglas/[id]` | 🌐 | Reglas oficiales y su detalle |
| `/login`, `/register` | 🌐 | Acceso y registro. Aceptan `?next=` para volver a la página original |
| `/campanas` | 🔑 | Campañas propias: filtros, crear y unirse con código |
| `/campanas/[id]` | 👥 | Detalle con pestañas: Personajes, Experiencia, Contenido casero y Jugadores |
| `/reglas-caseras` | 🔑 | Contenido casero propio: reglas, dotes y conjuros |
| `/perfil` | 🔑 | Avatar, nombre de usuario, código de usuario e idioma |
| `/admin` | 👑 | Contenido oficial: reglas, dotes y conjuros |

- Las rutas anteriores (`/campaing`, `/gestorDeIniciativa`, `/miPerfil`, `/homerules/rules`, `/spells`, `/feats`, `/rules`, `/dashboard`, `/admin/*`) redirigen de forma permanente a las nuevas. Están definidas en `next.config.ts`.
- El gestor de iniciativa guarda su estado solo en memoria: recargar la página vacía el combate. Desde una campaña se puede armar un encuentro con sus personajes y abrirlo en el gestor.

## 🏗️ Arquitectura

```mermaid
flowchart LR
    P[📄 Páginas<br/>src/app] --> C[🧩 Componentes<br/>src/components]
    P --> S[(🗂️ Stores zustand<br/>sesión · iniciativa)]
    P --> A[🔌 src/api<br/>una función por endpoint]
    A --> H[src/lib/http.ts<br/>cliente axios]
    H -- "Bearer token" --> B[Spring Boot API]
    H -. "401 → cierra sesión" .-> S
```

- **Cliente único** (`src/lib/http.ts`): agrega el token `Bearer`, reintenta los GET cuando falla la red y, ante un `401`, cierra la sesión y lleva a `/login`.
- **Errores** (`src/lib/errors.ts`): interpreta el formato de error del backend. `getErrorMessage` da el mensaje para mostrar y `getFieldErrors` los errores por campo, que aparecen junto a cada input.
- **Sesión:** el token y el usuario se guardan en `localStorage` y se revalidan con `/auth/me` al cargar la app. El rol de administrador sale únicamente de la respuesta del backend.
- **Permisos:** los controles de la interfaz (botones de dueño, enlace de administración) son solo de presentación. Los permisos reales los valida el backend.

<details>
<summary><b>📁 Estructura de carpetas</b></summary>

<br>

```
src
├── app/              rutas (App Router), layout, not-found, error y loading
├── api/              una función por endpoint del backend, agrupadas por recurso
├── components/
│   ├── ui/           kit de interfaz, exportado desde ui/index.ts
│   ├── layout/       NavBar, Footer, BrandMark y AuthCard
│   ├── campaigns/    paneles y modales del detalle de campaña
│   ├── content/      gestor de contenido de /reglas-caseras y /admin, botón ES/EN y pestañas de idioma
│   ├── spells/       ficha, listado y formulario de conjuros
│   ├── feats/        etiquetas y formulario de dotes (con editor de prerrequisitos)
│   ├── rules/        formulario de reglas
│   └── initiative/   gestor de iniciativa
├── hooks/            useAsync (carga con estado) y useDebouncedValue
├── i18n/             configuración de next-intl: idiomas, cookie y carga de mensajes
├── lib/              cliente HTTP, manejo de errores, validación y utilidades
├── store/            zustand: sesión (useAuthStore) e iniciativa (useIniciativaStore)
└── types/            tipos de dominio compartidos
```

</details>

## 🌐 Idiomas

La interfaz está en **español e inglés**, con [next-intl](https://next-intl.dev) y **sin prefijo de idioma en las rutas** (`/conjuros` sirve para los dos).

- **Elección del idioma:** cookie `NEXT_LOCALE`; si no está, `Accept-Language` del navegador; si tampoco, `es`. Lo resuelve `src/i18n/request.ts`.
- **Selector:** `LanguageSwitcher` aparece en la barra de navegación, en el menú móvil y en `/perfil`. Guarda la cookie y, con sesión, también el perfil (`PATCH /api/users/me/preferences`). Al iniciar sesión en otro navegador se adopta el idioma del perfil.
- **Textos:** `messages/es.json` y `messages/en.json` tienen las mismas claves, agrupadas por pantalla o componente. En componentes cliente se usa `useTranslations` y en los de servidor `getTranslations`. Plurales y variables van en formato ICU (`{count, plural, one {…} other {…}}`).
- **Datos de la API:** `src/lib/http.ts` manda `Accept-Language` según la cookie, y `useAsync` vuelve a pedir los datos al cambiar de idioma. Fechas y números usan `INTL_TAG` (`es-AR` / `en-US`).
- **Fichas oficiales:** `ContentLanguageToggle` muestra botones **ES / EN** cuando un conjuro, dote o regla existe en los dos idiomas (pide la ficha con `?lang=`). Si solo existe en el otro idioma, avisa.
- **Formularios de contenido:** conjuros, dotes y reglas tienen pestañas ES / EN (`LanguageTabs`). Alcanza con completar un idioma.

Para agregar un texto: sumá la clave en **los dos** archivos de `messages/` y usala con `t("clave")`.

## 🎨 Sistema de diseño

La estética es la de un manual de juego: **pergamino, tinta, musgo y latón.**

![parchment](https://img.shields.io/badge/parchment-%23ede8d3-ede8d3?style=flat-square)
![paper](https://img.shields.io/badge/paper-%23f7f4e6-f7f4e6?style=flat-square)
![vellum](https://img.shields.io/badge/vellum-%23fbf9f0-fbf9f0?style=flat-square)
![line](https://img.shields.io/badge/line-%23d8d0b3-d8d0b3?style=flat-square)
![ink](https://img.shields.io/badge/ink-%2326301a-26301a?style=flat-square)
![moss-600](https://img.shields.io/badge/moss--600-%235b6e1f-5b6e1f?style=flat-square)
![moss-300](https://img.shields.io/badge/moss--300-%23abb86e-abb86e?style=flat-square)
![brass](https://img.shields.io/badge/brass-%23a8822f-a8822f?style=flat-square)
![blood](https://img.shields.io/badge/blood-%238e2f25-8e2f25?style=flat-square)

Los tokens están en `src/app/globals.css` (bloque `@theme`) y generan utilidades de Tailwind como `bg-paper`, `text-ink`, `border-line`, `bg-moss-600` o `text-brass`.

| Token | Uso |
|---|---|
| `parchment` | Fondo de la página |
| `paper` / `vellum` | Superficies: tarjetas, inputs, modales |
| `ink`, `ink-soft`, `ink-faint` | Texto principal, secundario y de apoyo |
| `line`, `line-strong` | Bordes |
| `moss-50` … `moss-900` | Color primario: acciones, foco, selección |
| `brass` | Acento reservado: turno activo de la iniciativa y franja de la campaña |
| `blood` | Peligro y errores |

- **Tipografía:** *Alegreya* en los títulos (`font-display`) y *Alegreya Sans* en el texto y la interfaz, cargadas con `next/font/google`. Los números de iniciativa, PG y XP usan cifras tabulares (`.tabular`).
- **Radios:** tres según la jerarquía: controles (6 px), tarjetas (10 px) y diálogos (14 px).
- **Sombras:** solo en elementos flotantes, como menús, modales y toasts.
- **Movimiento:** solo como respuesta a una acción del usuario, y se desactiva con `prefers-reduced-motion`.

<details>
<summary><b>🧩 Kit de UI (<code>src/components/ui</code>)</b></summary>

<br>

| Componente | Para qué |
|---|---|
| `Button`, `ButtonLink`, `IconButton` | Acciones. Variantes `primary`, `secondary`, `ghost`, `subtle` y `danger`, con estado `loading` |
| `Field`, `Input`, `Textarea`, `Select`, `Checkbox`, `SearchInput` | Formularios con etiqueta, ayuda y error accesibles |
| `Card`, `Section`, `Badge`, `DataItem` | Superficies y datos |
| `PageHeader`, `BackLink`, `Tabs`, `Pagination` | Estructura y navegación de cada página |
| `Modal`, `ConfirmDialog` | Diálogos con foco atrapado y cierre con Esc. `ConfirmDialog` reemplaza a `confirm()` |
| `toast` + `Toaster` | Avisos breves. Reemplaza a `alert()` |
| `Spinner`, `Skeleton`, `LoadingState`, `EmptyState`, `ErrorState`, `Alert` | Estados de carga, vacío y error |
| `Icon` | Íconos SVG en línea, sin dependencias externas |

Antes de escribir estilos propios, conviene revisar si el kit ya resuelve el caso.

</details>

## 📦 Build de producción

```bash
NEXT_PUBLIC_API_URL=https://api.ejemplo.com npm run build
npm start
```

`next/image` admite imágenes remotas solo de `res.cloudinary.com`, según la configuración de `next.config.ts`.

---

<div align="center">
<sub>Hecho con ☕ y 🎲 para directores de juego de Pathfinder.</sub>
</div>
