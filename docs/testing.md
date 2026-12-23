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
| AD-05 | `robots.txt` deja afuera lo privado y enlaza el sitemap; el sitemap lista las páginas públicas, `/acerca`, `/legal/licencias` y las fichas del compendio (las reglas, desde el Codex, sin las que reemplaza una habilidad; las habilidades y su introducción), y sale igual si el backend no responde | U |
| AD-06 | `buildCsp` con anuncios: conserva el nonce, `'strict-dynamic'`, `frame-ancestors` y `object-src`, y suma los dominios de Google en `frame-src` y `connect-src` e imágenes `https:`; sin anuncios, ningún dominio de Google | U |
| NL-01 | Cada tipo del Codex con ficha (`app/biblioteca/[edicion]/<tipo>/[id]`) tiene su `loading.tsx`: sin él vuelve RF5-05 (ver 3.2) | U |
| CF-01..12 | Codex, `lib/codex/filters`: filtros por edición (PF1 completo, las demás solo libros); query canónica (claves y valores ordenados, sin repetir); el texto admite comas; un cambio vuelve a la página 1; al cambiar de edición queda solo el texto y de tipo, texto y libros; valores fuera de las facetas, rangos y sí/no inválidos se marcan y no se mandan; traducción de la URL en español a los parámetros de la API; conteo de filtros activos | U |
| CD-01..03 | Ficha completa de la clase (`ClassDetails`): rasgos en el orden recibido con su tipo, su nivel y el distintivo si no están traducidos; familias bajo su sección con la aptitud principal, etiquetas y "Otras aptitudes" aparte; las dos tablas de familiares con la nota del cuervo | U |
| CD-04 | Secretos del maestro del saber (`LoremasterSecrets`): tabla con nombre, nivel + modificador, secreto como encabezado de fila, efecto y la nota | U |
| CT-01..05 | Tabla por nivel de las clases (`ClassTable`): cada tramo de "Especial" se enlaza con su aptitud; conjuros al día con el "+1" de dominio y su nota; sin la columna del libro (inglés), las aptitudes por nivel; conjuros conocidos en una tabla aparte; columnas del monje con pies y metros | U |
| CT-06 | Clase de prestigio (`ClassTable`): 10 niveles, salvaciones de prestigio ((n+1)/2 y (n+1)/3), "Especial" enlazado y la columna "Conjuros al día" como texto | U |
| CF-16 | Clases en secciones (`CLASS_SECTIONS`, `?seccion=`): por defecto "De personaje", una sección desconocida vuelve a esa, y el tipo de clase no está en el panel de filtros | U |
| CF-17 | Habilidades (V76): filtros por característica, solo entrenada, penalizador, opcionales y clase, traducidos a los parámetros de la API (`trainedOnly`, `armorPenalty`); orden "del libro" (`sort=book`); en otra edición, solo libros | U |
| CF-13..15 | Tipos de PF1 completo: cada uno tiene sus filtros en PF1 y en otra edición solo libros; los valores salen de `facets.groups` y los desconocidos se descartan; el tamaño de la raza no pisa el tamaño de página | U |
| CQ-01..03 | `useCodexQuery`: lee la URL y escribe con `history.replaceState` (nunca con el router), en forma canónica; limpiar deja la ruta sin query | U |
| FV-01..09 | Fabricación, `lib/crafting/form`: precio en po → pc (coma o punto, hasta 2 decimales), enteros con rango, complejidad solo para objetos comunes, validación por paso (fila, precio, CA, Fuerza del arco, bonificador, d20), pedido con objeto de la biblioteca (el servidor deduce precio y fila) o a mano, vista previa con +0, fracciones en decimal según el idioma | U |
| FV-14 | Fabricación: el multiplicador de tamaño de un arma (D-10) acepta enteros, decimales y fracciones (como el servidor), se valida en el paso de opciones y solo viaja fuera de Mediano | U |
| FV-16 | Fabricación (mejoras, Etapa A): la cantidad viaja siempre y `progressInGold` solo si se marca | U |
| MV-01..06 | Fabricación, `lib/crafting/magicForm`: validación por paso de cada forma de precio (conjuro de la biblioteca o a mano, bastón, arma/armadura con aptitudes, diseñador con efectos y espacio, objeto publicado), fabricante y tirada; el pedido lleva solo lo que corresponde (el anillo no manda `slotted`, la vista previa no manda el fabricante); multiplicador propio de 0 a 100 | U |
| VN-01..04 | *(Retirados en la revisión de UX de la fabricación, Etapa 1: `poisonForm` ya no existe. Los venenos se fabrican desde el asistente mundano; sus casos pasaron a FV-19 y OB-03)* | — |
| VN-04 | Fabricación (mejoras, Etapa A): varias dosis y el progreso en po viajan al pedido; con 1 dosis y sin marcar, no; 0 dosis no pasa la validación | U |
| MV-11 | Fabricación, `lib/crafting/magicForm`: metamagia con Intensificar (pide el nivel), munición a mano (precio de una unidad), arma doble de la biblioteca (deducida por la propiedad, con el segundo extremo) y reparación (sin fabricante, prisa ni mejora) | U |

### 2.2 Componentes

