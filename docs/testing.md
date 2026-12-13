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

`playwright.config.ts` levanta tres servidores, o reutiliza los que ya estén levantados:

| Servicio | Puerto | Detalle |
|---|---|---|
| Backend | 8081 (o `E2E_API_PORT`) | El jar de `../GoblinMaster/target`, sobre la base **`gm_test`**, separada de la de desarrollo. Si otro programa ocupa el 8081, Playwright lo tomaría por el backend (`reuseExistingServer`): corré con `E2E_API_PORT=8082 npm run test:e2e` |
| Frontend | 3001 | Compilado en `.next-e2e`, para no pisar el build ni el servidor de desarrollo |
| Servicio de imágenes | 3101 (o `E2E_IMAGES_PORT`) | `../GoblinMaster/image-service` compilado (`npm run build && npm start`; hace falta `npm install` ahí una vez), con una carpeta temporal propia (`goblinmaster-e2e-images` en la carpeta temporal del sistema) y secretos de prueba. No comparte nada con el de desarrollo (3100) |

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
| RT-05..06 | `lib/routes` y `middleware`: la campaña de una herramienta va solo como `?campana=` (nunca un token); las herramientas y sus ventanas (`/ventana/*`) son públicas, pero con `?campana=` piden sesión | U |
| CB-01..02 | Canal del combate entre ventanas (`BroadcastChannel`): publica los cambios propios, aplica los ajenos sin volver a publicarlos, ignora otros combates y responde el saludo de una ventana nueva | U |
| CB-03..07 | Combate de campaña: conversión con el formato del backend (y acotado de valores), carga y guardado agrupado con la versión, 409 que recarga el del backend, "Empezar de cero", sin guardado si está archivada, 403 como prohibido | U |
| CB-08 | Combate sin campaña: se restaura de `sessionStorage` (no de `localStorage`) y se borra al cerrar sesión | U |
| RT-07 | `lib/routes`: la ficha de un personaje cuelga de su campaña y queda bajo un prefijo privado | U |
| NT-01..03 | `lib/characters/noteVisibility`: el director no ofrece las visibilidades de jugadores y solo comparte "con el jugador" si el PJ tiene uno; el jugador elige entre las cuatro suyas; se propone la más reservada | U |
| CS-F1..F2 | `AttributesPanel`: valores por tipo (número, sí/no), distintivo de los secretos, sin botones sin permiso ni con la campaña archivada | U |
| CS-F3..F4 | `NotesPanel`: el director solo ve las opciones que le corresponden y puede borrar lo que lee sin editarlo; un jugador escribe una nota personal por defecto y aparece arriba | U |
| WS-01..04 | `useWorkspaceStore`: varias ventanas (una por herramienta y contexto), reabrir trae adelante, enfocar, minimizar y restaurar sin perder la posición, límites de pantalla y de la barra, disposición en `localStorage` y cierre de las ventanas de campañas al cerrar sesión | U |
| SS-01..03 | Sesión entre ventanas: el logout avisa a las otras y borra combates y ventanas de campañas; un aviso de otra ventana cierra la sesión sin llamar al backend; un 401 avisa aunque `gm_auth` ya no exista | U |
| RT-01..04 | `lib/routes`: cada redirección vieja apunta a una página que existe y no encadena; ninguna ruta vieja conserva su página; las rutas de la navegación tienen página; el contenido casero es privado y la biblioteca, las herramientas y el inicio no (middleware) | U |
| SH-01 | `lib/csp`: en producción los scripts solo corren con el nonce (`'strict-dynamic'`, sin `unsafe-eval` ni `unsafe-inline`); `frame-ancestors`, `object-src` y `connect-src` cerrados; imágenes de Cloudinary y `blob:`; en desarrollo suma `unsafe-eval` y `ws:`; nonce de 128 bits distinto en cada llamada | U |
| LG-01 | `parseLegalMarkdown`: títulos con id estable, `[COMPLETAR]` resaltado, notas `[!REVISAR]`, tablas, listas y bloques literales; no genera HTML ni enlaces `javascript:` | U |
| LG-02 | Los documentos legales existen, tienen versión y nombre en los dos idiomas, sus enlaces internos llevan a páginas reales (incluida `/acerca`), la versión coincide con `app.legal.terms-version` del backend y el aviso de la Community Use Policy de Paizo está textual (documento y pie). `licencias` tiene la OGL completa y la sección 15 entre sus marcas, con más de 250 entradas (OGL, *Core Rulebook* y Foundry), y las marcas no se ven en la página | U |
| LG-05 | `middleware`: un `/legal/<slug>` inexistente se reescribe a una ruta 404; los existentes siguen | U |
| TF-01..05 | Tesorería, `lib/treasury/coins`: decimales por moneda (coma o punto, ceros finales), rechazo de signos y separadores de miles, cantidad válida, equivalente en oro exacto con BigInt (10¹⁵ PT + 1 PC sin perder el cobre) y monedas de mayor a menor | U |
| TF-17..18 | Tesorería, robos: el modo `THEFT` solo para el director y en personajes con monedas; destinos con los PNJ primero; el pedido con o sin tirada (incompleta o fuera de rango, sin pedido) | U |
| TF-10..16 | Tesorería, `lib/treasury/operations`: qué operaciones ofrece cada monedero según el rol (jugador, director, fondos con aportes y retiros), nada en una campaña archivada o un monedero congelado, y el origen y destino de cada pedido como los espera el backend | U |
| PF-01 | `cloudinaryLoader`: pide a Cloudinary el ancho justo con `f_auto` y `q_auto`; deja igual una URL que no es de Cloudinary | U |
| IF-01 | `mediaLoader`: elige `thumb` (≤ 300 px), `standard` (≤ 1200) o `large` según el ancho pedido | U |
| IF-02 | `mediaLoader`: conserva `exp`, `kid` y `sig` de las URL firmadas; `mediaBase` saca la variante | U |
| IF-03 | `mediaLoader`: Cloudinary sigue con su loader; `/public` y `blob:` quedan iguales | U |
| IF-04 | `mediaLoader`: no toma como propias rutas con un id inválido, una variante desconocida, otro dominio o `..` | U |
| IF-07 | `lib/errors`: el 503 muestra el mensaje del backend (qué servicio falta) o uno genérico | U |
| IF-08 | `imageUpload`: `accept` sin SVG ni GIF; rechaza SVG, GIF, doble extensión y más de 5 MB en el cliente | U |
| IF-09 | `imageUpload`: informa el progreso (50 %, 100 %) y devuelve la URL | U |
| IF-10 | `imageUpload`: un archivo inválido no llega al servidor; sin URL en la respuesta, error | U |
| SH-02 | `middleware`: ruta privada sin sesión redirige a `/login?next=…`; con sesión sigue y lleva CSP; cada respuesta trae un nonce distinto y se lo pasa a Next | U |
| AD-01 | `adPlacementFor`: anuncios en las listas y fichas del compendio y en iniciativa y tiradas; ninguno en `/`, índices, contenido casero, campañas, perfil, login, registro, legales, `/acerca`, ventanas ni en una herramienta con `?campana=` | U |
| AD-02 | Configuración de AdSense: apagada sin variable o con un ID inválido; con un `ca-pub-` válido da el editor para `ads.txt` y descarta un ID de bloque que no sea numérico | U |
| AD-03 | `AdSlot`: sin configuración no renderiza nada ni pide anuncios; en el compendio muestra el `aside` "Publicidad" con el bloque, 280 px reservados y un solo pedido; no aparece en otra ubicación ni con `?campana=` | C |
| AD-04 | `ads.txt`: 404 sin AdSense; con AdSense, la línea `google.com, pub-…, DIRECT, f08c47fec0942fa0` | U |
| AD-05 | `robots.txt` deja afuera lo privado y enlaza el sitemap; el sitemap lista las páginas públicas, `/acerca`, `/legal/licencias` y las fichas del compendio, y sale igual si el backend no responde | U |
| AD-06 | `buildCsp` con anuncios: conserva el nonce, `'strict-dynamic'`, `frame-ancestors` y `object-src`, y suma los dominios de Google en `frame-src` y `connect-src` e imágenes `https:`; sin anuncios, ningún dominio de Google | U |

