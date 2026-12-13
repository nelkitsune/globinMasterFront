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
| 🎲 **Gestor de tiradas** | Fórmulas (`1d20+5`, `4d6kh3`) con modificadores con nombre, historial, tiradas grupales y secretas del director. Las calcula el backend |
| 📖 **Compendio de conjuros** | Búsqueda por nombre y conjuros de cada clase agrupados por nivel, con filtros |
| 🎯 **Dotes** | Búsqueda, filtro por tipo, paginación y fichas con sus prerrequisitos |
| 📜 **Reglas** | Reglas oficiales con su detalle |
| 🏰 **Campañas** | Crear o unirse con código; pestañas de personajes, tesorería, experiencia, contenido casero y jugadores |
| 💰 **Tesorería** | Monederos de los personajes y fondos compartidos con monedas físicas (PT, PO, PP, PC), vista previa del servidor antes de confirmar, historial con correcciones, robos ocultos del director y actualización en vivo |
| 🛠️ **Contenido casero** | Reglas, dotes y conjuros propios, que se habilitan en cada campaña |
| 👑 **Administración** | Panel para gestionar el contenido oficial |
| 🌐 **Español e inglés** | Interfaz en los dos idiomas, con la elección guardada en el navegador y en el perfil. Las fichas oficiales se pueden leer en cualquiera de los dos |

Los datos vienen de la API del repositorio **`GoblinMaster`** (Spring Boot). Este proyecto no tiene base de datos propia.

## 🚀 Puesta en marcha

> **Requisitos:** Node.js 20 o superior, y el backend corriendo (por defecto en `http://localhost:8080`). Para ver y subir imágenes, también el servicio de imágenes (`GoblinMaster/image-service`, en `http://localhost:3100`). Ver el README de `GoblinMaster`.

```bash
npm ci
cp .env.local.example .env.local
npm run dev
```

✅ La aplicación queda en **http://localhost:3000**. El navegador le habla solo a Next: `/api/*` y `/auth/*` se reenvían al backend (`rewrites` de `next.config.ts`), así la cookie de sesión es del mismo sitio. Igual, el backend tiene que tener este origen en `CORS_ALLOWED_ORIGINS`: el proxy le reenvía el `Origin` del navegador.

| Variable | Uso | Ejemplo |
|---|---|---|
| `BACKEND_URL` | Origen del backend, sin `/api` al final. La usan el proxy de Next y las llamadas desde el servidor. Tiene que estar definida **al compilar y al arrancar** | `http://localhost:8080` |
| `NEXT_PUBLIC_SITE_URL` | Origen público del sitio, para `robots.txt` y `sitemap.xml`. Se fija al compilar | `https://goblinmaster.example` |
| `NEXT_PUBLIC_ADSENSE_CLIENT` | ID de editor de Google AdSense. Vacío (lo normal): sin anuncios, sin scripts de Google y sin `ads.txt`. Se fija al compilar | `ca-pub-0000000000000000` |
| `NEXT_PUBLIC_ADSENSE_SLOT_COMPENDIUM`, `NEXT_PUBLIC_ADSENSE_SLOT_TOOLS` | IDs de los bloques de anuncios del compendio y de las herramientas | `1234567890` |
| `IMAGE_SERVICE_URL` | Origen del servicio de imágenes: el proxy de Next le pasa `/media/*`. Se usa **al compilar y al arrancar**. En el compose de producción `/media` lo resuelve Caddy antes de llegar a Next | `http://localhost:3100` |

> [!NOTE]
> `NEXT_PUBLIC_API_URL` ya no se usa: el navegador nunca llama directo al backend.

| Script | Acción |
|---|---|
| `npm run dev` | Servidor de desarrollo con Turbopack |
| `npm run build` | Build de producción (también valida tipos y lint) |
| `npm start` | Sirve el build de producción |
| `npm run lint` | ESLint (config de Next) |
| `npm run typecheck` | Verificación de tipos sin compilar |
| `npm test` / `npm run test:coverage` | Vitest (unitarios y componentes), con cobertura opcional |
| `npm run test:e2e` | Playwright contra el backend real; la preparación está en [`docs/testing.md`](docs/testing.md) |

