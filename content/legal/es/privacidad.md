# Política de privacidad

**Versión:** 2026-12-05 · **Última actualización:** 5 de diciembre de 2026

Esta política explica qué datos personales trata Goblin Master, para qué, con quién se comparten, cuánto tiempo se guardan y cómo ejercer tus derechos.

> [!REVISAR] Borrador preparado para revisión profesional. Normativa considerada: Ley 25.326 de Protección de Datos Personales y su Decreto reglamentario 1558/2001, resoluciones de la Agencia de Acceso a la Información Pública (AAIP) sobre transferencias internacionales (Disposición 60-E/2016 y Resolución 198/2023) y, como referencia, el Reglamento General de Protección de Datos de la Unión Europea (RGPD). La Disposición DNPDP 10/2008, que exigía leyendas sobre el derecho de acceso, fue derogada por la AAIP; las leyendas de la sección "Tus derechos" se mantienen como buena práctica.

## Responsable

El responsable de la base de datos es [COMPLETAR: nombre o razón social del titular], [COMPLETAR: CUIT], con domicilio en [COMPLETAR: domicilio]. Contacto para temas de datos personales: [COMPLETAR: email de contacto].

> [!REVISAR] Inscribir al responsable y la base de usuarios en el Registro Nacional de Bases de Datos Personales de la AAIP (art. 21 de la Ley 25.326), con el trámite a distancia de dos pasos: primero el responsable y después cada base. Es gratuito y no vence. Completar acá el número de inscripción: [COMPLETAR: número de registro].

## Qué datos tratamos

| Dato | Cuándo lo obtenemos | Obligatorio |
|---|---|---|
| Nombre de usuario, email y contraseña | Al registrarte | Sí |
| Idioma de la interfaz | Al registrarte y cuando lo cambiás | Sí (se toma el del navegador) |
| Fecha de alta y constancia de aceptación de estos documentos (versión y fecha) | Al registrarte | Sí |
| Biografía y foto de perfil | Si las cargás en tu perfil | No |
| Campañas, personajes, registro de experiencia, notas e imágenes de portada | Cuando los creás | No |
| Contenido casero (conjuros, dotes y reglas propias) | Cuando lo creás | No |
| Dirección IP | En cada pedido al servidor | Técnicamente necesario |

**Contraseña:** se guarda solo su *hash* con BCrypt; nadie, ni siquiera el equipo de Goblin Master, puede ver la contraseña.

**Dirección IP:** se usa para limitar los intentos de inicio de sesión y de registro y frenar ataques. Se guarda solo en la memoria del servidor, por un máximo de una hora, y no se asocia a tu cuenta en la base de datos. [COMPLETAR: si el proveedor de alojamiento o el servidor web guardan registros de acceso con IP, indicar quién y por cuánto tiempo].

**No** pedimos datos sensibles (art. 2 de la Ley 25.326). No los cargues en tu biografía ni en tus campañas.

**No** usamos herramientas de analítica, publicidad ni rastreo de terceros. Las tipografías se sirven desde nuestro propio servidor. No enviamos emails: tu dirección se usa solo para identificarte al iniciar sesión.

## Para qué los usamos y con qué base legal

| Finalidad | Datos | Base legal |
|---|---|---|
| Crear y mantener tu cuenta, e identificarte al iniciar sesión | Usuario, email, contraseña, idioma | Relación contractual: son necesarios para prestar el servicio (Ley 25.326, art. 5, inc. 2.d) |
| Mostrar tus campañas y tu contenido a quienes participan con vos | Usuario, contenido que cargás | Relación contractual y tu decisión de compartirlo |
| Mostrar tu perfil | Biografía y foto | Tu consentimiento, al cargarlas; podés borrarlas cuando quieras |
| Proteger el servicio (límite de intentos, revocación de sesiones) | IP, datos de sesión | Interés legítimo en la seguridad del servicio y de las cuentas |
| Probar que aceptaste los términos | Versión y fecha de aceptación | Cumplimiento de obligaciones legales y prueba del contrato |

No usamos tus datos para decisiones automatizadas ni para perfiles de comportamiento, y no los vendemos ni los cedemos con fines comerciales.

## Quién puede ver tus datos

- **Las personas de tus campañas** ven tu nombre de usuario, tu rol en la campaña y desde cuándo participás, además del contenido de la campaña. **No** ven tu email.
- **Los administradores de Goblin Master** pueden ver la lista de cuentas para tareas de soporte y moderación.
- **Los proveedores que nos ayudan a prestar el servicio**, que tratan los datos por cuenta nuestra y solo para eso:

| Proveedor | Qué hace | Datos | Dónde |
|---|---|---|---|
| Cloudinary | Guarda y entrega las imágenes (foto de perfil y portadas) | Las imágenes que subís. Al mostrarlas, tu navegador se conecta a Cloudinary, que ve tu IP | [COMPLETAR: país; Cloudinary Ltd. opera desde Estados Unidos] |
| [COMPLETAR: proveedor de alojamiento] | Servidores y base de datos | Todos los datos de la cuenta | [COMPLETAR: país] |

Solo entregaremos datos a una autoridad cuando una ley o una orden judicial lo exijan.

> [!REVISAR] Transferencia internacional (Ley 25.326, art. 12): si Cloudinary o el alojamiento están en un país que la AAIP no considera adecuado (por ejemplo, Estados Unidos), hace falta un contrato con cláusulas modelo (Disposición 60-E/2016 o las de la Resolución 198/2023) o el consentimiento del titular. Revisar los términos de tratamiento de datos de cada proveedor.

## Cuánto tiempo los guardamos

- **Mientras tu cuenta esté activa**, guardamos los datos de la cuenta y tu contenido.
- **Si das de baja la cuenta**, en ese momento se borran o se anonimizan tus datos. El detalle está en [Eliminación de la cuenta](/legal/eliminacion-cuenta).
- **Copias de seguridad:** se conservan [COMPLETAR: plazo, por ejemplo 30 días] y después se eliminan. Si hubiera que restaurar una copia, se vuelven a aplicar las bajas pedidas en ese plazo.
- **Registros técnicos:** la IP del límite de intentos, como máximo una hora. [COMPLETAR: plazo de los registros del servidor].

## Cómo los protegemos

- Conexión cifrada (HTTPS).
- Contraseñas con *hash* BCrypt.
- Sesión en una cookie que el JavaScript no puede leer, con protección contra CSRF.
- Cierre de todas las sesiones al cerrar sesión o dar de baja la cuenta.
- Límite de intentos de inicio de sesión.
- Controles de acceso por campaña.
- Revisión de dependencias y pruebas de seguridad automáticas.

Si ocurriera un incidente de seguridad que afecte tus datos, te avisaremos y lo informaremos a la autoridad cuando corresponda.

## Tus derechos

Podés pedir en cualquier momento:

- **Acceso:** saber qué datos tuyos tenemos. Lo respondemos dentro de los 10 días corridos (Ley 25.326, art. 14).
- **Rectificación y actualización:** corregir datos equivocados. Buena parte la podés hacer vos desde tu perfil; si no, lo hacemos dentro de los 5 días hábiles (art. 16).
- **Supresión:** borrar tus datos. Podés hacerlo vos mismo dando de baja la cuenta (ver [Eliminación de la cuenta](/legal/eliminacion-cuenta)).
- **Retirar tu consentimiento** para los datos opcionales (biografía y foto), borrándolos desde tu perfil.

Escribinos a [COMPLETAR: email de contacto] desde el email de tu cuenta. Podemos pedirte que confirmes tu identidad.

El titular de los datos personales tiene la facultad de ejercer el derecho de acceso a los mismos en forma gratuita a intervalos no inferiores a seis meses, salvo que se acredite un interés legítimo al efecto conforme lo establecido en el artículo 14, inciso 3 de la Ley Nº 25.326.

La Agencia de Acceso a la Información Pública, en su carácter de órgano de control de la Ley Nº 25.326, tiene la atribución de atender las denuncias y reclamos que interpongan quienes resulten afectados en sus derechos por incumplimiento de las normas vigentes en materia de protección de datos personales.

## Personas fuera de Argentina

Goblin Master se opera desde Argentina y se rige por la ley argentina. Si vivís en otro país, podés usarlo igual, y te reconocemos los derechos de esta política.

> [!REVISAR] RGPD (art. 3.2): se aplica a responsables fuera de la Unión Europea que ofrecen bienes o servicios a personas en la Unión o que monitorean su comportamiento. Goblin Master no tiene rastreo ni analítica, y el servicio no se dirige especialmente a la Unión Europea; pero está en español e inglés y es gratuito para cualquiera. Evaluar si estar disponible en español alcanza para considerar que se dirige a España. Esta política ya sigue en buena medida el esquema del RGPD (bases legales, derechos, plazos), pero si aplicara faltaría al menos designar un representante en la Unión (art. 27) e informar el derecho a reclamar ante una autoridad europea.

## Menores de edad

Goblin Master no está pensado para menores de [COMPLETAR: edad mínima] años. Si sos madre, padre o tutor y creés que un menor nos dio datos sin autorización, escribinos y los borraremos.

## Cambios en esta política

Si cambiamos esta política, publicaremos la versión nueva con su fecha. Si el cambio afecta cómo usamos tus datos, te lo avisaremos y, cuando haga falta, te pediremos que lo aceptes de nuevo.
