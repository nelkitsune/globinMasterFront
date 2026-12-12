# Propiedad intelectual y licencias

**Versión:** 2026-12-10 · **Última actualización:** 10 de diciembre de 2026

Goblin Master combina código propio, reglas de *Pathfinder* publicadas como contenido abierto, traducciones de la comunidad y componentes de código abierto. Acá están las licencias de cada parte y los créditos que exigen.

> [!REVISAR] Borrador preparado para revisión profesional. Normativa y licencias consideradas: Ley 11.723 de Propiedad Intelectual, Ley 22.362 de Marcas, Open Game License 1.0a, Community Use Policy de Paizo (versión del 22 de agosto de 2024), GNU GPL v3, SIL Open Font License 1.1 y licencias MIT, ISC, Apache 2.0, BSD, EPL/EDL, LGPL y CC BY 4.0 de las dependencias.

## Goblin Master

El código, el diseño, los textos propios de la interfaz y la marca "Goblin Master" pertenecen a [COMPLETAR: titular]. [COMPLETAR: licencia del código fuente, por ejemplo "todos los derechos reservados" o una licencia abierta; hoy el repositorio no tiene archivo LICENSE].

> [!REVISAR] Antes de elegir una licencia para el código, tener en cuenta que el archivo con el contenido importado (`official-content.json.gz`) deriva de datos publicados bajo GPLv3 (ver más abajo).

## Paizo y *Pathfinder*

*Pathfinder* es una marca registrada de Paizo Inc. Goblin Master usa marcas y obras de Paizo bajo su **Community Use Policy**, que exige publicar este aviso textual:

> Goblin Master uses trademarks and/or copyrights owned by Paizo Inc., used under Paizo's Community Use Policy (paizo.com/licenses/communityuse). We are expressly prohibited from charging you to use or access this content. Goblin Master is not published, endorsed, or specifically approved by Paizo. For more information about Paizo Inc. and Paizo products, visit paizo.com.

En español: Goblin Master usa marcas y/o derechos de autor de Paizo Inc., bajo la Community Use Policy de Paizo ([paizo.com/licenses/communityuse](https://paizo.com/licenses/communityuse)). Tenemos expresamente prohibido cobrarte por usar este contenido o acceder a él. Goblin Master no está publicado, avalado ni aprobado específicamente por Paizo. Para más información sobre Paizo Inc. y sus productos, visitá [paizo.com](https://paizo.com).

Para cumplir esa política, Goblin Master:

- es **gratuito** y el compendio se puede consultar sin cuenta ni ningún otro requisito;
- **no** dice ni sugiere que Paizo lo reconozca o lo avale;
- no imita la presentación visual (*trade dress*) de los productos de Paizo;
- no admite contenido para adultos ni inapropiado para menores (ver [Normas de la comunidad](/legal/normas-comunidad));
- publica un contacto actualizado (ver [Contacto](/legal/terminos#contacto)).

La política permite aceptar donaciones, tener publicidad web y patrocinios identificados como tales, siempre que el acceso siga siendo gratuito. **No** permite cobrar por el acceso ni operar como un negocio basado en material de Paizo.

Goblin Master se financia con **publicidad web** (anuncios de Google). Los anuncios los elige la red publicitaria, no Paizo: que aparezcan no significa que Paizo avale el sitio ni a los anunciantes, y ningún contenido de Paizo se muestra detrás de un anuncio o de un pago.

> [!REVISAR] **Bloqueante si Goblin Master pasa a cobrar o a operar como negocio.** La Community Use Policy deja de aplicarse y todos los permisos se revocan automáticamente (punto 6). La Pathfinder Compatibility License solo autoriza un logo de compatibilidad, no el uso de textos de ambientación. Para un modelo pago habría que consultar a Paizo por una licencia comercial. Donaciones, publicidad web y patrocinios identificados sí están permitidos.

## Reglas del juego: Open Game License

El texto de las reglas (conjuros, dotes y reglas generales) proviene de libros de *Pathfinder Roleplaying Game* primera edición y se usa como **Open Game Content** bajo la Open Game License 1.0a. El texto completo de la licencia, qué partes son contenido abierto y el aviso de copyright de cada libro usado están en [Licencias y créditos](/legal/licencias).

> [!REVISAR] **Importante.** El contenido importado proviene de **124 libros fuente**, muchos de ambientación (*Inner Sea*, *Golarion*, aventuras). Paizo declara como Product Identity los nombres propios, lugares y deidades de esos libros, que aparecen en nombres y descripciones de algunos conjuros y dotes. Para un proyecto no comercial, la Community Use Policy permite referenciarlos de forma descriptiva; con ingresos que excedan lo que la política permite, habría que revisar o filtrar ese contenido. El listado de libros está en [Licencias y créditos](/legal/licencias).

## Datos, traducciones, tipografías e íconos

Los datos del compendio salen de dos proyectos de la comunidad (Foundry VTT y pf1e-es, bajo GPLv3), y la interfaz usa las tipografías Alegreya (SIL Open Font License) e íconos basados en Feather (MIT). Los detalles y los textos de esas licencias están en [Licencias y créditos](/legal/licencias#datos-y-traducciones-de-la-comunidad).

> [!REVISAR] La GPLv3 alcanza a la distribución de obras derivadas. Mostrar el contenido desde un servidor no es "distribuir" en el sentido de la GPLv3 (no es la AGPL). Pero si el repositorio de Goblin Master se publica, el archivo de datos generado es una obra derivada: hay que distribuirlo bajo GPLv3, con aviso de la licencia y acceso a la fuente, y que eso sea compatible con la licencia elegida para el resto del código. Confirmar también la licencia de pf1e-es en su repositorio.

## Componentes de código abierto

Goblin Master se construye con software de código abierto, entre otros: Next.js, React, next-intl, axios y zustand en la interfaz; Spring Boot, Hibernate, Flyway, jjwt y el conector de MySQL en el servidor. Sus licencias son permisivas (MIT, ISC, Apache 2.0, BSD, EPL/EDL) salvo:

- **Hibernate ORM:** LGPL 2.1, usada como biblioteca sin modificar;
- **MySQL Connector/J:** GPLv2 con la *Universal FOSS Exception* de Oracle;
- **caniuse-lite:** CC BY 4.0 (datos usados al compilar);
- **libvips** (vía `sharp`): LGPL 3.0, paquetes opcionales del optimizador de imágenes de Next, que Goblin Master no usa.

> [!REVISAR] Si se distribuye una imagen de Docker con el servidor, incluir los avisos de licencia de las dependencias (un archivo de terceros generado al compilar) y revisar las condiciones de la LGPL y la GPLv2 con excepción FOSS para esa distribución.

## Tu contenido

Lo que cargás en Goblin Master sigue siendo tuyo (ver [Términos y condiciones](/legal/terminos)). Si creés que alguien subió contenido que infringe tus derechos, escribinos a [COMPLETAR: email de contacto] indicando qué contenido es, por qué infringe tus derechos y cómo contactarte. Lo revisaremos y, si corresponde, lo quitaremos.
