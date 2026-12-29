# Ramas, entornos y despliegue

## Resumen

| Rama | Dónde se ejecuta | Cómo llega |
|---|---|---|
| `master` | **Servidor de producción** (la tienda real) | **A mano, con el botón «Pasar a producción»** de GitHub, tras pasar el CI |
| `develop` | **Servidor de desarrollo** (pruebas del equipo, con contraseña) | Automático al hacer merge, tras pasar el CI |
| cualquier otra (`feature/...`, `fix/...`) | **El ordenador de cada persona** (`npm run dev`) | No se despliega |

```
feature/mi-cambio ──PR──▶ develop ──(CI ✔)──▶ servidor de desarrollo
                              │
                              └──botón «Pasar a producción»──▶ master ──▶ servidor de producción
```

## Flujo de trabajo del día a día

1. Actualiza `develop` y crea tu rama a partir de ella:
   ```bash
   git checkout develop && git pull
   git checkout -b feature/nombre-corto
   ```
2. Trabaja en local con `npm run dev` (ver «Entorno local» más abajo).
3. Sube la rama y abre un **PR contra `develop`**. El CI (`ci.yml` y `build-images.yml`)
   se ejecuta en el PR; no se puede hacer merge si falla.
4. Al hacer merge en `develop`, `deploy.yml` vuelve a pasar el CI y despliega en el
   servidor de desarrollo. Pruébalo allí.
5. Cuando `develop` esté probada y lista para salir, **pasa a producción** (apartado siguiente).

Nunca se hace push directo a `develop` ni a `master` (ver «Protección de ramas» más abajo).

## Pasar a producción

Nada llega a la tienda real por hacer merge: hay que pulsar un botón.

1. GitHub → **Actions** → **Pasar a producción** → **Run workflow**, con la rama `develop`.
2. En «confirmar», escribe `PRODUCCION` y pulsa **Run workflow**.

El workflow ([`pasar-a-produccion.yml`](../.github/workflows/pasar-a-produccion.yml)) pasa el CI
sobre `develop`, la lleva a `master` y despliega `master` en el servidor, que antes hace una copia
de seguridad. `master` es siempre lo que hay publicado y no se toca a mano. Si `master` tuviera algo
que no está en `develop`, se para y lo avisa: se publica justo lo que se ha probado.

**Correcciones urgentes:** siguen el mismo camino (rama → PR a `develop` → botón).

**Volver a la versión anterior:** el mismo botón, escribiendo en «version» el commit al que volver
(sale en el resumen de cada paso a producción).

## Entorno local (resto de ramas)

Cada persona trabaja con su propia base de datos y su propio `.env`, nunca con los
servidores:

```bash
npm install
cd apps/server && docker compose up -d postgres_db && cd ../..   # Postgres local
cp apps/server/.env.example apps/server/.env                     # y rellénalo
npm run dev                                                      # servidor + storefront
```

La primera vez, o para empezar con una base de datos vacía, sigue «Crear una base de
datos completamente nueva» en [database-migrations.md](database-migrations.md).

## Cómo funciona el despliegue

- [`.github/workflows/deploy.yml`](../.github/workflows/deploy.yml) se dispara con cada push a
  `develop` (y a mano desde la pestaña Actions). Primero ejecuta el CI completo y, si pasa,
  entra por SSH en el servidor de desarrollo. Producción usa el mismo paso de despliegue
  ([`.github/actions/desplegar`](../.github/actions/desplegar/action.yml)), lanzado con el botón.
- En el servidor se ejecuta [`scripts/deploy.sh`](../scripts/deploy.sh), tomado de la propia
  rama que se despliega. El script:
  1. comprueba que la rama es la del servidor (`DEPLOY_BRANCH` en su `.env.prod`), así
     producción nunca recibe `develop` por error;
  2. en producción, hace copia de seguridad con `scripts/backup.sh`;
  3. deja el repositorio en el commit exacto;
  4. construye y arranca los contenedores en el orden de [DOCKER_PRODUCTION.md](../DOCKER_PRODUCTION.md)
     (las migraciones se aplican solas al arrancar el servidor).
