# Pruebas del frontend

> **Estado:** Fase 4 ejecutada (2026-12-05). Los resultados están en la sección 3.

## 1. Cómo correrlas

| Comando | Qué ejecuta |
|---|---|
| `npm test` | Tests unitarios y de componentes (Vitest + Testing Library, jsdom) |
| `npm run test:coverage` | Lo mismo, con cobertura en `coverage/index.html` |
| `npm run test:e2e` | E2E con Playwright contra el backend y el frontend reales |
| `npm run typecheck` / `npm run lint` / `npm run build` | Tipos, lint y compilación |

### Unitarios y de componentes

- **Configuración:** `vitest.config.ts`. El entorno es jsdom y el alias `@` apunta a `src`.
- **`src/test/setup.ts`:** agrega los matchers de jest-dom y limpia el DOM, `localStorage` y las cookies después de cada test.
- **`src/test/render.tsx`:** `renderWithIntl()` envuelve el componente con `NextIntlClientProvider` y los mensajes reales (`messages/es.json` o `en.json`), así los tests ven los mismos textos que la app.
- **Ubicación:** los tests van junto al código (`*.test.ts`, `*.test.tsx`).

### E2E (Playwright)

`playwright.config.ts` levanta dos servidores, o reutiliza los que ya estén levantados:

| Servicio | Puerto | Detalle |
|---|---|---|
| Backend | 8081 | El jar de `../GoblinMaster/target`, sobre la base **`gm_test`**, separada de la de desarrollo |
| Frontend | 3001 | Compilado en `.next-e2e`, para no pisar el build ni el servidor de desarrollo |

Proyectos de Playwright:
- `desktop`: Desktop Chrome;
- `mobile`: Pixel 7, solo para los tests con la etiqueta `@mobile`.

**Preparación (una sola vez):**

1. Crear la base de prueba:
   ```bash
   docker exec gm_mysql mysql -uroot -p<ROOT> -e "CREATE DATABASE gm_test CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci; GRANT ALL ON gm_test.* TO '<DB_USERNAME>'@'%';"
   ```
2. En `GoblinMaster`, compilar el jar: `./mvnw -DskipTests package`.
3. Migrar la base e importar el contenido oficial. Cortar el proceso cuando el log diga "Contenido oficial importado":
   ```bash
   java -jar target/goblinmaster-0.0.1-SNAPSHOT.jar --server.port=8081 "--spring.datasource.url=jdbc:mysql://localhost:3307/gm_test?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC" --import-official
   ```

**Datos:** cada escenario crea usuarios con el prefijo `e2e_<timestamp>`, así que nunca se usan datos reales.

**Bugs conocidos:** los escenarios que hoy fallan por un hallazgo llevan `test.fail()` y un comentario con el código del hallazgo. Playwright los cuenta como "fallo esperado" y avisa si empiezan a pasar, así que al corregirlos hay que quitar esa línea. Después de la Fase 4 solo queda E-10, por el contraste (F2), que se corrige en la Fase 6.

**Límite de intentos:** `playwright.config.ts` sube los límites por IP del backend (`RATE_LIMIT_*`), porque todos los escenarios registran usuarios desde la misma máquina. El límite real se prueba en el backend (SE-05).

## 2. Matriz de casos

**Tipo:** U = unitario · C = componente · E = E2E.

### 2.1 Lógica

| ID | Caso | Tipo |
|---|---|:-:|
| FU-01 | `lib/validation`: email, contraseña fuerte (mayúscula, minúscula, dígito, mínimo 8), username de 3 a 50 caracteres | U |
| FU-02 | `lib/errors`: mensaje según el estado (401, 403, 404, 409, 413, 500), error de red, `fieldErrors` del backend, idioma según la cookie | U |
| FU-03 | `useAuthStore`: login abre la sesión sin guardar nada en `localStorage`, logout avisa al backend y cierra la sesión local aunque falle, `hydrate` solo pide `/auth/me` si existe la cookie `gm_auth` | U |
| FU-04 | `useIniciativaStore`: tirada ordenada con desempate por modificador, avanzar turno salteando derribados, nueva ronda, mover y eliminar al combatiente activo | U |
| FU-05 | `i18n/client`: lectura y escritura de la cookie `NEXT_LOCALE` | U |
| FU-06 | `featDisplay` / `spellDisplay`: etiquetas en es y en | U |
| SH-01 | `lib/csp`: en producción los scripts solo corren con el nonce (`'strict-dynamic'`, sin `unsafe-eval` ni `unsafe-inline`); `frame-ancestors`, `object-src` y `connect-src` cerrados; imágenes de Cloudinary y `blob:`; en desarrollo suma `unsafe-eval` y `ws:`; nonce de 128 bits distinto en cada llamada | U |
| LG-01 | `parseLegalMarkdown`: títulos con id estable, `[COMPLETAR]` resaltado, notas `[!REVISAR]`, tablas, listas y bloques literales; no genera HTML ni enlaces `javascript:` | U |
| LG-02 | Los seis documentos legales existen, tienen versión y nombre en los dos idiomas, sus enlaces internos llevan a páginas reales, la versión coincide con `app.legal.terms-version` del backend y el aviso de la Community Use Policy de Paizo está textual (documento y pie) | U |
| LG-05 | `middleware`: un `/legal/<slug>` inexistente se reescribe a una ruta 404; los existentes siguen | U |
| PF-01 | `cloudinaryLoader`: pide a Cloudinary el ancho justo con `f_auto` y `q_auto`; deja igual una URL que no es de Cloudinary | U |
| SH-02 | `middleware`: ruta privada sin sesión redirige a `/login?next=…`; con sesión sigue y lleva CSP; cada respuesta trae un nonce distinto y se lo pasa a Next | U |