Resultados finales de la auditoría (2026-12-05): 77 tests de Vitest, 29 E2E con axe sin violaciones y Lighthouse 100 en las cuatro categorías.

## 🗺️ Rutas

🌐 público · 🔑 con sesión · 👥 miembro de la campaña · 👑 ADMIN

| Ruta | Acceso | Contenido |
|---|:---:|---|
| `/` | 🌐 / 🔑 | Sin sesión, la portada. Con sesión, el **dashboard**: las últimas campañas abiertas, las campañas activas y las herramientas |
| `/herramientas` | 🌐 | Índice de herramientas de mesa |
| `/herramientas/iniciativa` | 🌐 / 🔑 | Gestor de iniciativa. Con `?campana=<id>` muestra el combate guardado de esa campaña (pide sesión y solo lo usa el director) |
| `/herramientas/tiradas` | 🌐 | Gestor de tiradas. Con `?campana=` (🔑) tira en la campaña: los jugadores, públicas; el director, también secretas y grupales |
| `/ventana/iniciativa`, `/ventana/tiradas` | 🌐 / 🔑 | La herramienta sola, sin barra ni pie, para usarla en una ventana independiente del navegador. Aceptan `?campana=` igual que las anteriores |
| `/biblioteca` | 🌐 | Biblioteca de consulta por sistema de rol |
| `/biblioteca/pathfinder` | 🌐 | Índice de Pathfinder: reglas, dotes y conjuros |
| `/biblioteca/pathfinder/conjuros` | 🌐 | Búsqueda por nombre y listado de clases lanzadoras |
| `/biblioteca/pathfinder/conjuros/clase/[id]` | 🌐 | Conjuros de una clase agrupados por nivel, con filtros |
| `/biblioteca/pathfinder/conjuros/[id]` | 🌐 | Ficha del conjuro |
| `/biblioteca/pathfinder/dotes`, `…/dotes/[id]` | 🌐 | Dotes con búsqueda, filtro por tipo y paginación; ficha con prerrequisitos |
| `/biblioteca/pathfinder/reglas`, `…/reglas/[id]` | 🌐 | Reglas oficiales y su detalle |
| `/biblioteca/dnd`, `/biblioteca/otros-sistemas` | 🌐 | Sistemas todavía sin contenido (próximamente) |
| `/login`, `/register` | 🌐 | Acceso y registro. Aceptan `?next=` para volver a la página original. El registro exige aceptar los términos y la privacidad |
| `/legal`, `/legal/[doc]` | 🌐 | Términos, privacidad, cookies, propiedad intelectual, licencias y créditos (OGL con la sección 15 de cada libro), normas de la comunidad y baja de cuenta (borradores, solo en español) |
| `/acerca` | 🌐 | Qué es Goblin Master, de dónde sale el contenido, cómo se financia y el contacto |
| `/ads.txt`, `/robots.txt`, `/sitemap.xml` | 🌐 | `ads.txt` solo con AdSense configurado (si no, 404). El sitemap lista las páginas públicas y las fichas del compendio |
| `/campanas` | 🔑 | "Mis campañas": activas, archivadas y todas (con sus totales), búsqueda, crear y unirse con código |
| `/campanas/[id]` | 👥 | Detalle con pestañas: Personajes, Tesorería, Experiencia, Contenido casero y Jugadores. La pestaña va en `?tab=` (`personajes`, `tesoreria`, `experiencia`, `contenido`, `jugadores`) |
| `/campanas/[id]/tesoreria/[walletId]` | 👥 | Un monedero: saldo, operaciones, quién ve el saldo y su historial. Solo abre si quien mira puede ver el saldo |
| `/campanas/[id]/personajes/[characterId]` | 👥 | Ficha del personaje vista desde la campaña: datos e imagen, atributos y notas. Lo que se ve y se puede hacer lo decide el backend según el rol; un PNJ oculto no existe para los jugadores |
| `/biblioteca/contenido-casero` | 🔑 | Contenido casero propio: reglas, dotes y conjuros |
| `/perfil` | 🔑 | Avatar, nombre de usuario, código de usuario e idioma |
| `/admin` | 👑 | Contenido oficial: reglas, dotes y conjuros |

