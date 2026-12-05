# Goblin Master · Frontend

Interfaz web de **Goblin Master**, un asistente para directores de juego de *Pathfinder*. Permite:

- llevar el orden de iniciativa durante el combate;
- consultar conjuros, dotes y reglas;
- administrar campañas con sus jugadores, personajes y experiencia;
- crear contenido casero (reglas, dotes y conjuros propios).

Los datos vienen de la API del repositorio `GoblinMaster` (Spring Boot). Este repositorio no tiene base de datos propia.

## Stack

| Componente | Versión |
|---|---|
| Next.js (App Router, Turbopack) | 15.5.6 |
| React | 19.1 |
| TypeScript | 5, en modo `strict` |
| Tailwind CSS | 4, con los tokens en `@theme` dentro de `globals.css` |
| axios | 1.12 |
| zustand | 5 |

Las fuentes (Alegreya y Alegreya Sans) se cargan con `next/font/google` y no requieren dependencias extra.

## Requisitos

- Node.js 20 o superior.
- El backend corriendo, por defecto en `http://localhost:8080`. Ver el README de `GoblinMaster`.

## Puesta en marcha

```bash
npm ci
cp .env.local.example .env.local
npm run dev
```

La aplicación queda en `http://localhost:3000`. El backend acepta ese origen por defecto (`CORS_ALLOWED_ORIGINS`).

### Variables de entorno

| Variable | Uso | Ejemplo |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | Origen del backend, sin `/api` al final. Si se lo incluís, se recorta automáticamente | `http://localhost:8080` |

Al ser `NEXT_PUBLIC_*`, el valor queda embebido en el bundle en el momento del build. No pongas secretos en variables de este tipo.

### Scripts

| Script | Acción |
|---|---|
| `npm run dev` | Servidor de desarrollo con Turbopack |
| `npm run build` | Build de producción (también valida tipos y lint) |
| `npm start` | Sirve el build de producción |
| `npm run lint` | ESLint (config de Next) |

Verificación de tipos sin compilar: `npx tsc --noEmit`.

## Rutas

| Ruta | Acceso | Contenido |
|---|---|---|
| `/` | público | Presentación y accesos a las herramientas |
| `/iniciativa` | público | Gestor de iniciativa: combatientes, tirada, turnos, rondas y puntos de golpe |
| `/conjuros` | público | Búsqueda por nombre y listado de clases lanzadoras |
| `/conjuros/clase/[id]` | público | Conjuros de una clase agrupados por nivel, con filtros |
| `/conjuros/[id]` | público | Ficha del conjuro |
| `/dotes`, `/dotes/[id]` | público | Dotes con búsqueda, filtro por tipo y paginación; ficha con prerrequisitos |
| `/reglas`, `/reglas/[id]` | público | Reglas oficiales y su detalle |
| `/login`, `/register` | público | Acceso y registro. Acepta `?next=` para volver a la página original |
| `/campanas` | sesión | Campañas propias: filtros, crear y unirse con código |
| `/campanas/[id]` | miembro | Detalle con pestañas: Personajes, Experiencia, Contenido casero y Jugadores |
| `/reglas-caseras` | sesión | Contenido casero propio: reglas, dotes y conjuros |
| `/perfil` | sesión | Avatar, nombre de usuario y código de usuario |
| `/admin` | ADMIN | Contenido oficial: reglas, dotes y conjuros |

Las rutas anteriores (`/campaing`, `/gestorDeIniciativa`, `/miPerfil`, `/homerules/rules`, `/spells`, `/feats`, `/rules`, `/dashboard`, `/admin/*`) redirigen de forma permanente a las nuevas. Están definidas en `next.config.ts`.

El gestor de iniciativa guarda su estado solo en memoria: recargar la página vacía el combate. Desde una campaña se puede armar un encuentro con sus personajes y abrirlo en el gestor.

## Estructura

```
src
├── app/              rutas (App Router), layout, not-found, error y loading
├── api/              una función por endpoint del backend, agrupadas por recurso
├── components/
│   ├── ui/           kit de interfaz (ver más abajo), exportado desde ui/index.ts
│   ├── layout/       NavBar, Footer, BrandMark y AuthCard
│   ├── campaigns/    paneles y modales del detalle de campaña
│   ├── content/      gestor de contenido compartido por /reglas-caseras y /admin
│   ├── spells/       ficha, listado y formulario de conjuros
│   ├── feats/        etiquetas y formulario de dotes (con editor de prerrequisitos)
│   ├── rules/        formulario de reglas
│   └── initiative/   gestor de iniciativa
├── hooks/            useAsync (carga con estado) y useDebouncedValue
├── lib/              cliente HTTP, manejo de errores, validación y utilidades
├── store/            zustand: sesión (useAuthStore) e iniciativa (useIniciativaStore)
└── types/            tipos de dominio compartidos
```

### Comunicación con el backend

- **Cliente único.** `src/lib/http.ts`:
  - agrega el token `Bearer`;
  - reintenta los GET cuando falla la red;
  - ante un `401` cierra la sesión y emite un evento que lleva a `/login`.
- **Errores.** `src/lib/errors.ts` interpreta el formato de error del backend:
  - `getErrorMessage` da el mensaje para mostrar;
  - `getFieldErrors` da los errores por campo, que se muestran junto a cada input.
- **Sesión.** El token y el usuario se guardan en `localStorage`. Al cargar la aplicación se revalidan con `/auth/me`. El rol de administrador sale únicamente de la respuesta del backend.
- **Permisos.** Los controles de la interfaz (botones de dueño, enlace de administración) son solo de presentación. Los permisos reales los valida el backend.

## Sistema de diseño

La estética es la de un manual de juego: pergamino, tinta, musgo y latón.

### Color

Los tokens están en `src/app/globals.css` y generan utilidades de Tailwind (`bg-paper`, `text-ink`, `border-line`, `bg-moss-600`, `text-brass`, etc.).

| Token | Uso |
|---|---|
| `parchment` | Fondo de la página |
| `paper` / `vellum` | Superficies: tarjetas, inputs, modales |
| `ink`, `ink-soft`, `ink-faint` | Texto principal, secundario y de apoyo |
| `line`, `line-strong` | Bordes |
| `moss-50` … `moss-900` | Color primario: acciones, foco, selección |
| `brass` | Acento reservado: turno activo de la iniciativa y franja de la campaña |
| `blood` | Peligro y errores |

### Tipografía, formas y movimiento

- **Tipografía.** Alegreya en los títulos (`font-display`) y Alegreya Sans en el texto y la interfaz. Los números de iniciativa, PG y XP usan cifras tabulares (`.tabular`).
- **Radios.** Hay tres según la jerarquía: controles (`--radius-control`), tarjetas (`--radius-card`) y diálogos (`--radius-dialog`).
- **Sombras.** Solo en los elementos flotantes: menús, modales y toasts.
- **Movimiento.** Únicamente como respuesta a una acción del usuario (abrir un diálogo, mostrar un aviso), y se desactiva con `prefers-reduced-motion`.

### Kit de UI (`src/components/ui`)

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

## Build de producción

```bash
NEXT_PUBLIC_API_URL=https://api.ejemplo.com npm run build
npm start
```

Las imágenes remotas que admite `next/image` son las de `res.cloudinary.com`, configuradas en `next.config.ts`.