### 2.2 Componentes

| ID | Caso | Tipo |
|---|---|:-:|
| FC-01 | `Field`: asocia la etiqueta, `aria-invalid` y `aria-describedby` con el error | C |
| FC-02 | `Modal` / `ConfirmDialog`: cierra con Esc, atrapa el foco, llama a `onConfirm` y deja `inert` el resto de la página (menos los avisos) mientras está abierto | C |
| FC-03 | `ContentLanguageToggle`: muestra ES/EN solo si hay dos idiomas, y un aviso si el contenido está en otro idioma | C |
| FC-04 | `LanguageSwitcher`: escribe la cookie y llama a `updatePreferences` solo con sesión | C |
| FC-05 | `ProtectedRoute` / `AdminGuard`: redirigen sin sesión o sin rol | C |
| FC-06 | Formularios de login y registro: validan antes de enviar y muestran el error del backend | C |
| FC-07 | `GestorIniciativa`: agregar combatientes en grupo (numerados), tirar iniciativa y vaciar con confirmación | C |
| FC-08 | Estados de `useAsync`: carga, error con reintento, recarga al cambiar el idioma y dato inicial del servidor sin repetir la primera carga | C |

### 2.3 E2E

| ID | Escenario | Tipo |
|---|---|:-:|
| E-01 | **Flujo completo:** A se registra, inicia sesión y ve su perfil. Crea una campaña y copia el código. B se registra y se une con el código. Los dos ven la campaña. B no ve los controles del director. A crea un personaje para B, registra XP y archiva la campaña. B ve la campaña archivada | E |
| E-02 | Permisos: B intenta abrir `/admin` y editar la campaña desde la API con su sesión | E |
| E-03 | Rutas privadas sin sesión redirigen a `/login?next=…` y vuelven a la página después del login | E |
| E-04 | Errores: login inválido, registro con email repetido, código de invitación inexistente | E |
| E-05 | Idioma: cambiar a EN, recargar (persiste), iniciar sesión en otro contexto (adopta el idioma del perfil) | E |
| E-06 | Compendio: buscar una dote por su nombre en inglés con la UI en español, filtrar reglas por apartado y alternar ES/EN en una ficha | E |
| E-07 | Gestor de iniciativa: agregar, tirar, avanzar turnos y derribar | E |
| E-08 | Contenido casero: crear una regla con las dos pestañas, habilitarla en la campaña y que el jugador la vea | E |
| E-09 | Responsive (`@mobile`): menú móvil, navegación y formulario de campaña en Pixel 7 | E |
| E-10 | Accesibilidad: axe (WCAG 2.2 AA) en 16 vistas: las 8 públicas, `/legal`, `/legal/privacidad`, `/legal/propiedad-intelectual`, `/campanas`, `/perfil`, `/reglas-caseras`, el formulario de campaña abierto y el detalle de una campaña. Espera a que terminen las animaciones antes de analizar | E |
| LG-03 | Los documentos legales se abren desde el pie, muestran el aviso de borrador y el de Paizo; "Contacto" lleva a la sección; un documento inexistente da 404 | E |
| LG-04 | El registro no avanza sin aceptar los términos: error en la casilla (`aria-invalid`), enlaces en otra pestaña; al marcarla, se crea la cuenta | E |
| A11Y-01 | Teclado: el primer Tab ofrece "Saltar al contenido" y lleva al `main` | E |
| A11Y-02 | Teclado: login completo sin mouse | E |
| A11Y-03 | Teclado: modal con el foco atrapado, el fondo `inert`, Esc para cerrar y el foco de vuelta en el botón | E |
| A11Y-04 | Teclado: buscar un conjuro y abrir la ficha con Enter | E |
| E-11 | Consola sin errores durante E-01 | E |
| E-03b | Cerrar sesión invalida la sesión también en otro navegador | E |
| E-12 | Baja de cuenta: contraseña incorrecta, baja, redirección y login imposible después | E |
| SH-07 | La CSP no rompe nada: recorre 9 páginas con sesión, sin violaciones de CSP en la consola y sin `<script>` sin nonce; la navegación del lado del cliente funciona | E |
| SH-08 | El sitio no se puede embeber (`X-Frame-Options: DENY`, `frame-ancestors 'none'`) y no manda `X-Powered-By` | E |

