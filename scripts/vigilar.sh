#!/usr/bin/env bash
#
# Revisión diaria de un servidor (desarrollo o producción). La lanza cada mañana el
# workflow .github/workflows/vigilar-servidores.yml por SSH, sin depender del commit
# que tenga desplegado el servidor:
#
#   ssh deploy@servidor 'cd /opt/ironsavage && bash -s' < scripts/vigilar.sh
#
# También se puede ejecutar a mano en el servidor: `bash scripts/vigilar.sh`.
#
# Si algo no está bien, termina con error: el workflow sale en rojo y GitHub manda
# un correo. No cambia nada en el servidor, solo mira.
#
# Qué revisa:
#   1. Disco: avisa por encima del DISK_ALERT_PCT % (70 por defecto). Así hay semanas
#      de margen antes de que un despliegue se quede sin sitio para compilar.
#   2. Almacenamiento de Docker: tiene que ser el clásico (overlay2). Con el de
#      containerd, Docker guarda restos de cada compilación que sus comandos de
#      limpieza no ven; así se llenó el disco de desarrollo en diciembre de 2026.
#   3. Caché de compilación: tras un despliegue tiene que estar casi vacía. Si crece,
#      un despliegue falló a medias o la limpieza ha dejado de funcionar.
#   4. Contenedores: los cinco servicios arrancados y, los que tienen comprobación de
#      salud, sanos.
#   5. Solo en producción: que exista una copia de seguridad de menos de 26 horas y,
#      si está configurada la copia fuera del servidor, que se haya subido también.
#   6. Reinicio pendiente: Ubuntu instala solo las actualizaciones de seguridad cada
#      noche, pero algunas (núcleo, librerías básicas) no se aplican hasta reiniciar.

set -uo pipefail

: "${ENV_FILE:=.env.prod}"
: "${DISK_ALERT_PCT:=70}"
: "${BUILD_CACHE_ALERT_GB:=3}"

problemas=()
avisa() { problemas+=("$*"); echo "PROBLEMA: $*"; }
bien() { echo "OK: $*"; }

env_value() {
    grep -E "^$1=" "$ENV_FILE" 2>/dev/null | tail -n 1 | cut -d= -f2- | tr -d '\r' | sed -e 's/^"//' -e 's/"$//'
}

DEPLOY_ENV="$(env_value DEPLOY_ENV)"
echo "Servidor: $(hostname) (${DEPLOY_ENV:-entorno desconocido}) — $(date '+%Y-%m-%d %H:%M %Z')"

# Durante un despliegue la caché de compilación está llena y los contenedores se
# recrean: no se revisa para no dar falsas alarmas. Una marca de más de 2 horas es
# de un despliegue que se cortó y no cuenta.
if [ -f .deploy-en-curso ] && [ $(( $(date +%s) - $(cat .deploy-en-curso 2>/dev/null || echo 0) )) -lt 7200 ]; then
    echo "Hay un despliegue en curso: se omite la revisión de hoy."
    exit 0
fi

# --- 1. Disco ---
uso="$(df --output=pcent / | tail -1 | tr -dc '0-9')"
libre="$(df -BG --output=avail / | tail -1 | tr -dc '0-9')"
if [ "$uso" -gt "$DISK_ALERT_PCT" ]; then
    avisa "Disco al ${uso} % (${libre} GB libres; el aviso salta por encima del ${DISK_ALERT_PCT} %). Ver «Disco lleno» en docs/despliegue.md."
else
    bien "Disco al ${uso} % (${libre} GB libres)"
fi

# --- 2. Almacenamiento de Docker ---
driver="$(docker info -f '{{.Driver}}' 2>/dev/null || echo desconocido)"
driver_status="$(docker info -f '{{json .DriverStatus}}' 2>/dev/null || true)"
if [ "$driver" != "overlay2" ] || printf '%s' "$driver_status" | grep -q 'containerd'; then
    avisa "Docker usa el almacenamiento «$driver» $driver_status, no el clásico overlay2. Ver «Almacenamiento de Docker» en docs/despliegue.md."
else
    bien "Docker usa el almacenamiento clásico (overlay2)"
fi

# --- 3. Caché de compilación ---
# `docker system df` da los tamaños en unidades legibles (kB, MB, GB); se pasan a GB.
cache_gb="$(docker system df --format '{{.Type}} {{.Size}}' 2>/dev/null | awk '
    $1 == "Build" {
        v = $3; n = v + 0
        # Menos de 1 GB (B, kB, MB) cuenta como 0.
        if (v ~ /TB$/) n *= 1000; else if (v !~ /GB$/) n = 0
        printf "%d", n
    }')"
cache_gb="${cache_gb:-0}"
if [ "$cache_gb" -ge "$BUILD_CACHE_ALERT_GB" ]; then
    avisa "La caché de compilación de Docker ocupa ${cache_gb} GB (debería estar casi vacía tras cada despliegue). Ver «Disco lleno» en docs/despliegue.md."
else
    bien "Caché de compilación casi vacía (${cache_gb} GB)"
fi

# --- 4. Contenedores ---
for servicio in postgres vendure-server vendure-worker storefront caddy; do
    id="$(docker ps -q --filter "label=com.docker.compose.service=$servicio" | head -n 1)"
    if [ -z "$id" ]; then
        avisa "El servicio $servicio no está arrancado."
        continue
    fi
    salud="$(docker inspect -f '{{if .State.Health}}{{.State.Health.Status}}{{else}}sin-comprobacion{{end}}' "$id")"
    case "$salud" in
        healthy|sin-comprobacion) bien "$servicio arrancado ($salud)" ;;
        *) avisa "El servicio $servicio está «$salud»." ;;
    esac
done

# --- 5. Copia de seguridad (solo producción) ---
if [ "$DEPLOY_ENV" = "production" ]; then
    ultima="$(find backups/postgres -maxdepth 1 -name '*.dump' -mmin -1560 2>/dev/null | head -n 1)"
    if [ -z "$ultima" ]; then
        avisa "No hay ninguna copia de la base de datos de las últimas 26 horas en backups/postgres (la copia nocturna es a las 3:30). Ver backups/backup.log."
    else
        bien "Copia de seguridad reciente: $(basename "$ultima")"
    fi
    # La copia fuera del servidor (OFFSITE_REMOTE), si está configurada.
    if [ -n "$(env_value OFFSITE_REMOTE)" ]; then
        marca="backups/.ultima-copia-externa"
        if [ -f "$marca" ] && [ $(( $(date +%s) - $(cat "$marca" 2>/dev/null || echo 0) )) -lt 93600 ]; then
            bien "Copia fuera del servidor subida hace menos de 26 horas"
        else
            avisa "La copia fuera del servidor ($(env_value OFFSITE_REMOTE)) no se ha subido en las últimas 26 horas. Ver backups/backup.log y «Copia de seguridad fuera del servidor» en docs/despliegue.md."
        fi
    fi
fi

# --- 6. Reinicio pendiente ---
if [ -f /var/run/reboot-required ]; then
    paquetes="$(tr '\n' ' ' < /var/run/reboot-required.pkgs 2>/dev/null | cut -c1-120)"
    avisa "Ubuntu tiene actualizaciones instaladas que necesitan reiniciar el servidor (${paquetes:-sin detalle}). Ver «Reinicio pendiente» en docs/despliegue.md."
else
    bien "No hay reinicios pendientes"
fi

echo
if [ "${#problemas[@]}" -gt 0 ]; then
    echo "Hay ${#problemas[@]} problema(s) en este servidor."
    exit 1
fi
echo "Todo bien."
