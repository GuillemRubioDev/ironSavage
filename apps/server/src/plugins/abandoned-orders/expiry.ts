import { Order } from '@vendure/core';

import { ABANDONED_ORDER_DAYS, UNFINISHED_ORDER_STATES } from './constants';

const DAY_MS = 24 * 60 * 60 * 1000;

/** Un pedido sin terminar cuyo último cambio es anterior a esta fecha ya ha caducado. */
export function expiryCutoff(now: Date): Date {
    return new Date(now.getTime() - ABANDONED_ORDER_DAYS * DAY_MS);
}

/**
 * Hasta cuándo se guarda un pedido sin terminar, o null si ya está hecho. Cuenta desde
 * `updatedAt`, que cambia con cada modificación del pedido (productos, dirección,
 * cupón…), así que cualquier cambio reinicia el plazo.
 */
export function orderExpiresAt(order: Pick<Order, 'state' | 'orderPlacedAt' | 'updatedAt'>): Date | null {
    const unfinished = (UNFINISHED_ORDER_STATES as readonly string[]).includes(order.state);
    if (!unfinished || order.orderPlacedAt) {
        return null;
    }
    return new Date(order.updatedAt.getTime() + ABANDONED_ORDER_DAYS * DAY_MS);
}
