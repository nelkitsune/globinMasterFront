# Rendimiento, accesibilidad y UX

Informe de la Fase 6 de la auditoría (2026-12-05). Todos los números salen de corridas reales; se indica cómo repetirlas.

## 1. Cómo se midió

- **Lighthouse 13.7.0**, con el Chromium de Playwright, sobre el build de producción (`npm run build` + `next start`) en `http://localhost:3000`, contra el backend de desarrollo y la base `goblinmaster`.
  - Perfil **móvil** (el de Lighthouse por defecto: CPU ×4 más lenta y red 4G simulada) y perfil **escritorio** (`--preset=desktop`).
  - Páginas: inicio, `/conjuros`, la ficha de un conjuro (`/conjuros/885`) y `/campanas`, con sesión.
  - `/campanas` necesita sesión. Lighthouse borra las cookies antes de medir, así que no alcanza con pasarle la cookie: se abre Chromium con Playwright, se inicia sesión por la interfaz y Lighthouse mide en ese mismo navegador con `disableStorageReset`. En la primera corrida esto no estaba resuelto y Lighthouse había medido el login; esa medición se descartó.
  - Es **una corrida por página**: los valores varían unos puntos entre corridas. Las mejoras grandes (ficha en móvil, CLS) se explican por los cambios, no por la variación.
- **axe-core** (`@axe-core/playwright`) con las reglas WCAG 2.0, 2.1 y 2.2, niveles A y AA (E2E E-10).
- **Teclado:** E2E A11Y-01 a A11Y-04 (`e2e/teclado.spec.ts`).
- **Consultas SQL:** estadísticas de Hibernate en `QueryCountIT` del backend.

## 2. Lighthouse: antes y después

Puntajes: rendimiento · accesibilidad · buenas prácticas · SEO.

| Página | Antes | Después | LCP antes → después | CLS antes → después |
|---|:-:|:-:|:-:|:-:|
| Inicio (móvil) | 100 · 96 · 100 · 90 | **100 · 100 · 100 · 100** | 0,9 s → 1,0 s | 0 → 0 |
| `/conjuros` (móvil) | 99 · 100 · 100 · 90 | **100 · 100 · 100 · 100** | 0,9 s → 0,9 s | 0 → 0 |
| Ficha de conjuro (móvil) | **84** · 100 · 100 · 90 | **100 · 100 · 100 · 100** | **4,0 s → 1,0 s** | **0,103 → 0** |
| `/campanas` (móvil, con sesión) | 93 · 98 · 100 · 90 | **100 · 100 · 100 · 100** | 1,1 s → 1,2 s | **0,162 → 0** |
| Inicio (escritorio) | 100 · 96 · 100 · 90 | **100 · 100 · 100 · 100** | 0,3 s → 0,3 s | 0,001 → 0,001 |
| `/conjuros` (escritorio) | 100 · 100 · 100 · 90 | **100 · 100 · 100 · 100** | 0,3 s → 0,2 s | 0,032 → 0,001 |
| Ficha de conjuro (escritorio) | 99 · 100 · 100 · 90 | **100 · 100 · 100 · 100** | 1,0 s → 0,2 s | 0,02 → 0,001 |
| `/campanas` (escritorio, con sesión) | 100 · 98 · 100 · 90 | **100 · 100 · 100 · 100** | 0,3 s → 0,3 s | 0,001 → 0,001 |

El *Total Blocking Time* en móvil queda entre 30 y 80 ms (antes, entre 0 y 150 ms).

**Corrida final (Fase 9, 2026-12-05):** mismo procedimiento. Las 8 mediciones dan **100 · 100 · 100 · 100**. En móvil: LCP 1,0 s (inicio), 0,9 s (`/conjuros`), 0,8 s (ficha) y 1,2 s (`/campanas`); TBT entre 0 y 80 ms; CLS 0. En escritorio: LCP entre 0,2 y 0,3 s y CLS 0,001.

### Qué bajaba los puntajes y cómo se corrigió

