/**
 * Regla del canje de puntos en el carrito, sin dependencias (se prueba con node --test).
 * Refleja las comprobaciones del servidor (LoyaltyService.redeemPoints) para no ofrecer
 * un canje que se va a rechazar; quien decide sigue siendo el servidor.
 */
export function maxRedeemablePoints({balance, pointValueInCents, maxDiscountPerOrderCents, orderTotalWithTax, productsOnly = false, orderSubTotalWithTax}: {
    balance: number;
    pointValueInCents: number;
    /** null = sin tope fijo (p. ej. atletas). */
    maxDiscountPerOrderCents: number | null;
    orderTotalWithTax: number;
    /** Si es true, los puntos solo pagan productos, nunca el envío. */
    productsOnly?: boolean;
    orderSubTotalWithTax?: number;
}): number {
    if (balance <= 0 || pointValueInCents <= 0) return 0;
    const byCap = maxDiscountPerOrderCents === null ? Infinity : Math.floor(maxDiscountPerOrderCents / pointValueInCents);
    // El descuento tiene que quedar por debajo del total (el servidor rechaza >=).
    const byTotal = Math.floor((orderTotalWithTax - 1) / pointValueInCents);
    const byProducts = productsOnly && orderSubTotalWithTax !== undefined
        ? Math.floor(orderSubTotalWithTax / pointValueInCents)
        : Infinity;
    return Math.max(0, Math.min(balance, byCap, byTotal, byProducts));
}

/**
 * Textos fijos con los que el servidor explica un canje rechazado (REASON_MESSAGES en
 * loyalty-shop.resolver.ts). Su errorCode es siempre LOYALTY_REDEMPTION_ERROR, así que
 * el motivo solo se puede sacar del texto.
 */
const SERVER_REASONS: Record<string, string> = {
    'The number of points requested is below the minimum redeemable amount': 'BELOW_MINIMUM',
    'No signed-in customer for this order': 'NO_CUSTOMER',
    'This order already has an active points redemption': 'ALREADY_REDEEMED',
    'This would exceed the maximum discount allowed per order': 'EXCEEDS_MAX_DISCOUNT',
    'This would exceed the order total': 'EXCEEDS_ORDER_TOTAL',
    'Not enough points in the account balance': 'INSUFFICIENT_BALANCE',
};

/** Clave de traducción del motivo de un canje rechazado; 'generic' si el texto es otro. */
export function redemptionErrorReason(message: string): string {
    return SERVER_REASONS[message] ?? 'generic';
}

/** Recargo con el que el servidor aplica un canje de puntos al pedido. */
export const LOYALTY_SURCHARGE_SKU = 'LOYALTY_POINTS_DISCOUNT';

/** Lo que necesita el bloque de canje del pago: saldo, reglas del programa y límite del cliente. */
export interface RedemptionData {
    balance: number;
    minPoints: number;
    pointValueInCents: number;
    /** null = sin tope fijo (atletas). */
    maxDiscountPerOrderCents: number | null;
    productsOnly: boolean;
}

/**
 * Estado del canje para un pedido: máximo canjeable, canje ya aplicado (el recargo
 * negativo del servidor) y si el saldo llega al mínimo pero el pedido es pequeño.
 * Se recalcula con cada versión del pedido (p. ej. al elegir el envío en el pago).
 */
export function redemptionState(data: RedemptionData, order: {
    totalWithTax: number;
    subTotalWithTax: number;
    surcharges?: ReadonlyArray<{sku?: string | null; priceWithTax: number}> | null;
}) {
    const surcharge = order.surcharges?.find(s => s.sku === LOYALTY_SURCHARGE_SKU);
    const applied = surcharge && data.pointValueInCents > 0
        ? {points: Math.round(-surcharge.priceWithTax / data.pointValueInCents), amount: surcharge.priceWithTax}
        : null;
    const maxPoints = maxRedeemablePoints({
        balance: data.balance,
        pointValueInCents: data.pointValueInCents,
        maxDiscountPerOrderCents: data.maxDiscountPerOrderCents,
        orderTotalWithTax: order.totalWithTax,
        productsOnly: data.productsOnly,
        orderSubTotalWithTax: order.subTotalWithTax,
    });
    return {
        applied,
        maxPoints,
        orderTooSmall: data.balance >= data.minPoints && maxPoints < data.minPoints,
    };
}
