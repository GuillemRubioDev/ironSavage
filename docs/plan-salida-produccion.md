# Plan de salida a producción — Iron Savage

Revisión del 01/12/2026, actualizada el 09/12/2026 (atletas y puntos, Veri\*Factu aplazado). Recoge qué está hecho, qué falla o falta, qué hay que contratar, cómo se traspasa todo a la
empresa y el calendario para abrir la tienda al público.

**Archivos de trabajo** (carpeta [`docs/produccion/`](produccion/)):

| Archivo | Para quién | Qué es |
|---|---|---|
| `IronSavage-1-Para-rellenar-el-dueno.xlsx` | **El dueño, solo** | Sin tecnicismos. Datos legales (cada uno con el marcador que sale hoy en la web, p. ej. `[DOMICILIO SOCIAL COMPLETO]`, y la celda donde escribe lo que debe aparecer), decisiones del negocio, preguntas para el banco, la gestoría y el abogado, y textos de la tienda y de los emails. Lo rellena y lo devuelve. |
| `IronSavage-2-Lo-hacemos-juntos.xlsx` | **El dueño y el desarrollador** | Las cuentas a nombre de la empresa (OVH, dominio, Workspace, Bitwarden, GitHub, servidores, Redsys…) repartidas en 9 sesiones cortas, con qué traer a cada una, los ajustes técnicos propuestos y un glosario. |
| `IronSavage-3-Plantilla-de-catalogo.xlsx` | **El dueño** | Categorías, productos y variantes. Ejemplos completos (ISO SAVAGE y un accesorio) y una columna que dice qué le falta a cada producto. Es el formato que leerá el importador de catálogo. |
| `IronSavage-Plan-de-salida.xlsx` | El desarrollador | Las 55 tareas día a día, con su responsable, para ir marcando. Las atrasadas salen en rojo. |

Los Excel rellenados **no se suben al repositorio**: se guarda en el Drive de la empresa. Contraseñas y claves,
siempre en el gestor de contraseñas (Bitwarden), nunca en el Excel.

Sustituyen a `Datos-pendientes-produccion.xlsx` y `Checklist-Puesta-en-Produccion.xlsx`, que estaban en la raíz.

Documentos relacionados: [despliegue.md](despliegue.md), [legal.md](legal.md),
[iva-envios-facturacion.md](iva-envios-facturacion.md), [guia-imagenes.md](guia-imagenes.md) y
[../PRODUCTION_OPERATIONS.md](../PRODUCTION_OPERATIONS.md).

---

## 1. Cómo lo vamos a hacer

1. **Reunión de arranque con el dueño.** Se le entregan los tres Excel y ese mismo día pide el TPV al banco y habla con la
   gestoría y el abogado, que es lo que más tarda.
2. **El dueño crea las cuentas a nombre de la empresa** (Excel 2, en sesiones con el desarrollador): OVH, dominio, Google Workspace,
   Bitwarden y GitHub. El desarrollador solo recibe acceso.
3. **El desarrollador traspasa lo que hoy está a su nombre**: el repositorio, el servidor de develop y las
   credenciales.
4. **Mientras el dueño rellena el Excel**, el desarrollador prepara el correo, los servidores, los avisos, las copias
   de seguridad y las mejoras pendientes de la tienda.
5. **Cuando vuelve el Excel**, el desarrollador mete los datos en la tienda, carga el catálogo real en develop y se
   prueba todo.
6. **Salida a producción, pagos reales, apertura suave y, después, apertura al público.**

Fechas: apertura suave el **13/01/2027** y apertura al público el **18/01/2027** (ver el plan). Lo que puede retrasarlo:
el banco, el abogado y el registro sanitario.

**Veri\*Factu queda fuera de esta salida.** Hacienda anunció en octubre de 2026 el aplazamiento a octubre de 2028 para
todos. La tienda lo deja preparado (el enganche está en el plugin de facturas), pero no se activa ni se prueba en la
primera salida; se conecta después de la apertura. La gestoría debe confirmar que el aplazamiento ya está en el BOE:
si no lo estuviera, las sociedades estarían obligadas desde el 1/1/2027 y habría que replanificar.

## 2. Qué está hecho