| Problema | Dónde | Causa | Corrección |
|---|---|---|---|
| **LCP de 4 s en la ficha** | `/conjuros/[id]` en móvil | El texto llegaba recién después de descargar el JS, hidratar y pedir el conjuro desde el navegador | Las fichas de conjuros, dotes y reglas se renderizan en el servidor (ver 4.1) |
| **CLS de 0,10 a 0,16** | Ficha y `/campanas` | Mientras carga, el contenido es corto y el footer queda en pantalla; cuando llegan los datos, el footer baja | `main` con alto mínimo de la ventana menos el header: el footer arranca fuera de la vista |
| **SEO 90: sin meta descripción** | Todas | Next 15 manda los metadatos por *streaming* al final del HTML (después de `</head>`) salvo para una lista de bots. La descripción existía, pero fuera del `<head>` | `htmlLimitedBots: /.*/`: los metadatos van siempre en el `<head>` |
| **Contraste (F2)** | Inicio | `ink-faint` daba 3,97–4,06:1 sobre los fondos claros; el texto claro sobre `brass` (círculos de iniciativa), 3,37:1 | Ver 3.1 |
| **Orden de títulos** | `/campanas` sin campañas | El estado vacío usaba `h3` directamente debajo del `h1` | Ver 3.2 |

## 3. Accesibilidad

### 3.1 Contraste (F2)

Todos los colores se calcularon con la fórmula de WCAG antes de aplicarlos:

| Token | Antes | Después | Contraste peor caso |
|---|---|---|---|
| `ink-faint` | `#6c725f` (3,93:1 sobre `blood-soft`, 4,06:1 sobre `parchment`) | `#5f6551` | **4,77:1** (sobre `blood-soft`), 4,93:1 sobre `parchment`. Se sigue distinguiendo de `ink-soft`. Se excluye `line`, que es un color de bordes y nunca lleva texto encima |
| `brass-deep` | `#82631f` (4,46:1 sobre `brass-soft`: insignia "Casero" y avisos) | `#7a5d1c` | **4,91:1** sobre `brass-soft` |
| Texto claro sobre bronce | `vellum` sobre `brass`: 3,37:1 | `vellum` sobre `brass-deep` | **5,84:1** |

`brass` sigue en uso solo para elementos que no son texto (barras de vida, bordes, la línea bajo la portada).

### 3.2 Otros arreglos

| Hallazgo | Corrección |
|---|---|
| **Orden de títulos** | `EmptyState` usa `h2` por defecto (prop `headingLevel` para `h3` dentro de una sección). Los títulos de los paneles de la campaña (personajes y contenido casero) pasaron de `h3` a `h2`, porque cuelgan directo del `h1` de la campaña |
| **`input[type=file]` sin etiqueta en el formulario de campaña** | Encontrado al sumar el formulario a E-10 (el mismo problema que F8 en el perfil). Lleva `aria-label` |
| **F6: el modal no dejaba inerte el resto** | Con un modal abierto, todo lo demás del `body` queda `inert` (sin foco, sin clics, fuera del árbol de accesibilidad), menos los avisos (`data-modal-keep`), para que se sigan anunciando. Al cerrar se restaura solo lo que el modal cambió |
| **Portadas y avatares sin texto alternativo** | Se dejan con `alt=""` a propósito: son decorativos y el nombre de la campaña o del usuario está escrito al lado. Un `alt` con el nombre haría que el lector de pantalla lo lea dos veces |

### 3.3 Resultado de axe (E-10)

**0 violaciones** en 13 vistas:
- públicas: `/`, `/conjuros`, la ficha, `/dotes`, `/reglas`, `/iniciativa`, `/login` y `/register`;
- con sesión: `/campanas`, `/perfil`, `/reglas-caseras`, el formulario de campaña abierto y el detalle de una campaña.

E-10 ya no lleva `test.fail()`. Antes de cada análisis, el test espera a que no quede ninguna animación corriendo. Durante la entrada del modal o de un aviso, axe mide colores a medio mezclar y reporta un contraste falso; pasó en la primera corrida con el modal y con el aviso "Campaña creada".

### 3.4 Teclado