- Hay unos segundos sin servicio mientras se recrea el contenedor del servidor.
- `SITE_ACCESS` ([`Caddyfile`](../Caddyfile)) decide quién ve la tienda: con `password` pide
  usuario y contraseña y las dos webs envían `X-Robots-Tag: noindex`. En desarrollo es siempre
  así (`docker-compose.dev-server.yml`). La API queda sin contraseña para que lleguen las
  notificaciones de Redsys.

### Abrir la tienda al público

Producción arranca con `SITE_ACCESS=password`. Para abrirla, en el servidor:

1. En `.env.prod`, cambia a `SITE_ACCESS=public`.
2. `docker compose -f docker-compose.prod.yml --env-file .env.prod up -d caddy`

### Volver a una versión anterior

Con el botón (ver «Pasar a producción») o, en el servidor, con un commit que ya esté en la rama:

```bash
cd /opt/ironsavage
./scripts/deploy.sh master <sha-anterior>
```

Las migraciones de base de datos no se deshacen solas: si el problema es una migración,
restaura la copia previa al despliegue con `scripts/restore.sh` (ver `backups/postgres/`).

## Revisión diaria de los servidores

El workflow **Vigilar servidores** (`.github/workflows/vigilar-servidores.yml`) entra
cada mañana en los dos servidores y ejecuta `scripts/vigilar.sh`. Solo mira, no cambia
nada. Si algo no está bien, sale en rojo en Actions y GitHub manda un correo. También se
puede lanzar cuando quieras: Actions → Vigilar servidores → Run workflow.

| Aviso | Qué significa | Qué hacer |
|---|---|---|
| Disco por encima del 70 % | Queda poco margen para compilar los próximos despliegues | «Disco lleno», abajo |
| Almacenamiento de Docker que no es overlay2 | El servidor acumulará restos de cada compilación | «Almacenamiento de Docker», abajo |
| Caché de compilación de 3 GB o más | Un despliegue falló a medias o la limpieza no funciona | `docker builder prune -af` como `deploy` y mira el último despliegue en Actions |
| Un servicio no está arrancado o no está sano | La tienda o una parte de ella está caída | `docker compose -f docker-compose.prod.yml --env-file .env.prod ps` y `... logs --tail 100 <servicio>` |
| No hay copia de las últimas 26 horas (producción) | La copia nocturna de las 3:30 falló | Mira `backups/backup.log` y lanza `bash scripts/backup.sh` a mano |
| Reinicio pendiente | Ubuntu instaló actualizaciones de seguridad que no se aplican hasta reiniciar | «Reinicio pendiente», abajo |
| La copia fuera del servidor no se ha subido (producción) | La copia local está hecha, pero no llegó a Google Drive | «Copia de seguridad fuera del servidor», abajo |

Además, cada despliegue termina en rojo si al acabar la caché de compilación no se ha
vaciado o el disco pasa del 70 %, aunque la versión nueva ya esté publicada.

### Reinicio pendiente

Ubuntu instala solo las actualizaciones de seguridad cada noche (`unattended-upgrades`), pero las del
núcleo y de algunas librerías básicas no se aplican hasta reiniciar. Para reiniciar, con un usuario con
`sudo` y a una hora con pocas visitas (la tienda se para unos 2 minutos):

```bash
sudo apt-get update && sudo apt-get -y upgrade   # por si queda alguna pendiente
sudo systemctl reboot
```

Los contenedores arrancan solos al volver (`restart: unless-stopped`). Pasados un par de minutos,
comprueba que los cinco están sanos con `docker compose -f docker-compose.prod.yml --env-file .env.prod ps`
y que la web responde.

### Disco lleno

Un despliegue que se queda sin disco **no tumba la tienda**: `deploy.sh` compila la
versión nueva antes de sustituir la que funciona, y si falla se queda la anterior. Lo
que se para es publicar versiones nuevas.

1. Como `deploy`, en `/opt/ironsavage`: `df -h /` y `docker system df`.
2. Si la caché de compilación (`Build Cache`) es grande: `docker builder prune -af`.
3. Comprueba el almacenamiento de Docker (siguiente apartado): con el de containerd, lo
   que ocupa no sale en `docker system df` y hay que mirarlo con
   `sudo du -sh /var/lib/containerd`.
4. Si con todo limpio sigue por encima del 70 %, toca ampliar el disco del servidor.

### Almacenamiento de Docker