| Área | Estado |
|---|---|
| Tienda | Rediseño completo en español e inglés. Ficha con información alimentaria, sabores, envío gratis, novedades, reseñas, noticias, atletas con código, puntos, accesibilidad AA, páginas legales, cookies con consentimiento y GA4 preparado. |
| Backend | Redsys (firma verificada y comprobación del importe), facturas y rectificativas en PDF, 9 emails automáticos, Canarias/Ceuta/Melilla sin IVA, aceptación de las condiciones guardada en cada pedido, compra solo con cuenta. |
| Seguridad | CORS cerrado, cookie Secure, límites de peticiones, herramientas de depuración solo en local, cabeceras de seguridad y tokens fuera de los logs. |
| Despliegue | Develop se despliega solo tras pasar el CI, con limpieza de Docker y copia antes de desplegar en producción. |
| Atletas y puntos (09/12/2026, sin commit) | El atleta cobra **solo en puntos** para comprar en la tienda, nunca en dinero. Paga con puntos sin el tope de 20 € de los clientes (tope opcional por atleta en el panel), pero nunca el envío. El envío no genera puntos a nadie. Los códigos nuevos salen con 10 % de descuento y 10 % de recompensa, editables por código y por atleta. Los puntos no caducan. Página «Mi cuenta > Atleta» con cómo funciona, de dónde sale cada punto, cómo gastarlos y preguntas frecuentes; condiciones en los términos (apartados 11 y 12). |
| Calidad (09/12/2026) | Typecheck y build del servidor sin errores. Tests del servidor 172/172 y de la tienda 156/159: los 3 que fallan son de la herramienta de actualización del storefront y fallan solo en Windows (symlinks). El CI de Linux pasa. |

## 3. Errores y riesgos encontrados

**Bloquea** = no se puede abrir sin resolverlo.

| # | Qué | Gravedad | Qué hacer |
|---|---|---|---|
| 1 | **Veri\*Factu.** La tienda emite facturas y deberán enviarse a Hacienda con un sistema verificable. El RDL 15/2025 fijaba el 1/1/2027 para sociedades; Hacienda anunció en octubre de 2026 el aplazamiento a octubre de 2028. **Aplazado: no entra en esta salida.** | Baja (si el BOE lo confirma) | Gestoría: confirmar el BOE (plan, 16/12). Después de la apertura: opción A (proveedor con API; el enganche ya está en el plugin de facturas) u opción B (facturas fuera de la tienda). |
| 2 | **Datos legales vacíos** (16 campos en `company.ts`) y el aviso «Borrador». | Bloquea | Excel → abogado. |
| 3 | Sin las variables `INVOICE_STORE_*`, las facturas salen con «NIF/CIF PENDIENTE» **sin error**. | Bloquea | Que producción no arranque sin ellas (plan, 3/12). |
| 4 | **Venta de complementos alimenticios**: registro sanitario, notificación de cada producto a la AESAN y frases de salud autorizadas. | Bloquea | Abogado (Excel, «Legal»). |
| 5 | Falta todo lo que hay que contratar: dominio, correo, servidor y TPV. | Bloquea | Apartado 5. |
| 6 | El **repositorio está en una cuenta personal y es público**; `master` va 111 commits por detrás y las ramas no están protegidas. | Bloquea | Traspaso a la organización de la empresa (apartado 6). |
| 7 | **Copias de seguridad solo dentro del servidor**, y las facturas hay que conservarlas por ley. | Alta | Copia nocturna en Object Storage (plan, 18/12). |
| 8 | **Nadie se entera si algo falla**: ni si cae la web, ni si falla un pago, un email o la copia. | Alta | Avisos a `serviciotecnico@` (apartado 4.3). |
| 9 | **Devoluciones**: reembolsar en el panel **no devuelve el dinero** a la tarjeta. | Media | Devolver en el portal de Redsys y después registrarlo en el panel; la rectificativa sale sola. |
| 10 | No hay email de **«pedido enviado»** con seguimiento. | Media | Plan, 9/12. |
| 11 | El email «Hemos recibido tu pedido» se envía **antes de pagar**: quien abandona en Redsys recibe un email engañoso. | Media | Quitarlo y dejar «Pago confirmado» como confirmación (plan, 9/12). |
| 12 | El arreglo de Redsys para iPhone/Safari no se ha probado. | Media | Plan, 21/12 y 11/01. |
| 13 | Faltan la revisión de seguridad final y la prueba de carga. | Media | Plan, 04/01 y 08/01. |
| 14 | Develop tiene pendiente un reinicio (kernel). | Baja | Plan, 14/12. |
| 15 | **Puntos de los atletas**: pagarles con producto puede ser una retribución en especie. | Media | Gestoría (Excel 1, hoja 3, pregunta 15). |
| 16 | **Disco de los servidores.** Tras cada despliegue, develop queda en unos 21 GB de 38 (estable: la limpieza funciona y los registros tienen tope). Lo que sí crece es la base de datos y las imágenes, y hoy nadie avisaría si el disco se llenara. La imagen del backend ocupa 3,5 GB. | Media | Aviso de disco al 80 % (plan, 16/12). Tope de 500 MB a los registros del sistema y adelgazar la imagen del backend (plan, 11/12). |

## 4. Correo

### 4.1 Servicio elegido: Google Workspace (Business Starter)