| Caso | Qué comprueba |
|---|---|
| A11Y-01 | El primer Tab cae en "Saltar al contenido" y, con Enter, el siguiente Tab ya está dentro de `main` |
| A11Y-02 | Login completo con el teclado (escribir, Tab, Enter) |
| A11Y-03 | Modal: se abre con Enter, el foco queda adentro durante 15 Tab y un Shift+Tab, el resto de la página está `inert`, Esc lo cierra y el foco vuelve al botón que lo abrió |
| A11Y-04 | Buscar un conjuro, llegar al resultado con Tab y abrir la ficha con Enter |

## 4. Rendimiento

### 4.1 Fichas renderizadas en el servidor

`/conjuros/[id]`, `/dotes/[id]` y `/reglas/[id]` tienen ahora dos partes:
- **`page.tsx` (servidor):** trae el dato con `serverGet` (`src/lib/serverApi.ts`), que le manda al backend el idioma y, si hay sesión, la cookie `gm_session`, porque el contenido casero solo lo ve su autor. Genera el `<title>` y la meta descripción con el nombre y el texto reales. React `cache` hace que la página y los metadatos compartan una sola petición.
- **`*View.tsx` (cliente):** la ficha interactiva de siempre (botón ES/EN y estados). Recibe el dato inicial y `useAsync` no repite esa primera carga.

Si la lectura del servidor falla o tarda más de 3 s, la página llega sin dato y el cliente lo carga como antes, con sus estados de error y "no encontrado". Nunca queda peor que antes.

### 4.2 Búsqueda de conjuros con tope (D4)

`GET /api/magic/spells` acepta `limit` (1 a 200) y siempre manda `X-Total-Count`. Con `limit`, primero van los nombres que empiezan con lo buscado, en cualquier idioma y sin importar acentos; dentro de cada grupo, el orden alfabético. Sin `limit`, la respuesta es la de antes: la administración sigue recibiendo la lista completa.

`/conjuros` pide 50 resultados y, si hay más, muestra "Se muestran 50 de N. Escribí más para afinar la búsqueda".

| Búsqueda | Antes | Después |
|---|---|---|
| `q=a` (1567 coincidencias) | 858 KB; 145 KB comprimido por Next; 1567 tarjetas en el DOM | **28 KB; 6 KB comprimido**; 50 tarjetas |
| `q=bola` | todas las coincidencias | 3 KB; "Bola de brea", "Bola de fuego"… primero |

La lista por clase (`/conjuros/clase/[id]`, hasta ~560 KB para el mago) no se cambió: la página filtra por nivel en el navegador y necesita la lista completa. A través del proxy llega comprimida. Si hiciera falta, el siguiente paso es pedirla por nivel.

### 4.3 Imágenes (F5)

Las portadas y los avatares se guardaban y se mostraban en su tamaño original, de hasta 5 MB, aunque se vieran a 32 px. Ahora usan `next/image` con un loader propio (`src/lib/cloudinaryLoader.ts`, `images.loaderFile` en `next.config.ts`):
- Cloudinary entrega cada imagen con el ancho justo (`w_<ancho>`), en AVIF o WebP según el navegador (`f_auto`) y con calidad automática (`q_auto`), desde su CDN;
- `next/image` arma el `srcset` y la carga diferida, y reserva el espacio.

No se usa el optimizador de Next, que gastaría CPU del servidor. La vista previa antes de subir una portada sigue con `<img>`, porque es una URL `blob:` local.

**Costo:** el JS compartido pasó de 176 kB a 181 kB por `next/image`.