- La navegación se organiza en **Inicio · Mis campañas · Herramientas · Biblioteca** (los dos últimos son desplegables), más el menú de la cuenta. Todas las rutas internas salen de `src/lib/routes.ts`: un sistema de rol nuevo se suma ahí y en la sección Biblioteca de `NavBar.tsx`.
- Las rutas anteriores redirigen de forma permanente (308) y directo a la nueva, sin cadenas: las de la biblioteca previa a la reforma (`/conjuros…`, `/dotes…`, `/reglas…`, `/reglas-caseras`, `/iniciativa`) y las del front original (`/campaing`, `/gestorDeIniciativa`, `/miPerfil`, `/homerules/rules`, `/spells`, `/feats`, `/rules`, `/dashboard`, `/admin/*`). La lista es `LEGACY_ROUTES` en `src/lib/routes.ts`.
- **Herramientas en ventanas:** cada herramienta se abre en la página, en una **ventana flotante** dentro de la app (se mueve, se redimensiona, se minimiza y sigue abierta al navegar; la disposición se guarda en `localStorage`) o en una **ventana independiente** del navegador (`/ventana/...`), que comparte la sesión por la cookie y se sincroniza con las demás por `BroadcastChannel`. El detalle está en [`GoblinMaster/docs/arquitectura.md`](../GoblinMaster/docs/arquitectura.md#1-herramientas-en-ventanas).
- **Combate del gestor de iniciativa:** el que no está vinculado a una campaña se guarda en `sessionStorage` (sobrevive a una recarga, no a cerrar la pestaña). El de una campaña lo guarda el backend (solo el último, `/api/campaigns/{id}/encounter`) y se puede seguir desde otro dispositivo o empezar de cero. "Preparar combate", en la campaña, lo arma con sus personajes.
- **Historial de tiradas:** sin sesión queda en `sessionStorage` (`gm:tiradas:local`, últimas 50) y se borra al cerrar sesión; con sesión, en la cuenta. El de una campaña se refresca cada 10 s, y las ventanas propias se avisan al instante por `BroadcastChannel("gm:tiradas")`. Las tiradas secretas nunca le llegan a un jugador: las filtra el backend.
- **Personajes:** el director crea PJ (de un jugador) y PNJ, que entran ocultos hasta que los muestra. Cada jugador crea sus propios PJ, puede tener varios y llevarlos a otras campañas. La ficha suma atributos personalizados (texto, número o sí/no; los del director pueden ser secretos) y notas con cinco visibilidades: solo el director, toda la mesa, personal, solo jugadores y jugador con director. El detalle está en [`GoblinMaster/docs/arquitectura.md`](../GoblinMaster/docs/arquitectura.md#2-personajes-ficha-atributos-y-notas).
- **Tesorería:** las monedas se muestran como están guardadas (`175 PO · 5 PP`), con su equivalente en oro calculado con `BigInt`. El front no calcula vueltos ni cambios: "Confirmar" se habilita solo con la vista previa del servidor al día, y cada pedido lleva su `Idempotency-Key` (el mismo pedido reintentado reusa la clave). El director puede **robar** desde un monedero de personaje: con una tirada de Percepción opcional, el robo queda oculto para el jugador (ve bajar su saldo, no el movimiento) hasta que lo revela; si el jugador se da cuenta, lo concreta o lo frustra. **En vivo:** `useTreasuryStream` escucha `/api/campaigns/{id}/treasury/stream` (SSE); si se corta, consulta cada 30 s y reconecta solo. El detalle está en [`GoblinMaster/docs/arquitectura.md`](../GoblinMaster/docs/arquitectura.md#4-tesorería).
- **Cambio de usuario y ventanas:** el navegador recuerda el id del último usuario con sesión (`gm:sesion:usuario`, sin token ni email). Si la sesión anterior terminó sin cerrarse y entra otra persona, se cierran las ventanas de campaña y se borran el combate y las tiradas locales del anterior. Dejar una campaña cierra sus ventanas, y el cambio de idioma llega a todas por `gm:sesion`.

## 🏗️ Arquitectura

```mermaid
flowchart LR
    P[📄 Páginas<br/>src/app] --> C[🧩 Componentes<br/>src/components]
    P --> S[(🗂️ Stores zustand<br/>sesión · iniciativa)]
    P --> A[🔌 src/api<br/>una función por endpoint]
    A --> H[src/lib/http.ts<br/>cliente axios]
    H -- "/api · /auth (proxy de Next, cookie)" --> B[Spring Boot API]
    H -. "401 → cierra sesión" .-> S
```

- **Cliente único** (`src/lib/http.ts`): manda las cookies, copia `XSRF-TOKEN` en la cabecera `X-XSRF-TOKEN` en las escrituras, reintenta los GET cuando falla la red y, ante un `401` con sesión abierta, cierra la sesión y lleva a `/login`.
- **Errores** (`src/lib/errors.ts`): interpreta el formato de error del backend. `getErrorMessage` da el mensaje para mostrar y `getFieldErrors` los errores por campo, que aparecen junto a cada input.
- **Sesión:** el JWT vive en la cookie `HttpOnly` `gm_session`, que el JavaScript no puede leer. En `localStorage` no se guarda nada. Al cargar la app, si existe la cookie `gm_auth`, se pide `/auth/me`. El rol de administrador sale únicamente de la respuesta del backend. `src/middleware.ts` manda al login, desde el servidor, a quien entra sin sesión a `/campanas`, `/perfil`, `/biblioteca/contenido-casero` o `/admin`.
- **Fichas renderizadas en el servidor:** las fichas de conjuros, dotes y reglas (`/biblioteca/pathfinder/*/[id]`) traen el dato en el servidor con `src/lib/serverApi.ts` (que reenvía el idioma y la cookie de sesión) y generan su `<title>` y su descripción. La parte interactiva está en el `*View.tsx` de la misma carpeta, que recibe el dato inicial; si el servidor no pudo traerlo, lo carga el navegador como antes.
- **Anuncios:** `src/lib/ads/config.ts` (variables y qué rutas llevan anuncios: el compendio y las herramientas sin `?campana=`), `components/ads/AdSlot.tsx` (bloque fijo con la etiqueta "Publicidad", puesto en `AppShell`, debajo del contenido; no lo pongas en layouts de sección) y `PrivacyChoicesButton` en el pie. Con anuncios, la CSP suma los dominios de Google (`buildCsp(nonce, dev, { ads })`). Todo queda apagado sin `NEXT_PUBLIC_ADSENSE_CLIENT`.
- **Documentos legales:** el texto está en `content/legal/es/<slug>.md` y la lista en `src/lib/legalDocList.ts`. `src/lib/legalMarkdown.tsx` los convierte en elementos de React, sin HTML crudo. Los datos pendientes van como `[COMPLETAR: …]` y las notas para el abogado como `> [!REVISAR]`. Al publicar una versión nueva, cambiá la fecha de **Versión** y `LEGAL_TERMS_VERSION` en el backend (un test controla que coincidan).
- **Accesibilidad:** WCAG 2.2 AA verificado con axe y con teclado (ver [`docs/rendimiento-accesibilidad.md`](docs/rendimiento-accesibilidad.md)). Con un modal abierto, el resto de la página queda `inert`. Si agregás un color de texto, comprobá que llegue a 4,5:1 sobre las superficies de la paleta.
- **Imágenes:** se muestran con `AppImage` (`src/components/ui/AppImage.tsx`), con un `fallback` (inicial o ícono) si no cargan. El loader `src/lib/mediaLoader.ts` elige la variante del servicio de imágenes según el ancho que hace falta (`thumb` 300, `standard` 1200, `large` 1920) y conserva la firma de las URL de personajes. Las subidas muestran el progreso con `UploadProgress`. Diseño en [`GoblinMaster/docs/arquitectura.md`](../GoblinMaster/docs/arquitectura.md#6-imágenes).
- **Cuenta:** en `/perfil` está la "Zona de peligro" para dar de baja la cuenta (pide la contraseña). En una campaña, el jugador puede dejarla y el director puede generar un código de invitación nuevo.
- **Cabeceras de seguridad:** `src/middleware.ts` genera un nonce por petición y manda una Content-Security-Policy (`src/lib/csp.ts`): solo corren los scripts con ese nonce, las imágenes vienen del propio sitio (`/media`) y las peticiones solo van al mismo origen. `next.config.ts` agrega HSTS, `nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy` y `Cross-Origin-Opener-Policy`, y saca `X-Powered-By`. Si sumás un script, una fuente o un dominio de imágenes externo, hay que habilitarlo en `src/lib/csp.ts`. El detalle está en `GoblinMaster/docs/seguridad.md`.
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
│   ├── characters/   ficha del personaje: atributos, notas y avatar
│   ├── content/      gestor de contenido de /biblioteca/contenido-casero y /admin, botón ES/EN y pestañas de idioma
│   ├── spells/       ficha, listado y formulario de conjuros
│   ├── feats/        etiquetas y formulario de dotes (con editor de prerrequisitos)
│   ├── rules/        formulario de reglas
│   ├── initiative/   gestor de iniciativa
│   ├── dice/         gestor de tiradas: formularios, tarjeta e historial
│   └── treasury/     tesorería: tarjetas, diálogos de operación y de robo, historial e indicador "En vivo"
├── hooks/            useAsync (carga con estado), useDebouncedValue, useCopyToClipboard y useTreasuryStream (SSE)
├── i18n/             configuración de next-intl: idiomas, cookie y carga de mensajes
├── lib/              cliente HTTP, manejo de errores, validación y utilidades
├── store/            zustand: sesión (useAuthStore), iniciativa (useIniciativaStore) y ventanas flotantes (useWorkspaceStore)
└── types/            tipos de dominio compartidos
```

</details>

## 🌐 Idiomas

La interfaz está en **español e inglés**, con [next-intl](https://next-intl.dev) y **sin prefijo de idioma en las rutas** (`/biblioteca` sirve para los dos).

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
BACKEND_URL=http://backend-interno:8080 npm run build
BACKEND_URL=http://backend-interno:8080 npm start
```

**Imagen de Docker:** el `Dockerfile` compila en modo `standalone` (`NEXT_STANDALONE=1`) y corre con el usuario `node`, sin privilegios. `BACKEND_URL` se pasa como argumento del build (`--build-arg BACKEND_URL=http://api:8080`), porque los `rewrites` se fijan al compilar. Los documentos legales se copian a la imagen con `outputFileTracingIncludes`. El despliegue completo, con Caddy y HTTPS, está en [`GoblinMaster/docs/despliegue.md`](../GoblinMaster/docs/despliegue.md).

Las imágenes no pasan por el optimizador de Next: el servicio de imágenes ya genera las variantes WebP y `src/lib/mediaLoader.ts` pide la que corresponde al ancho. En el `Dockerfile`, `IMAGE_SERVICE_URL` también es un argumento del build (por defecto `http://images:3100`).

`package.json` fuerza `postcss@^8.5.34` dentro de `next` (`overrides`), porque Next 15.5 trae una versión con vulnerabilidades conocidas. Al actualizar Next, revisá si sigue haciendo falta.

---

<div align="center">
<sub>Hecho con ☕ y 🎲 para directores de juego de Pathfinder.</sub>
</div>