Un solo servicio que hace las dos cosas:
- **Buzones reales** con el dominio, que se leen desde Gmail o el móvil.
- **Envío de los emails automáticos** de la tienda (verificación de cuenta, cambio de contraseña, pago confirmado,
  facturas, rectificativas, cancelaciones, pedido enviado) y de los **avisos de errores**.

Por qué este:
- **Funciona con la tienda sin tocar código**: la app ya envía por SMTP con usuario y contraseña.
- **Precio**: 6,80 €/usuario/mes con pago anual u 8,10 € con pago mensual. Las direcciones extra (alias) son gratis.
- **Entrega**: muy buena, porque Gmail confía en Google.
- **Límite**: hasta 2.000 emails al día por cuenta, que da para unos 500 pedidos diarios. Si algún día no basta, se
  añade un servicio de envío masivo sin cambiar los buzones.

Descartados:
- **Microsoft 365**: está retirando el SMTP con usuario y contraseña.
- **Zoho Mail**: más barato, pero con límites de envío bajos y peor entrega.
- **Brevo solo**: no da buzones; habría que contratar otro servicio aparte.

### 4.2 Cuentas y direcciones

| Dirección | Tipo | Quién la usa | Para qué |
|---|---|---|---|
| `atencionalcliente@` | **Cuenta (licencia 1)**, superadministrador de Workspace | La empresa | Clientes, devoluciones, reclamaciones. Las respuestas a los emails de la tienda llegan aquí. |
| `serviciotecnico@` | **Cuenta (licencia 2)**, administrador | Quien lleve la parte técnica (hoy el desarrollador; mañana otra persona) | Desde aquí envía la tienda y aquí llegan los avisos de errores, los fallos de despliegue de GitHub y UptimeRobot. |
| `info@`, `privacidad@`, `facturacion@` | Alias gratis de `atencionalcliente@` | La empresa | Web, RGPD, facturas. |
| `no-reply@` | Alias gratis de `serviciotecnico@` | La tienda | Remitente de los emails automáticos. |

Los emails automáticos salen como **«Iron Savage &lt;no-reply@dominio&gt;»** con «Responder a» `atencionalcliente@`:
si un cliente contesta, lo lee atención al cliente.

En el `.env.prod`:
- `EMAIL_PROVIDER=smtp`, `SMTP_HOST=smtp.gmail.com`, `SMTP_PORT=587`, `SMTP_SECURE=false`.
- `SMTP_USER=serviciotecnico@…` y `SMTP_PASSWORD=` la contraseña de aplicación de Google. Requiere la verificación en
  dos pasos; la contraseña va a Bitwarden.
- `EMAIL_FROM` y `EMAIL_REPLY_TO` como arriba.

En el DNS de OVH: **MX** de Google, **SPF** (`include:_spf.google.com`), **DKIM** (se genera en la consola de
Workspace) y **DMARC** (empezar con `p=none`). Comprobarlo con mail-tester.com (≥ 9/10).

En develop se usa el mismo SMTP con `EMAIL_STORE_NAME=Iron Savage (PRUEBAS)`: se ve claro y solo hay datos de prueba.

### 4.3 Avisos cuando algo sale mal (todos a `serviciotecnico@`)

**Provisional:** hasta que exista `serviciotecnico@`, los avisos van al Gmail personal del desarrollador. La dirección se
pone en la variable `ALERT_EMAIL` del `.env.prod` de cada servidor (nunca en el repositorio). Al crear el correo de la
empresa hay que cambiarla (apartado 6).

| Qué falla | Quién avisa | Estado |
|---|---|---|
| La web o la API no responden | UptimeRobot (gratis, desde fuera: avisa aunque el servidor esté muerto) | Por hacer |
| Pago de Redsys con importe distinto, error en la notificación, email que no sale, factura que no se genera | La propia tienda (plugin nuevo de avisos, con un límite para no inundar el buzón) | Por desarrollar |
| La copia nocturna falla, el disco pasa del 80 % o un contenedor se cae | Script del servidor por cron (una comprobación al día) | Por hacer |
| Un despliegue falla | GitHub (notificaciones de la organización) | Al traspasar el repo |
| El certificado HTTPS no se renueva | Let's Encrypt (`CADDY_EMAIL=serviciotecnico@`) | Al montar producción |

## 5. Qué hay que contratar (todo a nombre de la empresa)