**Actualización (2026-12-12):** las imágenes nuevas ya no van a Cloudinary sino al servicio propio (`image-service`). El loader pasó a ser `src/lib/mediaLoader.ts`, que pide la variante WebP según el ancho (`thumb` 300, `standard` 1200, `large` 1920) y delega en `cloudinaryLoader` solo las URL viejas que falten migrar. La medición de tamaños y calidad está en [`GoblinMaster/docs/arquitectura.md`](../../GoblinMaster/docs/arquitectura.md#64-variantes-y-medición).

### 4.4 Consultas SQL (D3)

`QueryCountIT` (backend) cuenta las sentencias con las estadísticas de Hibernate:
- el listado de campañas da la misma cantidad con 2 y con 8 campañas;
- la lista de miembros da la misma cantidad con 1 y con 7 jugadores.

**Prueba de control:** con `default_batch_fetch_size=1` (sin carga por lotes), la lista de miembros pasa de 6 a 12 consultas y el test falla. Es decir, el test detecta un N+1 real, y la configuración de la Fase 4 lo evita.

### 4.5 Capítulo de dotes del libro básico (2026-12-16)

Lighthouse 13.7.0 sobre el build de producción, con el mismo método de la sección 1:

| Página | Móvil (rendimiento · LCP) | Escritorio | Accesibilidad, buenas prácticas y SEO |
|---|---|---|---|
| `/biblioteca/pf1/dotes/introduccion` (Tabla 5-1, 176 filas enlazadas) | 99–100 · 1,1 s | 100 · 0,3 s | 100 |
| `/biblioteca/pf1/dotes/141` (Liderazgo, con 4 tablas) | 99 · 0,9 s | 100 · 0,3 s | 100 |

- La primera medición de la introducción dio 86 en móvil (LCP 4,1 s). Era el primer pedido después de arrancar el servidor: el primer byte tardó 200 ms en lugar de 15 ms. Las tres repeticiones dieron 99, 99 y 100, con el LCP en 1,08 s, igual que la introducción de habilidades.
- El HTML de la introducción pesa 58 KB comprimido (245 KB sin comprimir), porque la tabla llega entera renderizada en el servidor. No hace falta paginarla.

### 4.6 Capítulo de equipo del libro básico (2026-12-16)

Lighthouse 13.7.0 sobre el build de producción:

| Página | Móvil (rendimiento · LCP) | Escritorio | Accesibilidad, buenas prácticas y SEO |
|---|---|---|---|
| `/biblioteca/pf1/objetos/introduccion` (tablas 6-1 a 6-9; 279 filas en las de armas, armaduras y bienes) | 99 · 1,2 s | 100 · 0,3 s | 100 |
| `/biblioteca/pf1/objetos/1938` (bardas, con su tabla) | 98 · 1,0 s | 100 · 0,3 s | 100 |

- Es la página más pesada del Codex: 83 KB comprimida (413 KB sin comprimir). El costo está en hidratar las tablas en el teléfono (unos 110 ms de bloqueo en la CPU simulada), no en el servidor (20 ms hasta el primer byte).
- Una primera medición en móvil dio 91 (390 ms de bloqueo) porque otra tarea usaba la CPU de la máquina al mismo tiempo. Las repeticiones sin carga dieron 99 y 99.

### 4.7 Herramienta de fabricación (2026-12-22)

Lighthouse 13.7.0 sobre el build de producción:

| Página | Móvil (rendimiento · LCP) | Escritorio | Accesibilidad · buenas prácticas · SEO |
|---|---|---|---|
| `/herramientas/fabricacion` (asistente, primer paso) | 100 · 1,1 s | 100 · 0,3 s | 100 · 100 · 100 |
| `/herramientas/fabricacion/compartido#d=…` (un cálculo compartido) | 100 · 1,1 s | 100 · 0,3 s | 100 · 100 · 63 |

- El 63 de SEO de la página compartida es a propósito: lleva `noindex`, porque cada enlace es un cálculo de alguien y no una página del sitio. Es la única auditoría que falla (`is-crawlable`).
- Los cálculos los hace el servidor: el front pide la vista previa en cada paso, así que el costo en el teléfono es dibujar el resultado, no calcularlo.
- **axe:** los E2E de fabricación (FE-05..09 y FE-15..19) corren axe en cada asistente, en el resultado, en la pestaña de la campaña, en diseños y perfiles, y en la página compartida: sin violaciones.

## 5. Pendientes

| Prioridad | Pendiente |
|---|---|
| Recomendado | Pedir la lista de conjuros por clase y nivel si el contenido crece (hoy, ~560 KB sin comprimir para el mago) |
| Recomendado | Renderizar en el servidor también los listados públicos (`/dotes`, `/reglas`) para mejorar el SEO; hoy el LCP ya es bueno |
| Futuro | Medir con usuarios reales (Web Vitals de campo) una vez publicado |
