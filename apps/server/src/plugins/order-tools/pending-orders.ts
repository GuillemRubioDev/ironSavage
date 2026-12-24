/**
 * Ayudas puras de la hoja de pedidos pendientes (sin dependencias de Vendure, para
 * poder probarlas sin servidor).
 */

/** Zona horaria de la tienda: el contenedor del servidor puede ir en UTC. */
const TIME_ZONE = 'Europe/Madrid';

/** Nombre en español de los estados que salen en la hoja. */
export const STATE_LABELS: Record<string, string> = {
    PaymentSettled: 'Pago confirmado',
    InPreparation: 'Preparando pedido',
    ReadyToShip: 'Pedido preparado',
};

/** «dd/mm/aaaa hh:mm» en hora de la tienda. */
export function formatDateTime(date: Date): string {
    return new Intl.DateTimeFormat('es-ES', {
        timeZone: TIME_ZONE,
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    }).format(date);
}

/** Día del calendario (aaaa-mm-dd) en hora de la tienda. */
function calendarDay(date: Date): string {
    return new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);
}

/**
 * Cuánto lleva esperando un pedido, contado en días de calendario de la tienda:
 * «hoy», «ayer» o «hace N días». `late` marca en rojo los que llevan 2 días o más.
 */
export function waitingLabel(placedAt: Date, now: Date): { text: string; late: boolean } {
    const days = Math.round((Date.parse(calendarDay(now)) - Date.parse(calendarDay(placedAt))) / 86_400_000);
    if (days <= 0) return { text: 'hoy', late: false };
    if (days === 1) return { text: 'ayer', late: false };
    return { text: `hace ${days} días`, late: true };
}