| Qué | Coste aproximado (sin IVA) |
|---|---|
| Cuenta de OVHcloud de la empresa | 0 € |
| Dominio `.com` + `.es` | 10–20 €/año |
| Google Workspace, 2 cuentas | ~14 €/mes (pago anual) |
| VPS-2 de producción | ~8,5 €/mes |
| VPS-1 de pruebas (develop) | ~5 €/mes |
| Object Storage para las copias | < 1 €/mes |
| Bitwarden (organización, 2 usuarios) | 0 € |
| GitHub (organización Free, repositorio privado) | 0 € |
| UptimeRobot, Google Analytics, Search Console | 0 € |
| TPV Redsys | Comisión por cobro (se negocia con el banco) |
| Abogado (textos, sanidad, contratos) y gestoría | Según presupuesto |
| Registro de marca en la OEPM (recomendado) | Tasa por clase |

Más o menos **28 €/mes** fijos, más las comisiones del banco y los profesionales. Los certificados HTTPS son gratis.

## 6. Desvincular el proyecto de las cuentas personales

Objetivo: que la empresa sea la titular de todo y que el desarrollador solo tenga accesos que se le puedan retirar. Si
otra persona toma el relevo, se le dan los mismos accesos y la cuenta `serviciotecnico@`.

| Qué | Hoy | Después | Cómo |
|---|---|---|---|
| Repositorio | Cuenta personal de GitHub, público | Organización de la empresa, **privado** | Settings → Transfer ownership. GitHub conserva el historial, las PR y redirige la URL antigua. Volver a comprobar los environments y los secretos de Actions, poner una deploy key de lectura en cada servidor y actualizar el `remote` de `/opt/ironsavage`. |
| Servidor de develop | Cuenta personal de OVH | Cuenta OVH de la empresa | Traspaso del servicio (cambio de contacto) o un VPS-1 nuevo en su cuenta, montado con `docs/despliegue.md`. |
| Credenciales | Archivos en el PC del desarrollador (`C:\Users\Usuario\.ironsavage\`) | Bitwarden de la empresa | Pasarlas y después borrar las copias personales. |
| Claves SSH | Personales | Una por persona y por servidor | Al terminar la relación, se borra la clave de esa persona del servidor. |
| Panel de la tienda | Superadministrador compartido | Superadministrador de la empresa y un usuario propio por persona | Panel → Administradores. |
| Correo, GA4, Search Console, UptimeRobot | — | Creados con cuentas de la empresa | Hoja 1 del Excel. |
| Banco / Redsys | — | Contrato y portal de la empresa | El desarrollador, como mucho, tiene un usuario de consulta. |
| Contratos | — | Encargado del tratamiento (RGPD art. 28) y cesión o propiedad del código | Abogado. |
| Destino de los avisos | Gmail personal del desarrollador (provisional) | `serviciotecnico@` | Cambiar `ALERT_EMAIL` en el `.env.prod` de cada servidor y en UptimeRobot, y lanzar un aviso de prueba. |
| Conocimiento | En la cabeza del desarrollador | `docs/` del repositorio y un documento de traspaso | Plan, 22/01. |

## 7. Redsys: qué hablar con el banco

Las preguntas también están en el Excel (área «Pagos»).

1. **TPV Virtual Redsys con integración por «Redirección»** y firma **HMAC SHA-256**.
2. **Notificación online por HTTP POST** a `https://api.<dominio>/payments/redsys/notify`.
3. **EUR**, **3D Secure (EMV3DS)** y si admite tarjetas extranjeras.
4. Que den: **FUC**, **terminal**, **clave de pruebas** y después **clave de producción**, y **acceso al portal de
   Redsys** para ver cobros y hacer devoluciones.
5. Condiciones: **comisión por operación**, cuota, plazo de abono y coste de las devoluciones.
6. Opcional: **Bizum** (un desarrollo pequeño).

Cómo se pasa a real:
1. Con las credenciales de pruebas, configurar develop y hacer las operaciones que pida el banco (correcta, denegada,
   cancelada), también desde un iPhone.
2. El banco activa producción.
3. Poner las credenciales reales en el `.env.prod` de producción con `REDSYS_ENVIRONMENT=production`.
4. Compra real de 1 producto, devolverla desde el portal y comprobar el email, la factura y la rectificativa.

## 8. Lista del día de la apertura

- [ ] La tienda carga con candado y sin contraseña; `www` y `.es` redirigen.
- [ ] Ninguna página legal tiene `[CORCHETES]` ni el aviso de borrador.
- [ ] Registro → email de verificación en Gmail y Outlook (no en spam) → inicio de sesión → recuperar contraseña.
- [ ] Compra real: pago confirmado y factura con los datos fiscales correctos.
- [ ] Devolución desde Redsys y rectificativa.
- [ ] Prueba de los avisos: parar un contenedor en un momento tranquilo y comprobar que llega el email.
- [ ] `docker compose ps` todo `healthy`, disco < 50 % y la copia de anoche en Object Storage.
- [ ] Los logs de arranque no avisan de Redsys de pruebas ni de email sin configurar.
- [ ] GA4 recibe visitas tras aceptar las cookies; sitemap enviado a Search Console.