## 3. Resultados

### 3.1 Corridas

| Fecha | Comando | Resultado |
|---|---|---|
| 2026-12-05 (Fase 2) | `npm test` / `npm run test:e2e` | ✅ Humo: 1 unitario y 3 E2E |
| 2026-12-05 (Fase 3) | `npm test` | ✅ **41 tests en 9 archivos, 0 fallos** |
| 2026-12-05 (Fase 3) | `npm run test:e2e` | ✅ **16 pasan, 3 fallos esperados (hallazgos), 1 omitido** (E-09 solo corre en el proyecto mobile) |
| 2026-12-05 (Fase 3) | `lint` / `typecheck` | ✅ Sin errores |
| 2026-12-05 (Fase 4) | `npm test` | ✅ **49 tests en 10 archivos, 0 fallos** |
| 2026-12-05 (Fase 4) | `npm run test:e2e` | ✅ **21 pasan (E-10 como fallo esperado por F2), 1 omitido** (E-09 solo corre en el proyecto mobile) |
| 2026-12-05 (Fase 4) | `lint` / `typecheck` / `build` | ✅ Sin errores |
| 2026-12-05 (Fase 5) | `npm test` | ✅ **57 tests en 12 archivos, 0 fallos** |
| 2026-12-05 (Fase 5) | `npm run test:e2e` | ✅ **23 pasan (E-10 como fallo esperado por F2), 1 omitido**. Corrido dos veces: con el jar previo y con el de Spring Boot 3.5.16 |
| 2026-12-05 (Fase 5) | `lint` / `typecheck` / `build` | ✅ Sin errores. El primer `build` después de forzar `postcss` 8.5 falló al resolver los archivos de `next/font`; los dos siguientes pasaron sin cambios de código (caché de Turbopack) |
| 2026-12-05 (Fase 6) | `npm test` | ✅ **62 tests en 13 archivos, 0 fallos** |
| 2026-12-05 (Fase 6) | `npm run test:e2e` | ✅ **27 pasan, 1 omitido** (E-09 solo corre en el proyecto mobile). **Ya no hay fallos esperados:** E-10 pasa con 0 violaciones |
| 2026-12-05 (Fase 6) | `lint` / `typecheck` / `build` | ✅ Sin errores |
| 2026-12-05 (Fase 6) | Lighthouse (móvil y escritorio, 4 páginas) | ✅ 100 en las cuatro categorías en las 8 mediciones. Antes y después en [`rendimiento-accesibilidad.md`](rendimiento-accesibilidad.md) |
| 2026-12-05 (Fase 7) | `npm test` | ✅ **76 tests en 14 archivos, 0 fallos** |
| 2026-12-05 (Fase 7) | `npm run test:e2e` | ✅ **29 pasan, 1 omitido** (E-09 solo en mobile). E-10 sin violaciones en 16 vistas |
| 2026-12-05 (Fase 7) | `lint` / `typecheck` / `build` | ✅ Sin errores |
| 2026-12-05 (Fase 8) | `npm test` | ✅ **77 tests en 14 archivos, 0 fallos** |
| 2026-12-05 (Fase 8) | `npm run test:e2e` | ✅ **29 pasan, 1 omitido** (E-09 solo en mobile), con `output: "standalone"` y `outputFileTracingIncludes` en `next.config.ts` |
| 2026-12-05 (Fase 8) | `lint` / `typecheck` / `docker build` | ✅ Sin errores. La imagen standalone (361 MB) incluye `content/legal`; probada detrás de Caddy (ver `GoblinMaster/docs/despliegue.md` §12) |
| 2026-12-05 (Fase 5) | `npm audit` | ✅ **0 vulnerabilidades** (antes: 1 alta y 7 moderadas) |