### 2.2 Componentes

| ID | Caso | Tipo |
|---|---|:-:|
| FC-01 | `Field`: asocia la etiqueta, `aria-invalid` y `aria-describedby` con el error | C |
| FC-02 | `Modal` / `ConfirmDialog`: cierra con Esc, atrapa el foco, llama a `onConfirm` y deja `inert` el resto de la página (menos los avisos) mientras está abierto | C |
| FC-03 | `ContentLanguageToggle`: muestra ES/EN solo si hay dos idiomas, y un aviso si el contenido está en otro idioma | C |
| FC-04 | `LanguageSwitcher`: escribe la cookie y llama a `updatePreferences` solo con sesión | C |
| IF-05 | `AppImage`: una imagen propia chica pide la variante `thumb`, con la firma; ninguna fuente del `srcset` pide `standard` | C |
| IF-06 | `AppImage`: si la imagen no carga muestra el reemplazo (la inicial o el logo) y vuelve a intentar si cambia la URL | C |
| IF-11 | `UploadProgress`: oculto sin subida; barra con `aria-valuenow` y el porcentaje; al 100 %, "Procesando la imagen…" | C |
| FC-05 | `ProtectedRoute` / `AdminGuard`: redirigen sin sesión o sin rol | C |
| FC-05b | Etapa 5: `ProtectedRoute` conserva la query (`?campana=`, pestañas) en el `next` del login | C |
| FC-06 | Formularios de login y registro: validan antes de enviar y muestran el error del backend | C |
| FC-07 | `GestorIniciativa`: agregar combatientes en grupo (numerados), tirar iniciativa y vaciar con confirmación | C |
| NV-01..05 | `NavBar`: sin sesión no aparecen Mis campañas ni Contenido casero; con sesión el orden es Inicio · Mis campañas · Herramientas · Biblioteca; el desplegable abre y cierra con Escape devolviendo el foco; el grupo se marca activo según la ruta; el menú móvil tiene las mismas secciones | C |
| DS-01..03 | `Dashboard`: sin sesión muestra la portada; con sesión, las recientes y las activas antes que las herramientas, con el acceso a Participantes; estado vacío | C |
| WS-05..07 | `FloatingWindow`: diálogo no modal con nombre; abrir en otra ventana, minimizar (oculta sin desmontar) y cerrar; mover con las flechas y redimensionar con Mayús + flechas; tocarla la pasa adelante | C |
| FC-08 | Estados de `useAsync`: carga, error con reintento, recarga al cambiar el idioma y dato inicial del servidor sin repetir la primera carga | C |
| WS-08 | Etapa 5: dejar una campaña cierra solo sus ventanas flotantes | U |
| WS-09..10 | Etapa 5: si la sesión anterior no se cerró y entra otro usuario (o nadie), se borran las ventanas de campaña, el combate y las tiradas locales del anterior; el mismo usuario las conserva. En `localStorage` queda solo el id del último usuario (`gm:sesion:usuario`), nunca el token | U |
| SC-01 | Etapa 5: el canal `gm:sesion` entrega `login`, `logout` y `locale` (cambio de idioma en las otras ventanas) e ignora lo demás | U |
| NV-03 | Etapa 5: el link a Tiradas ya no lleva "Pronto" | C |
| DT-01..05 | Gestor de tiradas (Etapa 4): `RollCard` (total, dados descartados tachados, modificadores con nombre, distintivos), PNJ oculto anónimo y grupal por objetivo; `RollForm` y `GroupRollForm` arman el cuerpo del pedido (dados rápidos, modificadores, personaje, secreta solo para el director, objetivos con sus modificadores); utilidades e historial local (máximo 50, se vacía) | C |
| TF-20..25 | Tesorería: `CoinDisplay` muestra las monedas sin normalizar (y `gp`/`sp` en inglés); `TreasuryPanel` según el rol (saldo ajeno privado, sin acciones ni configuración para el jugador; solo lectura con la campaña archivada); `MovementDialog` confirma solo con la vista previa del servidor, reintenta con la misma `Idempotency-Key` y no deja confirmar si la vista previa falla | C |
| TF-26..28 | Robos: `TheftDialog` sin tirada roba en secreto hacia el PNJ elegido; con tirada muestra si el jugador se percata y ofrece concretar o frustrar (frustrar no llama a la API); el historial marca "Oculto al jugador", la tirada y "Revelar" | C |
| TF-30..35 | Tiempo real, `useTreasuryStream`: lee los eventos y decide qué monedero recargar; junta los eventos seguidos en una tanda; al reconectar pide todo (`resync`); si el servidor rechaza la conexión, consulta y reintenta cada 30 s; al desmontar cierra; sin `EventSource`, consulta cada 30 s | U |
| TF-36 | El historial recarga la primera página con un evento sin perder lo cargado con "Ver más" ni repetir movimientos | C |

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
| E-10 | Accesibilidad: axe (WCAG 2.2 AA) en 22 vistas: las 16 públicas (inicio, biblioteca, herramientas, fichas, D&D, login, registro y legales), y con sesión el dashboard, `/campanas`, `/perfil`, `/biblioteca/contenido-casero`, el formulario de campaña abierto y el detalle de una campaña. Espera a que terminen las animaciones antes de analizar | E |
| LG-03 | Los documentos legales se abren desde el pie, muestran el aviso de borrador y el de Paizo; "Contacto" lleva a la sección; "Licencias y créditos" (desde otro documento legal) muestra la sección 15 y "Acerca de" su página; sin AdSense no hay anuncios ni "Preferencias de privacidad"; un documento inexistente da 404 | E |
| LG-04 | El registro no avanza sin aceptar los términos: error en la casilla (`aria-invalid`), enlaces en otra pestaña; al marcarla, se crea la cuenta | E |
| A11Y-01 | Teclado: el primer Tab ofrece "Saltar al contenido" y lleva al `main` | E |
| A11Y-02 | Teclado: login completo sin mouse | E |
| A11Y-03 | Teclado: modal con el foco atrapado, el fondo `inert`, Esc para cerrar y el foco de vuelta en el botón | E |
| A11Y-04 | Teclado: buscar un conjuro y abrir la ficha con Enter | E |
| E-11 | Consola sin errores durante E-01 | E |
| E-03b | Cerrar sesión invalida la sesión también en otro navegador | E |
| E-12 | Baja de cuenta: contraseña incorrecta, baja, redirección y login imposible después | E |
| RF1-01 | Dashboard: después del registro se llega a `/`, la campaña creada aparece en "Campañas activas" y, al abrirla, en "Seguí donde quedaste"; "Participantes" abre `?tab=jugadores` | E |
| RF1-02 | "Mis campañas": pestañas Activas / Archivadas con sus totales | E |
| RF1-03 | Las rutas viejas (`/conjuros/885`, `/reglas-caseras`, `/iniciativa`, `/spells/885`, `/dashboard`…) responden 308 directo a la nueva | E |
| RF1-04 | Desplegables de la barra con el teclado: Enter abre, Tab entra, Escape cierra y devuelve el foco, y al navegar se cierran | E |
| RF1-05 | D&D, Otros sistemas y el gestor de tiradas responden 200 con el aviso "Próximamente" | E |
| RF2-01 | Dos ventanas flotantes: arrastrar, redimensionar, pasar adelante, minimizar y restaurar; siguen abiertas, en el mismo lugar y con el mismo combate al navegar y al recargar | E |
| RF2-02 | Ventana independiente (`/ventana/iniciativa`, sin barra): comparte el combate en las dos direcciones y sigue funcionando al cerrar la principal | E |
| RF2-03 | Combate de campaña: se guarda, otro navegador lo abre por `/ventana/...?campana=` (pasando por el login), "Empezar de cero" lo borra y el primer navegador, con la versión vieja, recibe 409 y carga el del backend | E |
| RF2-04 | Un jugador no ve las herramientas de la campaña ni puede usar su combate aunque abra la URL; la API le da 403 sin filtrar datos | E |
| RF2-05 | Cerrar sesión en una ventana la cierra en las otras sin recargar (y cierra las flotantes de la campaña); axe sin violaciones con una ventana flotante abierta y en `/ventana/iniciativa` | E |
| RF3-01 | Director y jugador en dos navegadores: el PNJ entra oculto (el jugador no lo ve ni abriendo su URL), el jugador crea su PJ sin elegir dueño, el director muestra el PNJ y el jugador lo ve sin poder editarlo | E |
| RF3-02 | El jugador suma un atributo y una nota personal; el director suma un atributo secreto y una nota privada y no ve la personal; el jugador no recibe el secreto ni la nota del director (tampoco en la API); axe sin violaciones en la ficha, como director y como jugador | E |
| RF4-01 | Sin sesión: tirada con dado rápido y modificador; la ventana independiente y la flotante comparten el historial y lo que tira cada una aparece en las otras | E |
| RF4-02 | Director y jugador: el jugador ve "Herramientas de la campaña" solo con tiradas; el director tira una secreta, una pública y una grupal (atributo, modificador propio y nombre libre); el jugador ve la pública y la grupal con el PNJ oculto anónimo, nunca la secreta ni las opciones del director (tampoco en la API); la tirada del jugador le llega al director con el refresco; axe sin violaciones | E |
| RF4-03 | Fórmula inválida: el mensaje del servidor con la posición, y no se tira | E |
| RF5-01 | Etapa 5, partida completa: director y jugador en contextos separados; PJ, PNJ oculto con atributo secreto, nota privada y personal; combate en una ventana independiente; tirada secreta y pública desde la ventana flotante (con la ronda); el jugador no ve la secreta, la nota privada ni el PNJ; al archivar todo queda de solo lectura (también el 409 por API); axe en las dos vistas | E |
| RF5-02 | Rutas independientes sin sesión piden login con `next`; un usuario ajeno con `?campana=`, la URL de la campaña o la de la ficha no ve el nombre de la campaña ni del PNJ; axe | E |
| RF5-03 | La sesión vence sin cerrarse y entra otra persona en el mismo navegador: no ve las ventanas de campaña ni el nombre de la campaña del anterior | E |
| RF5-04 | Código nuevo (el viejo deja de servir), quitar a un jugador (pierde el acceso y su gestor de tiradas también), dejar la campaña cierra sus ventanas flotantes, archivar y reactivar desde la interfaz; axe | E |
| RF5-05 | Compatibilidad de la biblioteca: listas y fichas de dotes, reglas y conjuros, y conjuros por clase | E |
| TE-01 | Tesorería: ingreso de 175,5 PO desde la interfaz → 175 PO y 5 PP; la jugadora lo ve en vivo, sin recargar, con el detalle y el equivalente en oro | E |
| TE-02 | La jugadora aporta 7 PC al fondo del grupo (paga con vuelto) y el director lo ve en vivo | E |
| TE-03 | Robo oculto con Percepción 12 contra CD 18: el director lo ve marcado con la tirada; la jugadora ve bajar su saldo en vivo, sin el movimiento ni el nombre del PNJ; el director lo revela y le aparece solo, como "Alguien desconocido" y sin la tirada; axe sobre el diálogo del robo | E |
| TE-04 | La jugadora se percata (17 ≥ 15): "Frustrar" no registra nada; "Concretar" registra un robo que la jugadora ve en vivo | E |
| TE-05 | La tesorería en un teléfono (390 px y Pixel 7): axe sin violaciones en la pestaña y el diálogo; el jugador no tiene ajustes ni robos | E |
| SH-07 | La CSP no rompe nada: recorre 12 páginas con sesión, sin violaciones de CSP en la consola y sin `<script>` sin nonce; la navegación del lado del cliente funciona | E |
| SH-08 | El sitio no se puede embeber (`X-Frame-Options: DENY`, `frame-ancestors 'none'`) y no manda `X-Powered-By` | E |
| IE-01 | Foto de perfil: se sube, se ve en el perfil (variante `thumb`) y en la barra, `/media` responde WebP con `nosniff`, sigue después de recargar; axe | E |
| IE-02 | Portada elegida al crear la campaña (vista previa local), se ve en la cabecera y en la tarjeta | E |
| IE-03 | Imagen de un PNJ oculto: el director la ve con URL firmada (`kid`, `sig`); sin firma o con la firma alterada, 404; el UUID no aparece ni en la API ni en la página del jugador; al mostrarlo, el jugador la ve | E |
| IE-04 | Rechazos: SVG con extensión `.png` (lo frena el backend), PNG de 8 × 8 (lo frena el servicio), con su mensaje; un `.svg` ni se envía | E |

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
| 2026-12-05 (Fase 9, final) | `npm run test:coverage` | ✅ **77 tests en 14 archivos, 0 fallos**; 19,4 % de líneas y 14,9 % de ramas |
| 2026-12-05 (Fase 9, final) | `npm run test:e2e` | ✅ **29 pasan, 1 omitido** (E-09 solo en mobile), E-10 sin violaciones |
| 2026-12-05 (Fase 9, final) | `lint` / `typecheck` / `build` / `npm audit` / `docker build` | ✅ Sin errores; 0 vulnerabilidades. El Dockerfile ahora crea `public/` si no existe |
| 2026-12-05 (Fase 9, final) | Lighthouse (8 mediciones) | ✅ 100 · 100 · 100 · 100 en todas (ver `rendimiento-accesibilidad.md`) |
| 2026-12-05 (Fase 5) | `npm audit` | ✅ **0 vulnerabilidades** (antes: 1 alta y 7 moderadas) |
| 2026-12-08 (Reforma, Etapa 1) | `npm test` | ✅ **90 tests en 17 archivos, 0 fallos** (RT, NV y DS nuevos) |
| 2026-12-08 (Reforma, Etapa 1) | `npm run test:e2e` (con `E2E_API_PORT=8082`) | ✅ **34 pasan, 1 omitido** (E-09 solo en mobile), RF1-01..05 incluidos. La primera corrida falló en E-10 (contraste del total en las pestañas de `/campanas`) y RF1-02 (faltaba el espacio en "Activas (n)"): corregidos |
| 2026-12-08 (Reforma, Etapa 1) | `lint` / `typecheck` / `build` | ✅ Sin errores |
| 2026-12-08 (Reforma, Etapa 2) | `npm test` | ✅ **110 tests en 22 archivos, 0 fallos** (RT-05..06, CB, WS y SS nuevos) |
| 2026-12-08 (Reforma, Etapa 2) | `npm run test:e2e` (con `E2E_API_PORT=8082`) | ✅ **39 pasan, 1 omitido** (E-09 solo en mobile), RF2-01..05 incluidos. La primera corrida de RF2-05 encontró un fallo real (ver 3.2), corregido |
| 2026-12-08 (Reforma, Etapa 2) | `lint` / `typecheck` / `build` | ✅ Sin errores. El build se corrió con `NEXT_DIST_DIR=.next-build`: con `next dev` levantado, compilar sobre la misma `.next` rompe el servidor de desarrollo |
| 2026-12-08 (Reforma, Etapa 3) | `npm test` | ✅ **118 tests en 24 archivos, 0 fallos** (RT-07, NT-01..03 y CS-F1..F4 nuevos) |
| 2026-12-08 (Reforma, Etapa 3) | `npm run test:e2e` (con `E2E_API_PORT=8082`) | ✅ **41 pasan, 1 omitido** (E-09 solo en mobile), RF3-01..02 incluidos |
| 2026-12-08 (Reforma, Etapa 3) | `lint` / `typecheck` / `build` | ✅ Sin errores. `.next-build` pasó a los `ignores` de ESLint: sin eso, el lint leía la salida del build |
| 2026-12-08 (Reforma, Etapa 4) | `npm test` | ✅ **123 tests en 25 archivos, 0 fallos** (DT-01..05 nuevos) |
| 2026-12-08 (Reforma, Etapa 4) | `npm run test:e2e` (con `E2E_API_PORT=8082`) | ✅ **44 pasan, 1 omitido** (E-09 solo en mobile), RF4-01..03 incluidos. RF1-05 y RF2-03..05 se adaptaron: ya no hay "Próximamente" en tiradas y los jugadores ven las herramientas de la campaña. La primera corrida encontró un fallo de axe real (ver 3.2), corregido |
| 2026-12-08 (Reforma, Etapa 4) | `lint` / `typecheck` / `build` | ✅ Sin errores |
| 2026-12-08 (Reforma, Etapa 5) | `npm test` | ✅ **128 tests en 26 archivos, 0 fallos** (WS-08..10, SC-01, FC-05b y NV-03 ampliado) |
| 2026-12-08 (Reforma, Etapa 5) | `npm run test:e2e` (con `E2E_API_PORT=8082`) | ✅ **49 pasan, 1 omitido** (E-09 solo en mobile), RF5-01..05 incluidos. La primera corrida tuvo 3 fallos del spec nuevo (no de la app), corregidos: PJ sin `userId`, notas sin abrir la pestaña, ventana que tapaba un botón y clic antes de la hidratación |
| 2026-12-08 (Reforma, Etapa 5) | `lint` / `typecheck` / `build` | ✅ Sin errores |
| 2026-12-08 (Reforma, Etapa 5, prueba manual) | Imagen de Cloudinary en `next dev` | ❌ → ✅ "missing loader prop": Turbopack en desarrollo no aplicaba `images.loaderFile`. Se agregó `CloudImage` (loader explícito) en los 5 usos; PF-01b en Vitest (129 tests) y comprobado en el navegador con `/campanas` y `/campanas/2` |
| 2026-12-10 (Tesorería, Etapa C) | `npm test` | ✅ **147 tests en 30 archivos, 0 fallos** (TF-01..05, TF-10..16 y TF-20..25 nuevos) |
| 2026-12-10 (Tesorería, Etapa C) | `lint` / `typecheck` / `build` | ✅ Sin errores (build con `NEXT_DIST_DIR=.next-build`) |
| 2026-12-10 (Tesorería, Etapa C, prueba manual) | Director y jugadora en el navegador; axe en el panel, el diálogo y la vista del monedero (390 px) | ✅ Sin violaciones. Se corrigió un detalle visto en la prueba: en la tarjeta de un fondo, el jugador solo veía "Más…" y ahora ve la acción ("Aportar al fondo") |
| 2026-12-10 (Tesorería, robos) | `npm test` / `lint` / `typecheck` / `build` | ✅ **152 tests en 30 archivos, 0 fallos** (TF-17..18 y TF-26..28 nuevos; TF-12 suma el robo) |
| 2026-12-10 (Tesorería, Etapa D) | `npm test` / `lint` / `typecheck` / `build` | ✅ **159 tests en 31 archivos, 0 fallos** (TF-30..36 nuevos) |
| 2026-12-10 (Tesorería, Etapa E) | `npm run test:e2e` | ✅ **55 pasan, 1 omitido** (E-09 solo en mobile), TE-01..05 incluidos (TE-05 en desktop y mobile). El primer intento no arrancó: el build de Next falló en las fuentes de Google (Google respondió URLs `/l/font?kit=…` que Turbopack no resuelve). Fue pasajero: el build siguiente compiló |
| 2026-12-10 (Licencias y anuncios) | `npm test` / `lint` / `typecheck` / `build` | ✅ **198 tests en 34 archivos, 0 fallos** (AD-01..06 nuevos, LG-02 ampliado) |
| 2026-12-10 (Licencias y anuncios) | `npm run test:e2e` | ✅ **55 pasan, 1 omitido** en la corrida final, después de dos arreglos: la navegación entre documentos legales (ver 3.2) y RF5-01, que a veces encontraba el aviso de campaña archivada dos veces (en la página y en la ventana flotante de tiradas, que sigue abierta): ahora lo busca en `#contenido`. **RF5-05 es intermitente** (falló 1 de cada 5 a 10 repeticiones, ver 3.2) |
| 2026-12-12 (Imágenes, Etapa 5) | `npm test` / `lint` / `typecheck` / `build` | ✅ **209 tests en 37 archivos, 0 fallos** (build con `NEXT_DIST_DIR=.next-build`) |
| 2026-12-12 (Imágenes, Etapa 5) | `npm run test:e2e` | ✅ **59 pasan, 1 omitido** (E-09 solo en mobile), IE-01..04 con el servicio de imágenes nuevo (calidad 80, large 1920 × 1920) |
| 2026-12-12 (Imágenes, Etapa 6) | `npm test` / `lint` / `typecheck` / `build` | ✅ **206 tests en 36 archivos, 0 fallos** (sale `cloudinaryLoader.test.ts`; IF-03 y PF-01b reescritos; CSP sin Cloudinary) |
| 2026-12-12 (Imágenes, Etapa 6) | `npm run test:e2e` | ✅ **59 pasan, 1 omitido**; `gm_test` quedó en V62 |

