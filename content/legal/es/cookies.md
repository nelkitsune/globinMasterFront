# Política de cookies

**Versión:** 2026-12-10 · **Última actualización:** 10 de diciembre de 2026

Una cookie es un pequeño archivo que el sitio guarda en tu navegador. Goblin Master usa dos tipos:

- **Cookies propias y estrictamente necesarias**, para que funcionen la sesión, la seguridad y el idioma.
- **Cookies de publicidad de Google**, porque el sitio se financia con anuncios de Google AdSense. Solo se usan en las páginas con anuncios (el compendio y las herramientas) y nunca en tus campañas.

No usamos cookies de analítica.

> [!REVISAR] La ley argentina no tiene una norma específica sobre cookies. Para las propias se toma como referencia el criterio europeo (Directiva 2002/58/CE, art. 5.3, y RGPD): las estrictamente necesarias para un servicio que la persona pidió no requieren consentimiento previo, y la de idioma guarda una elección del propio usuario. Para las de publicidad, Google exige pedir consentimiento con su mensaje certificado en el Espacio Económico Europeo, el Reino Unido y Suiza; en el resto del mundo (Argentina incluida) se informa en esta política y se ofrecen los medios para desactivar la personalización. Confirmar que esto alcanza en Argentina o si conviene pedir consentimiento a todos.

## Cookies propias

| Cookie | Para qué sirve | Duración | Quién la puede leer |
|---|---|---|---|
| `gm_session` | Mantiene tu sesión iniciada. Guarda un token firmado que te identifica | [COMPLETAR: duración configurada en producción; por defecto, 1 hora] | Solo el servidor (`HttpOnly`): el JavaScript de la página no puede leerla |
| `gm_auth` | Indica a la página que hay una sesión abierta. Solo contiene el valor "1" | La misma que `gm_session` | El servidor y la página |
| `XSRF-TOKEN` | Protege contra ataques de falsificación de pedidos (CSRF): la página la reenvía en cada cambio para probar que el pedido salió de Goblin Master | Hasta que cerrás el navegador | El servidor y la página |
| `NEXT_LOCALE` | Recuerda el idioma de la interfaz que elegiste (español o inglés) | 1 año | El servidor y la página |

Todas son de Goblin Master (primera parte) y en producción se envían solo por HTTPS.

- `gm_session` y `gm_auth` se crean al iniciar sesión y se borran al cerrarla. Llevan `SameSite=Lax`.
- `XSRF-TOKEN` se crea en la primera consulta al servidor, aunque no tengas cuenta. No identifica a nadie: es un valor al azar.
- `NEXT_LOCALE` se crea cuando elegís un idioma o al iniciar sesión, con el idioma guardado en tu perfil.

## Cookies de publicidad (Google)

Los anuncios los sirve **Google AdSense**. Google y sus socios publicitarios usan cookies e identificadores parecidos para mostrar anuncios, medir su rendimiento, limitar cuántas veces ves el mismo y prevenir fraudes. Con tu consentimiento, o donde la ley no lo exige, también para mostrarte **anuncios personalizados** según tus visitas a este y a otros sitios.

- **Quién las fija:** Google (dominios como `doubleclick.net`, `googlesyndication.com` y `google.com`) y, según el anuncio, otros proveedores certificados por Google. Son cookies de **terceros**: Goblin Master no puede leerlas.
- **Cuáles son y cuánto duran:** las lista Google en [Cookies que usa la publicidad de Google](https://business.safety.google/adscookies/). Algunas duran hasta 13 meses.
- **Cómo usa Google esos datos:** [Cómo usa Google la información de los sitios que usan sus servicios](https://policies.google.com/technologies/partner-sites).

**Tu consentimiento:**

- En el **Espacio Económico Europeo, el Reino Unido y Suiza**, Google te muestra un mensaje para aceptar o rechazar estas cookies antes de usarlas. Podés cambiar tu elección cuando quieras con **"Preferencias de privacidad"**, en el pie de cada página.
- **En los demás países**, podés desactivar los anuncios personalizados en la [Configuración de anuncios de Google](https://adssettings.google.com) o desactivar las cookies de otros proveedores en [aboutads.info](https://www.aboutads.info/choices/) (o en [youronlinechoices.eu](https://www.youronlinechoices.eu/) desde Europa). Seguirás viendo anuncios, pero no personalizados.

## Otros almacenamientos

Además de las cookies, Goblin Master guarda algunos datos en el almacenamiento del navegador (`localStorage` y `sessionStorage`). Nunca salen de tu navegador ni se mandan al servidor:

| Clave | Dónde | Para qué sirve | Duración |
|---|---|---|---|
| `gm:ventanas` | `localStorage` | La posición y el tamaño de las ventanas flotantes de las herramientas | Hasta que la borres |
| `gm:sesion:usuario` | `localStorage` | El identificador de la última cuenta que inició sesión en este navegador. Si entra otra persona, se cierran las ventanas y se borran los datos locales de la anterior | Hasta que la borres |
| `gm:iniciativa:local` | `sessionStorage` | El combate del gestor de iniciativa usado sin campaña | Hasta que cierres la pestaña |
| `gm:tiradas:local` | `sessionStorage` | El historial de tiradas usado sin sesión | Hasta que cierres la pestaña |

Las imágenes (fotos de perfil y portadas) se descargan desde Cloudinary, nuestro proveedor de imágenes. Al hacerlo, tu navegador se conecta con sus servidores, que reciben tu dirección IP como en cualquier descarga.

> [!REVISAR] Verificar en producción que `res.cloudinary.com` no fije cookies al entregar imágenes.

## Cómo controlarlas

Podés ver y borrar las cookies y el almacenamiento desde la configuración de tu navegador. Si bloqueás las cookies de Goblin Master, no vas a poder iniciar sesión, y el idioma se elegirá según el de tu navegador. Si bloqueás las de terceros o usás un bloqueador de anuncios, el sitio sigue funcionando igual. El compendio y las herramientas funcionan sin cookies.