Los servidores tienen que usar el almacenamiento **clásico de Docker (overlay2)**.
Docker 29 instala por defecto el de containerd, y con él cada compilación deja restos
que `docker builder prune` y `docker image prune` no ven: en diciembre de 2026 llegaron
a 21 GB y llenaron el disco de desarrollo. `deploy.sh` se niega a desplegar si no es
overlay2 (la versión publicada sigue funcionando).

Comprobarlo: `docker info -f '{{.Driver}}'` tiene que decir `overlay2`.

**En un servidor nuevo**, justo después de instalar Docker (paso 2 de «Preparar un
servidor»):

```bash
echo '{"features": {"containerd-snapshotter": false}}' > /etc/docker/daemon.json
systemctl restart docker
```

**En un servidor que ya tiene la tienda funcionando** (con `sudo`; la tienda se para un
par de minutos; los volúmenes con la base de datos, las imágenes subidas y los
certificados no se tocan):

```bash
cd /opt/ironsavage
# 1. Copia de la base de datos y de las imágenes de Docker que están funcionando
mkdir -p /var/tmp/migracion
docker compose -f docker-compose.prod.yml --env-file .env.prod exec -T postgres \
  pg_dump -U vendure -Fc vendure > /var/tmp/migracion/vendure.dump
docker save -o /var/tmp/migracion/imagenes.tar \
  tienda-suple-prod-vendure-server tienda-suple-prod-vendure-worker \
  tienda-suple-prod-storefront caddy:2-alpine postgres:16-alpine
# 2. Cambiar el almacenamiento y reiniciar Docker (los contenedores desaparecen)
echo '{"features": {"containerd-snapshotter": false}}' > /etc/docker/daemon.json
systemctl restart docker
# 3. Cargar las imágenes y arrancar otra vez (en desarrollo, añade
#    -f docker-compose.dev-server.yml después del primer -f)
docker load -i /var/tmp/migracion/imagenes.tar
sudo -u deploy docker compose -f docker-compose.prod.yml --env-file .env.prod up -d
# 4. Cuando todo esté sano, vaciar el almacenamiento antiguo de containerd
for ns in moby moby_history; do
  for l in $(ctr -n $ns leases ls -q); do ctr -n $ns leases rm "$l"; done
done
for i in $(ctr -n moby images ls -q); do ctr -n moby images rm "$i"; done
du -sh /var/lib/containerd   # debería quedar en unos pocos MB
```

Borra `/var/tmp/migracion` cuando hayas comprobado que la tienda funciona.

## Copia de seguridad fuera del servidor

Cada noche a las 3:30, `scripts/backup.sh` hace la copia de producción (base de datos y archivos
subidos) en `backups/` del propio servidor y, como `.env.prod` tiene
`OFFSITE_REMOTE=drive:IronSavage-copias/produccion`, la sube con **rclone** a la carpeta
**IronSavage-copias/produccion** del Google Drive de `admin@`. En el servidor se guardan 14 días; en
Drive, los 4 últimos (`OFFSITE_RETENTION_DAYS`), para no ir llenando la cuenta.

- **Permiso:** rclone solo puede ver y tocar los archivos que ha creado él (permiso `drive.file`), no
  el resto del Drive. La configuración, con ese permiso, está en `/home/deploy/.config/rclone/rclone.conf`
  (solo la lee `deploy`); nunca va al repo.
- **Datos personales:** las copias contienen datos de clientes. Quedan en el Drive de la empresa
  (Google Workspace, con el mismo contrato de tratamiento de datos que el correo). No compartas esa
  carpeta con nadie.
- **Restaurar desde Drive** (si se ha perdido el servidor): descarga de Drive la última copia de
  `postgres/` y de `static/`, déjalas en `backups/postgres/` y `backups/static/` del servidor nuevo y
  sigue `scripts/restore.sh`.

**Si la revisión diaria avisa de que no se ha subido:** mira el final de `backups/backup.log`. Lo más
habitual es que Google haya retirado el permiso (por ejemplo, al cambiar la contraseña de `admin@`). Para
volver a darlo, en tu ordenador:

```bash
rclone authorize "drive" "eyJzY29wZSI6ImRyaXZlLmZpbGUifQ"   # abre el navegador: entra con admin@ y acepta
```

y sustituye el `token = …` de `/home/deploy/.config/rclone/rclone.conf` por el que imprime. Después
lanza `bash scripts/backup.sh` a mano para comprobarlo.