| ID | Caso | Tipo |
|---|---|:-:|
| FC-01 | `Field`: asocia la etiqueta, `aria-invalid` y `aria-describedby` con el error | C |
| FC-02 | `Modal` / `ConfirmDialog`: cierra con Esc, atrapa el foco, llama a `onConfirm` y deja `inert` el resto de la página (menos los avisos) mientras está abierto | C |
| FC-03 | `ContentLanguageToggle`: siempre muestra ES/EN; el idioma sin traducción queda deshabilitado con su motivo ("Sin traducción al español") como descripción accesible; si el contenido no está en el idioma de la interfaz, un aviso arriba (en los dos idiomas de la interfaz) | C |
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
| TL-01..05 | Revisión de UX, Etapa 1: «Abrir» lleva a la página de la herramienta y «Abrir en…» es un desplegable con «Ventana flotante» y «Otra ventana» (con su ayuda); se cierra al elegir y con Escape (el foco vuelve al botón); sin «Abrir» dentro de la herramienta; ventana bloqueada da el aviso con enlace; el panel se corre para no salirse de la pantalla | C |
| CH-01..04 | Revisión de UX, Etapa 2: cabecera de la campaña: sin portada no hay banner y el emblema va junto al título (con portada, la imagen); el director ve código, «Copiar», «Código nuevo», «Editar» y «Archivar» (archivada: sin código ni «Editar», con «Reactivar»); el jugador ve «Dejar la campaña»; la región «Herramientas de la campaña» está dentro de la cabecera, con iniciativa solo para el director | C |
| TI-01..03 | Fabricación (UX, Etapa 2), `InfoTip`: el ⓘ de un campo se llama «Más información» y se describe con la etiqueta (buscar el campo por su etiqueta no encuentra el botón); abre y cierra con clic, Escape (devuelve el foco) y clic afuera; el límite del campo sigue como `hint` | C |
| CC-01..02 | Revisión de UX, Etapa 3: tarjeta de campaña: sin portada no hay bloque de portada y va el emblema (con portada, la imagen); un solo enlace (el nombre) a la campaña, participantes como texto y la fecha de apertura | C |
| FT-01 | Revisión de UX, Etapa 3: el pie tiene tres grupos con nombre (Campañas, Herramientas, Biblioteca) con los enlaces de `ROUTES`, y el aviso de Paizo | C |
| KG-01 | Revisión de UX, Etapa 4: `kindGroupsOf`: PF1 tiene cuatro grupos con todos los tipos; D&D 5e, tres de un tipo | C |
| KT-01..03 | Revisión de UX, Etapa 4: pestañas del Codex por grupo con nombre (activa con `aria-current`, cambiar de tipo conserva el texto); en D&D 5e sin grupos vacíos; el selector del celular tiene los mismos tipos por grupo y navega | C |
| DA-01 | Revisión de UX, Etapa 5: en «Jugadores», «Ceder la dirección» y «Quitar» con texto visible, nombre accesible completo y confirmación | C |
| TB-01..02 | Revisión de UX, Etapa 5: `tabFades` marca el borde con más pestañas; la elegida se desplaza a la vista y la fila no muestra barra | C |
| SC-01 | Etapa 5: el canal `gm:sesion` entrega `login`, `logout` y `locale` (cambio de idioma en las otras ventanas) e ignora lo demás | U |
| NV-03 | Etapa 5: el link a Tiradas ya no lleva "Pronto" | C |
| DT-01..05 | Gestor de tiradas (Etapa 4): `RollCard` (total, dados descartados tachados, modificadores con nombre, distintivos), PNJ oculto anónimo y grupal por objetivo; `RollForm` y `GroupRollForm` arman el cuerpo del pedido (dados rápidos, modificadores, personaje, secreta solo para el director, objetivos con sus modificadores); utilidades e historial local (máximo 50, se vacía) | C |
| TF-20..25 | Tesorería: `CoinDisplay` muestra las monedas sin normalizar (y `gp`/`sp` en inglés); `TreasuryPanel` según el rol (saldo ajeno privado, sin acciones ni configuración para el jugador; solo lectura con la campaña archivada); `MovementDialog` confirma solo con la vista previa del servidor, reintenta con la misma `Idempotency-Key` y no deja confirmar si la vista previa falla | C |
| TF-26..28 | Robos: `TheftDialog` sin tirada roba en secreto hacia el PNJ elegido; con tirada muestra si el jugador se percata y ofrece concretar o frustrar (frustrar no llama a la API); el historial marca "Oculto al jugador", la tirada y "Revelar" | C |
| TF-30..35 | Tiempo real, `useTreasuryStream`: lee los eventos y decide qué monedero recargar; junta los eventos seguidos en una tanda; al reconectar pide todo (`resync`); si el servidor rechaza la conexión, consulta y reintenta cada 30 s; al desmontar cierra; sin `EventSource`, consulta cada 30 s | U |
| TF-36 | El historial recarga la primera página con un evento sin perder lo cargado con "Ver más" ni repetir movimientos | C |
| CB-01..08 | Fichas del Codex: `PrereqTree` (grupos en orden, alternativas como "Cumplí uno de" con enlaces), `SourceList` (varias fuentes, página como texto, "sin página", "Sin fuente registrada"), `RuleStats` (bonificador, precio formateado, categoría con su padre, "Sin datos") | C |
| CB-11 | Tarjetas de resultados: el contenido que no está en el idioma de la interfaz lleva el distintivo "EN" (con texto para lectores de pantalla y `lang` en el título); el bilingüe no | C |
| TC-01..05 | Tarjetas de PF1 completo: crítico (rango solo si no es 20) y VD con signo; el objeto muestra categoría, daño, crítico y precio en la moneda que da entero; distintivo "EN"; la clase con su dado de golpe y la progresión traducida; la raza con los modificadores en el orden de las características | C |
| SB-01..04 | Texto del libro en bloques (`BookBlocks`): etiqueta del apartado en negrita ("Prueba:"), títulos al nivel pedido, listas y tablas con título, encabezados de columna y de fila y notas; tarjeta de habilidad con la característica abreviada y los datos de la tabla 4-3, y una opcional sin el dato de "sin entrenar" | C |
| SB-05..06 | Tablas de las dotes (V78): encabezado agrupado de la Tabla 5-2 (`rowspan` en las primeras columnas, `colspan` en el grupo); filas de la Tabla 5-1 enlazadas a su dote con la sangría del libro, y sin enlace si la dote no está | C |
| FI-01 | Las introducciones (`/introduccion`) existen solo en PF1 y solo en habilidades, dotes y objetos; en otra edición o en otro tipo, el middleware reescribe a 404 | U |
| FI-02..03 | `featFieldBlocks`: cada tabla va después de su párrafo y solo en su campo; sin tablas devuelve null; si el párrafo no existe, la tabla va al final | U |
| EQ-01..02 | Capítulo de equipo (V79) en `BookBlocks`: títulos de dos niveles (`level`), párrafo que abre con el nombre en negrita (`label`), apartados de la tabla como filas de encabezado (`rowGroups`, `colspan`), fila enlazada a su objeto y fila con varios objetos (un enlace por cada uno); sin objetos, texto | C |
| EQ-03..04 | Tablas dentro de la descripción de un objeto (`textWithTables`): columnas agrupadas en cualquier tramo (`columnGroups`, las bardas) y la tabla después de su párrafo (el mithril) | C |
| EQ-05 | `lib/items/schema.ts`: las categorías y reglas de PF1 son las del backend (`Pf1ItemSchema`); otra edición no tiene esquema | U |
| OC-01..06 | Formulario de objeto casero (`ItemFormModal`): campos según la categoría; valida nombre, daño y rangos antes de enviar; precio en po → mc y solo los campos de la categoría; duplicar carga datos y textos del original y crea uno nuevo; un objeto maravilloso pide ranura, nivel de lanzador (1-20) y aura; tipos de objeto mágico en el orden del libro, el anillo sin ranura para elegir, la poción sin cargas y la varita con cargas de 1 a 50 | C |
| FI-04 | Ficha de Liderazgo: las tablas van dentro del beneficio, en orden, con el encabezado agrupado; sin tablas, el beneficio sigue siendo texto | C |
| CB-09..10 | `SpellStatBlock`: salvación y alcance vacíos muestran "Sin datos", nunca "Ninguna"; sin objetivo la fila no aparece; las listas de acceso se agrupan por tipo ("Dominio: Fuego 3, Sol 2 · Linaje: Efreeti 3") | C |
| FV-10..13 | Fabricación: `Stepper` (paso actual, solo se vuelve a los visitados); asistente a mano con validación y el pedido completo al servidor; vista previa con lo que calculó el servidor; resultado con las partes no calculadas, reglas no oficiales y la regla de cada paso | C |
| FV-15 | Fabricación: un arma de un tamaño que el libro no da muestra el aviso, valida el multiplicador y ofrece el sugerido (×4), que llega en el pedido; Grande no lo pide | C |
| FV-17..20 | Fabricación (UX, Etapa 1), `lib/crafting/form`: gran calidad solo en armas, armaduras, escudos y herramientas con versión de gran calidad (a mano, según la fila); no se repara lo que se gasta; un veneno no pide la complejidad y su pedido lleva solo dosis y «uso de venenos»; la herramienta de gran calidad a mano manda el precio extra | U |
| OB-01..04 | Fabricación (UX, Etapa 1), asistente mundano según el objeto: el ácido no ofrece gran calidad, material ni reparar; a mano, un objeto común ofrece solo la herramienta y pide el precio extra; un veneno de la biblioteca pide dosis y «uso de venenos» y muestra su CD; unas herramientas con versión de gran calidad la ofrecen con la diferencia y el mithril pide cuánto material lleva (con el peso del objeto, sin pasarlo) | C |
| EX-01..05 | Fabricación (UX, Etapa 3), `ItemPicker` con `browse`: sin escribir pide la primera página y muestra los grupos con objetos («Todo» elegido, un grupo vacío no se ofrece); el grupo y el subgrupo («Tipo») van en el pedido y cambiar de grupo borra el subgrupo; la paginación pide la página siguiente y la anterior y reemplaza la lista; con una sola página no se muestra; el nombre filtra y elegir un objeto lo devuelve | C |
| LT-01..04 | Fabricación (mejoras, Etapa A): la casilla del progreso en po aparece solo en Artesanía (alquimia) y llega en el pedido con la cantidad; el resultado dice cuántas unidades se terminan por período y lo que sobra; «Tirar d20» pide `1d20` al servidor, pasa el dado y lo anuncia; con un 429 no cambia la tirada | C |
| MV-07..10 | Fabricación, objetos mágicos: varita a mano con fabricante y prisa (pedido completo); diseñador con dos efectos, espacio obligatorio, duración solo en el conjuro continuo y efectos parecidos; el paso de categoría cambia de asistente; resultado con requisitos y su estado, bloqueo, probabilidades de la prueba y regla de cada paso | C |
| MW-01..02 | Fabricación, objeto maldito: valida las tiradas de d% y el NL, manda tipo, NL y tiradas; el funcionamiento intermitente pide la variedad y repite el pedido con las mismas tiradas | C |
| MF-01..03 | Fabricación, material especial (desde la UX, Etapa 1, una casilla del objeto mundano): con la casilla marcada el material es obligatorio, pide la confirmación de qué está hecho y, a mano, el tipo y el peso, y va en el pedido; la piel de dragón no pide confirmación; el resultado muestra los efectos con su regla | C |
| MF-04..06 | Fabricación, `lib/crafting/materialForm`: validación (material, confirmación, tipo, peso), pedido con un objeto de la biblioteca (cabezas solo en un arma doble) y a mano (tipo, manejo o categoría y peso; tipo fijo en un objeto mágico) | U |
| MF-07..09 | Fabricación (UX, Etapa 1), `lib/crafting/materialForm`: qué objetos llevan material (armas, armaduras, escudos y equipo; no comida, consumibles ni alquimia); cuándo un material se cobra por libra, en el mismo orden que el servidor; con un objeto de la biblioteca el peso viaja solo por libra y no puede pasar el del objeto | U |
| MW-03 | Resultado de la maldición (objeto de la Tabla 15-28 y tabla enlazados, requisitos, CD, malditos posibles). *(MW-04, el paso del asistente de venenos, se retiró con ese asistente en la UX, Etapa 1)* | C |
| MV-12..13 | Fabricación: el asistente de reparación salta «Fabricante» y la prisa, valida el nivel intensificado y manda `repair` con la metamagia; el resultado de la reparación muestra componentes y tiempo, sin CD ni requisitos | C |
| MV-14..16 | Fabricación (mejoras, Etapa B): un conjuro del bastón de la biblioteca viaja por id y clase sin pedir el nivel; las casillas del libro dan `missingRequirements` y los «otros requisitos» sin marcar, `missingPrereqs`; un diseño viejo abre su cantidad como filas; el asistente muestra los requisitos del libro como casillas | C |
| MV-17..18 | Fabricación (mejoras, Etapa C): cuerpo a cuerpo o a distancia sale del manejo del arma de la biblioteca, de la munición o el arma doble, o del «Tipo de arma» a mano (solo entonces viaja `weaponUse`); el asistente filtra las aptitudes, avisa cuando no se sabe el tipo y descarta las elegidas que dejan de corresponder | C |
| MV-19..20 | Fabricación (UX, Etapa 2): un efecto de conjuro arranca con «Buscar en la biblioteca»; con el conjuro elegido viaja `spellId` (y la clase) sin nivel, a mano viajan el nivel y el nombre, y un efecto de un diseño viejo (sin `source`) se abre a mano. El ⓘ del efecto se abre y explica la Tabla 15-29 | U/C |
| FP-01..06 | Fabricación en campaña, `lib/crafting/campaign`: con el perfil, el pedido pierde el bonificador y los datos del fabricante (conserva la tirada y la metamagia); avance hacia abajo y horas de un objeto mágico; estados terminados y su tono; mapas «clave = número» de ida y vuelta | U |
| CP-01..04 | Fabricación en campaña: el bloque «CONSTRUCCIÓN» sin perfil (solo texto) y comparado (estado de cada requisito y resumen); la lista con avance y horas abre el detalle; el inventario muestra «Quitar» solo al director | C |
| SV-01..08 | Fabricación sin campaña, `lib/crafting/share`: el enlace (`#d=…`) va y vuelve con acentos; rechaza fragmentos rotos, de otra versión, edición o tipo, y bytes que no son UTF-8; un pedido demasiado largo no da enlace; el JSON exportado se importa igual; rechaza otro formato, otro tipo y archivos de más de 128 KB; un borrador con otra forma se descarta sin rechazar el diseño; nombre de archivo sin acentos | U |
| SV-09 | Fabricación (UX, Etapa 1): los borradores de los asistentes viejos de material y de veneno se abren en el mundano (material con la casilla marcada; veneno con sus campos, sin los que sobran) | U |
| DZ-01..07 | Fabricación sin campaña, componentes: sin sesión no se ofrece guardar y el enlace copiado queda a la vista; al elegir un perfil el servidor recalcula y el diseño se guarda con pedido, borrador y perfil; sin nombre no guarda, editando manda la versión o crea otro; la lista abre un diseño e importar un JSON abre el guardado; lista vacía; un diseño que ya no se calcula muestra el motivo y con borrador se edita; sin sesión las pestañas invitan a ingresar y con campaña no aparecen | C |
| RZ-01..08 | Fabricador personalizado (D-44), `components/crafting/custom`: sin proveedor los asistentes llaman a los endpoints públicos y con `RulesetApiProvider` a los del conjunto; las reglas quitadas se ven siempre, también al calcular, y los id de las pestañas no chocan con los de la herramienta; un conjunto recibido no ofrece cambiar, quitar, agregar ni compartir; cambiar un valor manda `REPLACE` con los parámetros y quitar manda `DISABLE` con la versión; el editor muestra el valor oficial y el equivalente en po, y un JSON inválido no vuelve al formulario; compartir manda los jugadores elegidos; la lista separa propios y recibidos y crear abre el nuevo; una regla agregada se borra, no se «quita» | C |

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
| CX-E01 | Ejemplos del diseño: Mago 3 + Evocación en dos libros (cualquiera) da 11; con "todos los libros", ninguno | E |
| CX-E02 | Chips: uno por libro y otro por el modo; quitar un libro saca también el del modo; "Limpiar todo" deja la ruta sin query | E |
| CX-E03 | La URL compartida reproduce la búsqueda (casillas marcadas) y marca el valor inválido sin mandarlo | E |
| CX-E04 | Cambiar de edición conserva solo el texto; la edición vacía lo explica; cambiar de tipo conserva el texto | E |
| CX-E05..06 | Ficha de Flamígera (+1, dos fuentes con página) y dote con alternativas enlazadas | E |
| CX-E07 | Celular: los filtros en un modal con el contador y "Ver resultados" | E |
| CX-E08 | axe sin violaciones en la lista con filtros, dos fichas y una edición vacía | E |
| CX-E09 | `/biblioteca/pathfinder/...` responde 308 a `/biblioteca/pf1/...` con la query | E |
| CX-E10 | Una campaña de D&D 5e no ofrece el contenido casero de PF1 | E |
| CX-E11 | Contenido solo en inglés (Controlled Fireball, 2379 en `gm_test`): aviso visible, "Español" deshabilitado y "English" elegido; una bilingüe sigue habilitada; distintivo "EN" en la lista; axe sin violaciones | E |
| CX-E12 | Objetos: filtro por categoría y ficha de un arma (Longsword) con daño pequeño y mediano y crítico; axe sin violaciones | E |
| CX-E13 | Clase: tabla de progresión por nivel y aptitudes enlazadas en las dos direcciones (clase → aptitud → clase) | E |
| CX-E14 | Raza: modificadores de característica en el orden de las características | E |
| CX-E15 | Tabla solo en inglés: resultados que remiten a otra tabla y "Español" bloqueado | E |
| CX-E19 | Ficha completa del mago: rasgos en el orden del libro, la tabla de familiares, las escuelas arcanas desplegables y el enlace a su lista de conjuros (axe sin violaciones) | E |
| CX-E20 | Clases de prestigio del libro básico (`gm_test`, ids 70–79): la pestaña "De prestigio", el teúrgo místico solo en español (English deshabilitado), requisitos, tabla de 10 niveles con la columna de conjuros como texto y los secretos del maestro del saber (axe sin violaciones) | E |
| CX-E21 | Habilidades (`gm_test`): 28 en la lista con los datos de la tabla 4-3; Destreza + solo entrenada da 2; el filtro por clase cuenta Saber para el bardo (clase 8) (axe sin violaciones) | E |
| CX-E22 | Ficha de Trepar (24): característica clave, tabla del libro, "Texto: Reglas básicas pág. 106" y el bardo entre sus clases; Saber (19) con la tabla 4-6 completa (axe sin violaciones) | E |
| CX-E23 | Introducción del capítulo desde el aviso de la lista: títulos, tabla 4-3 con 36 filas; en celular la tabla se desplaza y su contenedor se enfoca con el teclado (axe sin violaciones en los dos tamaños); en otra edición, 404 | E |
| CX-E24 | La ficha vieja de reglas de Trepar (123) lleva a la habilidad; "Saber (todos)" en la ficha del bardo enlaza a Saber | E |
| CX-E25 | El experto (15) muestra "Elige 10 habilidades cualesquiera como habilidades de clase" (V77) y enlaza la lista de habilidades | E |
| CX-E26 | Introducción de dotes desde el aviso de la lista: Tabla 5-1 con 160 filas, los tres apartados, Gran hendedura con dos niveles de sangría, axe sin violaciones; el clic en "Hendedura*" lleva a su ficha (26); en otra edición, 404 | E |
| CX-E28 | Introducción de equipo desde el aviso de la lista: títulos, la Tabla 6-9 con sus apartados y las bardas enlazadas a sus dos objetos, axe sin violaciones; el clic en "Remo" lleva a su ficha (1943); en otra edición, 404 | E |
| CX-E29 | Bardas (1938): la tabla de velocidades dentro de la descripción, con su encabezado agrupado, y el botón "Duplicar como objeto casero"; axe sin violaciones | E |
| E-13 | Objeto casero: duplicar la espada larga (1421) llega con sus datos, se crea con otro daño, se habilita en una campaña y el jugador ve su ficha sin poder editarla | E |
| CX-E27 | Liderazgo (141): texto de Devir sin "Truco de combate", cuatro tablas y la Tabla 5-2 con su encabezado agrupado; Familiar mejorado (115) con su tabla de 10 familiares; axe sin violaciones | E |
| CX-E18 | Tabla por nivel del libro: en el clérigo, "Canalizar energía 2d6" enlazada en el nivel 3 con "2+1" en los conjuros, alineamiento e idiomas adicionales (axe sin violaciones); el monje muestra sus columnas ("+10 pies (3 m)" en el nivel 3) | E |
| CX-E17 | Clases: el Plebeyo no está en "De personaje" y sí en "De PNJ" (`?seccion=pnj`); la ficha del Mago usa los términos del libro (Saber (todos), armas en español) y muestra aparte las habilidades de trasfondo; axe sin violaciones | E |
| CX-E16 | Los tipos de PF1 completo no existen en otra edición (`/biblioteca/dnd5-2014/clases` responde 404) | E |
| FE-01..03 | Fabricación sin sesión: espada larga desde la biblioteca (precio, materia prima, media semana; axe sin violaciones); armadura completa a mano con +10 a la CD y tirada validada (sin progreso); pestaña de reglas con estado, página y la decisión D-10 (axe sin violaciones) | E |
| FE-04 | Fabricación: espada larga Enorme con el multiplicador sugerido; el paso lo marca como elegido por el usuario y el resultado no es oficial (axe sin violaciones) | E |
| FE-05..07 | Fabricación, objetos mágicos: varita de *bola de fuego* desde la biblioteca (11.250 po, 12 días, 96 h) con un requisito que impide crear; espada larga +1 flamígera (8.315 po, objeto base aparte); diseñador de un cinturón de +2 (4.000 po, igual al publicado) como estimación no oficial. Con axe | E |
| FE-10..12 | Fabricación, Etapa 4 (`gm_test`): veneno de araña Mediana (CD 14, 150 po, 6 semanas, riesgo 1 de 20); maldición intermitente dependiente con las tiradas del director y luego un objeto de la Tabla 15-28 que abre su ficha; en el Codex, el bloque del veneno, los orígenes del maldito y la variante maldita de los brazales +5. Con axe | E |
| FE-13..14 | Fabricación, Etapa 5: espada larga de adamantita (material obligatorio, confirmación de metal, 3.015 po, efectos, no oficial); espada larga +1 de hierro frío (4.330 po, coste 2.000 po). Con axe | E |
| FE-08..09 | Fabricación: flechas +1 de la biblioteca (aviso de munición, lote de 50, 2.302,5 po); reparar una varita de *bola de fuego* sin el paso del fabricante (2.812,5 po, 6 días, 48 h), con axe | E |
| FE-15..16 | Fabricación en campaña (Etapa 6): la jugadora arma una espada larga con el asistente y la revisión toma el +10 del perfil (no el +2 escrito), la guarda y la envía; el director la aprueba, la jugadora la empieza (cobra 5 po), elige 10 y queda terminada en el inventario, con 15 po en el monedero. Con axe | E |
| FE-17..19 | Fabricación sin campaña (Etapa 7): guardar una espada larga con un perfil propio, reabrirla recalculada y editarla en el asistente (versión 1); el enlace compartido abierto sin sesión muestra el mismo resultado, con `noindex`, y uno roto avisa; exportar el JSON, imprimir (sin barra, pestañas ni botones, con la hoja, las reglas con su página y el aviso de Paizo) e importarlo y guardarlo. Con axe | E |
| FE-20..21 | Fabricador personalizado (D-44): el director crea un conjunto, cambia la materia prima a 1/2 (con el valor oficial a la vista) y quita R-MAG-14, que queda marcada arriba de las pestañas; la espada larga pide 7,5 po y el resultado dice que incluye reglas no oficiales; vuelve a la oficial y la herramienta de siempre sigue en 5 po. La jugadora que lo recibió lo ve de solo lectura, lo elige en «Nueva fabricación» de la campaña (cobro de 7,5 po) y el borrador muestra con qué reglas se calcula. Con axe | E |
| FE-22 | Fabricación (mejoras, Etapa A): diez frascos de ácido a mano; la casilla de la dote de alquimia aparece; «Tirar d20» llena el campo con un dado del 1 al 20 y lo anuncia; el resultado dice cuántos se terminan por semana, con la nota de interpretación. Con axe | E |
| FE-23 | Fabricación (mejoras, Etapa B): brazales de armadura +1 del libro; los requisitos aparecen como 3 casillas; con todo marcado menos *armadura de mago*, la CD es la de la vista previa + 5. Con axe en el paso del fabricante | E |
| FE-24 | Fabricación (mejoras, Etapa C): el arco largo ofrece Distante y no Defensora; la espada larga, al revés (tablas 15-9 y 15-10). Con axe | E |
| FE-25 | Fabricación (UX, Etapa 1): el ácido a mano no ofrece gran calidad, material ni reparar; las herramientas de artesano ofrecen la gran calidad por 50 po más (55 po) y reparar, y el mithril pide cuánto lleva (5 lb, el peso del objeto; con 2 lb, 1.005 po). FE-10 y FE-13 entran ahora por «Objeto mundano». Con axe | E |
| FE-26 | Fabricación (UX, Etapa 2): un anillo con *Ver lo invisible* continuo elegido de la biblioteca (nivel 2, NL 3, 10 min/nivel: 18.000 po); el ⓘ del tipo de objeto se abre sin hover y se cierra con Escape. Con axe, también con el panel abierto | E |
| FE-27 | Fabricación (UX, Etapa 3): la lista del paso «Objeto» aparece sin escribir y se pagina (la página 2 trae otros 20); Alquimia muestra el ácido en una sola página, sin paginación, y no las espadas; en Armaduras y escudos el tipo «Escudos» deja solo escudos; en Venenos se filtra por nombre, se elige la araña Mediana y se pasa a «Opciones». Con axe | E |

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
| 2026-12-13 (PF1 completo, Etapa 5) | `npm test` / `lint` / `typecheck` / `build` | ✅ **243 tests en 40 archivos, 0 fallos** (CF-13..15, TC-01..05) |
| 2026-12-13 (PF1 completo, Etapa 5) | `E2E_API_PORT=8082 npm run test:e2e` | ✅ **75 pasan, 1 omitido** (E-09 solo en mobile); CX-E01..16 con axe sin violaciones |
| 2026-12-16 (RF5-05) | `npm test` / `lint` / `typecheck` / `build` | ✅ **260 tests en 44 archivos, 0 fallos** (NL-01 nuevo) |
| 2026-12-16 (RF5-05) | `E2E_API_PORT=8082 npx playwright test --grep "CX-E1[78]\|RF5-05" --project=desktop --repeat-each 50` | ✅ **150 de 150** (antes del arreglo, RF5-05 fallaba de 6 a 10 veces de cada 25) |
| 2026-12-16 (RF5-05) | `E2E_API_PORT=8082 npm run test:e2e` | ✅ **84 pasan, 1 omitido**, sin reintentos (CX-E25 nuevo) |
| 2026-12-16 (Dotes, Etapas 3 y 4) | `npm test` / `lint` / `typecheck` / `build` | ✅ **267 tests en 46 archivos, 0 fallos** (FI-01..04, SB-05..06 nuevos) |
| 2026-12-16 (Dotes, Etapas 3 y 4) | `npx playwright test` | ✅ **86 pasan, 1 omitido**, sin reintentos (CX-E26..27 nuevos) |
| 2026-12-16 (Equipo, Etapa 3) | `npm test` / `lint` / `typecheck` / `build` | ✅ **276 tests en 48 archivos, 0 fallos** (EQ-01..05, OC-01..04 nuevos; FI-01 ampliado) |
| 2026-12-16 (Objetos mágicos caseros) | `npm test` / `lint` / `typecheck` | ✅ **278 tests en 48 archivos, 0 fallos** (OC-05..06 nuevos, EQ-05 ampliado); E2E de contenido, Codex e integración con V80: 43 pasan |
| 2026-12-16 (Equipo, Etapa 3) | `npx playwright test` | ✅ **89 pasan, 1 omitido**, sin reintentos (CX-E28..29 y E-13 nuevos). La primera corrida encontró que el middleware daba 404 a `/biblioteca/contenido-casero/objetos/[id]` |
| 2026-12-21 (Fabricación, Etapa 2) | `npm test` / `lint` / `typecheck` / `build` | ✅ **293 tests en 50 archivos, 0 fallos** (FV-01..15 nuevos); el build compila `/herramientas/fabricacion` y `/ventana/fabricacion` |
| 2026-12-21 (Fabricación, Etapa 2) | `npx playwright test` | ✅ **93 pasan, 1 omitido** (FE-01..04 nuevos). Una corrida anterior se cortó por falta de RAM en la máquina (procesos que no llegaron a arrancar), no por fallos |
| 2026-12-21 (Fabricación, Etapa 3) | `npm test` / `lint` / `typecheck` / `build` | ✅ **303 tests en 52 archivos, 0 fallos** (MV-01..10 nuevos); el build compila `/herramientas/fabricacion` y `/ventana/fabricacion` |
| 2026-12-21 (Fabricación, Etapa 3) | `npx playwright test e2e/fabricacion.spec.ts` | ✅ **7 de 7** (FE-05..07 nuevos, axe sin violaciones). La regresión E2E completa no se corrió en esta etapa |
| 2026-12-21 (Fabricación, Etapa 3, decisiones D-12/D-29/D-30) | `npm test` / `lint` / `typecheck` / `build` | ✅ **306 tests en 52 archivos, 0 fallos** (MV-11..13 nuevos) |
| 2026-12-21 (Fabricación, Etapa 3, decisiones D-12/D-29/D-30) | `npx playwright test e2e/fabricacion.spec.ts` | ✅ **9 de 9** (FE-08..09 nuevos, axe sin violaciones) |
| 2026-12-21 (Fabricación, Etapa 6) | `npm test` / `lint` / `typecheck` | ✅ **329 tests en 57 archivos, 0 fallos** (FP-01..06 y CP-01..04 nuevos). Prueba manual con axe sin violaciones en las seis sub-pestañas y en la ficha del Codex; el build compila |
| 2026-12-21 (Fabricación, Etapa 6) | `npx playwright test e2e/fabricacion.spec.ts e2e/fabricacion-campana.spec.ts` | ✅ **16 de 16** (FE-15..16 nuevos, axe sin violaciones). La primera corrida encontró un `dl` con un `div` sin `dt`/`dd` en la revisión de la campaña (axe `definition-list`); corregido. La regresión E2E completa no se corrió |
| 2026-12-21 (Fabricación, Etapa 7) | `npm test` / `lint` / `typecheck` / `build` | ✅ **344 tests en 59 archivos, 0 fallos** (SV-01..08 y DZ-01..07 nuevos; `CurseWizard.test.tsx` suma el mock de `listCraftingRules`, que pide la hoja impresa). El build compila, con la ruta `/herramientas/fabricacion/compartido` |
| 2026-12-21 (Fabricación, Etapa 7) | `npx playwright test e2e/fabricacion.spec.ts e2e/fabricacion-campana.spec.ts e2e/fabricacion-diseños.spec.ts` | ✅ **19 de 19** (FE-17..19 nuevos, axe sin violaciones). La regresión E2E completa no se corrió |
| 2026-12-22 (Fabricación, Etapa 8) | `npm run lint` / `typecheck` / `npm test` / `build` | ✅ **344 tests en 59 archivos, 0 fallos**; el build compila con las tres rutas de fabricación |
| 2026-12-22 (Fabricación, Etapa 8) | `npx playwright test` (suite completa) | ✅ **108 pasan, 1 omitido**, sin reintentos (4,8 min). Primera regresión completa desde la Etapa 6 |
| 2026-12-22 (Fabricador personalizado) | `npm run lint` / `typecheck` / `npm test` / `build` | ✅ **352 tests en 60 archivos, 0 fallos** (RZ-01..08 nuevos); lint, tsc y build sin errores |
| 2026-12-22 (Fabricador personalizado) | `npx playwright test` de los cuatro `fabricacion*.spec.ts` | ⚠️ **11 pasaron** (FE-01..04, FE-15..21, con FE-20..21 nuevos y axe sin violaciones). FE-05 y FE-06 se cortaron porque se colgó el navegador por falta de memoria (`Target crashed`), y FE-07..14 no llegaron a correr: Claude Code frenó la corrida por la memoria de la máquina. No tocan código de esta etapa; falta repetirlos |
| 2026-12-22 (Fabricación, mejoras Etapa A) | `npm run lint` / `typecheck` / `npm test` / `build` | ✅ **358 tests en 61 archivos, 0 fallos** (FV-16, VN-04 y LT-01..04 nuevos); lint, tsc y build sin errores |
| 2026-12-22 (Fabricación, mejoras Etapa A) | `npx playwright test e2e/fabricacion.spec.ts` | ✅ **15 de 15** (FE-22 nuevo, con axe; también FE-05..14, que habían quedado pendientes) |
| 2026-12-22 (Fabricación, mejoras Etapa B) | `npm run lint` / `typecheck` / `npm test` / `build` | ✅ **361 tests en 61 archivos, 0 fallos** (MV-14..16 nuevos); lint, tsc y build sin errores |
| 2026-12-22 (Fabricación, mejoras Etapa B) | `npx playwright test e2e/fabricacion*.spec.ts` | ⚠️ **No terminó:** Claude Code cortó la corrida por falta de memoria. 2 pasaron, 4 se cayeron por el navegador o el worker («Target crashed», salida 0xC0000142; no son fallas de las pruebas) y 17 no corrieron, entre ellas FE-23. **Falta repetirla** |
| 2026-12-22 (Fabricación, mejoras Etapa C) | `npm run lint` / `typecheck` / `npm test` / `build` | ✅ **363 tests en 61 archivos, 0 fallos** (MV-17..18 nuevos); lint, tsc y build sin errores |
| 2026-12-22 (Fabricación, mejoras Etapa C) | `npx playwright test e2e/fabricacion*.spec.ts` | ✅ **24 de 24** (FE-24 nuevo; FE-23, de la Etapa B, también pasa) |
| 2026-12-22 (Revisión de UX, Etapa 1) | `npm run lint` / `typecheck` / `npm test` / `build` | ✅ **368 tests en 62 archivos, 0 fallos** (TL-01..05 nuevos); lint, tsc y build sin errores |
| 2026-12-22 (Revisión de UX, Etapa 1) | `npx playwright test e2e/ventanas.spec.ts e2e/tiradas.spec.ts e2e/integracion.spec.ts` | ✅ **13 de 13** (abren las ventanas con `openIn` de `e2e/helpers.ts`) |
| 2026-12-22 (Revisión de UX, Etapa 2) | `npm run lint` / `typecheck` / `npm test` / `build` | ✅ **372 tests en 63 archivos, 0 fallos** (CH-01..04 nuevos); lint, tsc y build sin errores |
| 2026-12-22 (Revisión de UX, Etapa 2) | `npx playwright test` de `flujo-campana`, `integracion`, `ventanas`, `personajes` y `contenido` | ✅ **24 de 24** |
| 2026-12-22 (Revisión de UX, Etapa 3) | `npm run lint` / `typecheck` / `npm test` / `build` | ✅ **376 tests en 65 archivos, 0 fallos** (CC-01..02, DS-02 reescrita, DS-04 y FT-01); lint, tsc y build sin errores |
| 2026-12-22 (Revisión de UX, Etapa 3) | `npx playwright test` de `navegacion`, `contenido`, `legal` y `flujo-campana` | ✅ **19 de 19** (RF1-01 reescrita) |
| 2026-12-22 (Revisión de UX, Etapa 4) | `npm run lint` / `typecheck` / `npm test` / `build` | ✅ **380 tests en 66 archivos, 0 fallos** (KG-01, KT-01..03); lint, tsc y build sin errores |
| 2026-12-22 (Revisión de UX, Etapa 4) | `npx playwright test` de `codex`, `contenido`, `mobile-a11y` y `navegacion` | ✅ **45 de 45** + 1 omitido |
| 2026-12-22 (Revisión de UX, Etapa 5) | `npm run lint` / `typecheck` / `npm test` / `build` | ✅ **383 tests en 68 archivos, 0 fallos** (DA-01, TB-01..02); lint, tsc y build sin errores |
| 2026-12-22 (Revisión de UX, Etapa 5) | `npx playwright test` de `flujo-campana`, `personajes`, `fabricacion-personalizada`, `integracion`, `mobile-a11y` y `codex` | ✅ **43 de 43** + 1 omitido; Lighthouse: accesibilidad 100 en inicio, clases, portada de Pathfinder y fabricación (móvil y escritorio) |
| 2026-12-23 (Fabricación más intuitiva, Etapa 1) | `npm run lint` / `typecheck` / `npm test` / `build` | ✅ **390 tests en 67 archivos, 0 fallos** (OB-01..04, FV-17..20, MF-07..09 y SV-09 nuevos; `poisonForm.test.ts` y MW-04 retirados); lint, tsc y build sin errores |
| 2026-12-23 (Fabricación más intuitiva, Etapa 1) | `npx playwright test e2e/fabricacion*.spec.ts` | ✅ **25 de 25**: 24 en la primera corrida y FE-03 al repetirlo, después de corregir su selector (roto desde la UX, Etapa 5, por la pestaña «Mis reglas»). FE-25 nuevo, con axe |
| 2026-12-23 (Fabricación más intuitiva, Etapa 2) | `npm run lint` / `typecheck` / `npm test` / `build` | ✅ **395 tests en 68 archivos, 0 fallos** (TI-01..03, MV-19..20 nuevos; MV-08 elige «Escribirlo a mano»); lint, tsc y build sin errores |
| 2026-12-23 (Fabricación más intuitiva, Etapa 2) | `npx playwright test e2e/fabricacion*.spec.ts` | ✅ **26 de 26** (FE-26 nuevo, con axe). La primera corrida de las de campaña, diseños y reglas propias no arrancó por el error pasajero de Google Fonts; repetida, pasó |
| 2026-12-23 (Fabricación más intuitiva, Etapa 3) | `npm run lint` / `typecheck` / `npm test` / `build` | ✅ **399 tests en 69 archivos, 0 fallos** (EX-01..04 nuevos; `MundaneWizard.test.tsx` usa la lista nueva); lint, tsc y build sin errores |
| 2026-12-23 (Fabricación más intuitiva, Etapa 3) | `npx playwright test e2e/fabricacion*.spec.ts` | ✅ **27 de 27** (FE-27 nuevo, con axe) |
| 2026-12-23 (Fabricación más intuitiva, Etapa 3, paginación) | `npm run lint` / `typecheck` / `npm test` / `build` y `npx playwright test e2e/fabricacion*.spec.ts` | ✅ **400 tests en 69 archivos** (EX-03 reescrito, EX-05 nuevo); lint, tsc y build sin errores; E2E **27 de 27** |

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
| `app/codexLoading.test.ts` | NL-01 |
| `middleware.test.ts` | SH-02, LG-05, FI-01 (entorno `node`) |
| `lib/codex/featText.test.ts` | FI-02..03 |
| `components/codex/EquipmentBlocks.test.tsx` | EQ-01..05 |
| `components/items/ItemFormModal.test.tsx` | OC-01..06 |
| `app/biblioteca/[edicion]/dotes/[id]/FeatView.test.tsx` | FI-04 |
| `lib/routes.test.ts` | RT-01..03, RT-05, RT-07 |
| `lib/iniciativa/channel.test.ts` | CB-01..02 |
| `lib/iniciativa/campaignCombat.test.ts` | CB-03..08 |
| `lib/sessionSync.test.ts` | SS-01..03 |
| `store/useWorkspaceStore.test.ts` | WS-01..04, WS-08 |
| `components/workspace/FloatingWindow.test.tsx` | WS-05..07 |
| `components/workspace/ToolLaunchButtons.test.tsx` | TL-01..05 |
| `components/campaigns/CampaignHeader.test.tsx` | CH-01..04 |
| `components/ui/InfoTip.test.tsx` | TI-01..03 |
| `components/campaigns/CampaignCard.test.tsx` | CC-01..02 |
| `components/layout/Footer.test.tsx` | FT-01 |
| `components/codex/KindTabs.test.tsx` | KG-01, KT-01..03 |
| `components/campaigns/MembersPanel.test.tsx` | DA-01 |
| `components/ui/Tabs.test.tsx` | TB-01..02 |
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
| `e2e/contenido.spec.ts` | E-05, E-06, E-07, E-08, E-13 |
| `e2e/mobile-a11y.spec.ts` | E-09, E-10 |
| `e2e/seguridad.spec.ts` | SH-07, SH-08 |
| `e2e/teclado.spec.ts` | A11Y-01..04 |
| `e2e/legal.spec.ts` | LG-03, LG-04 |
| `lib/crafting/form.test.ts` | FV-01..09, FV-14, FV-16..20 |
| `components/crafting/MundaneWizard.test.tsx` | FV-10..13, FV-15, LT-01..02, MF-01..03, OB-01..04 |
| `components/crafting/ItemPicker.test.tsx` | EX-01..05 |
| `lib/crafting/magicForm.test.ts` | MV-01..06, MV-11, MV-14..15, MV-17, MV-19 |
| `components/crafting/MagicWizard.test.tsx` | MV-07..10, MV-12..13, MV-16, MV-18, MV-20 |
| `components/crafting/RollD20Button.test.tsx` | LT-03..04 |
| `components/crafting/CurseWizard.test.tsx` | MW-01..03 |
| `e2e/fabricacion.spec.ts` | FE-01..14, FE-22..27 |
| `lib/crafting/campaign.test.ts` | FP-01..06 |
| `components/crafting/campaign/CampaignCrafting.test.tsx` | CP-01..04 |
| `e2e/fabricacion-campana.spec.ts` | FE-15..16 |
| `lib/crafting/share.test.ts` | SV-01..09 |
| `components/crafting/standalone/standalone.test.tsx` | DZ-01..07 |
| `e2e/fabricacion-diseños.spec.ts` | FE-17..19 |
| `components/crafting/custom/custom.test.tsx` | RZ-01..08 |
| `e2e/fabricacion-personalizada.spec.ts` | FE-20..21 |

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
| RF5-05 | **Un clic de la lista a la ficha a veces no navega** (corregido el 2026-12-16) | Medio | Solo en el build de producción, en dotes, reglas y clases: de 6 a 10 fallos cada 25 repeticiones de RF5-05. El clic llegaba al `<Link>`, el pedido RSC de la ficha respondía 200 con el cuerpo completo, los chunks de la ficha se descargaban y nada escribía en el historial, pero la navegación nunca se confirmaba: la lista y su URL quedaban, sin errores. El único límite de carga era el de la raíz. Con `prefetch={false}` en las tarjetas no fallaba (25 de 25), con Next 15.5.31 seguía fallando (10 de 25) y con un `loading.tsx` en `[edicion]` también (6 de 25). Con un `loading.tsx` en cada tipo (`biblioteca/[edicion]/<tipo>/`, el segmento donde se separan la lista y la ficha), 150 de 150 y el prefetch se conserva. Es el mismo caso que LG-03. NL-01 exige ese archivo en cada tipo con ficha |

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
