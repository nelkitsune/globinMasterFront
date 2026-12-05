# Política de cookies

**Versión:** 2026-12-05 · **Última actualización:** 5 de diciembre de 2026

Una cookie es un pequeño archivo que el sitio guarda en tu navegador. Goblin Master usa **solo cookies propias y estrictamente necesarias**: no usa cookies de publicidad, de analítica ni de terceros. Por eso no te mostramos un aviso para aceptarlas o rechazarlas.

> [!REVISAR] La ley argentina no tiene una norma específica sobre cookies. Se toma como referencia el criterio europeo (Directiva 2002/58/CE, art. 5.3, y RGPD): las cookies estrictamente necesarias para un servicio que la persona pidió no requieren consentimiento previo. La cookie de idioma se considera necesaria porque guarda una elección que el propio usuario hizo. Si en el futuro se agregara analítica o publicidad, hará falta un aviso con consentimiento previo y esta política tendrá que cambiar.

## Cookies que usamos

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

## Otros almacenamientos

Goblin Master no guarda datos en el `localStorage` ni en el `sessionStorage` del navegador. El gestor de iniciativa conserva los combatientes solo mientras la página está abierta.

Las imágenes (fotos de perfil y portadas) se descargan desde Cloudinary, nuestro proveedor de imágenes. Al hacerlo, tu navegador se conecta con sus servidores, que reciben tu dirección IP como en cualquier descarga.

> [!REVISAR] Verificar en producción que `res.cloudinary.com` no fije cookies al entregar imágenes.

## Cómo controlarlas

Podés ver y borrar las cookies desde la configuración de tu navegador. Si bloqueás las cookies de Goblin Master, no vas a poder iniciar sesión, y el idioma se elegirá según el de tu navegador. El compendio y el gestor de iniciativa siguen funcionando sin cookies.