## Conectar a la base de datos de desarrollo (DBeaver, psql…)

En el servidor de desarrollo, Postgres escucha en `127.0.0.1:5432`: solo es accesible desde el
propio servidor, nunca desde internet. Se conecta con un **túnel SSH** que pasa por el usuario
`deploy` con tu clave.

En DBeaver: **Nueva conexión → PostgreSQL**.

- Pestaña **SSH**: marca *Use SSH Tunnel*.
  - Host: la IP del servidor · Puerto: `22` · Usuario: `deploy`
  - Autenticación: *Public Key* · Clave privada: tu clave SSH del servidor (p. ej. `~/.ssh/ironsavage_dev`)
- Pestaña **Principal**:
  - Host: `localhost` · Puerto: `5432`
  - Base de datos, usuario y contraseña: `DB_NAME`, `DB_USERNAME` y `DB_PASSWORD` del `.env.prod` del servidor.

Con psql, abre primero el túnel y conecta a tu puerto local:

```bash
ssh -N -L 15432:127.0.0.1:5432 deploy@<ip-del-servidor>
psql -h localhost -p 15432 -U vendure vendure
```

Es la base de datos del entorno de desarrollo: lo que cambies se ve en la tienda de desarrollo.
En producción Postgres **no** se publica; si algún día hace falta, mejor con un usuario de solo lectura.

## Preparar un servidor (una vez por servidor)

Lo mismo para desarrollo y producción; cambian el `.env.prod` y los dominios.

**Recomendado:** desarrollo con 2 vCPU y 4 GB de RAM (el `next build` necesita memoria),
producción con 4 vCPU y 8 GB. Ubuntu 24.04 LTS.

1. **DNS:** registros A/AAAA de los dos dominios del servidor apuntando a su IP. Por ejemplo:
   - producción: `tudominio.es`, `www.tudominio.es` y `api.tudominio.es`
   - desarrollo: `dev.tudominio.es` y `api-dev.tudominio.es`
2. **Docker** y git:
   ```bash
   curl -fsSL https://get.docker.com | sh
   apt-get install -y git
   # Almacenamiento clásico de Docker: el de containerd acumula restos de cada
   # compilación hasta llenar el disco (ver «Almacenamiento de Docker»).
   echo '{"features": {"containerd-snapshotter": false}}' > /etc/docker/daemon.json
   systemctl restart docker
   docker info -f '{{.Driver}}'   # tiene que decir overlay2
   ```
3. **Usuario de despliegue** (sin contraseña, solo con clave):
   ```bash
   adduser --disabled-password --gecos "" deploy
   usermod -aG docker deploy
   ```
4. **Cortafuegos:** abrir solo 22, 80 y 443.
   ```bash
   ufw allow OpenSSH && ufw allow 80 && ufw allow 443 && ufw enable
   ```
5. **Acceso de GitHub Actions al servidor.** En tu ordenador, genera un par de claves
   exclusivo para ese servidor:
   ```bash
   ssh-keygen -t ed25519 -C "github-deploy-dev" -f deploy_dev -N ""
   ```
   Copia `deploy_dev.pub` en `/home/deploy/.ssh/authorized_keys` del servidor. La privada
   (`deploy_dev`) irá al secreto `DEPLOY_SSH_KEY` de GitHub; después bórrala de tu ordenador.
6. **Acceso del servidor al repositorio** (el repo es privado). Como `deploy`:
   ```bash
   ssh-keygen -t ed25519 -C "ironsavage-servidor" -f ~/.ssh/id_ed25519 -N ""
   cat ~/.ssh/id_ed25519.pub
   ```
   Añade esa clave pública en GitHub → repo → Settings → **Deploy keys** (solo lectura).
7. **Clonar** (como `deploy`):
   ```bash
   sudo mkdir -p /opt/ironsavage && sudo chown deploy:deploy /opt/ironsavage
   git clone git@github.com:GuillemRubioDev/ironSavage.git /opt/ironsavage
   ```
8. **`.env.prod`:** `cp .env.prod.example .env.prod` y rellénalo con los valores de ese
   servidor (ver la tabla siguiente). Nunca se sube al repositorio.
9. **Primer despliegue** a mano, para ver que todo arranca:
   ```bash
   cd /opt/ironsavage
   ./scripts/deploy.sh develop     # o master en producción
   ```
