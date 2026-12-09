import type { ID, Order, RequestContext } from '@vendure/core';

export interface LoyaltyPluginOptions {
    /** Puntos ganados por cada euro entero pagado en productos (Order.totalWithTax sin el envío). */
    pointsPerEuro?: number;
    /** Valor de un punto en céntimos al canjearlo como descuento. */
    pointValueInCents?: number;
    /** Mínimo de puntos que un cliente debe canjear de una vez. */
    minRedeemablePoints?: number;
    /** Descuento máximo (en céntimos) que los puntos pueden aplicar a un pedido. */
    maxDiscountPerOrderCents?: number;
}

/**
 * Permite a otro plugin anular la regla normal de «ganar puntos con tu propia
 * compra» en pedidos concretos sin que LoyaltyPlugin sepa por qué; p. ej.
 * AthletesPlugin lo usa para que los atletas no ganen los puntos de cliente normal.
 * Se registra al arrancar con `LoyaltyService.registerEarnPolicy()`.
 */
export interface LoyaltyEarnPolicy {
    /** Identificador corto; solo se usa en los mensajes de log. */
    name: string;
    /** Devuelve false para no dar el EARN normal en este pedido. */
    canEarnForOrder(ctx: RequestContext, order: Order): Promise<boolean>;
}

/**
 * Límite de canje de un cliente concreto. `maxDiscountPerOrderCents: null` significa
 * «sin tope fijo»; `productsOnly` impide que los puntos paguen el envío (el
 * descuento nunca supera el subtotal de productos del pedido).
 */
export interface LoyaltyRedeemLimit {
    maxDiscountPerOrderCents: number | null;
    productsOnly: boolean;
}

/**
 * Permite a otro plugin dar a ciertos clientes un límite de canje distinto del
 * general sin que LoyaltyPlugin sepa por qué; p. ej. AthletesPlugin deja a los
 * atletas canjear sin el tope por pedido de los clientes normales. Se registra al
 * arrancar con `LoyaltyService.registerRedeemPolicy()`. La primera política que
 * devuelva un límite gana; si ninguna lo hace se usa el límite general.
 */
export interface LoyaltyRedeemPolicy {
    /** Identificador corto; solo se usa en los mensajes de log. */
    name: string;
    getRedeemLimit(ctx: RequestContext, customerId: ID): Promise<LoyaltyRedeemLimit | undefined>;
}

export interface LoyaltyConfig {
    pointsPerEuro: number;
    pointValueInCents: number;
    minRedeemablePoints: number;
    maxDiscountPerOrderCents: number;
}