| Archivo | Casos |
|---|---|
| `lib/validation.test.ts` | FU-01 |
| `lib/errors.test.ts` | FU-02 |
| `store/useAuthStore.test.ts` | FU-03, WS-09..10 |
| `hooks/useAsync.test.tsx` | FC-08 |
| `store/useIniciativaStore.test.ts` | FU-04 |
| `i18n/client.test.ts` | FU-05 |
| `components/ui/ui.test.tsx` | FC-01, FC-02 |
| `components/content/ContentLanguageToggle.test.tsx` | FC-03 |
| `components/layout/LanguageSwitcher.test.tsx` | FC-04 |
| `components/ProtectedRoute.test.tsx` | FC-05 |
| `lib/csp.test.ts` | SH-01, AD-06 |
| `lib/cloudinaryLoader.test.ts` | PF-01 |
| `lib/legalMarkdown.test.tsx` | LG-01, LG-02 |
| `lib/ads/config.test.ts` | AD-01, AD-02 |
| `components/ads/AdSlot.test.tsx` | AD-03 |
| `app/seo.test.ts` | AD-04, AD-05 |
| `middleware.test.ts` | SH-02, LG-05 (entorno `node`) |
| `lib/routes.test.ts` | RT-01..03, RT-05, RT-07 |
| `lib/iniciativa/channel.test.ts` | CB-01..02 |
| `lib/iniciativa/campaignCombat.test.ts` | CB-03..08 |
| `lib/sessionSync.test.ts` | SS-01..03 |
| `store/useWorkspaceStore.test.ts` | WS-01..04, WS-08 |
| `components/workspace/FloatingWindow.test.tsx` | WS-05..07 |
| `lib/characters/noteVisibility.test.ts` | NT-01..03 |
| `components/characters/CharacterSheet.test.tsx` | CS-F1..F4 |
| `components/dice/Dice.test.tsx` | DT-01..05 |
| `lib/sessionChannel.test.ts` | SC-01 |
| `components/ui/AppImage.test.tsx` | PF-01b, IF-05..06 (`CloudImage` pasó a `AppImage` en la Etapa 3 de las imágenes) |
| `lib/mediaLoader.test.ts` | IF-01..04 |
| `lib/errors.test.ts` | IF-07 (además de FU-02) |
| `api/imageUpload.test.ts` | IF-08..10 |
| `components/ui/UploadProgress.test.tsx` | IF-11 |
| `e2e/imagenes.spec.ts` | IE-01..04 |
| `lib/treasury/coins.test.ts` | TF-01..05 |
| `lib/treasury/operations.test.ts` | TF-10..18 |
| `components/treasury/Treasury.test.tsx` | TF-20..28, TF-36 |
| `hooks/useTreasuryStream.test.tsx` | TF-30..35 |
| `e2e/navegacion.spec.ts` | RF1-01..05 |
| `e2e/ventanas.spec.ts` | RF2-01..05 |
| `e2e/personajes.spec.ts` | RF3-01..02 |
| `e2e/tiradas.spec.ts` | RF4-01..03 |
| `e2e/integracion.spec.ts` | RF5-01..05 |
| `e2e/tesoreria.spec.ts` | TE-01..05 |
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
| RF4-02 | **Etapa 4: nombre accesible distinto del texto visible** | Bajo | En la tirada grupal, el botón que despliega los modificadores de un objetivo mostraba "1 modificador" pero se llamaba "Modificadores de Centinela" (axe `label-content-name-mismatch`, WCAG 2.5.3). Ahora el nombre empieza con el texto visible y suma el objetivo en un texto solo para lectores de pantalla |
| LG-03 | **Navegar de un documento legal a otro no hacía nada** | Medio | Solo en el build de producción: un enlace con prefetch (los del pie) desde `/legal/<doc>` o `/legal` a otro documento pedía la página (200) pero no la mostraba. Sin prefetch funcionaba. Se corrigió con un `layout.tsx` y un `loading.tsx` propios en `src/app/legal/`. Existía desde la Fase 7: LG-03 solo navegaba desde el compendio |
| RF5-05 | **Un clic de la lista a la ficha a veces no navega** (abierto) | Bajo | Intermitente (1 de cada 5 a 10 repeticiones), solo en producción, en dotes y reglas. La traza muestra el pedido RSC de la ficha con 200 y la página que no cambia, con unos 20 prefetch de la lista en curso: el mismo síntoma que LG-03, pero un `loading.tsx` en `biblioteca/pathfinder` no lo corrigió. Pasa con los anuncios apagados y en código que esta tarea no tocó. Pendiente: probar con `prefetch={false}` en las tarjetas de la lista o con otra versión de Next |

**Etapa 2 de la reforma:** RF2-05 encontró que una ventana flotante (entonces en `z-[45]`) tapaba el menú de la cuenta y los desplegables de la barra, que viven dentro del header (`z-30`): con una ventana abierta arriba a la derecha no se podía cerrar sesión. Corregido: la capa de ventanas pasó a `z-[25]` (debajo del header y sus menús, encima del contenido) y las ventanas ya no pueden subir por encima de la barra.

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