| Archivo | Casos |
|---|---|
| `lib/validation.test.ts` | FU-01 |
| `lib/errors.test.ts` | FU-02 |
| `store/useAuthStore.test.ts` | FU-03 |
| `hooks/useAsync.test.tsx` | FC-08 |
| `store/useIniciativaStore.test.ts` | FU-04 |
| `i18n/client.test.ts` | FU-05 |
| `components/ui/ui.test.tsx` | FC-01, FC-02 |
| `components/content/ContentLanguageToggle.test.tsx` | FC-03 |
| `components/layout/LanguageSwitcher.test.tsx` | FC-04 |
| `components/ProtectedRoute.test.tsx` | FC-05 |
| `lib/csp.test.ts` | SH-01 |
| `lib/cloudinaryLoader.test.ts` | PF-01 |
| `lib/legalMarkdown.test.tsx` | LG-01, LG-02 |
| `middleware.test.ts` | SH-02, LG-05 (entorno `node`) |
| `e2e/auth.spec.ts` | E-03, E-03b, E-04, E-12 |
| `e2e/flujo-campana.spec.ts` | E-01, E-02, E-11 |
| `e2e/contenido.spec.ts` | E-05, E-06, E-07, E-08 |
| `e2e/mobile-a11y.spec.ts` | E-09, E-10 |
| `e2e/seguridad.spec.ts` | SH-07, SH-08 |
| `e2e/teclado.spec.ts` | A11Y-01..04 |
| `e2e/legal.spec.ts` | LG-03, LG-04 |

**Cobertura de Vitest:** 14,0 % de líneas y 11,5 % de ramas en la Fase 3; 13,9 % y 11,1 % en la Fase 4 (sumó código nuevo de páginas, que se prueba con E2E); 15,0 % y 11,7 % en la Fase 5; 15,3 % y 11,9 % en la Fase 6. Es baja a propósito: las páginas y los paneles se prueban con E2E, que Vitest no mide. Los unitarios cubren la lógica compartida (validación, errores, stores, idioma) y los componentes base.

### 3.2 Fallos reales encontrados

Estado después de la Fase 4: **F9, F7 y F8 corregidos**. Después de la Fase 6: **F2 corregido**. Al sumar a E-10 el formulario y el detalle de campaña aparecieron dos problemas más, también corregidos: el `input` de la portada sin etiqueta y el salto de `h1` a `h3` en los paneles de la campaña.

| Escenario | Hallazgo | Sev. | Qué pasaba |
|---|---|:-:|---|
| E-09 | **F9: el menú móvil no se ve** | Alto | Al tocar "Abrir menú" el ícono pasa a ✕, pero el panel mide **1 px de alto**: en el celular no se puede navegar con el menú. El `backdrop-blur` del `<header>` lo vuelve el contenedor del panel `fixed inset-x-0 top-16 bottom-0`, que entonces se calcula contra los 64 px del header. Se reprodujo con una captura en Pixel 7 |
| E-05 | **F7: el idioma del perfil no se aplica al iniciar sesión** | Medio | En un navegador nuevo, el login escribe la cookie con el idioma del perfil (`NEXT_LOCALE=en`), pero la pantalla sigue en español hasta recargar. El `router.refresh()` de `AuthHydration` compite con el `router.replace()` del login |
| E-10 | **F2: contraste** | Medio | axe (WCAG 2.2 AA) marca 10 elementos en `/`, `/dotes`, `/reglas` y `/reglas-caseras`: `ink-faint #6c725f` sobre `#ede8d3` da **4,05:1** (y 3,97:1 sobre `#f1e5c5`), y `vellum` sobre `brass #a8822f` da **3,37:1**. El mínimo es 4,5:1 |
| E-10 | **F8: control sin etiqueta** | Medio | En `/perfil`, el `<input type="file">` del avatar (`sr-only`, `tabindex=-1`) no tiene etiqueta (axe `label`, crítico) |

Sin hallazgos en `/conjuros`, la ficha de un conjuro, `/iniciativa`, `/login`, `/register` y `/campanas`.

**Lo que funcionó** sin problemas:
- el flujo completo de dos usuarios (registro, campaña, invitación, personaje, XP y archivado);
- los permisos del jugador, tanto en la UI como llamando a la API con su token (403);
- la redirección al login con vuelta a la página;
- los mensajes de error;
- la búsqueda en inglés con la UI en español;
- los filtros de reglas;
- el botón ES/EN;
- la persistencia del idioma;
- el gestor de iniciativa;
- el contenido casero bilingüe habilitado en una campaña.

Tampoco hubo errores de consola durante E-01 (E-11).

### 3.3 No automatizado

| Caso | Motivo |
|---|---|
| FC-06 (formularios de login y registro) | Se cubre con E2E (E-04 y E-04b) contra el backend real, en lugar de un test de componente con mocks |
| FC-07 (`GestorIniciativa`) | Se cubre con FU-04 (store) y E-07 (E2E) |
