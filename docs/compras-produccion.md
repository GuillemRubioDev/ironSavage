# Compras para producción: guía de la reunión

Guía para contratar con el dueño el dominio, el correo y el servidor. Todo va **a nombre de la empresa** y sin usar
emails personales. El plan completo está en [plan-salida-produccion.md](plan-salida-produccion.md).

> Este repositorio es público: no apuntes aquí contraseñas, códigos, direcciones IP ni los emails de las cuentas.

## Resultado (actualizado el 22/12/2026)

Lo que se contrató al final cambia parte de lo que propone esta guía; manda este apartado.

- **Dominio:** `ironsavagesuplements.com`, comprado dentro de Google Workspace. Lo factura Google y los DNS están en
  Squarespace. Para dejar Workspace algún día, antes hay que reclamar el dominio en Squarespace o caducará.
- **Correo:** Google Workspace Business Starter, plan flexible. Dos usuarios: `admin@` (superadministrador y cuenta
  técnica) y el del dueño. `info@`, `pedidos@`, `soporte@`, `facturacion@` y `develop@` son alias gratis de `admin@`.
  La tienda envía por SMTP con una contraseña de aplicación de `admin@`. SPF, DKIM y DMARC (`p=none`) activos.
- **OVH:** cuenta de tipo empresa con verificación en dos pasos.
- **Servidor de producción: pendiente.** OVH canceló el pedido del 18/12 por falta de existencias y lo abonó entero.
  El 22/12 no tenía ningún VPS disponible. Falta decidir si esperar o contratar en otro proveedor; si se cambia,
  hay que actualizar el proveedor de alojamiento en los textos legales.

## Qué tiene que traer el dueño

- [ ] Portátil y móvil (para los SMS y códigos).
- [ ] Tarjeta de la empresa.
- [ ] CIF, razón social exacta, domicilio fiscal y DNI.

## Paso a paso

### 1. Gmail nuevo: la cuenta base

Es el email que se pone cuando OVH o Google pidan uno. Hay que conservarlo siempre: si falla el dominio, es la forma de
recuperar lo demás.

- [ ] Crear una cuenta gratuita solo para la empresa.
- [ ] Teléfono de recuperación: el del dueño.
- [ ] Verificación en dos pasos con app de autenticación: escanear **el mismo QR con los dos móviles**.

### 2. Bitwarden

- [ ] Una cuenta para cada uno y una organización compartida (gratis).
- [ ] Guardar ahí todas las contraseñas y los códigos de recuperación.

### 3. Cuenta de OVHcloud

- [ ] Cuenta nueva de tipo **empresa**, con el CIF y el Gmail del paso 1.
- [ ] Verificación en dos pasos con los dos móviles.

### 4. Dominio (en OVH)

- [ ] Antes de pagar, buscar el nombre en [TMview](https://www.tmdn.org/tmview/) (España y UE, clases 5, 25 y 35).
- [ ] Titular: la **empresa**.
- [ ] Renovación automática: sí. Hosting y correo de OVH: no.
- [ ] Si llega un email para validar el titular, confirmarlo en el momento.

### 5. Google Workspace Business Starter

- [ ] Empezar la prueba de 14 días con «ya tengo un dominio». Email actual y de recuperación: el Gmail del paso 1.
- [ ] Crear dos usuarios:

| Cuenta | Quién | Alias gratis |
|---|---|---|
| `atencionalcliente@` (superadministrador) | El dueño | `info@`, `privacidad@`, `facturacion@` |
| `serviciotecnico@` (administrador) | El desarrollador | `no-reply@` (remitente de la tienda) |

- [ ] En la zona DNS de OVH, añadir lo que dé Google: verificación (TXT), MX, SPF y DKIM. Borrar los MX y SPF de OVH.
      El DKIM puede tardar uno o varios días en estar disponible.
- [ ] **Prueba clave:** en `serviciotecnico@`, activar la verificación en dos pasos y crear una contraseña de aplicación en
      <https://myaccount.google.com/apppasswords>. La tienda la necesita para enviar. No contratar el plan anual hasta
      tenerla.

Límite de envío al empezar: 500 emails al día. Sube a 2.000 tiempo después de pasar a la versión de pago.

### 6. Servidor en OVH: VPS-2 (gama 2027)

- [ ] 4 vCores, 8 GB de RAM y 75 GB NVMe, con **Ubuntu 24.04**, en Francia o Alemania.
- [ ] Copia automática de 7 días: sí. Windows, Plesk y cPanel: no.
- [ ] Pago mensual sin compromiso.
- [ ] Si pide una clave SSH, crearla en el PC y pegar el contenido del archivo `.pub` (nunca el otro archivo):

```powershell
ssh-keygen -t ed25519 -f "$HOME\.ssh\ironsavage_prod"
```

## Coste (sin IVA, precios del 15/12/2026)

| Qué | Precio |
|---|---|
| VPS-2 | 8,49 €/mes (7,21 € con 12 meses) |
| Copia de 7 días | 1,84 €/mes |
| Workspace, 2 cuentas | 16,20 €/mes flexible, o 13,60 € con plan anual |
| **Total** | **unos 26,50 €/mes**, más el dominio (unos 10 €/año) |

## Qué pedirle también al dueño

- [ ] **Banco:** solicitar el TPV virtual Redsys.
- [ ] **Abogado y gestoría:** textos legales, registro sanitario y datos de facturación.
- [ ] **Excel 1** (`docs/produccion/IronSavage-1-Para-rellenar-el-dueno.xlsx`): entregárselo para que lo rellene.

## Después de la reunión

1. Apuntar en Bitwarden el dominio, la IP del servidor y el usuario inicial que envíe OVH.
2. Crear los registros DNS de la tienda y preparar el servidor ([despliegue.md](despliegue.md)).
3. Configurar el envío de emails y probarlo.
4. Poner usuario y contraseña de acceso a la tienda, como en develop, durante los primeros días. Hoy solo está montado
   para develop: hay que prepararlo para producción. Se quita al abrir al público.