10. **Configuración comercial mínima** (solo la primera vez, es idempotente):
    ```bash
    docker compose -f docker-compose.prod.yml --env-file .env.prod exec vendure-server node dist/seed.js
    ```

### Diferencias del `.env.prod` entre servidores

| Variable | Desarrollo | Producción |
|---|---|---|
| `DEPLOY_ENV` / `DEPLOY_BRANCH` | `development` / `develop` | `production` / `master` |
| `APP_ENV` | `test` | `production` |
| `PUBLIC_DOMAIN` / `API_DOMAIN` | dominios de desarrollo | dominios reales |
| `REDSYS_*` | comercio de pruebas, `REDSYS_ENVIRONMENT=test` | datos del banco, `REDSYS_ENVIRONMENT=production` |
| `EMAIL_PROVIDER` | `smtp` por Google (`smtp.gmail.com:587`, contraseña de aplicación de `admin@`) | `smtp` por **Brevo** (`smtp-relay.brevo.com:2525`): la Local Zone de Madrid de OVH bloquea 25, 465 y 587 |
| `SMTP_PASSWORD` | contraseña de aplicación de Google | clave SMTP de Brevo, guardada con `~/clave-brevo.sh`; **caduca el 28/12/2027** |
| `EMAIL_FROM` / `EMAIL_REPLY_TO` | `develop@` / `develop@` | `info@` / `soporte@` |
| `NEXT_PUBLIC_GA_ID` | vacío | ID real de GA4 |
| `DEV_BASIC_AUTH_USER` / `DEV_BASIC_AUTH_HASH` | usuario y hash de la contraseña del equipo | no se usan |
| `SITE_ACCESS` / `SITE_PASSWORD_USER` / `SITE_PASSWORD_HASH` | no se usan | `password` y sus datos hasta abrir; después, `public` |
| `WWW_DOMAIN` | vacío | `www.` del dominio |
| `INVOICE_STORE_*` | datos de prueba | datos fiscales reales, incluido el Registro Mercantil: sin ellos el servidor no arranca |
| Secretos (`COOKIE_SECRET`, `DB_PASSWORD`, `SUPERADMIN_PASSWORD`, `REVALIDATION_SECRET`…) | propios | propios y **distintos** de desarrollo |

El hash de una contraseña se genera con
`docker run --rm caddy:2-alpine caddy hash-password --plaintext 'la-contraseña'`, y en el
`.env.prod` cada `$` se escribe `$$`.

**Datos personales:** no copies la base de datos de producción a desarrollo sin
anonimizarla antes (RGPD). Desarrollo trabaja con datos de prueba.

## Configurar GitHub (una vez)

Todo en el repositorio → **Settings**.

### Environments

Settings → Environments → crear `development` y `production`.

En **cada uno**, añade estos secretos (Environment secrets):

| Secreto | Valor |
|---|---|
| `DEPLOY_HOST` | IP o nombre del servidor |
| `DEPLOY_USER` | `deploy` |
| `DEPLOY_PATH` | `/opt/ironsavage` |
| `DEPLOY_PORT` | (opcional) puerto SSH si no es 22 |
| `DEPLOY_SSH_KEY` | la clave **privada** del paso 5 (todo el contenido del archivo) |
| `DEPLOY_KNOWN_HOSTS` | salida de `ssh-keyscan -H <ip-del-servidor>` ejecutado desde tu ordenador |

Mientras un environment no tenga estos secretos, el workflow se salta el despliegue con un
aviso en vez de fallar.

En `production`, además: **Deployment branches** → solo `develop`, porque el botón se lanza desde ella.

En `development`: **Deployment branches** → solo `develop`.

### Protección de ramas

Settings → Branches (o Rules → Rulesets):
- `develop`: Require a pull request before merging, y Require status checks to pass →
  `Typecheck, tests, builds` (CI) y `Build vendure + storefront images`.
- `develop` y `master`: Block force pushes y no permitir borrar la rama.
- `master` **no** puede exigir un PR: la actualiza el botón «Pasar a producción».

### Rama por defecto

Tiene que ser `develop` (Settings → General → Default branch): GitHub solo enseña el botón
«Pasar a producción» si el workflow está en la rama por defecto, y así los PR se abren contra ella.
